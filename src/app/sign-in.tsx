import { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Button } from '@/components/ui/button';
import { FormScreen } from '@/components/ui/form-screen';
import { TextField } from '@/components/ui/text-field';
import { Spacing } from '@/constants/theme';
import { supabase } from '@/lib/supabase';

export default function SignInScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [pending, setPending] = useState<'sign-in' | 'sign-up' | null>(null);

  const credentials = { email: email.trim(), password };
  const canSubmit = credentials.email.length > 0 && password.length > 0;

  async function signIn() {
    setPending('sign-in');
    const { error } = await supabase.auth.signInWithPassword(credentials);
    setPending(null);

    if (error) Alert.alert('Giriş Başarısız', error.message);
  }

  async function signUp() {
    setPending('sign-up');
    const { data, error } = await supabase.auth.signUp(credentials);
    setPending(null);

    if (error) {
      Alert.alert('Kayıt Başarısız', error.message);
    } else if (!data.session) {
      Alert.alert('Başarılı', 'Lütfen e-posta adresinize gelen onay linkine tıklayın!');
    }
  }

  return (
    <FormScreen>
      <View style={styles.header}>
        <ThemedText type="subtitle" style={styles.center}>
          Canım Ailem
        </ThemedText>
        <ThemedText themeColor="textSecondary" style={styles.center}>
          Sülale Ağına Hoş Geldiniz
        </ThemedText>
      </View>

      <TextField
        label="E-posta"
        value={email}
        onChangeText={setEmail}
        placeholder="ornek@eposta.com"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        keyboardType="email-address"
        textContentType="emailAddress"
      />
      <TextField
        label="Şifre"
        value={password}
        onChangeText={setPassword}
        placeholder="Şifreniz"
        autoCapitalize="none"
        autoComplete="password"
        textContentType="password"
        secureTextEntry
      />

      <View style={styles.actions}>
        <Button
          title="Giriş Yap"
          onPress={signIn}
          loading={pending === 'sign-in'}
          disabled={!canSubmit || pending !== null}
        />
        <Button
          title="Aileye Katıl (Kayıt Ol)"
          variant="secondary"
          onPress={signUp}
          loading={pending === 'sign-up'}
          disabled={!canSubmit || pending !== null}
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
