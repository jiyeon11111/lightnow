import { diffDays, isValidYmd } from './date';

export type AutofillResult = {
  title?: string;
  host?: string;
  category?: string;
  deadline?: string;
};

const SITE_SUFFIX = /\s*[|\-–:]\s*(링커리어|LINKareer|슥삭|SSGSAG|위비티|WEVITY|캠퍼스픽|씽굿|thinkcontest|올콘|요즘것들|대티즌).*$/i;

function decode(s: string) {
  return s
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .trim();
}

function meta(html: string, key: string) {
  const a = new RegExp(`<meta[^>]+(?:property|name)=["']${key}["'][^>]*content=["']([^"']+)["']`, 'i').exec(html);
  if (a) return decode(a[1]);
  const b = new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]*(?:property|name)=["']${key}["']`, 'i').exec(html);
  return b ? decode(b[1]) : undefined;
}

function plainText(html: string) {
  return decode(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<[^>]+>/g, ' '),
  ).replace(/[ \t]+/g, ' ');
}

const pad = (n: number) => String(n).padStart(2, '0');

function datesIn(text: string) {
  const out: string[] = [];
  const thisYear = new Date().getFullYear();
  const full = /(20\d{2})\s*[.\-/년]\s*(\d{1,2})\s*[.\-/월]\s*(\d{1,2})/g;
  let m: RegExpExecArray | null;
  while ((m = full.exec(text))) {
    const ymd = `${m[1]}-${pad(Number(m[2]))}-${pad(Number(m[3]))}`;
    if (isValidYmd(ymd)) out.push(ymd);
  }
  if (out.length === 0) {
    const short = /(\d{1,2})\s*[.\/월]\s*(\d{1,2})\s*일?/g;
    while ((m = short.exec(text))) {
      const ymd = `${thisYear}-${pad(Number(m[1]))}-${pad(Number(m[2]))}`;
      if (isValidYmd(ymd)) out.push(ymd);
    }
  }
  return out;
}

const DEADLINE_KEYS = [
  /접\s*수\s*기\s*간/,
  /모\s*집\s*기\s*간/,
  /신\s*청\s*기\s*간/,
  /지\s*원\s*기\s*간/,
  /접\s*수\s*마\s*감/,
  /모\s*집\s*마\s*감/,
  /마\s*감\s*일/,
  /마\s*감/,
];

function findDeadline(text: string) {
  for (const key of DEADLINE_KEYS) {
    const m = key.exec(text);
    if (!m) continue;
    const dates = datesIn(text.slice(m.index, m.index + 60));
    if (dates.length === 0) continue;
    return dates.length >= 2 ? dates[1] : dates[0];
  }
  return undefined;
}

function findHost(text: string, title?: string) {
  const bracket = title ? /^\s*\[([^\]]{2,30})\]/.exec(title) : null;
  if (bracket) return bracket[1].trim();
  const m = /주\s*최\s*(?:사|기관)?\s*[:：]\s*([^\n|·,]{2,30})/.exec(text);
  if (!m) return undefined;
  const host = m[1].replace(/주\s*관.*$/, '').trim();
  return host.length >= 2 ? host : undefined;
}

function categoryFromUrl(url: string) {
  if (/linkareer\.com\/(activity|club)/.test(url)) return '대외활동';
  if (/linkareer\.com\/contest/.test(url)) return '공모전';
  if (/linkareer\.com\/intern/.test(url)) return '인턴';
  if (/linkareer\.com\/recruit/.test(url)) return '채용';
  return undefined;
}

function guessCategory(title: string) {
  if (/서포터즈|앰배서더|기자단|홍보단/.test(title)) return '서포터즈';
  if (/공모전|경진대회|챌린지|해커톤/.test(title)) return '공모전';
  if (/인턴/.test(title)) return '인턴';
  if (/채용|신입|공채|경력/.test(title)) return '채용';
  if (/장학/.test(title)) return '장학금';
  if (/교환학생|교내|학생처|비교과/.test(title)) return '교내 프로그램';
  if (/대외활동|봉사|멘토링|동아리/.test(title)) return '대외활동';
  return undefined;
}

export async function autofillFromLink(url: string): Promise<AutofillResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
        Accept: 'text/html',
      },
    });
    if (!res.ok) return {};
    const html = await res.text();
    const rawTitle = meta(html, 'og:title') ?? /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1];
    const title = rawTitle ? decode(rawTitle).split(/\s+\|\s+/)[0].replace(SITE_SUFFIX, '').trim() : undefined;
    const text = plainText(html);
    return {
      title: title || undefined,
      host: findHost(text, title),
      category: categoryFromUrl(url) ?? (title ? guessCategory(title) : undefined),
      deadline: findDeadline(text),
    };
  } catch {
    return {};
  } finally {
    clearTimeout(timer);
  }
}
