import { Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { RSVP_COLORS } from '@/lib/events';
import type { RsvpStatus } from '@/lib/supabase';

const OPTIONS: { status: RsvpStatus; title: string }[] = [
  { status: 'going', title: 'Geliyorum' },
  { status: 'maybe', title: 'Belki' },
  { status: 'not_going', title: 'Gelemiyorum' },
];

type RsvpButtonsProps = {
  value: RsvpStatus | null;
  /** Seçili yanıta tekrar basılırsa `null` gelir (yanıt geri alınır). */
  onChange: (status: RsvpStatus | null) => void;
};

export function RsvpButtons({ value, onChange }: RsvpButtonsProps) {
  const theme = useTheme();

  return (
    <View style={styles.row}>
      {OPTIONS.map(({ status, title }) => {
        const selected = value === status;
        const color = RSVP_COLORS[status];

        return (
          <Pressable
            key={status}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            onPress={() => onChange(selected ? null : status)}
            style={({ pressed }) => [
              styles.button,
              { borderColor: color, backgroundColor: selected ? color : theme.background },
              pressed && styles.pressed,
            ]}>
            <ThemedText
              type="smallBold"
              numberOfLines={1}
              adjustsFontSizeToFit
              style={{ color: selected ? '#ffffff' : color }}>
              {title}
            </ThemedText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  button: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 44,
    paddingHorizontal: Spacing.one,
    borderWidth: 1.5,
    borderRadius: Spacing.three - Spacing.one,
  },
  pressed: {
    opacity: 0.7,
  },
});
