/** Menyisakan digit dan menyisipkan ":" otomatis; angka pertama di atas 2 diberi awalan 0 ("9" → "09"). */
export function formatTimeTyping(raw: string) {
  const typed = raw.replace(/\D/g, '');
  const digits = (typed.startsWith('0') || typed < '3' ? typed : `0${typed}`).slice(0, 4);
  return digits.length > 2 ? `${digits.slice(0, 2)}:${digits.slice(2)}` : digits;
}

/** Melengkapi ketikan menjadi HH:mm ("9" → "09:00", "930" → "09:30"); ketikan lain dibiarkan. */
export function completeTime(raw: string) {
  const digits = raw.replace(/\D/g, '').slice(0, 4);
  if (!digits) return '';
  if (digits.length === 1) return `0${digits}:00`;
  if (digits.length === 2) return `${digits}:00`;
  if (digits.length === 3) return `0${digits[0]}:${digits.slice(1)}`;
  return `${digits.slice(0, 2)}:${digits.slice(2)}`;
}

export const VALID_TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
