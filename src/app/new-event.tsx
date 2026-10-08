import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { DateTimeField } from '@/components/ui/date-time-field';
import { FormScreen } from '@/components/ui/form-screen';
import { TextField } from '@/components/ui/text-field';
import { Spacing } from '@/constants/theme';
import { supabase } from '@/lib/supabase';

function tomorrowEvening() {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  date.setHours(18, 0, 0, 0);
  return date;
}

export default function NewEventScreen() {
  const [title, setTitle] = useState('');
  const [startsAt, setStartsAt] = useState(tomorrowEvening);
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);
  const [today] = useState(() => new Date());

  async function save() {
    setSaving(true);
    const { error } = await supabase.from('events').insert({
      title: title.trim(),
      starts_at: startsAt.toISOString(),
      location: location.trim() || null,
      description: description.trim() || null,
    });
    setSaving(false);

    if (error) {
      Alert.alert('Etkinlik eklenemedi', error.message);
    } else {
      router.back();
    }
  }

  return (
    <FormScreen edges={['bottom']} centered={false}>
      <TextField
        label="Etkinlik adı"
        value={title}
        onChangeText={setTitle}
        placeholder="Örn. Pazar mangalı, dedemin yaş günü"
        maxLength={100}
        autoFocus
      />
      <DateTimeField
        label="Tarih ve saat"
        value={startsAt}
        onChange={setStartsAt}
        minimumDate={today}
      />
      <TextField
        label="Yer"
        value={location}
        onChangeText={setLocation}
        placeholder="Örn. Babaannemin bahçesi"
        maxLength={200}
      />
      <TextField
        label="Açıklama"
        value={description}
        onChangeText={setDescription}
        placeholder="Kim ne getiriyor, ne giyilecek…"
        maxLength={1000}
        multiline
        style={styles.description}
      />

      <View style={styles.actions}>
        <Button
          title="Etkinliği Paylaş"
          onPress={save}
          loading={saving}
          disabled={title.trim().length === 0}
        />
      </View>
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  description: {
    minHeight: 96,
    textAlignVertical: 'top',
  },
  actions: {
    marginTop: Spacing.two,
  },
});
