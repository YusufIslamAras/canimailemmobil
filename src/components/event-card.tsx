import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { FamilyEventWithRsvps, RsvpStatus } from '@/lib/supabase';

const GOING = '#2E7D32';
const NOT_GOING = '#D32F2F';

type EventCardProps = {
  event: FamilyEventWithRsvps;
  currentUserId: string;
  /** Aynı yanıta tekrar basılırsa `null` gelir (yanıt geri alınır). */
  onRespond: (status: RsvpStatus | null) => void;
  onDelete: () => void;
};

function names(rsvps: FamilyEventWithRsvps['rsvps'], status: RsvpStatus) {
  return rsvps
    .filter((rsvp) => rsvp.status === status && rsvp.profiles)
    .map((rsvp) => `${rsvp.profiles!.first_name} ${rsvp.profiles!.last_name}`)
    .sort((a, b) => a.localeCompare(b, 'tr'));
}

export function EventCard({ event, currentUserId, onRespond, onDelete }: EventCardProps) {
  const going = names(event.rsvps, 'going');
  const notGoing = names(event.rsvps, 'not_going');
  const myStatus = event.rsvps.find((rsvp) => rsvp.user_id === currentUserId)?.status ?? null;

  const when = new Date(event.starts_at).toLocaleString('tr-TR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <ThemedView type="backgroundElement" style={styles.card}>
      <View style={styles.titleRow}>
        <ThemedText style={styles.title}>{event.title}</ThemedText>
        {event.created_by === currentUserId && (
          <Pressable accessibilityRole="button" hitSlop={Spacing.two} onPress={onDelete}>
            <ThemedText type="small" style={{ color: NOT_GOING }}>
              Sil
            </ThemedText>
          </Pressable>
        )}
      </View>

      <ThemedText type="smallBold">{when}</ThemedText>
      {event.location && <ThemedText type="small">📍 {event.location}</ThemedText>}
      {event.description && (
        <ThemedText type="small" themeColor="textSecondary">
          {event.description}
        </ThemedText>
      )}
      {event.creator && (
        <ThemedText type="small" themeColor="textSecondary">
          Düzenleyen: {event.creator.first_name} {event.creator.last_name}
        </ThemedText>
      )}

      <View style={styles.attendance}>
        <ThemedText type="small">
          <ThemedText type="smallBold" style={{ color: GOING }}>
            Geliyor ({going.length})
          </ThemedText>
          {going.length > 0 && `: ${going.join(', ')}`}
        </ThemedText>
        <ThemedText type="small">
          <ThemedText type="smallBold" style={{ color: NOT_GOING }}>
            Gelemiyor ({notGoing.length})
          </ThemedText>
          {notGoing.length > 0 && `: ${notGoing.join(', ')}`}
        </ThemedText>
      </View>

      <View style={styles.actions}>
        <RsvpButton
          title="Geliyorum"
          color={GOING}
          selected={myStatus === 'going'}
          onPress={() => onRespond(myStatus === 'going' ? null : 'going')}
        />
        <RsvpButton
          title="Gelemiyorum"
          color={NOT_GOING}
          selected={myStatus === 'not_going'}
          onPress={() => onRespond(myStatus === 'not_going' ? null : 'not_going')}
        />
      </View>
    </ThemedView>
  );
}

type RsvpButtonProps = {
  title: string;
  color: string;
  selected: boolean;
  onPress: () => void;
};

function RsvpButton({ title, color, selected, onPress }: RsvpButtonProps) {
  const theme = useTheme();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.rsvpButton,
        { borderColor: color, backgroundColor: selected ? color : theme.background },
        pressed && styles.pressed,
      ]}>
      <ThemedText type="smallBold" style={{ color: selected ? '#ffffff' : color }}>
        {selected ? `✓ ${title}` : title}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: Spacing.three,
    borderRadius: Spacing.three,
    gap: Spacing.one,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.two,
  },
  title: {
    flex: 1,
    fontSize: 20,
    lineHeight: 26,
    fontWeight: 600,
  },
  attendance: {
    marginTop: Spacing.two,
    gap: Spacing.half,
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.two,
    marginTop: Spacing.two,
  },
  rsvpButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
    borderWidth: 1.5,
    borderRadius: Spacing.three - Spacing.one,
  },
  pressed: {
    opacity: 0.7,
  },
});
