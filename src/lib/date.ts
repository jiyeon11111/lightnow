const pad = (n: number) => String(n).padStart(2, '0');

export function toYmd(d: Date) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function todayYmd() {
  return toYmd(new Date());
}

export function isValidYmd(s: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.getFullYear() === y && dt.getMonth() === m - 1 && dt.getDate() === d;
}

export function diffDays(s: string) {
  const [y, m, d] = s.split('-').map(Number);
  const t = new Date();
  const target = Date.UTC(y, m - 1, d);
  const today = Date.UTC(t.getFullYear(), t.getMonth(), t.getDate());
  return Math.round((target - today) / 86400000);
}

export function ddayLabel(s: string) {
  const n = diffDays(s);
  if (n > 0) return `D-${n}`;
  if (n === 0) return 'D-day';
  return `D+${-n}`;
}

export function isUrgent(s: string) {
  const n = diffDays(s);
  return n >= 0 && n <= 7;
}

export function formatKo(s: string) {
  const [y, m, d] = s.split('-').map(Number);
  const w = '일월화수목금토'[new Date(y, m - 1, d).getDay()];
  return `${y}.${pad(m)}.${pad(d)}(${w})`;
}

export const DATE_ERROR = "날짜를 YYYY-MM-DD 형식으로 입력하거나 '미정'을 선택해 주세요";
