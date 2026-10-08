import { supabase, type Rsvp, type RsvpStatus } from '@/lib/supabase';

const CREATOR = 'creator:profiles!events_created_by_fkey(first_name, last_name)';
const RSVPS = 'rsvps(user_id, status, guests, profiles(first_name, last_name))';

export const EVENT_LIST_SELECT = `*, ${CREATOR}, ${RSVPS}, event_comments(count), event_items(count)`;

export const EVENT_DETAIL_SELECT = `*, ${CREATOR}, ${RSVPS}, event_items(*, claimer:profiles!event_items_claimed_by_fkey(first_name, last_name)), event_comments(*, author:profiles!event_comments_created_by_fkey(id, first_name, last_name))`;

export const RSVP_COLORS: Record<RsvpStatus, string> = {
  going: '#2E7D32',
  maybe: '#B45309',
  not_going: '#D32F2F',
};

export function formatEventDate(startsAt: string) {
  return new Date(startsAt).toLocaleString('tr-TR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/** Belirli bir yanıtı verenlerin adları; misafir getirenler "(+2)" ile işaretlenir. */
export function attendeeNames(rsvps: Rsvp[], status: RsvpStatus) {
  return rsvps
    .filter((rsvp) => rsvp.status === status && rsvp.profiles)
    .map((rsvp) => {
      const name = `${rsvp.profiles!.first_name} ${rsvp.profiles!.last_name}`;
      return rsvp.guests > 0 ? `${name} (+${rsvp.guests})` : name;
    })
    .sort((a, b) => a.localeCompare(b, 'tr'));
}

/** Gelenler ve yanlarında getirdikleriyle birlikte toplam kişi sayısı. */
export function headcount(rsvps: Rsvp[], status: RsvpStatus = 'going') {
  return rsvps
    .filter((rsvp) => rsvp.status === status)
    .reduce((total, rsvp) => total + 1 + rsvp.guests, 0);
}

/** `status` boşsa yanıt geri alınır. `guests` verilmezse kayıtlı misafir sayısı korunur. */
export async function setRsvp(
  eventId: string,
  userId: string,
  status: RsvpStatus | null,
  guests?: number
) {
  if (!status) {
    return supabase.from('rsvps').delete().eq('event_id', eventId).eq('user_id', userId);
  }

  const row: { event_id: string; user_id: string; status: RsvpStatus; guests?: number } = {
    event_id: eventId,
    user_id: userId,
    status,
  };
  const resolvedGuests = status === 'not_going' ? 0 : guests;
  if (resolvedGuests !== undefined) row.guests = resolvedGuests;

  return supabase.from('rsvps').upsert(row, { onConflict: 'event_id,user_id' });
}
