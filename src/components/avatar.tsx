import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import type { Profile } from '@/lib/supabase';

type AvatarProps = {
  profile: Pick<Profile, 'first_name' | 'last_name' | 'avatar_url'>;
  size?: number;
};

export function Avatar({ profile, size = 48 }: AvatarProps) {
  const theme = useTheme();
  const shape = { width: size, height: size, borderRadius: size / 2 };

  if (profile.avatar_url) {
    return <Image source={{ uri: profile.avatar_url }} style={shape} contentFit="cover" />;
  }

  const initials = (profile.first_name.charAt(0) + profile.last_name.charAt(0)).toLocaleUpperCase(
    'tr'
  );

  return (
    <View style={[styles.fallback, shape, { backgroundColor: theme.backgroundSelected }]}>
      <ThemedText style={{ fontSize: size * 0.38, lineHeight: size * 0.5, fontWeight: 600 }}>
        {initials}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  fallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
