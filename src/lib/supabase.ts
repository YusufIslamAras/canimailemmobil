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
  /** `YYYY-AA-GG` biçiminde; girilmemişse `null`. */
  birth_date: string | null;
  created_at: string;
  updated_at: string;
};

export type Announcement = {
  id: string;
  created_by: string;
  body: string;
  created_at: string;
  author: Pick<Profile, 'id' | 'first_name' | 'last_name'> | null;
};

export type RsvpStatus = 'going' | 'maybe' | 'not_going';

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

export type Rsvp = {
  user_id: string;
  status: RsvpStatus;
  /** Yanıt verenin yanında getirdiği kişi sayısı. */
  guests: number;
  profiles: ProfileName | null;
};

/** Etkinlik listesinde kullanılan, yanıtları ve oluşturanı içeren biçim. */
export type FamilyEventWithRsvps = FamilyEvent & {
  creator: ProfileName | null;
  rsvps: Rsvp[];
  event_comments: { count: number }[];
  event_items: { count: number }[];
};

export type EventItem = {
  id: string;
  event_id: string;
  name: string;
  created_by: string;
  claimed_by: string | null;
  claimer: ProfileName | null;
  created_at: string;
};

export type EventComment = {
  id: string;
  event_id: string;
  created_by: string;
  body: string;
  created_at: string;
  author: Pick<Profile, 'id' | 'first_name' | 'last_name'> | null;
};

/** Etkinlik sayfasında kullanılan, liste ve yorumları da içeren biçim. */
export type FamilyEventDetail = FamilyEvent & {
  creator: ProfileName | null;
  rsvps: Rsvp[];
  event_items: EventItem[];
  event_comments: EventComment[];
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
