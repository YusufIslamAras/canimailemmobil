import { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { FormScreen } from '@/components/ui/form-screen';
import { TextField } from '@/components/ui/text-field';
import { Spacing } from '@/constants/theme';
import { useSession } from '@/hooks/use-session';
import { supabase } from '@/lib/supabase';

export default function CompleteProfileScreen() {
  const { session, refreshProfile } = useSession();
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [relation, setRelation] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [saving, setSaving] = useState(false);

  const canSubmit = [firstName, lastName, phone, relation, inviteCode].every(
    (value) => value.trim().length > 0
  );

  async function save() {
    setSaving(true);
    const { error } = await supabase.rpc('join_family', {
      p_invite_code: inviteCode,
      p_first_name: firstName,
      p_last_name: lastName,
      p_phone: phone,
      p_relation: relation,
    });

    if (error) {
      setSaving(false);
      Alert.alert(
        'Kaydedilemedi',
        error.message.includes('invalid_invite_code')
          ? 'Davet kodu hatalı. Kodu aileden birinden isteyebilirsiniz.'
          : error.message
      );
      return;
    }

    // Profil gelince kök layout bu ekranı kapatıp ana sayfaya geçer.
    await refreshProfile();
    setSaving(false);
  }

  return (
    <FormScreen>
      <View style={styles.header}>
        <ThemedText type="subtitle" style={styles.center}>
          Profilini Tamamla
        </ThemedText>
        <ThemedText themeColor="textSecondary" style={styles.center}>
          Ailen seni rehberde bu bilgilerle görecek.
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary" style={styles.center}>
          {session?.user.email}
        </ThemedText>
      </View>

      <TextField
        label="Ad"
        value={firstName}
        onChangeText={setFirstName}
        autoComplete="given-name"
        textContentType="givenName"
        autoCapitalize="words"
      />
      <TextField
        label="Soyad"
        value={lastName}
        onChangeText={setLastName}
        autoComplete="family-name"
        textContentType="familyName"
        autoCapitalize="words"
      />
      <TextField
        label="Telefon"
        value={phone}
        onChangeText={setPhone}
        placeholder="05xx xxx xx xx"
        autoComplete="tel"
        textContentType="telephoneNumber"
        keyboardType="phone-pad"
      />
      <TextField
        label="Ailedeki yerin"
        value={relation}
        onChangeText={setRelation}
        placeholder="Örn. Ayşe'nin oğlu, Aras ailesi"
        autoCapitalize="sentences"
      />
      <TextField
        label="Aile davet kodu"
        value={inviteCode}
        onChangeText={setInviteCode}
        autoCapitalize="none"
        autoCorrect={false}
      />

      <View style={styles.actions}>
        <Button title="Kaydet ve Devam Et" onPress={save} loading={saving} disabled={!canSubmit} />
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
    gap: Spacing.one,
    marginBottom: Spacing.three,
  },
  center: {
    textAlign: 'center',
  },
  actions: {
    gap: Spacing.two,
    marginTop: Spacing.two,
  },
});
