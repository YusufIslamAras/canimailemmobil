import { DateTimePicker } from '@expo/ui/community/datetime-picker';
import { useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Spacing } from '@/constants/theme';

type DateTimeFieldProps = {
  label: string;
  value: Date;
  onChange: (value: Date) => void;
  mode?: 'datetime' | 'date';
  minimumDate?: Date;
  maximumDate?: Date;
};

export function DateTimeField({
  label,
  value,
  onChange,
  mode = 'datetime',
  minimumDate,
  maximumDate,
}: DateTimeFieldProps) {
  // Android'de tarih ve saat ayrı diyaloglarla seçilir; diyalog bileşen eklendiğinde açılır.
  const [dialog, setDialog] = useState<'date' | 'time' | null>(null);

  if (Platform.OS !== 'android') {
    return (
      <View style={styles.container}>
        <ThemedText type="smallBold">{label}</ThemedText>
        <DateTimePicker
          value={value}
          mode={mode}
          display="compact"
          locale="tr_TR"
          minimumDate={minimumDate}
          maximumDate={maximumDate}
          onValueChange={(_event, date) => onChange(date)}
        />
      </View>
    );
  }

  function select(picked: Date) {
    const next = new Date(value);
    if (dialog === 'date') {
      next.setFullYear(picked.getFullYear(), picked.getMonth(), picked.getDate());
    } else {
      next.setHours(picked.getHours(), picked.getMinutes(), 0, 0);
    }
    setDialog(null);
    onChange(next);
  }

  return (
    <View style={styles.container}>
      <ThemedText type="smallBold">{label}</ThemedText>
      <View style={styles.row}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${label}: tarih seç`}
          onPress={() => setDialog('date')}
          style={styles.date}>
          <ThemedView type="backgroundElement" style={styles.box}>
            <ThemedText>
              {value.toLocaleDateString('tr-TR', {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
              })}
            </ThemedText>
          </ThemedView>
        </Pressable>
        {mode === 'datetime' && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${label}: saat seç`}
            onPress={() => setDialog('time')}>
            <ThemedView type="backgroundElement" style={styles.box}>
              <ThemedText>
                {value.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}
              </ThemedText>
            </ThemedView>
          </Pressable>
        )}
      </View>

      {dialog && (
        <DateTimePicker
          value={value}
          mode={dialog}
          is24Hour
          minimumDate={dialog === 'date' ? minimumDate : undefined}
          maximumDate={dialog === 'date' ? maximumDate : undefined}
          positiveButton={{ label: 'Tamam' }}
          negativeButton={{ label: 'Vazgeç' }}
          onValueChange={(_event, date) => select(date)}
          onDismiss={() => setDialog(null)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.one,
    alignSelf: 'stretch',
    alignItems: 'flex-start',
  },
  row: {
    flexDirection: 'row',
    alignSelf: 'stretch',
    gap: Spacing.two,
  },
  date: {
    flex: 1,
  },
  box: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.three - Spacing.one,
    borderRadius: Spacing.three - Spacing.one,
  },
});
