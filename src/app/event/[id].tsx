import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

import { Avatar } from '@/components/avatar';
import { RsvpButtons } from '@/components/rsvp-buttons';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Button } from '@/components/ui/button';
import { FormScreen } from '@/components/ui/form-screen';
import { TextField } from '@/components/ui/text-field';
import { Spacing } from '@/constants/theme';
import { useSession } from '@/hooks/use-session';
import {
  attendeeNames,
  EVENT_DETAIL_SELECT,
  formatEventDate,
  headcount,
  RSVP_COLORS,
  setRsvp,
} from '@/lib/events';
import { relativeTime } from '@/lib/format';
import {
  supabase,
  type EventComment,
  type EventItem,
  type FamilyEventDetail,
  type RsvpStatus,
} from '@/lib/supabase';

const MAX_GUESTS = 20;
const LINK = '#208AEF';
const DANGER = '#D32F2F';

const byCreatedAt = (a: { created_at: string }, b: { created_at: string }) =>
  a.created_at.localeCompare(b.created_at);

export default function EventScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session } = useSession();
  const [result, setResult] = useState<{
    event: FamilyEventDetail | null;
    error: string | null;
  } | null>(null);
  const [newItem, setNewItem] = useState('');
  const [newComment, setNewComment] = useState('');
  const [busy, setBusy] = useState(false);

  const userId = session?.user.id;

  const load = useCallback(async () => {
    const { data, error } = await supabase
      .from('events')
      .select(EVENT_DETAIL_SELECT)
      .eq('id', id)
      .maybeSingle<FamilyEventDetail>();

    setResult({ event: data, error: error?.message ?? null });
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  useEffect(() => {
    const changes = { event: '*', schema: 'public' } as const;
    const channel = supabase
      .channel(`event-${id}`)
      .on('postgres_changes', { ...changes, table: 'events', filter: `id=eq.${id}` }, load)
      .on('postgres_changes', { ...changes, table: 'rsvps' }, load)
      .on('postgres_changes', { ...changes, table: 'event_items' }, load)
      .on('postgres_changes', { ...changes, table: 'event_comments' }, load)
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [id, load]);

  const event = result?.event;

  if (!event || !userId) {
    return (
      <ThemedView style={styles.centered}>
        <ThemedText themeColor="textSecondary">
          {result === null ? 'Yükleniyor…' : (result.error ?? 'Bu etkinlik bulunamadı.')}
        </ThemedText>
      </ThemedView>
    );
  }

  /** Bir yazma işlemini çalıştırır, hata varsa gösterir ve sayfayı yeniler. */
  async function run(
    failureTitle: string,
    action: () => PromiseLike<{ error: { message: string } | null }>
  ) {
    setBusy(true);
    const { error } = await action();
    if (error) Alert.alert(failureTitle, error.message);
    await load();
    setBusy(false);
    return !error;
  }

  const mine = event.rsvps.find((rsvp) => rsvp.user_id === userId);
  const myStatus = mine?.status ?? null;
  const myGuests = mine?.guests ?? 0;
  const isOwner = event.created_by === userId;
  const eventId = event.id;

  const respond = (status: RsvpStatus | null, guests?: number) =>
    run('Yanıt kaydedilemedi', () => setRsvp(eventId, userId, status, guests));

  async function addItem() {
    const added = await run('Madde eklenemedi', () =>
      supabase.from('event_items').insert({ event_id: eventId, name: newItem.trim() })
    );
    if (added) setNewItem('');
  }

  const claimItem = (item: EventItem, claim: boolean) =>
    run('Güncellenemedi', () =>
      supabase
        .from('event_items')
        .update({ claimed_by: claim ? userId : null })
        .eq('id', item.id)
    );

  const deleteItem = (item: EventItem) =>
    run('Silinemedi', () => supabase.from('event_items').delete().eq('id', item.id));

  async function addComment() {
    const added = await run('Yorum gönderilemedi', () =>
      supabase.from('event_comments').insert({ event_id: eventId, body: newComment.trim() })
    );
    if (added) setNewComment('');
  }

  const deleteComment = (comment: EventComment) =>
    run('Silinemedi', () => supabase.from('event_comments').delete().eq('id', comment.id));

  function confirmDeleteEvent() {
    Alert.alert('Etkinlik silinsin mi?', 'Yanıtlar, liste ve yorumlar da silinecek.', [
      { text: 'Vazgeç', style: 'cancel' },
      {
        text: 'Sil',
        style: 'destructive',
        onPress: async () => {
          const { error } = await supabase.from('events').delete().eq('id', eventId);
          if (error) Alert.alert('Silinemedi', error.message);
          else router.back();
        },
      },
    ]);
  }

  const items = [...event.event_items].sort(byCreatedAt);
  const comments = [...event.event_comments].sort(byCreatedAt);

  return (
    <FormScreen edges={['bottom']} centered={false}>
      <View style={styles.section}>
        <ThemedText type="subtitle">{event.title}</ThemedText>
        <ThemedText type="smallBold">{formatEventDate(event.starts_at)}</ThemedText>
        {event.location && <ThemedText type="small">📍 {event.location}</ThemedText>}
        {event.description && <ThemedText>{event.description}</ThemedText>}
        {event.creator && (
          <ThemedText type="small" themeColor="textSecondary">
            Düzenleyen: {event.creator.first_name} {event.creator.last_name}
          </ThemedText>
        )}
        {isOwner && (
          <View style={styles.ownerActions}>
            <TextLink
              title="Düzenle"
              color={LINK}
              onPress={() => router.push({ pathname: '/new-event', params: { id: eventId } })}
            />
            <TextLink title="Etkinliği Sil" color={DANGER} onPress={confirmDeleteEvent} />
          </View>
        )}
      </View>

      <ThemedView type="backgroundElement" style={styles.card}>
        <ThemedText type="smallBold">Katılım</ThemedText>
        <RsvpButtons value={myStatus} onChange={(status) => respond(status)} />

        {(myStatus === 'going' || myStatus === 'maybe') && (
          <View style={styles.guests}>
            <ThemedText type="small" style={styles.flex}>
              Yanımda getireceğim kişi sayısı
            </ThemedText>
            <StepButton
              title="−"
              disabled={busy || myGuests === 0}
              onPress={() => respond(myStatus, myGuests - 1)}
            />
            <ThemedText style={styles.guestCount}>{myGuests}</ThemedText>
            <StepButton
              title="+"
              disabled={busy || myGuests >= MAX_GUESTS}
              onPress={() => respond(myStatus, myGuests + 1)}
            />
          </View>
        )}

        <AttendeeList
          title={`Geliyor · toplam ${headcount(event.rsvps)} kişi`}
          color={RSVP_COLORS.going}
          names={attendeeNames(event.rsvps, 'going')}
        />
        <AttendeeList
          title={`Belki · ${headcount(event.rsvps, 'maybe')} kişi`}
          color={RSVP_COLORS.maybe}
          names={attendeeNames(event.rsvps, 'maybe')}
        />
        <AttendeeList
          title="Gelemiyor"
          color={RSVP_COLORS.not_going}
          names={attendeeNames(event.rsvps, 'not_going')}
        />
      </ThemedView>

      <ThemedView type="backgroundElement" style={styles.card}>
        <ThemedText type="smallBold">🧺 Kim ne getiriyor</ThemedText>
        {items.length === 0 && (
          <ThemedText type="small" themeColor="textSecondary">
            Liste boş. Gereken şeyleri ekle, isteyen üstlensin.
          </ThemedText>
        )}
        {items.map((item) => (
          <View key={item.id} style={styles.itemRow}>
            <View style={styles.flex}>
              <ThemedText>{item.name}</ThemedText>
              <ThemedText type="small" themeColor="textSecondary">
                {item.claimed_by === userId
                  ? 'Sen getiriyorsun'
                  : item.claimer
                    ? `${item.claimer.first_name} ${item.claimer.last_name} getiriyor`
                    : 'Henüz üstlenen yok'}
              </ThemedText>
            </View>
            {item.claimed_by === null && (
              <TextLink title="Ben getiririm" color={LINK} onPress={() => claimItem(item, true)} />
            )}
            {item.claimed_by === userId && (
              <TextLink title="Vazgeç" color={LINK} onPress={() => claimItem(item, false)} />
            )}
            {(item.created_by === userId || isOwner) && (
              <TextLink title="Sil" color={DANGER} onPress={() => deleteItem(item)} />
            )}
          </View>
        ))}
        <TextField
          label="Listeye ekle"
          value={newItem}
          onChangeText={setNewItem}
          placeholder="Örn. Kömür, 2 kg köfte, içecek"
          maxLength={80}
          returnKeyType="done"
          style={styles.inset}
        />
        <Button
          title="Ekle"
          variant="secondary"
          onPress={addItem}
          disabled={busy || newItem.trim().length === 0}
        />
      </ThemedView>

      <ThemedView type="backgroundElement" style={styles.card}>
        <ThemedText type="smallBold">💬 Yorumlar ({comments.length})</ThemedText>
        {comments.map((comment) => (
          <View key={comment.id} style={styles.comment}>
            {comment.author && <Avatar profile={comment.author} size={32} />}
            <View style={styles.flex}>
              <ThemedText type="small">
                <ThemedText type="smallBold">
                  {comment.author
                    ? `${comment.author.first_name} ${comment.author.last_name}`
                    : 'Aile üyesi'}
                </ThemedText>
                <ThemedText type="small" themeColor="textSecondary">
                  {'  '}
                  {relativeTime(comment.created_at)}
                </ThemedText>
              </ThemedText>
              <ThemedText>{comment.body}</ThemedText>
            </View>
            {comment.created_by === userId && (
              <TextLink title="Sil" color={DANGER} onPress={() => deleteComment(comment)} />
            )}
          </View>
        ))}
        <TextField
          label="Yorum yaz"
          value={newComment}
          onChangeText={setNewComment}
          placeholder="Örn. Biz biraz geç kalabiliriz"
          maxLength={500}
          multiline
          style={styles.inset}
        />
        <Button
          title="Gönder"
          variant="secondary"
          onPress={addComment}
          disabled={busy || newComment.trim().length === 0}
        />
      </ThemedView>
    </FormScreen>
  );
}

function AttendeeList({ title, color, names }: { title: string; color: string; names: string[] }) {
  if (names.length === 0) return null;

  return (
    <View>
      <ThemedText type="smallBold" style={{ color }}>
        {title}
      </ThemedText>
      <ThemedText type="small">{names.join(', ')}</ThemedText>
    </View>
  );
}

function TextLink({
  title,
  color,
  onPress,
}: {
  title: string;
  color: string;
  onPress: () => void;
}) {
  return (
    <Pressable accessibilityRole="button" hitSlop={Spacing.two} onPress={onPress}>
      <ThemedText type="small" style={{ color }}>
        {title}
      </ThemedText>
    </Pressable>
  );
}

function StepButton({
  title,
  disabled,
  onPress,
}: {
  title: string;
  disabled: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title === '+' ? 'Bir kişi ekle' : 'Bir kişi çıkar'}
      disabled={disabled}
      onPress={onPress}
      style={disabled && styles.dimmed}>
      <ThemedView style={styles.stepButton}>
        <ThemedText style={styles.stepText}>{title}</ThemedText>
      </ThemedView>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.four,
  },
  flex: {
    flex: 1,
  },
  section: {
    gap: Spacing.one,
  },
  ownerActions: {
    flexDirection: 'row',
    gap: Spacing.four,
    marginTop: Spacing.two,
  },
  card: {
    padding: Spacing.three,
    borderRadius: Spacing.three,
    gap: Spacing.three,
  },
  guests: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  guestCount: {
    minWidth: 28,
    textAlign: 'center',
    fontWeight: 600,
  },
  stepButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepText: {
    fontSize: 22,
    lineHeight: 26,
  },
  dimmed: {
    opacity: 0.4,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  comment: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.two,
  },
  // Kartın içindeki alanlar kart zeminiyle karışmasın diye.
  inset: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#8E8E93',
  },
});
