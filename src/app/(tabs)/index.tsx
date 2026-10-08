import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Alert, FlatList, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { EventCard } from '@/components/event-card';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Button } from '@/components/ui/button';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { useSession } from '@/hooks/use-session';
import { supabase, type FamilyEventWithRsvps, type RsvpStatus } from '@/lib/supabase';

// Başlamış etkinlikler bu süre boyunca listede kalır.
const KEEP_VISIBLE_MS = 6 * 60 * 60 * 1000;

export default function EventsScreen() {
  const { session } = useSession();
  const [events, setEvents] = useState<FamilyEventWithRsvps[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const userId = session?.user.id;

  const load = useCallback(async () => {
    const { data, error } = await supabase
      .from('events')
      .select(
        '*, creator:profiles!events_created_by_fkey(first_name, last_name), rsvps(user_id, status, profiles(first_name, last_name))'
      )
      .gte('starts_at', new Date(Date.now() - KEEP_VISIBLE_MS).toISOString())
      .order('starts_at')
      .returns<FamilyEventWithRsvps[]>();

    setError(error?.message ?? null);
    if (data) setEvents(data);
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  useEffect(() => {
    // Biri etkinlik eklediğinde veya yanıt verdiğinde liste kendiliğinden yenilenir.
    const channel = supabase
      .channel('events-feed')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'events' }, load)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'rsvps' }, load)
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

  async function respond(eventId: string, status: RsvpStatus | null) {
    if (!userId) return;

    const { error } = status
      ? await supabase
          .from('rsvps')
          .upsert({ event_id: eventId, user_id: userId, status }, { onConflict: 'event_id,user_id' })
      : await supabase.from('rsvps').delete().eq('event_id', eventId).eq('user_id', userId);

    if (error) Alert.alert('Yanıt kaydedilemedi', error.message);
    await load();
  }

  function confirmDelete(event: FamilyEventWithRsvps) {
    Alert.alert('Etkinlik silinsin mi?', `"${event.title}" ve tüm yanıtları silinecek.`, [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Sil',
        style: 'destructive',
        onPress: async () => {
          const { error } = await supabase.from('events').delete().eq('id', event.id);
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
          <ThemedText type="subtitle">Etkinlikler</ThemedText>
          <Button title="+ Etkinlik Ekle" onPress={() => router.push('/new-event')} />
        </View>

        <FlatList
          data={events ?? []}
          keyExtractor={(event) => event.id}
          refreshing={refreshing}
          onRefresh={refresh}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <ThemedText themeColor="textSecondary" style={styles.empty}>
              {error
                ? `Etkinlikler yüklenemedi: ${error}`
                : events === null
                  ? 'Yükleniyor…'
                  : 'Henüz planlanmış bir etkinlik yok. İlkini sen ekle!'}
            </ThemedText>
          }
          renderItem={({ item }) => (
            <EventCard
              event={item}
              currentUserId={userId ?? ''}
              onRespond={(status) => respond(item.id, status)}
              onDelete={() => confirmDelete(item)}
            />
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
    gap: Spacing.three,
  },
  empty: {
    textAlign: 'center',
    paddingVertical: Spacing.five,
  },
});
