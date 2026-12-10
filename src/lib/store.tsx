import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

import { diffDays } from './date';
import { isSample, samplePostings } from './sample';
import { isSchool, type Activity, type DateValue, type Forecast, type Posting, type Schedule, type Status } from './types';

type NewPosting = {
  title: string;
  host: string;
  category: string;
  link: string;
  deadline: string;
};

export type Profile = { name?: string; goal?: string; school: string | null; grade: string; fields: string[]; kinds: string[] };

type Store = {
  postings: Posting[];
  profile: Profile | null;
  setProfile: (p: Profile | null) => void;
  forecasts: Forecast[];
  toggleForecast: (p: Posting) => void;
  removeForecast: (id: string) => void;
  addPosting: (p: NewPosting) => { ok: true; id: string } | { ok: false; error: string };
  addMany: (list: NewPosting[]) => number;
  updatePosting: (id: string, patch: Partial<Posting>) => void;
  deletePosting: (id: string) => void;
  addActivity: (id: string, a: Omit<Activity, 'id'>) => void;
  removeActivity: (id: string, activityId: string) => void;
  /** 시연용 예시 기록 넣기 / 빼기 */
  addSample: () => void;
  removeSample: () => void;
};

const StoreContext = createContext<Store | null>(null);

const KEY_POSTINGS = 'lightnow.postings.v1';
const KEY_PROFILE = 'lightnow.profile.v1';
const KEY_FORECASTS = 'lightnow.forecasts.v1';

const newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

export function StoreProvider({ children }: { children: ReactNode }) {
  const [postings, setPostings] = useState<Posting[]>([]);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [forecasts, setForecasts] = useState<Forecast[]>([]);
  const [ready, setReady] = useState(false);

  // 앱을 열 때 기기에 저장된 내용을 불러온다
  useEffect(() => {
    (async () => {
      try {
        const [rawPostings, rawProfile, rawForecasts] = await Promise.all([
          AsyncStorage.getItem(KEY_POSTINGS),
          AsyncStorage.getItem(KEY_PROFILE),
          AsyncStorage.getItem(KEY_FORECASTS),
        ]);
        if (rawPostings) setPostings(JSON.parse(rawPostings));
        if (rawProfile) setProfile(JSON.parse(rawProfile));
        if (rawForecasts) setForecasts(JSON.parse(rawForecasts));
      } catch {
        // 불러오기 실패하면 빈 상태로 시작
      } finally {
        setReady(true);
      }
    })();
  }, []);

  // 바뀔 때마다 저장 (불러오기 전에는 저장하지 않아서 기존 데이터를 덮어쓰지 않음)
  useEffect(() => {
    if (ready) AsyncStorage.setItem(KEY_POSTINGS, JSON.stringify(postings)).catch(() => {});
  }, [postings, ready]);
  useEffect(() => {
    if (ready) AsyncStorage.setItem(KEY_FORECASTS, JSON.stringify(forecasts)).catch(() => {});
  }, [forecasts, ready]);
  useEffect(() => {
    if (!ready) return;
    if (profile) AsyncStorage.setItem(KEY_PROFILE, JSON.stringify(profile)).catch(() => {});
    else AsyncStorage.removeItem(KEY_PROFILE).catch(() => {});
  }, [profile, ready]);

  const addPosting: Store['addPosting'] = (input) => {
    const link = input.link.trim();
    if (link && postings.some((p) => p.link === link)) {
      return { ok: false, error: '이미 저장한 링크예요' };
    }
    const id = newId();
    const posting: Posting = {
      id,
      title: input.title.trim(),
      host: input.host.trim(),
      category: input.category,
      link,
      status: 'interest',
      colorIndex: postings.length,
      deadline: input.deadline,
      docResult: { kind: 'tbd' },
      interview: { kind: 'tbd' },
      finalResult: { kind: 'tbd' },
      activities: [],
      memo: '',
      done: false,
      createdAt: Date.now(),
    };
    setPostings((prev) => [...prev, posting]);
    return { ok: true, id };
  };

  /** 학사일정처럼 여러 개를 한 번에 넣는다. 제목+날짜가 같은 건 건너뛰고, 넣은 개수를 돌려준다 */
  const addMany: Store['addMany'] = (list) => {
    const fresh = list.filter(
      (n) => !postings.some((p) => p.title === n.title && p.deadline === n.deadline),
    );
    const base = Date.now();
    const made: Posting[] = fresh.map((n, i) => ({
      id: newId() + i,
      title: n.title,
      host: n.host,
      category: n.category,
      link: n.link,
      status: 'interest',
      colorIndex: postings.length + i,
      deadline: n.deadline,
      docResult: { kind: 'tbd' },
      interview: { kind: 'tbd' },
      finalResult: { kind: 'tbd' },
      activities: [],
      memo: '',
      done: false,
      createdAt: base + i,
    }));
    if (made.length) setPostings((prev) => [...prev, ...made]);
    return made.length;
  };

  /** 상태가 바뀔 때 언제 바뀌었는지도 같이 남긴다 (나의 길 타임라인용) */
  const updatePosting: Store['updatePosting'] = (id, patch) =>
    setPostings((prev) =>
      prev.map((p) => {
        if (p.id !== id) return p;
        const now = Date.now();
        const stamp: Partial<Posting> = {};
        if (patch.status && patch.status !== 'interest' && !p.appliedAt) stamp.appliedAt = now;
        if (patch.status === 'passed' && p.status !== 'passed') stamp.passedAt = now;
        if (patch.status && patch.status !== 'passed') stamp.passedAt = undefined;
        if (patch.done === true && !p.done) stamp.doneAt = now;
        if (patch.done === false) stamp.doneAt = undefined;
        return { ...p, ...patch, ...stamp };
      }),
    );

  const toggleForecast: Store['toggleForecast'] = (p) =>
    setForecasts((prev) => {
      if (prev.some((f) => f.postingId === p.id)) return prev.filter((f) => f.postingId !== p.id);
      const [y, m, d] = p.deadline.split('-');
      return [
        ...prev,
        {
          id: newId(),
          postingId: p.id,
          title: p.title.replace(/20\d\d(학년도)?\s*/g, '').trim() || p.title,
          host: p.host,
          category: p.category,
          link: p.link,
          date: `${Number(y) + 1}-${m}-${d}`,
        },
      ];
    });

  const removeForecast: Store['removeForecast'] = (id) => setForecasts((prev) => prev.filter((f) => f.id !== id));

  const deletePosting: Store['deletePosting'] = (id) =>
    setPostings((prev) => prev.filter((p) => p.id !== id));

  const addActivity: Store['addActivity'] = (id, a) =>
    setPostings((prev) =>
      prev.map((p) => (p.id === id ? { ...p, activities: [...p.activities, { ...a, id: newId() }] } : p)),
    );

  const removeActivity: Store['removeActivity'] = (id, activityId) =>
    setPostings((prev) =>
      prev.map((p) =>
        p.id === id ? { ...p, activities: p.activities.filter((a) => a.id !== activityId) } : p,
      ),
    );

  const addSample: Store['addSample'] = () =>
    setPostings((prev) => [...prev.filter((p) => !isSample(p)), ...samplePostings(prev.length)]);
  const removeSample: Store['removeSample'] = () => setPostings((prev) => prev.filter((p) => !isSample(p)));

  if (!ready) return null;

  return (
    <StoreContext.Provider
      value={{ postings, profile, setProfile, forecasts, toggleForecast, removeForecast, addPosting, addMany, updatePosting, deletePosting, addActivity, removeActivity, addSample, removeSample }}>
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const s = useContext(StoreContext);
  if (!s) throw new Error('StoreProvider가 필요해요');
  return s;
}

export function schedulesOf(p: Posting): Schedule[] {
  const base = { postingId: p.id, postingTitle: p.title, colorIndex: p.colorIndex, school: isSchool(p.category) };
  if (isSchool(p.category)) {
    return [{ ...base, key: `${p.id}-deadline`, label: p.category, value: { kind: 'date', date: p.deadline } }];
  }
  const activities: Schedule[] = p.activities.map((a) => ({
    ...base,
    key: `${p.id}-${a.id}`,
    label: a.name,
    value: { kind: 'date', date: a.date },
  }));
  // 합격했으면 지원 마감·발표 일정은 끝난 것. 활동 일정만 남긴다
  if (p.status === 'passed') return activities;
  const list: Schedule[] = [
    { ...base, key: `${p.id}-deadline`, label: '마감', value: { kind: 'date', date: p.deadline } },
    { ...base, key: `${p.id}-doc`, label: '서류 발표', value: p.docResult },
    { ...base, key: `${p.id}-interview`, label: '면접', value: p.interview },
    { ...base, key: `${p.id}-final`, label: '최종 발표', value: p.finalResult },
  ];
  list.push(...activities);
  return list.filter((s) => s.value.kind !== 'none');
}

export type DatedSchedule = Schedule & { date: string };

export function datedSchedules(postings: Posting[]): DatedSchedule[] {
  return postings
    .filter((p) => p.status !== 'failed' && !p.done)
    .flatMap(schedulesOf)
    .filter((s): s is Schedule & { value: Extract<DateValue, { kind: 'date' }> } => s.value.kind === 'date')
    .map((s) => ({ ...s, date: s.value.date }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

export function nextSchedule(postings: Posting[]) {
  return datedSchedules(postings).find((s) => diffDays(s.date) >= 0) ?? null;
}

export function countByStatus(postings: Posting[]) {
  const counts: Record<Status, number> = { interest: 0, applied: 0, waiting: 0, passed: 0, failed: 0 };
  for (const p of postings) counts[p.status] += 1;
  return counts;
}

export type ListGroup = 'active' | 'doing' | 'archive';

/** 진행: 지원 중이거나 아직 안 끝낸 학교 마감 / 활동: 합격 / 보관: 불합격이나 끝낸 학교 마감 */
export function groupOf(p: Posting): ListGroup {
  if (isSchool(p.category)) return p.done ? 'archive' : 'active';
  if (p.status === 'passed') return 'doing';
  if (p.status === 'failed') return 'archive';
  return 'active';
}
