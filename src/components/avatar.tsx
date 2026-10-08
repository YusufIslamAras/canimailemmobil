import { StyleSheet, Text, View } from 'react-native';

import type { Profile } from '@/lib/supabase';

// Beyaz yazıyla okunaklı kalan tonlar.
const PALETTE = [
  '#C2410C',
  '#B45309',
  '#4D7C0F',
  '#15803D',
  '#0F766E',
  '#0369A1',
  '#1D4ED8',
  '#6D28D9',
  '#A21CAF',
  '#BE123C',
];

/** Aynı kişi her ekranda aynı rengi alsın diye renk kimlikten türetilir. */
function colorFor(id: string) {
  let hash = 0;
  for (let index = 0; index < id.length; index++) {
    hash = (hash * 31 + id.charCodeAt(index)) >>> 0;
  }
  return PALETTE[hash % PALETTE.length];
}

type AvatarProps = {
  profile: Pick<Profile, 'id' | 'first_name' | 'last_name'>;
  size?: number;
};

export function Avatar({ profile, size = 48 }: AvatarProps) {
  const initials = (profile.first_name.charAt(0) + profile.last_name.charAt(0)).toLocaleUpperCase(
    'tr'
  );

  return (
    <View
      style={[
        styles.circle,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: colorFor(profile.id),
        },
      ]}>
      <Text style={[styles.initials, { fontSize: size * 0.38 }]}>{initials}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  circle: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: {
    color: '#ffffff',
    fontWeight: 600,
  },
});
