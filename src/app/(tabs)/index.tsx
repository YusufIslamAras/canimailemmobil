import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Avatar } from '@/components/avatar';
import { EventCard } from '@/components/event-card';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Button } from '@/components/ui/button';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { useSession } from '@/hooks/use-session';
import { EVENT_LIST_SELECT, setRsvp } from '@/lib/events';
import { daysUntilLabel, formatDayMonth, upcomingBirthday } from '@/lib/format';
import {
  supabase,
  type FamilyEventWithRsvps,
  type Profile,
  type RsvpStatus,
} from '@/lib/supabase';

// Başlamış etkinlikler bu süre boyunca "Yaklaşan" listesinde kalır.
const KEEP_VISIBLE_MS = 6 * 60 * 60 * 1000;
const BIRTHDAY_WINDOW_DAYS = 30;
const PAST_LIMIT = 50;

type EventsView = 'upcoming' | 'past';
type BirthdayProfile = Pick<Profile, 'id' | 'first_name' | 'last_name'> & { birth_date: string };

export default function EventsScreen() {
  const { session } = useSession();
  const [view, setView] = useState<EventsView>('upcoming');
  const [loaded, setLoaded] = useState<{ view: EventsView; events: FamilyEventWithRsvps[] } | null>(
    null
  );
  const [birthdayProfiles, setBirthdayProfiles] = useState<BirthdayProfile[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const userId = session?.user.id;

  const load = useCallback(async () => {
    const cutoff = new Date(Date.now() - KEEP_VISIBLE_MS).toISOString();
    const eventsQuery = supabase.from('events').select(EVENT_LIST_SELECT);

    const [eventsResult, birthdaysResult] = await Promise.all([
      (view === 'upcoming'
        ? eventsQuery.gte('starts_at', cutoff).order('starts_at')
        : eventsQuery
            .lt('starts_at', cutoff)
            .order('starts_at', { ascending: false })
            .limit(PAST_LIMIT)
      ).returns<FamilyEventWithRsvps[]>(),
      supabase
        .from('profiles')
        .select('id, first_name, last_name, birth_date')
        .not('birth_date', 'is', null)
        .returns<BirthdayProfile[]>(),
    ]);

    setError(eventsResult.error?.message ?? null);
    if (eventsResult.data) setLoaded({ view, events: eventsResult.data });
    // Doğum günleri yardımcı bilgi; yüklenemezse etkinlik listesini engellemesin.
    if (birthdaysResult.data) setBirthdayProfiles(birthdaysResult.data);
  }, [view]);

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

    const { error } = await setRsvp(eventId, userId, status);
    if (error) Alert.alert('Yanıt kaydedilemedi', error.message);
    await load();
  }

  // Sekme değişince yeni liste gelene kadar eskisini göstermiyoruz.
  const events = loaded?.view === view ? loaded.events : null;

  const birthdays = birthdayProfiles
    .map((profile) => ({ profile, ...upcomingBirthday(profile.birth_date) }))
    .filter((birthday) => birthday.daysUntil <= BIRTHDAY_WINDOW_DAYS)
    .sort((a, b) => a.daysUntil - b.daysUntil);

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView edges={['top']} style={styles.safeArea}>
        <View style={styles.header}>
          <ThemedText type="subtitle">Etkinlikler</ThemedText>
          <Button title="+ Etkinlik Ekle" onPress={() => router.push('/new-event')} />
          <ThemedView type="backgroundElement" style={styles.segments}>
            <Segment title="Yaklaşan" selected={view === 'upcoming'} onPress={() => setView('upcoming')} />
            <Segment title="Geçmiş" selected={view === 'past'} onPress={() => setView('past')} />
          </ThemedView>
        </View>

        <FlatList
          data={events ?? []}
          keyExtractor={(event) => event.id}
          refreshing={refreshing}
          onRefresh={refresh}
          contentContainerStyle={styles.list}
          ListHeaderComponent={
            view === 'upcoming' && birthdays.length > 0 ? (
              <ThemedView type="backgroundElement" style={styles.birthdays}>
                <ThemedText type="smallBold">🎂 Yaklaşan doğum günleri</ThemedText>
                {birthdays.map(({ profile, date, daysUntil, age }) => (
                  <Pressable
                    key={profile.id}
                    accessibilityRole="button"
                    onPress={() =>
                      router.push({ pathname: '/member/[id]', params: { id: profile.id } })
                    }
                    style={({ pressed }) => [styles.birthdayRow, pressed && styles.pressed]}>
                    <Avatar profile={profile} size={32} />
                    <ThemedText type="small" style={styles.birthdayName} numberOfLines={1}>
                      {profile.first_name} {profile.last_name} · {age} yaş
                    </ThemedText>
                    <ThemedText type="small" themeColor="textSecondary">
                      {daysUntil === 0
                        ? 'Bugün 🎉'
                        : `${formatDayMonth(date)} · ${daysUntilLabel(daysUntil)}`}
                    </ThemedText>
                  </Pressable>
                ))}
              </ThemedView>
            ) : null
          }
          ListEmptyComponent={
            <ThemedText themeColor="textSecondary" style={styles.empty}>
              {error
                ? `Etkinlikler yüklenemedi: ${error}`
                : events === null
                  ? 'Yükleniyor…'
                  : view === 'upcoming'
                    ? 'Henüz planlanmış bir etkinlik yok. İlkini sen ekle!'
                    : 'Geçmiş etkinlik yok.'}
            </ThemedText>
          }
          renderItem={({ item }) => (
            <EventCard
              event={item}
              currentUserId={userId ?? ''}
              past={view === 'past'}
              onRespond={(status) => respond(item.id, status)}
              onOpen={() => router.push({ pathname: '/event/[id]', params: { id: item.id } })}
            />
          )}
        />
      </SafeAreaView>
    </ThemedView>
  );
}

function Segment({
  title,
  selected,
  onPress,
}: {
  title: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={styles.segment}>
      <ThemedView
        type={selected ? 'background' : 'backgroundElement'}
        style={styles.segmentInner}>
        <ThemedText type="smallBold" themeColor={selected ? 'text' : 'textSecondary'}>
          {title}
        </ThemedText>
      </ThemedView>
    </Pressable>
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
  segments: {
    flexDirection: 'row',
    padding: Spacing.one,
    borderRadius: Spacing.three,
  },
  segment: {
    flex: 1,
  },
  segmentInner: {
    alignItems: 'center',
    paddingVertical: Spacing.two,
    borderRadius: Spacing.three - Spacing.one,
  },
  list: {
    paddingHorizontal: Spacing.four,
    paddingBottom: BottomTabInset + Spacing.three,
    gap: Spacing.three,
  },
  birthdays: {
    padding: Spacing.three,
    borderRadius: Spacing.three,
    gap: Spacing.two,
  },
  birthdayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  birthdayName: {
    flex: 1,
  },
  pressed: {
    opacity: 0.7,
  },
  empty: {
    textAlign: 'center',
    paddingVertical: Spacing.five,
  },
});
