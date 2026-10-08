import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Avatar } from '@/components/avatar';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/text-field';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { useSession } from '@/hooks/use-session';
import { relativeTime } from '@/lib/format';
import { supabase, type Announcement } from '@/lib/supabase';

export default function AnnouncementsScreen() {
  const { session } = useSession();
  const [announcements, setAnnouncements] = useState<Announcement[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [draft, setDraft] = useState('');
  const [posting, setPosting] = useState(false);

  const userId = session?.user.id;

  const load = useCallback(async () => {
    const { data, error } = await supabase
      .from('announcements')
      .select('*, author:profiles(id, first_name, last_name)')
      .order('created_at', { ascending: false })
      .limit(100)
      .returns<Announcement[]>();

    setError(error?.message ?? null);
    if (data) setAnnouncements(data);
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  useEffect(() => {
    const channel = supabase
      .channel('announcements-feed')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'announcements' }, load)
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [load]);

  async function refresh() {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  async function post() {
    setPosting(true);
    const { error } = await supabase.from('announcements').insert({ body: draft.trim() });
    setPosting(false);

    if (error) {
      Alert.alert('Paylaşılamadı', error.message);
      return;
    }
    setDraft('');
    await load();
  }

  function confirmDelete(announcement: Announcement) {
    Alert.alert('Duyuru silinsin mi?', undefined, [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Sil',
        style: 'destructive',
        onPress: async () => {
          const { error } = await supabase
            .from('announcements')
            .delete()
            .eq('id', announcement.id);
          if (error) Alert.alert('Silinemedi', error.message);
          await load();
        },
      },
    ]);
  }

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView edges={['top']} style={styles.safeArea}>
        <View style={styles.header}>
          <ThemedText type="subtitle">Duyurular</ThemedText>
          <TextField
            label="Aileye duyur"
            value={draft}
            onChangeText={setDraft}
            placeholder="Örn. Yeni numaram 05xx…, bayramda bizdeyiz"
            maxLength={1000}
            multiline
            style={styles.draft}
          />
          <Button
            title="Paylaş"
            onPress={post}
            loading={posting}
            disabled={draft.trim().length === 0}
          />
        </View>

        <FlatList
          data={announcements ?? []}
          keyExtractor={(announcement) => announcement.id}
          refreshing={refreshing}
          onRefresh={refresh}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <ThemedText themeColor="textSecondary" style={styles.empty}>
              {error
                ? `Duyurular yüklenemedi: ${error}`
                : announcements === null
                  ? 'Yükleniyor…'
                  : 'Henüz duyuru yok. İlk duyuruyu sen paylaş!'}
            </ThemedText>
          }
          renderItem={({ item }) => (
            <ThemedView type="backgroundElement" style={styles.card}>
              <View style={styles.cardHeader}>
                {item.author && <Avatar profile={item.author} size={36} />}
                <View style={styles.cardHeaderText}>
                  <ThemedText type="smallBold" numberOfLines={1}>
                    {item.author ? `${item.author.first_name} ${item.author.last_name}` : 'Aile üyesi'}
                  </ThemedText>
                  <ThemedText type="small" themeColor="textSecondary">
                    {relativeTime(item.created_at)}
                  </ThemedText>
                </View>
                {item.created_by === userId && (
                  <Pressable
                    accessibilityRole="button"
                    hitSlop={Spacing.two}
                    onPress={() => confirmDelete(item)}>
                    <ThemedText type="small" style={styles.delete}>
                      Sil
                    </ThemedText>
                  </Pressable>
                )}
              </View>
              <ThemedText>{item.body}</ThemedText>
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
    gap: Spacing.two,
  },
  draft: {
    minHeight: 64,
    textAlignVertical: 'top',
  },
  list: {
    paddingHorizontal: Spacing.four,
    paddingBottom: BottomTabInset + Spacing.three,
    gap: Spacing.three,
  },
  card: {
    padding: Spacing.three,
    borderRadius: Spacing.three,
    gap: Spacing.two,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  cardHeaderText: {
    flex: 1,
  },
  delete: {
    color: '#D32F2F',
  },
  empty: {
    textAlign: 'center',
    paddingVertical: Spacing.five,
  },
});
