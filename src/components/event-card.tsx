import { Pressable, StyleSheet, View } from 'react-native';

import { RsvpButtons } from '@/components/rsvp-buttons';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { formatEventDate, headcount, RSVP_COLORS } from '@/lib/events';
import type { FamilyEventWithRsvps, RsvpStatus } from '@/lib/supabase';

type EventCardProps = {
  event: FamilyEventWithRsvps;
  currentUserId: string;
  /** Geçmiş etkinliklerde yanıt butonları gösterilmez. */
  past?: boolean;
  onRespond: (status: RsvpStatus | null) => void;
  onOpen: () => void;
};

export function EventCard({ event, currentUserId, past, onRespond, onOpen }: EventCardProps) {
  const myStatus = event.rsvps.find((rsvp) => rsvp.user_id === currentUserId)?.status ?? null;
  const count = (status: RsvpStatus) =>
    event.rsvps.filter((rsvp) => rsvp.status === status).length;

  const comments = event.event_comments[0]?.count ?? 0;
  const items = event.event_items[0]?.count ?? 0;

  return (
    <ThemedView type="backgroundElement" style={styles.card}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${event.title} etkinliğini aç`}
        onPress={onOpen}
        style={({ pressed }) => [styles.body, pressed && styles.pressed]}>
        <ThemedText style={styles.title}>{event.title}</ThemedText>
        <ThemedText type="smallBold">{formatEventDate(event.starts_at)}</ThemedText>
        {event.location && <ThemedText type="small">📍 {event.location}</ThemedText>}
        {event.description && (
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={2}>
            {event.description}
          </ThemedText>
        )}

        <ThemedText type="small" style={styles.summary}>
          <ThemedText type="smallBold" style={{ color: RSVP_COLORS.going }}>
            {headcount(event.rsvps)} kişi geliyor
          </ThemedText>
          {count('maybe') > 0 && ` · ${count('maybe')} belki`}
          {count('not_going') > 0 && ` · ${count('not_going')} gelemiyor`}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          💬 {comments} yorum · 🧺 {items} madde · Detaylar ›
        </ThemedText>
      </Pressable>

      {!past && (
        <View style={styles.actions}>
          <RsvpButtons value={myStatus} onChange={onRespond} />
        </View>
      )}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: Spacing.three,
    borderRadius: Spacing.three,
  },
  body: {
    gap: Spacing.one,
  },
  title: {
    fontSize: 20,
    lineHeight: 26,
    fontWeight: 600,
  },
  summary: {
    marginTop: Spacing.two,
  },
  actions: {
    marginTop: Spacing.three,
  },
  pressed: {
    opacity: 0.7,
  },
});
