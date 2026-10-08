import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Button } from '@/components/ui/button';
import { DateTimeField } from '@/components/ui/date-time-field';
import { FormScreen } from '@/components/ui/form-screen';
import { TextField } from '@/components/ui/text-field';
import { Spacing } from '@/constants/theme';
import { supabase, type FamilyEvent } from '@/lib/supabase';

function tomorrowEvening() {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  date.setHours(18, 0, 0, 0);
  return date;
}

/** `id` parametresiyle açılırsa var olan etkinliği düzenler, yoksa yenisini oluşturur. */
export default function EventFormScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const [existing, setExisting] = useState<FamilyEvent | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;

    let cancelled = false;
    supabase
      .from('events')
      .select('*')
      .eq('id', id)
      .single<FamilyEvent>()
      .then(({ data, error }) => {
        if (cancelled) return;
        setExisting(data);
        setLoadError(error?.message ?? null);
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  return (
    <>
      <Stack.Screen options={{ title: id ? 'Etkinliği Düzenle' : 'Yeni Etkinlik' }} />
      {id && !existing ? (
        <ThemedView style={styles.centered}>
          <ThemedText themeColor="textSecondary">{loadError ?? 'Yükleniyor…'}</ThemedText>
        </ThemedView>
      ) : (
        <EventForm existing={existing} />
      )}
    </>
  );
}

function EventForm({ existing }: { existing: FamilyEvent | null }) {
  const [title, setTitle] = useState(existing?.title ?? '');
  const [startsAt, setStartsAt] = useState(() =>
    existing ? new Date(existing.starts_at) : tomorrowEvening()
  );
  const [location, setLocation] = useState(existing?.location ?? '');
  const [description, setDescription] = useState(existing?.description ?? '');
  const [saving, setSaving] = useState(false);
  const [today] = useState(() => new Date());

  async function save() {
    const values = {
      title: title.trim(),
      starts_at: startsAt.toISOString(),
      location: location.trim() || null,
      description: description.trim() || null,
    };

    setSaving(true);
    const { error } = existing
      ? await supabase.from('events').update(values).eq('id', existing.id)
      : await supabase.from('events').insert(values);
    setSaving(false);

    if (error) {
      Alert.alert('Etkinlik kaydedilemedi', error.message);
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
        autoFocus={!existing}
      />
      <DateTimeField
        label="Tarih ve saat"
        value={startsAt}
        onChange={setStartsAt}
        minimumDate={existing ? undefined : today}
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
          title={existing ? 'Değişiklikleri Kaydet' : 'Etkinliği Paylaş'}
          onPress={save}
          loading={saving}
          disabled={title.trim().length === 0}
        />
      </View>
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.four,
  },
  description: {
    minHeight: 96,
    textAlignVertical: 'top',
  },
  actions: {
    marginTop: Spacing.two,
  },
});
