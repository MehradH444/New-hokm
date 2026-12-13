const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

export function toPersianDigits(input: string | number): string {
  return String(input).replace(/\d/g, (d) => PERSIAN_DIGITS[Number(d)]);
}

export function formatNumberFa(value: number): string {
  const formatted = new Intl.NumberFormat('en-US').format(Math.floor(value));
  return toPersianDigits(formatted);
}

export function formatCountdownFa(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(clamped / 3600);
  const minutes = Math.floor((clamped % 3600) / 60);
  const seconds = clamped % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (hours > 0) {
    return toPersianDigits(`${pad(hours)}:${pad(minutes)}:${pad(seconds)}`);
  }
  return toPersianDigits(`${pad(minutes)}:${pad(seconds)}`);
}
