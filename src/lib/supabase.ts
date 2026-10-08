import 'expo-sqlite/localStorage/install';

import { createClient } from '@supabase/supabase-js';
import { AppState } from 'react-native';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabasePublishableKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabasePublishableKey) {
  throw new Error(
    'Supabase ayarları eksik: .env.local dosyasına EXPO_PUBLIC_SUPABASE_URL ve EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ekleyip dev sunucusunu yeniden başlatın.'
  );
}

export type Profile = {
  id: string;
  first_name: string;
  last_name: string;
  phone: string;
  relation: string;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
};

export type RsvpStatus = 'going' | 'not_going';

export type FamilyEvent = {
  id: string;
  created_by: string;
  title: string;
  description: string | null;
  location: string | null;
  starts_at: string;
  created_at: string;
};

type ProfileName = Pick<Profile, 'first_name' | 'last_name'>;

/** Etkinlik listesinde kullanılan, yanıtları ve oluşturanı içeren biçim. */
export type FamilyEventWithRsvps = FamilyEvent & {
  creator: ProfileName | null;
  rsvps: { user_id: string; status: RsvpStatus; profiles: ProfileName | null }[];
};

export const supabase = createClient(supabaseUrl, supabasePublishableKey, {
  auth: {
    storage: localStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

AppState.addEventListener('change', (state) => {
  if (state === 'active') {
    supabase.auth.startAutoRefresh();
  } else {
    supabase.auth.stopAutoRefresh();
  }
});
