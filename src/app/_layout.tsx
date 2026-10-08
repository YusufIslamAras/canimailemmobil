import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { StyleSheet, useColorScheme } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Button } from '@/components/ui/button';
import { Spacing } from '@/constants/theme';
import { SessionProvider, useSession } from '@/hooks/use-session';
import { supabase } from '@/lib/supabase';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const colorScheme = useColorScheme();

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <SessionProvider>
        <RootNavigator />
      </SessionProvider>
    </ThemeProvider>
  );
}

function RootNavigator() {
  const { session, profile, profileError, loading, refreshProfile } = useSession();

  useEffect(() => {
    if (!loading) SplashScreen.hideAsync();
  }, [loading]);

  if (loading) return null;

  // Profil okunamadıysa (ör. internet yok) kullanıcıyı yanlışlıkla profil formuna atmıyoruz.
  if (profileError) {
    return (
      <ThemedView style={styles.errorContainer}>
        <ThemedText style={styles.center}>Aile bilgilerine ulaşılamadı.</ThemedText>
        <ThemedText type="small" themeColor="textSecondary" style={styles.center}>
          {profileError}
        </ThemedText>
        <Button title="Tekrar Dene" onPress={refreshProfile} />
        <Button title="Çıkış Yap" variant="danger" onPress={() => supabase.auth.signOut()} />
      </ThemedView>
    );
  }

  const signedIn = session !== null;
  const isMember = signedIn && profile !== null;

  return (
    <Stack>
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="sign-in" options={{ headerShown: false }} />
      </Stack.Protected>

      <Stack.Protected guard={signedIn && !isMember}>
        <Stack.Screen name="complete-profile" options={{ headerShown: false }} />
      </Stack.Protected>

      <Stack.Protected guard={isMember}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen
          name="new-event"
          options={{ presentation: 'modal', title: 'Yeni Etkinlik' }}
        />
        <Stack.Screen
          name="event/[id]"
          options={{ title: 'Etkinlik', headerBackTitle: 'Geri' }}
        />
        <Stack.Screen
          name="member/[id]"
          options={{ title: 'Aile Üyesi', headerBackTitle: 'Geri' }}
        />
      </Stack.Protected>
    </Stack>
  );
}

const styles = StyleSheet.create({
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    padding: Spacing.four,
    gap: Spacing.three,
  },
  center: {
    textAlign: 'center',
  },
});
