/**
 * 학점 관리: 학교마다 다른 성적 산출 방식으로 평점을 계산하고,
 * 목표 평점을 위해 남은 학점에서 적어도 무엇을 받아야 하는지 알려준다.
 *
 * 학교 규정 출처 (2026-12-09 확인)
 * - 국민대: 학사안내 > 성적/성적경고/성적포기 (kookmin.ac.kr). A+ 4.5, A 4.0, B+ 3.5, B 3.0, C+ 2.5, C 2.0, F 0.
 *   평점평균 = Σ(평점×학점) ÷ 수강신청 총 학점, 소수 셋째 자리에서 반올림. P/N 과목은 평점에서 빼고 취득학점엔 포함.
 *   상대평가 A등급 40% 이내, A+B 80% 이내. 졸업학점은 학과마다 130~166.
 * - POSTECH: 4.3 만점 (A+ 4.3, A0 4.0, A- 3.7 ... D- 0.7, F 0). 학기 15학점 이상·F 없이 3.6 이상이면 우등생.
 * 그 밖의 학교는 흔한 4.5 만점(D 포함)으로 계산하고 "학교 규정 확인 필요"를 표시한다.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useSyncExternalStore } from 'react';

export type Letter = { label: string; point: number };

const L45: Letter[] = [
  { label: 'A+', point: 4.5 }, { label: 'A0', point: 4.0 }, { label: 'B+', point: 3.5 }, { label: 'B0', point: 3.0 },
  { label: 'C+', point: 2.5 }, { label: 'C0', point: 2.0 }, { label: 'D+', point: 1.5 }, { label: 'D0', point: 1.0 },
  { label: 'F', point: 0 },
];
const L43: Letter[] = [
  { label: 'A+', point: 4.3 }, { label: 'A0', point: 4.0 }, { label: 'A-', point: 3.7 }, { label: 'B+', point: 3.3 },
  { label: 'B0', point: 3.0 }, { label: 'B-', point: 2.7 }, { label: 'C+', point: 2.3 }, { label: 'C0', point: 2.0 },
  { label: 'C-', point: 1.7 }, { label: 'D+', point: 1.3 }, { label: 'D0', point: 1.0 }, { label: 'D-', point: 0.7 },
  { label: 'F', point: 0 },
];

export type SchoolRule = {
  max: number;
  letters: Letter[];
  /** 기본 졸업학점 (학과마다 다르면 사용자가 바꾼다) */
  grad: number;
  notes: string[];
  verified: boolean;
};

export const RULES: Record<string, SchoolRule> = {
  국민대학교: {
    max: 4.5,
    letters: L45.filter((l) => !l.label.startsWith('D')).map((l) => ({ ...l, label: l.label.replace('0', '') })),
    grad: 130,
    notes: [
      'A+ 4.5 · A 4.0 · B+ 3.5 · B 3.0 · C+ 2.5 · C 2.0 · F 0 (D 등급 없음)',
      'P/N 과목은 평점에서 빼고, 이수 학점에는 넣어요',
      '평점은 소수 셋째 자리에서 반올림',
      '상대평가: A 등급 40% 이내, A와 B 합쳐 80% 이내',
      '정기시험 결시 후 처리된 성적은 B+까지',
      '졸업학점은 학과마다 130~166학점이라 학과 사무실 확인 필요',
    ],
    verified: true,
  },
  '포항공과대학교 (POSTECH)': {
    max: 4.3,
    letters: L43,
    grad: 130,
    notes: [
      '4.3 만점: A+ 4.3 · A0 4.0 · A- 3.7 · B+ 3.3 … D- 0.7 · F 0',
      '학기 15학점 이상, F 없이 평점 3.6 이상이면 우등생',
      '졸업 최우등 3.9 이상 · 우등 3.6 이상',
      '졸업학점은 학과 요람 확인 필요 (기본값 130은 임시)',
    ],
    verified: true,
  },
};

export const DEFAULT_RULE: SchoolRule = {
  max: 4.5,
  letters: L45,
  grad: 130,
  notes: ['흔한 4.5 만점 기준으로 계산했어요. 우리 학교 학사 규정을 꼭 확인해 주세요'],
  verified: false,
};

export const ruleFor = (school: string | null | undefined) => (school && RULES[school]) || DEFAULT_RULE;

export type Course = {
  id: string;
  /** 학기 키 (예: 2026-2) */
  sem: string;
  name: string;
  credits: number;
  /** 받은 성적. null이면 아직 진행 중 */
  grade: string | null;
  /** 진행 중 과목의 예상 성적 */
  expect?: string;
  major?: boolean;
};

const pointOf = (rule: SchoolRule, label?: string | null) => rule.letters.find((l) => l.label === label)?.point;
const isPass = (g?: string | null) => g === 'P' || g === 'N';

export type Summary = { gpa: number; majorGpa: number | null; gradedCredits: number; points: number; earned: number };

/** 받은 성적만으로 계산한 누적 평점. P/N은 평점에서 빼고 P만 이수 학점에 넣는다 */
export function summarize(rule: SchoolRule, courses: Course[], useExpect = false): Summary {
  let points = 0;
  let gradedCredits = 0;
  let mPoints = 0;
  let mCredits = 0;
  let earned = 0;
  for (const c of courses) {
    const g = c.grade ?? (useExpect ? c.expect : undefined);
    if (!g) continue;
    if (isPass(g)) {
      if (g === 'P') earned += c.credits;
      continue;
    }
    const p = pointOf(rule, g);
    if (p === undefined) continue;
    points += p * c.credits;
    gradedCredits += c.credits;
    if (p > 0) earned += c.credits;
    if (c.major) {
      mPoints += p * c.credits;
      mCredits += c.credits;
    }
  }
  const round = (n: number) => Math.round(n * 100) / 100;
  return {
    gpa: gradedCredits ? round(points / gradedCredits) : 0,
    majorGpa: mCredits ? round(mPoints / mCredits) : null,
    gradedCredits,
    points,
    earned,
  };
}

/** n 이상인 가장 낮은 등급 (없으면 null) */
export function letterAtLeast(rule: SchoolRule, n: number) {
  const ok = [...rule.letters].filter((l) => l.point >= n - 1e-9).sort((a, b) => a.point - b.point);
  return ok[0] ?? null;
}

export type Plan =
  | { kind: 'done' }
  | { kind: 'ok'; need: number; letter: Letter; remaining: number }
  | { kind: 'easy'; remaining: number }
  | { kind: 'hard'; best: number; remaining: number };

/**
 * 목표 평점까지: 졸업까지 남은 학점(진행 중 과목 포함)에서 평균 몇을 받아야 하는지.
 * need = (목표 × (받은 학점 + 남은 학점) − 지금까지 점수) ÷ 남은 학점
 */
export function planFor(rule: SchoolRule, courses: Course[], target: number, grad: number): Plan {
  const s = summarize(rule, courses);
  const remaining = Math.max(0, grad - s.earned);
  if (remaining === 0) return { kind: 'done' };
  const need = (target * (s.gradedCredits + remaining) - s.points) / remaining;
  if (need <= rule.letters[rule.letters.length - 2].point) return { kind: 'easy', remaining };
  if (need > rule.max + 1e-9) {
    const best = (s.points + rule.max * remaining) / (s.gradedCredits + remaining);
    return { kind: 'hard', best: Math.floor(best * 100) / 100, remaining };
  }
  return { kind: 'ok', need: Math.ceil(need * 100) / 100, letter: letterAtLeast(rule, need)!, remaining };
}

/** 이번 학기 목표: 이번 학기 과목만으로 학기 평점 target을 만들려면 남은(진행 중) 과목에서 평균 몇이 필요한지 */
export function planSemester(rule: SchoolRule, semCourses: Course[], target: number): Plan {
  const done = summarize(rule, semCourses.filter((c) => c.grade));
  const remaining = semCourses.filter((c) => !c.grade).reduce((n, c) => n + c.credits, 0);
  if (remaining === 0) return { kind: 'done' };
  const need = (target * (done.gradedCredits + remaining) - done.points) / remaining;
  if (need <= rule.letters[rule.letters.length - 2].point) return { kind: 'easy', remaining };
  if (need > rule.max + 1e-9) {
    const best = (done.points + rule.max * remaining) / (done.gradedCredits + remaining);
    return { kind: 'hard', best: Math.floor(best * 100) / 100, remaining };
  }
  return { kind: 'ok', need: Math.ceil(need * 100) / 100, letter: letterAtLeast(rule, need)!, remaining };
}

/**
 * 이번 학기 과목별 최소 등급: 학기 평균이 need 이상이 되도록,
 * 모두 한 단계 아래 등급에서 시작해 학점 큰 과목(전공 먼저)부터 한 단계씩 올린다.
 */
export function perCourse(rule: SchoolRule, list: Course[], need: number): Record<string, Letter> {
  const out: Record<string, Letter> = {};
  if (!list.length) return out;
  const asc = [...rule.letters].sort((a, b) => a.point - b.point);
  const at = letterAtLeast(rule, need);
  if (!at) {
    list.forEach((c) => (out[c.id] = asc[asc.length - 1]));
    return out;
  }
  const idx = asc.findIndex((l) => l.label === at.label);
  const below = asc[Math.max(0, idx - 1)];
  list.forEach((c) => (out[c.id] = below));
  const total = list.reduce((n, c) => n + c.credits, 0);
  const avg = () => list.reduce((n, c) => n + out[c.id].point * c.credits, 0) / total;
  const order = [...list].sort((a, b) => Number(!!b.major) - Number(!!a.major) || b.credits - a.credits);
  for (const c of order) {
    if (avg() >= need - 1e-9) break;
    out[c.id] = at;
  }
  return out;
}

// ---- 저장 (AsyncStorage) ----

type GradeState = { courses: Course[]; target: number; grad: number | null; semTarget: number; mode: 'sem' | 'total' };
const KEY = 'lightnow.grades.v1';
let state: GradeState = { courses: [], target: 4.0, grad: null, semTarget: 4.0, mode: 'sem' };
let loaded = false;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

function set(next: Partial<GradeState>) {
  state = { ...state, ...next };
  emit();
  AsyncStorage.setItem(KEY, JSON.stringify(state)).catch(() => {});
}

const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export function useGrades() {
  useEffect(() => {
    if (loaded) return;
    loaded = true;
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (raw) {
          state = { ...state, ...JSON.parse(raw) };
          emit();
        }
      })
      .catch(() => {});
  }, []);
  const s = useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => subs.delete(f);
    },
    () => state,
  );
  return {
    ...s,
    addCourse: (c: Omit<Course, 'id'>) => set({ courses: [...state.courses, { ...c, id: newId() }] }),
    updateCourse: (id: string, patch: Partial<Course>) =>
      set({ courses: state.courses.map((c) => (c.id === id ? { ...c, ...patch } : c)) }),
    removeCourse: (id: string) => set({ courses: state.courses.filter((c) => c.id !== id) }),
    setTarget: (target: number) => set({ target: Math.round(target * 100) / 100 }),
    setSemTarget: (semTarget: number) => set({ semTarget: Math.round(semTarget * 100) / 100 }),
    setMode: (mode: 'sem' | 'total') => set({ mode }),
    setGrad: (grad: number) => set({ grad }),
    replaceAll: (courses: Omit<Course, 'id'>[]) => set({ courses: courses.map((c) => ({ ...c, id: newId() })) }),
  };
}
