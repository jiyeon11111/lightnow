/**
 * 운영자 대시보드 (웹 전용, /admin).
 * 추천 공고(Picks)를 넣고 고치고 발행한다. 발행하면 앱이 다음에 켜질 때 서버에서 받아간다.
 * 권한: Supabase Auth로 로그인 + admins 테이블에 등록된 계정만 쓰기 가능 (supabase/schema.sql).
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { Text } from '@/components/ln/text';
import { Caps } from '@/components/ln/ui';
import { useT } from '@/lib/colors';
import { diffDays, isValidYmd } from '@/lib/date';
import { picksFor } from '@/lib/picks';
import {
  adminSignIn,
  hasServer,
  refreshRemote,
  rest,
  rowToPick,
  type AdminSession,
  type PickRow,
  type PickStatus,
} from '@/lib/remote';
import { FIELDS, GRADES, KINDS } from '@/lib/universities';
import { APPLY_CATEGORIES } from '@/lib/types';

const SESSION_KEY = 'lightnow.admin.session';
const STATUS_LABEL: Record<PickStatus, string> = { draft: '초안', published: '발행', archived: '보관' };
const NEXT_STATUS: Record<PickStatus, PickStatus> = { draft: 'published', published: 'archived', archived: 'draft' };

type Draft = Omit<PickRow, 'id' | 'updated_at'> & { id?: string };
const EMPTY: Draft = { title: '', host: '', category: '대외활동', link: '', deadline: '', fields: [], senior_only: false, status: 'draft', memo: '' };

function loadSession(): AdminSession | null {
  if (Platform.OS !== 'web' || typeof sessionStorage === 'undefined') return null;
  try {
    const s = JSON.parse(sessionStorage.getItem(SESSION_KEY) ?? 'null') as AdminSession | null;
    return s && s.expiresAt > Date.now() + 60_000 ? s : null;
  } catch {
    return null;
  }
}
function saveSession(s: AdminSession | null) {
  if (Platform.OS !== 'web' || typeof sessionStorage === 'undefined') return;
  if (s) sessionStorage.setItem(SESSION_KEY, JSON.stringify(s));
  else sessionStorage.removeItem(SESSION_KEY);
}

export default function Admin() {
  const t = useT();
  const [session, setSession] = useState<AdminSession | null>(loadSession);

  if (Platform.OS !== 'web') {
    return <Center><Text style={{ color: t.text }}>운영자 화면은 PC 웹에서만 열려요.</Text></Center>;
  }
  if (!hasServer()) {
    return (
      <Center>
        <Caps>SERVER NOT CONNECTED</Caps>
        <Text style={[styles.p, { color: t.text }]}>
          .env 파일에 EXPO_PUBLIC_SUPABASE_URL과 EXPO_PUBLIC_SUPABASE_ANON_KEY를 넣고 앱을 다시 켜 주세요. (.env.example 참고)
        </Text>
      </Center>
    );
  }
  if (!session) return <Login onDone={(s) => { saveSession(s); setSession(s); }} />;
  return <Dashboard session={session} onLogout={() => { saveSession(null); setSession(null); }} />;
}

function Center({ children }: { children: React.ReactNode }) {
  const t = useT();
  return <View style={[styles.center, { backgroundColor: t.bg }]}><View style={{ maxWidth: 420, gap: 12 }}>{children}</View></View>;
}

function Field(props: React.ComponentProps<typeof TextInput> & { label: string }) {
  const t = useT();
  const { label, style, ...rest } = props;
  return (
    <View style={{ gap: 4, flexGrow: 1 }}>
      <Caps>{label}</Caps>
      <TextInput
        placeholderTextColor={t.muted}
        {...rest}
        style={[styles.input, { color: t.text, borderColor: t.line2, backgroundColor: t.dark ? 'rgba(255,255,255,0.04)' : 'rgba(255,255,255,0.7)' }, style]}
      />
    </View>
  );
}

function Btn({ label, onPress, lit, danger, disabled }: { label: string; onPress: () => void; lit?: boolean; danger?: boolean; disabled?: boolean }) {
  const t = useT();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.btn,
        { borderColor: danger ? '#E5484D' : lit ? t.lemon : t.line2, backgroundColor: lit ? t.lemon : 'transparent', opacity: disabled ? 0.4 : pressed ? 0.7 : 1 },
      ]}>
      <Text style={{ fontSize: 13, fontWeight: '600', color: lit ? '#262421' : danger ? '#E5484D' : t.text }}>{label}</Text>
    </Pressable>
  );
}

function Chip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  const t = useT();
  return (
    <Pressable onPress={onPress} style={[styles.chip, { borderColor: on ? t.lemon : t.line2, backgroundColor: on ? (t.dark ? 'rgba(255,238,110,0.16)' : '#FFF6B8') : 'transparent' }]}>
      <Text style={{ fontSize: 12, color: t.text }}>{label}</Text>
    </Pressable>
  );
}

function Card({ children, title, right }: { children: React.ReactNode; title?: string; right?: React.ReactNode }) {
  const t = useT();
  return (
    <View style={[styles.card, { borderColor: t.line, backgroundColor: t.dark ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.65)' }]}>
      {title && (
        <View style={styles.cardHead}>
          <Caps>{title}</Caps>
          {right}
        </View>
      )}
      {children}
    </View>
  );
}

function Login({ onDone }: { onDone: (s: AdminSession) => void }) {
  const t = useT();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    setBusy(true);
    setError('');
    try {
      onDone(await adminSignIn(email.trim(), password));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Center>
      <Caps>LIGHTNOW · OPERATOR</Caps>
      <Text style={[styles.h1, { color: t.text }]}>운영자 로그인</Text>
      <Field label="EMAIL" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
      <Field label="PASSWORD" value={password} onChangeText={setPassword} secureTextEntry onSubmitEditing={submit} />
      {!!error && <Text style={{ color: '#E5484D', fontSize: 13 }}>{error}</Text>}
      <Btn label={busy ? '확인 중…' : '로그인'} onPress={submit} lit disabled={busy || !email || !password} />
    </Center>
  );
}

function Dashboard({ session, onLogout }: { session: AdminSession; onLogout: () => void }) {
  const t = useT();
  const [rows, setRows] = useState<PickRow[]>([]);
  const [week, setWeek] = useState('');
  const [weekSaved, setWeekSaved] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState<Draft | null>(null);
  const [filter, setFilter] = useState<PickStatus | 'all'>('all');

  const call = useCallback(
    async <T,>(path: string, init?: RequestInit) => {
      try {
        return await rest<T>(path, init, session.token);
      } catch (e) {
        if ((e as { status?: number }).status === 401) onLogout();
        throw e;
      }
    },
    [session.token, onLogout],
  );

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [r, c] = await Promise.all([
        call<PickRow[]>('picks?select=*&order=status.asc,deadline.asc'),
        call<{ value: string }[]>('app_config?key=eq.picks_week&select=value'),
      ]);
      setRows(r);
      setWeek(c[0]?.value ?? '');
      setWeekSaved(c[0]?.value ?? '');
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [call]);
  useEffect(() => {
    load();
  }, [load]);

  const live = rows.filter((r) => r.status === 'published' && diffDays(r.deadline) >= 0);
  const expired = rows.filter((r) => r.status === 'published' && diffDays(r.deadline) < 0);
  const closing = live.filter((r) => diffDays(r.deadline) <= 7);
  const drafts = rows.filter((r) => r.status === 'draft');
  const coverage = FIELDS.map((f) => ({ f, n: live.filter((r) => r.fields.includes(f)).length }));
  const emptyFields = coverage.filter((c) => c.n === 0).map((c) => c.f);
  const maxCov = Math.max(1, ...coverage.map((c) => c.n));

  const saveWeek = async () => {
    try {
      await call('app_config', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates' }, body: JSON.stringify({ key: 'picks_week', value: week.trim() }) });
      setWeekSaved(week.trim());
      refreshRemote();
    } catch (e) {
      setError((e as Error).message);
    }
  };
  const setStatus = async (r: PickRow, status: PickStatus) => {
    setRows((all) => all.map((x) => (x.id === r.id ? { ...x, status } : x)));
    try {
      await call(`picks?id=eq.${r.id}`, { method: 'PATCH', body: JSON.stringify({ status }) });
      refreshRemote();
    } catch (e) {
      setError((e as Error).message);
      load();
    }
  };
  const archiveExpired = async () => {
    try {
      await call(`picks?status=eq.published&deadline=lt.${new Date().toISOString().slice(0, 10)}`, { method: 'PATCH', body: JSON.stringify({ status: 'archived' }) });
      load();
      refreshRemote();
    } catch (e) {
      setError((e as Error).message);
    }
  };
  const remove = async (r: PickRow) => {
    if (typeof confirm === 'function' && !confirm(`"${r.title}"을 지울까요? 되돌릴 수 없어요. 숨기려면 보관을 쓰세요.`)) return;
    try {
      await call(`picks?id=eq.${r.id}`, { method: 'DELETE' });
      load();
      refreshRemote();
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const shown = rows.filter((r) => filter === 'all' || r.status === filter);

  return (
    <ScrollView style={{ backgroundColor: t.bg }} contentContainerStyle={styles.page}>
      <View style={styles.top}>
        <View>
          <Caps>LIGHTNOW · OPERATOR</Caps>
          <Text style={[styles.h1, { color: t.text }]}>운영자 대시보드</Text>
        </View>
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
          <Text style={{ color: t.sub, fontSize: 12 }}>{session.email}</Text>
          <Btn label="새로고침" onPress={load} />
          <Btn label="로그아웃" onPress={onLogout} />
        </View>
      </View>

      {!!error && (
        <Card>
          <Text style={{ color: '#E5484D', fontSize: 13 }}>오류: {error}</Text>
        </Card>
      )}

      {/* 1. 이번 주 발행 상태 */}
      <Card title="THIS WEEK" right={<Caps color={t.muted}>{loading ? 'LOADING' : `${rows.length} ROWS`}</Caps>}>
        <View style={styles.wrap}>
          <View style={{ width: 160 }}>
            <Field label="PICKS 라벨" value={week} onChangeText={setWeek} placeholder="DEC W3" />
          </View>
          <View style={{ justifyContent: 'flex-end' }}>
            <Btn label={week === weekSaved ? '저장됨' : '라벨 저장'} onPress={saveWeek} lit={week !== weekSaved} disabled={week === weekSaved || !week.trim()} />
          </View>
        </View>
        <View style={[styles.wrap, { marginTop: 14 }]}>
          {[
            ['LIVE PICKS', live.length, false],
            ['CLOSING ≤7D', closing.length, closing.length > 0],
            ['DRAFTS', drafts.length, false],
            ['EXPIRED', expired.length, expired.length > 0],
          ].map(([label, n, warn]) => (
            <View key={label as string} style={[styles.stat, { borderColor: warn ? t.lemon : t.line }]}>
              <Text style={[styles.statNum, { color: t.text }]}>{n as number}</Text>
              <Caps color={t.sub}>{label as string}</Caps>
            </View>
          ))}
        </View>
        {(expired.length > 0 || emptyFields.length > 0) && (
          <View style={{ marginTop: 12, gap: 6 }}>
            {expired.length > 0 && (
              <View style={[styles.wrap, { alignItems: 'center' }]}>
                <Text style={{ color: t.text, fontSize: 13 }}>· 마감 지난 발행 공고 {expired.length}개가 앱에서 이미 숨겨져 있어요.</Text>
                <Btn label="모두 보관" onPress={archiveExpired} />
              </View>
            )}
            {emptyFields.length > 0 && <Text style={{ color: t.text, fontSize: 13 }}>· 추천이 0개인 분야: {emptyFields.join(', ')}</Text>}
          </View>
        )}
      </Card>

      <View style={styles.cols}>
        {/* 2. 분야 커버리지 */}
        <View style={{ flex: 1, minWidth: 300 }}>
          <Card title="FIELD COVERAGE" right={<Caps color={t.muted}>LIVE</Caps>}>
            {coverage.map(({ f, n }) => (
              <View key={f} style={styles.covRow}>
                <Text style={{ width: 96, fontSize: 12, color: t.sub }}>{f}</Text>
                <View style={[styles.covTrack, { backgroundColor: t.line }]}>
                  <View style={{ width: `${(n / maxCov) * 100}%`, height: '100%', borderRadius: 4, backgroundColor: n === 0 ? 'transparent' : t.lemon }} />
                </View>
                <Text style={{ width: 22, textAlign: 'right', fontSize: 12, color: n === 0 ? '#E5484D' : t.text }}>{n}</Text>
              </View>
            ))}
          </Card>
        </View>
        {/* 3. 추천 미리보기 */}
        <View style={{ flex: 1, minWidth: 300 }}>
          <Preview rows={live} />
        </View>
      </View>

      {/* 4. 편집기 */}
      {editing && (
        <Editor
          draft={editing}
          existing={rows}
          onCancel={() => setEditing(null)}
          onSave={async (d) => {
            const { id, ...body } = d;
            if (id) await call(`picks?id=eq.${id}`, { method: 'PATCH', body: JSON.stringify(body) });
            else await call('picks', { method: 'POST', body: JSON.stringify(body) });
            setEditing(null);
            load();
            refreshRemote();
          }}
        />
      )}

      {/* 5. Picks 표 */}
      <Card
        title="PICKS"
        right={
          <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
            {(['all', 'draft', 'published', 'archived'] as const).map((s) => (
              <Chip key={s} label={s === 'all' ? '전체' : STATUS_LABEL[s]} on={filter === s} onPress={() => setFilter(s)} />
            ))}
            <Btn label="+ 새 공고" onPress={() => setEditing({ ...EMPTY })} lit />
          </View>
        }>
        {shown.length === 0 && !loading && <Text style={{ color: t.sub, fontSize: 13, paddingVertical: 12 }}>여기에 해당하는 공고가 없어요.</Text>}
        {shown.map((r) => {
          const d = diffDays(r.deadline);
          const past = d < 0;
          return (
            <View key={r.id} style={[styles.row, { borderColor: t.line, opacity: past || r.status === 'archived' ? 0.5 : 1 }]}>
              <View style={{ flex: 1, minWidth: 220 }}>
                <Text style={{ color: t.text, fontSize: 14, fontWeight: '600' }} numberOfLines={1}>
                  {r.title}
                </Text>
                <Text style={{ color: t.sub, fontSize: 12 }} numberOfLines={1}>
                  {[r.host, r.category].filter(Boolean).join(' · ')}
                  {r.senior_only ? ' · 4학년+' : ''} · {r.fields.length ? r.fields.join(', ') : '분야 무관'}
                </Text>
              </View>
              <Text style={{ width: 64, fontSize: 13, color: !past && d <= 3 ? t.litText : t.text, fontWeight: !past && d <= 3 ? '700' : '400' }}>
                {past ? '마감' : d === 0 ? 'D-DAY' : `D-${d}`}
              </Text>
              <Pressable onPress={() => setStatus(r, NEXT_STATUS[r.status])} style={[styles.status, { borderColor: r.status === 'published' ? t.lemon : t.line2 }]}>
                <Text style={{ fontSize: 12, color: t.text }}>{STATUS_LABEL[r.status]} →</Text>
              </Pressable>
              <Btn label="수정" onPress={() => setEditing({ ...r })} />
              <Btn label="삭제" onPress={() => remove(r)} danger />
            </View>
          );
        })}
      </Card>
    </ScrollView>
  );
}

function Editor({ draft, existing, onSave, onCancel }: { draft: Draft; existing: PickRow[]; onSave: (d: Draft) => Promise<void>; onCancel: () => void }) {
  const t = useT();
  const [d, setD] = useState<Draft>(draft);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }));
  const dup = existing.find((r) => r.link === d.link.trim() && r.id !== d.id);

  const submit = async () => {
    const link = d.link.trim();
    if (!d.title.trim()) return setError('제목을 넣어 주세요');
    if (!/^https?:\/\/\S+\.\S+/.test(link)) return setError('링크는 https://로 시작해야 해요');
    if (!isValidYmd(d.deadline)) return setError('마감일은 2026-12-31 형식으로 넣어 주세요');
    if (dup) return setError('같은 링크의 공고가 이미 있어요');
    setBusy(true);
    setError('');
    try {
      await onSave({ ...d, title: d.title.trim(), host: d.host.trim(), link });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card title={d.id ? 'EDIT PICK' : 'NEW PICK'}>
      <View style={{ gap: 12 }}>
        <Field label="제목" value={d.title} onChangeText={(v) => set('title', v)} placeholder="2027 에몬스 장학생 19기" />
        <View style={styles.wrap}>
          <View style={{ flex: 1, minWidth: 200 }}>
            <Field label="주최" value={d.host} onChangeText={(v) => set('host', v)} />
          </View>
          <View style={{ width: 160 }}>
            <Field label="마감일" value={d.deadline} onChangeText={(v) => set('deadline', v)} placeholder="2026-12-31" />
          </View>
        </View>
        <Field label="링크" value={d.link} onChangeText={(v) => set('link', v)} placeholder="https://linkareer.com/activity/…" autoCapitalize="none" />
        {dup && <Text style={{ color: '#E5484D', fontSize: 12 }}>이미 있음: {dup.title}</Text>}
        <View style={{ gap: 6 }}>
          <Caps>형태</Caps>
          <View style={styles.wrap}>
            {APPLY_CATEGORIES.map((c) => (
              <Chip key={c} label={c} on={d.category === c} onPress={() => set('category', c)} />
            ))}
          </View>
        </View>
        <View style={{ gap: 6 }}>
          <Caps>분야 (비우면 누구에게나)</Caps>
          <View style={styles.wrap}>
            {FIELDS.map((f) => (
              <Chip key={f} label={f} on={d.fields.includes(f)} onPress={() => set('fields', d.fields.includes(f) ? d.fields.filter((x) => x !== f) : [...d.fields, f])} />
            ))}
          </View>
        </View>
        <View style={styles.wrap}>
          <Chip label="4학년 이상만" on={d.senior_only} onPress={() => set('senior_only', !d.senior_only)} />
          {(['draft', 'published'] as const).map((s) => (
            <Chip key={s} label={`${STATUS_LABEL[s]}로 저장`} on={d.status === s} onPress={() => set('status', s)} />
          ))}
        </View>
        <Field label="운영 메모 (앱에 안 보임)" value={d.memo} onChangeText={(v) => set('memo', v)} />
        {!!error && <Text style={{ color: '#E5484D', fontSize: 13 }}>{error}</Text>}
        <View style={[styles.wrap, { justifyContent: 'flex-end' }]}>
          <Btn label="취소" onPress={onCancel} />
          <Btn label={busy ? '저장 중…' : '저장'} onPress={submit} lit disabled={busy} />
        </View>
      </View>
      <Text style={{ color: t.muted, fontSize: 11, marginTop: 8 }}>발행으로 저장하면 앱이 다음에 켜질 때 바로 보여요.</Text>
    </Card>
  );
}

/** 가상의 사용자를 골라서 앱 홈에 어떤 추천 3개가 뜨는지 본다 */
const PERSONAS = [
  { name: '1학년 · 콘텐츠', grade: '1학년', fields: ['콘텐츠/미디어'], kinds: ['대외활동'] },
  { name: '3학년 · 데이터/AI', grade: '3학년', fields: ['데이터/AI', '개발/IT'], kinds: ['인턴', '공모전'] },
  { name: '4학년 · 금융', grade: '4학년 이상', fields: ['금융/경제'], kinds: ['인턴'] },
  { name: '분야 미선택', grade: '', fields: [], kinds: [] },
];
function Preview({ rows }: { rows: PickRow[] }) {
  const t = useT();
  const [grade, setGrade] = useState<string>(PERSONAS[0].grade);
  const [fields, setFields] = useState<string[]>(PERSONAS[0].fields);
  const [kinds, setKinds] = useState<string[]>(PERSONAS[0].kinds);
  const pool = useMemo(() => rows.map(rowToPick), [rows]);
  const result = picksFor(fields, kinds, (d) => diffDays(d) >= 0, grade, [], 3, pool);
  const toggle = (list: string[], set: (v: string[]) => void, v: string) => set(list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  return (
    <Card title="HOME PREVIEW" right={<Caps color={result.length < 3 ? '#E5484D' : t.muted}>{`${result.length} / 3`}</Caps>}>
      <View style={[styles.wrap, { marginBottom: 8 }]}>
        {PERSONAS.map((p) => (
          <Chip key={p.name} label={p.name} on={grade === p.grade && fields.join() === p.fields.join()} onPress={() => { setGrade(p.grade); setFields(p.fields); setKinds(p.kinds); }} />
        ))}
      </View>
      <View style={[styles.wrap, { marginBottom: 6 }]}>
        {GRADES.map((g) => <Chip key={g} label={g} on={grade === g} onPress={() => setGrade(grade === g ? '' : g)} />)}
      </View>
      <View style={[styles.wrap, { marginBottom: 6 }]}>
        {FIELDS.map((f) => <Chip key={f} label={f} on={fields.includes(f)} onPress={() => toggle(fields, setFields, f)} />)}
      </View>
      <View style={[styles.wrap, { marginBottom: 10 }]}>
        {KINDS.map((k) => <Chip key={k} label={k} on={kinds.includes(k)} onPress={() => toggle(kinds, setKinds, k)} />)}
      </View>
      {result.length === 0 && <Text style={{ color: '#E5484D', fontSize: 13 }}>이 사용자에게는 추천이 하나도 안 떠요.</Text>}
      {result.map((p, i) => (
        <View key={p.link} style={[styles.prevRow, { borderColor: t.line }]}>
          <Text style={{ color: t.muted, fontSize: 12, width: 16 }}>{i + 1}</Text>
          <View style={{ flex: 1 }}>
            <Text style={{ color: t.text, fontSize: 13, fontWeight: '600' }} numberOfLines={1}>{p.title}</Text>
            <Text style={{ color: t.sub, fontSize: 11 }}>{[p.host, p.category, `점수 ${p.score}`].filter(Boolean).join(' · ')}</Text>
          </View>
          <Text style={{ color: t.text, fontSize: 12 }}>D-{diffDays(p.deadline)}</Text>
        </View>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  page: { padding: 28, gap: 16, maxWidth: 1120, width: '100%', alignSelf: 'center' },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 12 },
  h1: { fontSize: 26, fontWeight: '700', marginTop: 4 },
  p: { fontSize: 14, lineHeight: 21 },
  card: { borderWidth: 1, borderRadius: 18, padding: 18 },
  cardHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 8 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  cols: { flexDirection: 'row', flexWrap: 'wrap', gap: 16 },
  input: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 9, fontSize: 14 },
  btn: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 14, paddingVertical: 7 },
  chip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
  stat: { borderWidth: 1, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 10, minWidth: 120, gap: 2 },
  statNum: { fontSize: 28, fontWeight: '300' },
  covRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 7 },
  covTrack: { flex: 1, height: 8, borderRadius: 4, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderTopWidth: 1, flexWrap: 'wrap' },
  status: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5, minWidth: 64, alignItems: 'center' },
  prevRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8, borderTopWidth: 1 },
});
