import { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { DateTimeField } from '@/components/ui/date-time-field';
import { FormScreen } from '@/components/ui/form-screen';
import { TextField } from '@/components/ui/text-field';
import { BottomTabInset, Spacing } from '@/constants/theme';
import { useSession } from '@/hooks/use-session';
import { formatDateOnly, parseDateOnly } from '@/lib/format';
import { supabase, type Profile } from '@/lib/supabase';

const DEFAULT_BIRTH_DATE = new Date(1990, 0, 1);

export default function ProfileScreen() {
  const { session, profile } = useSession();

  // Sekmeler yalnızca profil varken açılır; çıkış anındaki tek karelik boşluk için.
  if (!profile) return null;

  return <ProfileForm key={profile.updated_at} profile={profile} email={session?.user.email} />;
}

function ProfileForm({ profile, email }: { profile: Profile; email?: string }) {
  const { refreshProfile } = useSession();
  const [firstName, setFirstName] = useState(profile.first_name);
  const [lastName, setLastName] = useState(profile.last_name);
  const [phone, setPhone] = useState(profile.phone);
  const [relation, setRelation] = useState(profile.relation);
  const [birthDate, setBirthDate] = useState(() =>
    profile.birth_date ? parseDateOnly(profile.birth_date) : null
  );
  const [saving, setSaving] = useState(false);
  const [today] = useState(() => new Date());

  const next = {
    first_name: firstName.trim(),
    last_name: lastName.trim(),
    phone: phone.trim(),
    relation: relation.trim(),
    birth_date: birthDate ? formatDateOnly(birthDate) : null,
  };
  const valid = [next.first_name, next.last_name, next.phone, next.relation].every(
    (value) => value.length > 0
  );
  const changed =
    next.first_name !== profile.first_name ||
    next.last_name !== profile.last_name ||
    next.phone !== profile.phone ||
    next.relation !== profile.relation ||
    next.birth_date !== (profile.birth_date ?? null);

  async function save() {
    setSaving(true);
    const { error } = await supabase.from('profiles').update(next).eq('id', profile.id);

    if (error) {
      Alert.alert('Kaydedilemedi', error.message);
    } else {
      await refreshProfile();
    }
    setSaving(false);
  }

  return (
    <FormScreen>
      <View style={styles.header}>
        <Avatar profile={profile} size={88} />
        <ThemedText type="subtitle" style={styles.center}>
          {profile.first_name} {profile.last_name}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary" style={styles.center}>
          {email}
        </ThemedText>
      </View>

      <TextField label="Ad" value={firstName} onChangeText={setFirstName} autoCapitalize="words" />
      <TextField
        label="Soyad"
        value={lastName}
        onChangeText={setLastName}
        autoCapitalize="words"
      />
      <TextField label="Telefon" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
      <TextField label="Ailedeki yerin" value={relation} onChangeText={setRelation} />

      {birthDate ? (
        <View style={styles.birthDate}>
          <DateTimeField
            label="Doğum günü"
            mode="date"
            value={birthDate}
            onChange={setBirthDate}
            maximumDate={today}
          />
          <Button title="Doğum gününü kaldır" variant="secondary" onPress={() => setBirthDate(null)} />
        </View>
      ) : (
        <Button
          title="Doğum günü ekle"
          variant="secondary"
          onPress={() => setBirthDate(DEFAULT_BIRTH_DATE)}
        />
      )}

      <View style={styles.actions}>
        <Button
          title="Değişiklikleri Kaydet"
          onPress={save}
          loading={saving}
          disabled={!valid || !changed}
        />
        <Button
          title="Çıkış Yap"
          variant="danger"
          onPress={() => supabase.auth.signOut()}
          disabled={saving}
        />
      </View>
    </FormScreen>
  );
}

const styles = StyleSheet.create({
  header: {
    alignItems: 'center',
    gap: Spacing.one,
    marginBottom: Spacing.three,
  },
  center: {
    textAlign: 'center',
  },
  birthDate: {
    gap: Spacing.two,
  },
  actions: {
    gap: Spacing.two,
    marginTop: Spacing.two,
    marginBottom: BottomTabInset,
  },
});
