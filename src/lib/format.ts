const DAY_MS = 24 * 60 * 60 * 1000;

/** Veritabanındaki `YYYY-AA-GG` değerini yerel saatle bir güne çevirir. */
export function parseDateOnly(value: string) {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function formatDateOnly(date: Date) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function formatDayMonth(date: Date) {
  return date.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' });
}

/** Bir sonraki doğum gününü, kaç gün kaldığını ve kaç yaşına girileceğini verir. */
export function upcomingBirthday(birthDate: string, now = new Date()) {
  const born = parseDateOnly(birthDate);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  let next = new Date(today.getFullYear(), born.getMonth(), born.getDate());
  if (next < today) next = new Date(today.getFullYear() + 1, born.getMonth(), born.getDate());

  return {
    date: next,
    daysUntil: Math.round((next.getTime() - today.getTime()) / DAY_MS),
    age: next.getFullYear() - born.getFullYear(),
  };
}

export function daysUntilLabel(days: number) {
  if (days === 0) return 'Bugün';
  if (days === 1) return 'Yarın';
  return `${days} gün sonra`;
}

export function relativeTime(iso: string, now = new Date()) {
  const date = new Date(iso);
  const minutes = Math.floor((now.getTime() - date.getTime()) / 60000);

  if (minutes < 1) return 'az önce';
  if (minutes < 60) return `${minutes} dk önce`;
  if (minutes < 24 * 60) return `${Math.floor(minutes / 60)} sa önce`;
  if (minutes < 7 * 24 * 60) return `${Math.floor(minutes / (24 * 60))} gün önce`;
  return date.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
}

function digits(phone: string) {
  return phone.replace(/\D/g, '');
}

export function telUrl(phone: string) {
  return `tel:${phone.replace(/[^\d+]/g, '')}`;
}

export function smsUrl(phone: string) {
  return `sms:${phone.replace(/[^\d+]/g, '')}`;
}

/** WhatsApp ülke kodlu numara ister; Türkiye'deki yaygın yazımları 90'lı biçime çevirir. */
export function whatsappUrl(phone: string) {
  let number = digits(phone);
  if (number.length === 11 && number.startsWith('0')) number = `90${number.slice(1)}`;
  else if (number.length === 10 && number.startsWith('5')) number = `90${number}`;
  else if (number.startsWith('00')) number = number.slice(2);

  return `https://wa.me/${number}`;
}
