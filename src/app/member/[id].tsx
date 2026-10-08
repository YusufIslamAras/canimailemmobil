import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Linking, ScrollView, StyleSheet, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Button } from '@/components/ui/button';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import {
  daysUntilLabel,
  formatDayMonth,
  smsUrl,
  telUrl,
  upcomingBirthday,
  whatsappUrl,
} from '@/lib/format';
import { supabase, type Profile } from '@/lib/supabase';

async function open(url: string, failureTitle: string) {
  try {
    await Linking.openURL(url);
  } catch {
    Alert.alert(failureTitle);
  }
}

export default function MemberScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [result, setResult] = useState<{ profile: Profile | null; error: string | null } | null>(
    null
  );

  useEffect(() => {
    let cancelled = false;
    supabase
      .from('profiles')
      .select('*')
      .eq('id', id)
      .maybeSingle<Profile>()
      .then(({ data, error }) => {
        if (!cancelled) setResult({ profile: data, error: error?.message ?? null });
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  const profile = result?.profile;

  if (!profile) {
    return (
      <ThemedView style={styles.centered}>
        <ThemedText themeColor="textSecondary">
          {result === null ? 'Yükleniyor…' : (result.error ?? 'Bu kişi bulunamadı.')}
        </ThemedText>
      </ThemedView>
    );
  }

  const birthday = profile.birth_date ? upcomingBirthday(profile.birth_date) : null;

  return (
    <ThemedView style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Avatar profile={profile} size={112} />
          <ThemedText type="subtitle" style={styles.center}>
            {profile.first_name} {profile.last_name}
          </ThemedText>
          <ThemedText themeColor="textSecondary" style={styles.center}>
            {profile.relation}
          </ThemedText>
        </View>

        <ThemedView type="backgroundElement" style={styles.info}>
          <InfoRow label="Telefon" value={profile.phone} />
          {birthday && (
            <InfoRow
              label="Doğum günü"
              value={`${formatDayMonth(birthday.date)} · ${daysUntilLabel(birthday.daysUntil)}`}
            />
          )}
        </ThemedView>

        <Button title="Ara" onPress={() => open(telUrl(profile.phone), 'Arama başlatılamadı')} />
        <Button
          title="WhatsApp'tan Yaz"
          variant="secondary"
          onPress={() => open(whatsappUrl(profile.phone), 'WhatsApp açılamadı')}
        />
        <Button
          title="SMS Gönder"
          variant="secondary"
          onPress={() => open(smsUrl(profile.phone), 'Mesaj uygulaması açılamadı')}
        />
      </ScrollView>
    </ThemedView>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.infoRow}>
      <ThemedText type="small" themeColor="textSecondary">
        {label}
      </ThemedText>
      <ThemedText selectable>{value}</ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.four,
  },
  content: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: MaxContentWidth,
    padding: Spacing.four,
    gap: Spacing.three,
  },
  header: {
    alignItems: 'center',
    gap: Spacing.one,
    marginBottom: Spacing.two,
  },
  center: {
    textAlign: 'center',
  },
  info: {
    padding: Spacing.three,
    borderRadius: Spacing.three,
    gap: Spacing.three,
  },
  infoRow: {
    gap: Spacing.half,
  },
});
