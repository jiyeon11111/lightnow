import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ConstellationArt, ScatterSky } from '@/components/ln/sky';
import { Aurora, Glass } from '@/components/ln/glass';
import { useCountUp } from '@/components/ln/motion';
import { GradesView } from '@/components/ln/grades';
import { testNotify, turnOffNotify, turnOnNotify, useNotifyEnabled } from '@/lib/notify';
import { showSheet } from '@/components/ln/sheet';
import { Text, TextInput } from '@/components/ln/text';
import { Caps, Row, Wordmark } from '@/components/ln/ui';
import { useT } from '@/lib/colors';
import { HEADING } from '@/lib/fonts';
import { ChromeText } from '@/components/ln/chrome';
import { buildPath, buildStars, gapFields, semesterOf, skillCounts, totalLights } from '@/lib/path';
import { daysLeft, periodPresets, shapeFor, skyFor, starsIn, useSky } from '@/lib/sky';
import { FIELD_SKILL } from '@/lib/types';
import { isSample } from '@/lib/sample';
import { useStore } from '@/lib/store';

/** 마이: 내가 쌓아 온 것(나의 길, 역량 지도)과 앞으로(목표, 내년 예고) */
export default function My() {
  const t = useT();
  const { postings, profile, setProfile, addSample, removeSample } = useStore();
  const hasSample = postings.some(isSample);
  const [editing, setEditing] = useState<'name' | 'goal' | null>(null);
  const [draft, setDraft] = useState('');

  const path = buildPath(postings);
  const lights = totalLights(path);
  const notifyOn = useNotifyEnabled();
  const shown = useCountUp(lights);
  const bands = buildStars(postings);
  const now = semesterOf(Date.now());
  const curKey = now.key;
  const curBand = bands.find((b) => b.key === curKey);
  const curKinds = useMemo(() => (curBand?.stars ?? []).map((x) => x.kind).slice(0, 24), [curBand]);
  const prevLights = bands.find((b) => b.order < now.order)?.lights;
  const delta = prevLights === undefined ? null : curKinds.length - prevLights;
  const [mode, setMode] = useState<'path' | 'grades'>('path');
  const sky = useSky();
  const who = profile?.name ?? '';
  const allStars = useMemo(() => bands.flatMap((b) => b.stars), [bands]);
  const pKinds = starsIn(allStars, sky.period).map((x) => x.kind).slice(0, 24);
  const left = daysLeft(sky.period);
  // 지난 별자리: 공개한 기간 + (기록만 있는) 지난 학기
  const past = [
    ...sky.past.map((r) => {
      const kinds = starsIn(allStars, r).map((x) => x.kind).slice(0, 24);
      return { key: r.id, sub: r.title, kinds, shape: shapeFor(r, r.count, who) };
    }),
    ...bands
      .filter((b) => b.order < now.order && !sky.past.some((r) => r.id === b.key))
      .map((b) => {
        const kinds = b.stars.map((x) => x.kind).slice(0, 24);
        return { key: b.key, sub: b.sub, kinds, shape: skyFor(b.key, kinds.length, undefined, who).shape };
      }),
  ];
  const changePeriod = () =>
    showSheet({
      title: '언제까지 모아 볼까요?',
      message: '정한 날이 되면 그동안 켠 별로 나만의 별자리를 공개해요.',
      options: periodPresets().map((o) => ({ label: o.label, onPress: () => sky.startPeriod(o.title, o.end) })),
    });
  const [winW, setWinW] = useState(300);
  const counts = skillCounts(postings);
  const earned = Object.entries(counts).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]);
  const gaps = gapFields(profile?.fields ?? [], counts);

  const save = () => {
    if (profile && editing) {
      const v = draft.trim();
      if (editing === 'name' && v) setProfile({ ...profile, name: v.slice(0, 12) });
      if (editing === 'goal') setProfile({ ...profile, goal: v.slice(0, 40) });
    }
    setEditing(null);
  };
  const startEdit = (k: 'name' | 'goal') => {
    setDraft((k === 'name' ? profile?.name : profile?.goal) ?? '');
    setEditing(k);
  };
  const redo = () =>
    showSheet({
      title: '처음 설정을 다시 할까요?',
      message: '학교, 학년, 관심 분야를 새로 골라요. 저장한 공고와 기록은 그대로 남아요.',
      options: [{ label: '다시 설정하기', lit: true, onPress: () => setProfile(null) }],
    });
  const edit = () =>
    showSheet({
      title: '내 정보 수정',
      options: [
        { label: '이름 바꾸기', onPress: () => startEdit('name') },
        { label: '목표 바꾸기', onPress: () => startEdit('goal') },
        { label: '학교 · 학년 · 관심 분야 다시 고르기', onPress: redo },
      ],
    });

  const input = (placeholder: string) => (
    <TextInput
      value={draft}
      onChangeText={setDraft}
      autoFocus
      placeholder={placeholder}
      placeholderTextColor={t.muted}
      onSubmitEditing={save}
      onBlur={save}
      returnKeyType="done"
      style={[styles.input, { color: t.text, borderBottomColor: t.text }]}
    />
  );

  const soon = <Caps color={t.muted}>준비 중</Caps>;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: t.bg }]} edges={['top']}>
      <Aurora />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {/* 위쪽: 왼쪽 나 / 오른쪽 켠 불 */}
        <View style={styles.headTop}>
          <View />
          <Caps onPress={edit}>수정</Caps>
        </View>
        <View style={styles.headRow}>
          <View style={{ flex: 1, gap: 2 }}>
            <ChromeText style={styles.me}>My Universe</ChromeText>
            {editing === 'name' ? (
              input('이름')
            ) : (
              <Text style={[styles.name, { color: t.text }]} onPress={() => startEdit('name')} numberOfLines={1}>
                {profile?.name || '이름 없음'}
              </Text>
            )}
            <Text style={[styles.meta, { color: t.sub }]} numberOfLines={1}>
              {[profile?.school ?? '학교 선택 안 함', profile?.grade].filter(Boolean).join(' · ')}
            </Text>
          </View>
        </View>

        {editing === 'goal' && (
          <View style={styles.goal}>
            <Text style={[styles.goalLabel, { color: t.sub }]}>HEADING TO</Text>
            {input('예: 핀테크 서비스 기획자 · 2028 취업')}
          </View>
        )}

        {/* 길 | 학점 */}
        <View style={[styles.seg, { borderColor: t.line2 }]}>
          {(['path', 'grades'] as const).map((m) => {
            const on = mode === m;
            return (
              <Pressable key={m} onPress={() => setMode(m)} style={[styles.segItem, on && { backgroundColor: t.text }]}>
                <Text style={{ fontSize: 13, color: on ? t.bg : t.sub, fontWeight: on ? '500' : '400' }}>{m === 'path' ? '나의 우주' : '학점'}</Text>
              </Pressable>
            );
          })}
        </View>

        {mode === 'grades' ? (
          <GradesView profile={profile} />
        ) : (
          <>
            {/* 지금 모으는 하늘: 별자리는 끝나는 날 공개 */}
            <View style={styles.window}>
              <View style={styles.between}>
                <Text style={{ fontSize: 10, letterSpacing: 2, color: SKY.sub }}>{sky.period.title}</Text>
                <Text style={{ fontSize: 11, color: SKY.lemon }}>{left > 0 ? `D-${left} 공개` : '오늘 공개'}</Text>
              </View>
              <View style={{ marginHorizontal: -8, marginTop: 4 }} onLayout={(e) => setWinW(e.nativeEvent.layout.width)}>
                <ScatterSky kinds={pKinds} width={winW} height={200} seed={sky.period.id} ivory={SKY.text} />
              </View>
              <View style={[styles.between, { alignItems: 'flex-end' }]}>
                <View style={{ gap: 3, flex: 1 }}>
                  <Text style={{ fontFamily: HEADING, fontSize: 22, lineHeight: 28, color: SKY.text }}>{pKinds.length ? '어떤 별자리가 될까요' : '첫 별을 켜 봐요'}</Text>
                  <Text style={{ fontSize: 11, color: SKY.sub }}>{`${new Date(sky.period.end).getMonth() + 1}월 ${new Date(sky.period.end).getDate()}일에 이어져요`}</Text>
                </View>
                <Text style={{ fontFamily: HEADING, fontSize: 30, lineHeight: 34, color: SKY.text }}>
                  {pKinds.length}
                  <Text style={{ fontSize: 13, color: SKY.sub }}> STARS</Text>
                </Text>
              </View>
            </View>

            {/* 기간 */}
            <Glass style={{ marginTop: 10 }} pad={0}>
              <Pressable onPress={changePeriod} style={styles.goalRow}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={{ fontSize: 14, color: t.text }}>{`모으는 기간 · ${sky.period.title}`}</Text>
                  <Text style={{ fontSize: 11, color: t.sub }}>{sky.custom ? '끝나는 날 별자리 카드를 보여줘요' : '따로 안 정하면 이번 학기 끝에 공개돼요'}</Text>
                </View>
                <View style={[styles.setBtn, { borderWidth: 1, borderColor: t.line2 }]}>
                  <Text style={{ fontSize: 13, color: t.text }}>바꾸기</Text>
                </View>
              </Pressable>
            </Glass>
            <Text style={[styles.summary, { color: t.sub }]}>
              {`지금까지 켠 불 ${shown}`}
              {delta !== null ? `  ·  지난 학기보다 ${delta >= 0 ? '+' : ''}${delta}` : ''}
            </Text>

            {/* 지난 학기들의 별자리 = 나의 우주 */}
            <Caps style={styles.group}>MY UNIVERSE · 지난 별자리</Caps>
            {past.length ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -22 }} contentContainerStyle={{ paddingHorizontal: 22, gap: 10 }}>
                {past.map((b) => (
                    <Pressable key={b.key} onPress={() => router.push({ pathname: '/recap', params: { key: b.key } })} style={styles.mini}>
                      <ConstellationArt shape={b.shape} kinds={b.kinds} width={132} height={120} ivory={SKY.text} pad={14} />
                      <Text style={{ fontSize: 14, color: SKY.lemon, marginTop: 2 }} numberOfLines={1}>{b.shape.ko}</Text>
                      <Text style={{ fontSize: 10, color: SKY.sub }} numberOfLines={1}>{`${b.sub} · ${b.kinds.length}`}</Text>
                    </Pressable>
                ))}
              </ScrollView>
            ) : (
              <Text style={[styles.empty, { color: t.muted }]}>기간이 끝날 때마다 공개된 별자리가 여기 하나씩 떠요</Text>
            )}

            {/* 쌓은 역량 */}
            <Caps style={styles.group}>SKILLS EARNED · 쌓은 역량</Caps>
            <View style={styles.chips}>
              {earned.map(([k, n]) => (
                <View key={k} style={[styles.skillOut, { borderColor: t.line2 }]}>
                  <Text style={{ fontSize: 12, color: t.text }}>
                    {k} <Text style={{ fontFamily: HEADING, color: t.litText }}>{n}</Text>
                  </Text>
                </View>
              ))}
              {gaps.map((f) => (
                <View key={f} style={[styles.skillOut, { borderColor: t.line2, borderStyle: 'dashed' }]}>
                  <Text style={{ fontSize: 12, color: t.muted }}>{`${FIELD_SKILL[f]} 비어 있음`}</Text>
                </View>
              ))}
              {earned.length === 0 && gaps.length === 0 && <Text style={[styles.empty, { color: t.muted }]}>합격한 활동에 역량을 달면 여기 쌓여요</Text>}
            </View>

          </>
        )}

        {/* 설정 */}
        <Caps style={styles.group}>SETTINGS</Caps>
        <Row title="학교 학사일정" meta={profile?.school ?? '선택 안 함'} right={<Caps color={t.text}>›</Caps>} onPress={() => router.push('/school')} />
        <Row title="처음 설정 다시 하기" meta="학교 · 학년 · 관심 분야" right={<Caps color={t.text}>›</Caps>} onPress={redo} />
        <Row
          title="마감 알림"
          meta={Platform.OS === 'web' ? '아이폰 앱에서 켤 수 있어요' : notifyOn ? 'D-3 · D-1 · 당일 오전 9시에 알려줘요' : 'D-3 · D-1 · 당일 오전 9시'}
          right={<Caps color={notifyOn ? t.litText : t.text}>{notifyOn ? '켜짐' : '켜기'}</Caps>}
          onPress={() =>
            Platform.OS === 'web'
              ? undefined
              : notifyOn
                ? showSheet({
                    title: '마감 알림',
                    options: [
                      { label: '5초 뒤 테스트 알림 받기', onPress: testNotify },
                      { label: '알림 끄기', danger: true, onPress: turnOffNotify },
                    ],
                  })
                : turnOnNotify().then((ok) => {
                    if (!ok) showSheet({ title: '알림이 꺼져 있어요', message: '아이폰 설정 > 알림 > Expo Go(또는 LightNow)에서 알림을 허용해 주세요.', options: [] });
                  })
          }
        />
        <Row
          title="예시 기록"
          meta={hasSample ? '시연용 예시가 들어가 있어요' : '지난·이번 학기 예시로 별자리와 카드를 미리 봐요'}
          right={<Caps color={t.text}>{hasSample ? '빼기' : '채우기'}</Caps>}
          onPress={() => (hasSample ? removeSample() : addSample())}
        />
        <Row title="별자리 공개 미리 보기" meta="기간이 끝나는 날 보게 될 화면" right={<Caps color={t.text}>›</Caps>} onPress={() => router.push({ pathname: '/reveal', params: { preview: '1' } })} />
        <Row title="로그인" right={soon} last />

        <View style={styles.about}>
          <Wordmark size={22} />
          <Caps>VERSION 0.1</Caps>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const SKY = { text: '#F4F3EF', sub: '#9C988F', lemon: '#FFEE6E' };

const styles = StyleSheet.create({
  window: { marginTop: 20, borderRadius: 26, padding: 18, backgroundColor: '#141417', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)', overflow: 'hidden' },
  goalRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 12 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  stepBtn: { width: 32, height: 32, borderRadius: 16, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  setBtn: { borderRadius: 999, paddingHorizontal: 16, paddingVertical: 8 },
  summary: { fontSize: 12, marginTop: 12, marginLeft: 2 },
  mini: { width: 156, borderRadius: 20, padding: 12, backgroundColor: '#141417', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  safe: { flex: 1 },
  content: { paddingHorizontal: 22, paddingTop: 10, paddingBottom: 130 },
  headTop: { flexDirection: 'row', justifyContent: 'space-between' },
  headRow: { flexDirection: 'row', alignItems: 'flex-end', marginTop: 4, gap: 16 },
  me: { fontFamily: HEADING, fontSize: 46, lineHeight: 52 },
  lightsHero: { alignItems: 'center', borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth, paddingVertical: 22, marginBottom: 22 },
  pathHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  name: { fontSize: 20, lineHeight: 28, fontWeight: '500', marginTop: 12 },
  meta: { fontSize: 12 },
  input: { fontSize: 20, paddingVertical: 4, borderBottomWidth: StyleSheet.hairlineWidth * 2, outlineStyle: 'none', alignSelf: 'stretch' } as object,
  lightsRow: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: 22 },
  seg: { flexDirection: 'row', borderWidth: 1, borderRadius: 999, padding: 3, marginTop: 20 },
  segItem: { flex: 1, alignItems: 'center', justifyContent: 'center', borderRadius: 999, minHeight: 38 },
  delta: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6, marginBottom: 6 },
  card: { borderWidth: 1, borderRadius: 22, padding: 16, marginTop: 4 },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  kindTag: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  cardTitle: { fontSize: 17, marginTop: 10 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 10 },
  skillChip: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 3 },
  skillOut: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  btnRow: { flexDirection: 'row', gap: 8, marginTop: 24 },
  pill: { flex: 1, borderWidth: 1, borderRadius: 999, alignItems: 'center', paddingVertical: 12 },
  lightsNum: { fontFamily: HEADING, fontSize: 76, lineHeight: 82 },
  lightsLabel: { fontSize: 10, letterSpacing: 2, lineHeight: 16, paddingBottom: 10 },
  goal: { marginTop: 22, gap: 8 },
  goalHead: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  goalRule: { width: 18, height: StyleSheet.hairlineWidth * 2 },
  goalLabel: { fontSize: 10, letterSpacing: 3, fontWeight: '400' },
  goalText: { fontSize: 16, lineHeight: 23, fontWeight: '300', letterSpacing: 0.3 },
  group: { marginTop: 36, marginBottom: 10 },
  empty: { fontSize: 12, lineHeight: 19 },
  sem: { flexDirection: 'row', gap: 14, paddingBottom: 22 },
  rail: { position: 'absolute', left: 4, top: 14, bottom: 0, width: StyleSheet.hairlineWidth * 2 },
  node: { width: 9, height: 9, borderRadius: 5, marginTop: 12 },
  semHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  semTitle: { fontSize: 20, lineHeight: 36, fontWeight: '500' },
  semStats: { fontSize: 13, marginTop: 8, marginBottom: 6 },
  item: { paddingVertical: 8, gap: 4 },
  itemHead: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dim: { width: 4, height: 4, borderRadius: 2 },
  itemTitle: { fontSize: 14, flex: 1 },
  itemKind: { fontSize: 11 },
  itemSkills: { fontSize: 11, marginLeft: 12 },
  quote: { borderLeftWidth: 2, paddingLeft: 10, marginLeft: 12, marginTop: 2 },
  quoteText: { fontSize: 12, lineHeight: 18 },
  skillRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  skillName: { fontSize: 14, width: 56 },
  dots: { flexDirection: 'row', gap: 5, flex: 1 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  emptyBar: { flex: 1, height: 8, borderRadius: 4, borderWidth: StyleSheet.hairlineWidth * 2, borderStyle: 'dashed' },
  skillN: { fontSize: 11, minWidth: 40, textAlign: 'right' },
  about: { alignItems: 'center', gap: 6, marginTop: 56 },
});
