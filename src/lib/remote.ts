/**
 * LightNow 콘텐츠 서버(Supabase) 연결.
 * - 추천 공고(Picks), 이번 주 라벨, 학교 학사일정 프리셋을 서버에서 받아온다.
 * - 받아온 값은 PICKS / SCHOOLS 배열을 제자리에서 바꿔 넣어서, 기존 화면 코드는 그대로 쓴다.
 * - 서버 주소가 없거나 연결이 안 되면 마지막으로 받아둔 값(캐시), 그것도 없으면 코드 안 기본값을 쓴다.
 * 서버 주소는 .env의 EXPO_PUBLIC_SUPABASE_URL / EXPO_PUBLIC_SUPABASE_ANON_KEY.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';

import { PICKS, PICKS_META, type Pick } from './picks';
import { SCHOOLS, type PresetItem, type School } from './presets';

export const SUPABASE_URL = (process.env.EXPO_PUBLIC_SUPABASE_URL ?? '').replace(/\/$/, '');
export const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';
export const hasServer = () => SUPABASE_URL.length > 0 && SUPABASE_ANON_KEY.length > 0;

export type PickStatus = 'draft' | 'published' | 'archived';
export type PickRow = {
  id: string;
  title: string;
  host: string;
  category: string;
  link: string;
  deadline: string;
  fields: string[];
  senior_only: boolean;
  status: PickStatus;
  memo: string;
  updated_at?: string;
};
export type SchoolRow = {
  id: string;
  name: string;
  source: string;
  checked_at: string | null;
  items: PresetItem[];
  published: boolean;
};

/** Supabase REST(PostgREST) 호출. token이 있으면 운영자 권한으로 부른다 */
export async function rest<T>(path: string, init: RequestInit = {}, token?: string): Promise<T> {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...init,
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${token ?? SUPABASE_ANON_KEY}`,
      'Content-Type': 'application/json',
      ...(init.headers as Record<string, string> | undefined),
    },
  });
  const text = await res.text();
  if (!res.ok) {
    const err = new Error(text || `HTTP ${res.status}`) as Error & { status?: number };
    err.status = res.status;
    throw err;
  }
  return (text ? JSON.parse(text) : undefined) as T;
}

export const rowToPick = (r: PickRow): Pick => ({
  title: r.title,
  host: r.host,
  category: r.category,
  link: r.link,
  deadline: r.deadline,
  fields: r.fields ?? [],
  ...(r.senior_only ? { seniorOnly: true } : {}),
});

type Content = { picks?: Pick[]; week?: string; schools?: School[]; at?: number };
const CACHE = 'lightnow.remote.v1';
const listeners = new Set<() => void>();
let version = 0;
let started = false;
let lastSync: number | null = null;

function apply(c: Content) {
  if (c.picks) PICKS.splice(0, PICKS.length, ...c.picks);
  if (c.week) PICKS_META.week = c.week;
  // 학교가 하나도 안 오면(설정 실수 등) 기본값을 지킨다
  if (c.schools && c.schools.length > 0) SCHOOLS.splice(0, SCHOOLS.length, ...c.schools);
  if (c.at) lastSync = c.at;
  version += 1;
  listeners.forEach((f) => f());
}

/** 서버에서 다시 받아온다. 성공하면 true */
export async function refreshRemote(): Promise<boolean> {
  if (!hasServer()) return false;
  try {
    const [rows, config, schoolRows] = await Promise.all([
      rest<PickRow[]>('picks?status=eq.published&select=*&order=deadline.asc'),
      rest<{ key: string; value: string }[]>('app_config?key=eq.picks_week&select=key,value'),
      rest<SchoolRow[]>('school_presets?published=eq.true&select=*&order=name.asc'),
    ]);
    const content: Content = {
      picks: rows.map(rowToPick),
      week: config[0]?.value,
      schools: schoolRows.map((s) => ({ id: s.id, name: s.name, source: s.source, items: s.items ?? [] })),
      at: Date.now(),
    };
    apply(content);
    AsyncStorage.setItem(CACHE, JSON.stringify(content)).catch(() => {});
    return true;
  } catch {
    return false;
  }
}

export function loadRemote() {
  if (started) return;
  started = true;
  AsyncStorage.getItem(CACHE)
    .then((s) => {
      // 캐시를 먼저 깔고, 서버 응답이 오면 덮어쓴다
      if (s && lastSync === null) apply(JSON.parse(s) as Content);
    })
    .catch(() => {})
    .finally(() => {
      refreshRemote();
    });
}

/** 서버 콘텐츠가 바뀌면 다시 그려지게 한다. 화면 맨 위에서 한 번 부르면 된다 */
export function useRemoteContent() {
  const [, setV] = useState(version);
  useEffect(() => {
    loadRemote();
    const f = () => setV(version);
    listeners.add(f);
    return () => {
      listeners.delete(f);
    };
  }, []);
  return { version, lastSync, connected: hasServer() };
}

// ---- 운영자 로그인 (Supabase Auth, 이메일+비밀번호) ----------------------------

export type AdminSession = { token: string; email: string; expiresAt: number };

export async function adminSignIn(email: string, password: string): Promise<AdminSession> {
  const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
    method: 'POST',
    headers: { apikey: SUPABASE_ANON_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error_description || body.msg || '로그인 실패');
  const session: AdminSession = {
    token: body.access_token,
    email: body.user?.email ?? email,
    expiresAt: Date.now() + (body.expires_in ?? 3600) * 1000,
  };
  // 운영자로 등록된 계정인지 확인
  const me = await rest<{ user_id: string }[]>('admins?select=user_id', {}, session.token);
  if (me.length === 0) throw new Error('운영자로 등록되지 않은 계정이에요');
  return session;
}
