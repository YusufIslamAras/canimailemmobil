import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, FlatList, Linking, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Avatar } from '@/components/avatar';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { TextField } from '@/components/ui/text-field';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { telUrl } from '@/lib/format';
import { supabase, type Profile } from '@/lib/supabase';

function normalize(value: string) {
  return value.toLocaleLowerCase('tr').trim();
}

function matches(profile: Profile, query: string) {
  const haystack = normalize(
    `${profile.first_name} ${profile.last_name} ${profile.relation} ${profile.phone}`
  );
  return normalize(query)
    .split(/\s+/)
    .every((word) => haystack.includes(word));
}

async function call(phone: string) {
  try {
    await Linking.openURL(telUrl(phone));
  } catch {
    Alert.alert('Arama başlatılamadı', phone);
  }
}

export default function DirectoryScreen() {
  const [profiles, setProfiles] = useState<Profile[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [query, setQuery] = useState('');

  const load = useCallback(async () => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .order('first_name')
      .order('last_name')
      .returns<Profile[]>();

    setError(error?.message ?? null);
    if (data) setProfiles(data);
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  async function refresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  const visible = (profiles ?? []).filter((profile) => matches(profile, query));

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView edges={['top']} style={styles.safeArea}>
        <View style={styles.header}>
          <ThemedText type="subtitle">Sülale Rehberi</ThemedText>
          <TextField
            label={profiles ? `Ara (${profiles.length} kişi)` : 'Ara'}
            value={query}
            onChangeText={setQuery}
            placeholder="İsim, yakınlık veya numara"
            autoCapitalize="none"
            autoCorrect={false}
            clearButtonMode="while-editing"
            returnKeyType="search"
          />
        </View>

        <FlatList
          data={visible}
          keyExtractor={(profile) => profile.id}
          refreshing={refreshing}
          onRefresh={refresh}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <ThemedText themeColor="textSecondary" style={styles.empty}>
              {error
                ? `Rehber yüklenemedi: ${error}`
                : profiles === null
                  ? 'Yükleniyor…'
                  : query
                    ? 'Aramanla eşleşen kimse yok.'
                    : 'Rehberde henüz kimse yok.'}
            </ThemedText>
          }
          renderItem={({ item }) => (
            <ThemedView type="backgroundElement" style={styles.row}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${item.first_name} ${item.last_name} profilini aç`}
                onPress={() => router.push({ pathname: '/member/[id]', params: { id: item.id } })}
                style={({ pressed }) => [styles.rowMain, pressed && styles.pressed]}>
                <Avatar profile={item} />
                <View style={styles.rowText}>
                  <ThemedText numberOfLines={1}>
                    {item.first_name} {item.last_name}
                  </ThemedText>
                  <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
                    {item.relation}
                  </ThemedText>
                </View>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${item.first_name} ${item.last_name} kişisini ara`}
                hitSlop={Spacing.two}
                onPress={() => call(item.phone)}
                style={({ pressed }) => [styles.callButton, pressed && styles.pressed]}>
                <ThemedText type="smallBold" style={styles.callText}>
                  Ara
                </ThemedText>
              </Pressable>
            </ThemedView>
          )}
        />
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
    alignSelf: 'center',
    width: '100%',
    maxWidth: MaxContentWidth,
  },
  header: {
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.four,
    paddingBottom: Spacing.three,
    gap: Spacing.three,
  },
  list: {
    paddingHorizontal: Spacing.four,
    paddingBottom: BottomTabInset + Spacing.three,
    gap: Spacing.two,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    padding: Spacing.three,
    borderRadius: Spacing.three,
  },
  rowMain: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  rowText: {
    flex: 1,
  },
  callButton: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: Spacing.five,
    backgroundColor: '#208AEF',
  },
  callText: {
    color: '#ffffff',
  },
  pressed: {
    opacity: 0.7,
  },
  empty: {
    textAlign: 'center',
    paddingVertical: Spacing.five,
  },
});
