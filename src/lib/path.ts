/**
 * 나의 길: 지금까지 켠 불(지원, 합격, 끝낸 마감, 회고)을 학기별로 묶는다.
 * 합격만 성과로 세지 않는다. 떨어진 지원도 '도전'으로 남는다.
 */
import { FIELD_SKILL, SKILLS, isSchool, type Posting } from './types';

export type Semester = { key: string; title: string; sub: string; order: number; year: number; term: string };

/** 3~8월 = 1학기(Spring), 9~12월 = 2학기(Fall), 1~2월 = 지난해 2학기의 겨울방학 */
export function semesterOf(time: number): Semester {
  const d = new Date(time);
  const y = d.getFullYear();
  const m = d.getMonth() + 1;
  if (m >= 3 && m <= 8) return { key: `${y}-1`, title: `Spring ${y}`, sub: `${y} 1학기`, order: y * 10 + 1, year: y, term: '1학기' };
  const yy = m <= 2 ? y - 1 : y;
  return { key: `${yy}-2`, title: `Fall ${yy}`, sub: `${yy} 2학기`, order: yy * 10 + 2, year: yy, term: '2학기' };
}

export type PathItem = { id: string; title: string; kind: 'passed' | 'tried' | 'waiting'; skills: string[]; memo: string };

export type PathSemester = Semester & {
  tried: number;
  passed: number;
  done: number;
  reflections: number;
  items: PathItem[];
  schoolDone: number;
};

export function buildPath(postings: Posting[]): PathSemester[] {
  const map = new Map<string, PathSemester>();
  const get = (time: number) => {
    const s = semesterOf(time);
    if (!map.has(s.key)) map.set(s.key, { ...s, tried: 0, passed: 0, done: 0, reflections: 0, items: [], schoolDone: 0 });
    return map.get(s.key)!;
  };

  for (const p of postings) {
    if (isSchool(p.category)) {
      if (p.done) {
        const sem = get(p.doneAt ?? p.createdAt);
        sem.done += 1;
        sem.schoolDone += 1;
      }
      continue;
    }
    if (p.status === 'interest') continue;
    const sem = get(p.passedAt ?? p.appliedAt ?? p.createdAt);
    sem.tried += 1;
    if (p.status === 'passed') {
      sem.passed += 1;
      if (p.memo.trim()) sem.reflections += 1;
    }
    sem.items.push({
      id: p.id,
      title: p.title,
      kind: p.status === 'passed' ? 'passed' : p.status === 'failed' ? 'tried' : 'waiting',
      skills: p.skills ?? [],
      memo: p.memo,
    });
  }

  const order = { passed: 0, waiting: 1, tried: 2 };
  return [...map.values()]
    .map((s) => ({ ...s, items: s.items.sort((a, b) => order[a.kind] - order[b.kind]) }))
    .sort((a, b) => b.order - a.order);
}

/** 지금까지 켠 불의 수 = 도전(합격 포함, 지원 1건당 1개) + 끝낸 학교 마감 + 회고. 화면의 점 개수와 같다 */
export function totalLights(path: PathSemester[]) {
  return path.reduce((n, s) => n + s.tried + s.schoolDone + s.reflections, 0);
}

/** 합격한 활동에 달린 역량 개수 */
export function skillCounts(postings: Posting[]) {
  const counts: Record<string, number> = Object.fromEntries(SKILLS.map((s) => [s, 0]));
  for (const p of postings) {
    if (p.status !== 'passed') continue;
    for (const s of p.skills ?? []) counts[s] = (counts[s] ?? 0) + 1;
  }
  return counts;
}

/** 관심 분야 중 아직 역량이 하나도 안 쌓인 분야 */
export function gapFields(fields: string[], counts: Record<string, number>) {
  return fields.filter((f) => FIELD_SKILL[f] && !counts[FIELD_SKILL[f]]);
}

/** 별 하나 = 켠 불 하나 (도전, 합격, 끝낸 마감, 회고). 별을 누르면 이 정보가 카드로 뜬다 */
export type StarInfo = {
  id: string;
  postingId: string;
  kind: 'passed' | 'tried' | 'done' | 'note';
  title: string;
  host: string;
  time: number;
  skills: string[];
  memo: string;
};
export type StarBand = Semester & { stars: StarInfo[]; summary: string; lights: number };

/** 학기별 별 목록 (최근 학기가 먼저) */
export function buildStars(postings: Posting[]): StarBand[] {
  const map = new Map<string, StarBand>();
  const add = (time: number, s: StarInfo) => {
    const sem = semesterOf(time);
    if (!map.has(sem.key)) map.set(sem.key, { ...sem, stars: [], summary: '', lights: 0 });
    map.get(sem.key)!.stars.push(s);
  };
  for (const p of postings) {
    const base = { postingId: p.id, title: p.title, host: p.host, skills: p.skills ?? [], memo: p.memo };
    if (isSchool(p.category)) {
      if (p.done) add(p.doneAt ?? p.createdAt, { ...base, id: `${p.id}-d`, kind: 'done', time: p.doneAt ?? p.createdAt });
      continue;
    }
    if (p.status === 'interest') continue;
    const time = p.passedAt ?? p.appliedAt ?? p.createdAt;
    add(time, { ...base, id: p.id, kind: p.status === 'passed' ? 'passed' : 'tried', time });
    if (p.status === 'passed' && p.memo.trim()) add(time, { ...base, id: `${p.id}-n`, kind: 'note', time: time + 1 });
  }
  const label = { tried: '도전', passed: '합격', done: '끝낸 마감', note: '회고' } as const;
  return [...map.values()]
    .map((b) => {
      const c = { tried: 0, passed: 0, done: 0, note: 0 };
      b.stars.forEach((s) => (c[s.kind] += 1));
      const summary = (['tried', 'passed', 'done', 'note'] as const)
        .filter((k) => (k === 'tried' ? c.tried + c.passed : c[k]))
        .map((k) => `${label[k]} ${k === 'tried' ? c.tried + c.passed : c[k]}`)
        .join(' · ');
      return { ...b, stars: b.stars.sort((x, y) => x.time - y.time), summary, lights: b.stars.length };
    })
    .sort((a, b) => b.order - a.order);
}
