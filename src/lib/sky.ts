import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useSyncExternalStore } from 'react';

import { recommend, type Shape } from './constellations';
import { semesterOf, type StarInfo } from './path';

/**
 * 나의 우주: 사용자가 기간을 정하고, 그동안 켠 불(별)을 모았다가
 * 기간이 끝나는 날 별자리로 짜잔 공개한다. 별자리는 미리 고르지 않는다.
 */
export type Period = { id: string; title: string; start: number; end: number };
export type Revealed = Period & { count: number; shapeId: string; revealedAt: number };

type State = { period: Period | null; past: Revealed[] };
const KEY = 'lightnow.sky.v2';
let state: State = { period: null, past: [] };
let loaded = false;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());
function set(patch: Partial<State>) {
  state = { ...state, ...patch };
  emit();
  AsyncStorage.setItem(KEY, JSON.stringify(state)).catch(() => {});
}

const DAY = 86400000;
const endOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59).getTime();

/** 기간을 따로 안 정했을 때: 이번 학기 (1학기 3~8월, 2학기 9~다음 해 2월) */
export function semesterPeriod(now = Date.now()): Period {
  const s = semesterOf(now);
  const start = s.term === '1학기' ? new Date(s.year, 2, 1).getTime() : new Date(s.year, 8, 1).getTime();
  const end = s.term === '1학기' ? endOfDay(new Date(s.year, 7, 31)) : endOfDay(new Date(s.year + 1, 2, 0));
  return { id: s.key, title: `${s.year} ${s.term}`, start, end };
}

/** 기간 고르기 보기 */
export function periodPresets(now = Date.now()): { label: string; title: string; end: number }[] {
  const d = new Date(now);
  const sem = semesterPeriod(now);
  return [
    { label: '2주', title: '2주 챌린지', end: endOfDay(new Date(now + 14 * DAY)) },
    { label: '한 달', title: `${d.getMonth() + 1}월의 한 달`, end: endOfDay(new Date(now + 30 * DAY)) },
    { label: '3개월', title: '세 달', end: endOfDay(new Date(d.getFullYear(), d.getMonth() + 3, d.getDate())) },
    { label: '이번 학기 끝까지', title: sem.title, end: sem.end },
  ];
}

export function useSky() {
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
  const period = s.period ?? semesterPeriod();
  return {
    period,
    custom: !!s.period,
    past: s.past,
    /** 지금부터 end까지 새 기간 시작 */
    startPeriod: (title: string, end: number) => set({ period: { id: `p${Date.now().toString(36)}`, title, start: Date.now(), end } }),
    /** 공개 완료 기록 */
    reveal: (p: Period, count: number, shapeId: string) =>
      set({ past: [{ ...p, count, shapeId, revealedAt: Date.now() }, ...s.past.filter((x) => x.id !== p.id)], period: state.period?.id === p.id ? null : state.period }),
    clearPast: () => set({ past: [] }),
  };
}

export const starsIn = (stars: StarInfo[], p: Period) => stars.filter((x) => x.time >= p.start && x.time <= p.end);
export const daysLeft = (p: Period, now = Date.now()) => Math.max(0, Math.ceil((p.end - now) / DAY));
export const isDue = (p: Period, past: Revealed[], now = Date.now()) => now > p.end && !past.some((x) => x.id === p.id);

/** 기간에 모인 별 개수로 별자리를 고른다 (같은 개수면 기간마다 다르게, 없으면 나만의 별자리) */
export function shapeFor(p: Period, count: number, name: string): Shape {
  return recommend(Math.max(1, Math.min(count, 24)), `${p.id}-${name}`, name);
}

/** 예전 호출 호환: 학기 key로 별자리 */
export function skyFor(semKey: string, lights: number, _goal: number | undefined, name: string): { shape: Shape; total: number } {
  return { shape: recommend(Math.max(1, Math.min(lights, 24)), `${semKey}-${name}`, name), total: Math.max(1, lights) };
}
