import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BreathingDot, LightOn } from '@/components/ln/light';
import { FlyDot, LiveTag, Ring, SaveButton, TimeRail, Toast } from '@/components/ln/motion';
import { ChromeText } from '@/components/ln/chrome';
import { Text } from '@/components/ln/text';
import { Caps, DDay, OutlineButton, Row, SectionHead, Sparkle, Wordmark } from '@/components/ln/ui';
import { useT } from '@/lib/colors';
import { diffDays } from '@/lib/date';
import { HEADING } from '@/lib/fonts';
import { PICKS_META, picksFor } from '@/lib/picks';
import { useRemoteContent } from '@/lib/remote';
import { subj } from '@/lib/korean';
import { gapFields, skillCounts } from '@/lib/path';
import { datedSchedules, useStore } from '@/lib/store';
import { FIELD_SKILL } from '@/lib/types';
import { useSaveToggle } from '@/lib/use-save';
import { SchoolIcon } from '@/components/ln/icons';
import { Aurora, Glass } from '@/components/ln/glass';
import { HoldButton, OrbitRing, StepTrack } from '@/components/ln/orbit';
import { doneLabel, doneOf, pickFocus, prepKind, ringCandidates, shortName, stepsOf } from '@/lib/prep';
import { LightBurst } from '@/components/ln/light';
import { showSheet } from '@/components/ln/sheet';
import { buildStars, semesterOf } from '@/lib/path';
import { daysLeft, isDue, starsIn, useSky } from '@/lib/sky';
import { groupOf } from '@/lib/store';
import { isSchool } from '@/lib/types';

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const DAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
const WEEKDAY = ['일', '월', '화', '수', '목', '금', '토'];

function koDate(ymd: string) {
  const [y, m, d] = ymd.split('-').map(Number);
  return `${m}월 ${d}일 ${WEEKDAY[new Date(y, m - 1, d).getDay()]}요일`;
}

const KIND_EN: Record<string, string> = { apply: 'DEADLINE', interview: 'INTERVIEW', result: 'RESULT', activity: 'ACTIVITY', school: 'SCHOOL' };
const MON = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const DOW = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
const enDate = (ymd: string) => {
  const [y, m, d] = ymd.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return `${MON[m - 1]} ${d} ${DOW[dt.getDay()]}`;
};

export default function Home() {
  const t = useT();
  const now = new Date();
  const { postings, addPosting, profile, forecasts, updatePosting } = useStore();
  useRemoteContent();
  const gaps = gapFields(profile?.fields ?? [], skillCounts(postings));
  const soonForecasts = forecasts.filter((f) => diffDays(f.date) >= 0 && diffDays(f.date) <= 45);
  const picks = picksFor(profile?.fields ?? [], profile?.kinds ?? [], (d) => diffDays(d) >= 0, profile?.grade ?? '', gaps);
  const savedLinks = new Set(postings.map((p) => p.link));
  const { fly, toast, msg, isSaved, toggle: savePick } = useSaveToggle('불 하나 켜짐 · 시간 축에 올렸어요');

  const picksBlock = picks.length > 0 && (
    <Glass style={styles.picks} pad={0}>
      <View style={{ paddingHorizontal: 16, paddingTop: 14, paddingBottom: 2 }}>
      <SectionHead label={profile?.fields.length ? 'PICKED FOR YOU' : 'LIGHTNOW PICKS'} right={<Caps color={t.muted}>{PICKS_META.week}</Caps>} />
      {picks.map((p, i) => {
        const saved = isSaved(p.link);
        return (
          <View key={p.link}>
          <Row
            key={p.link}
            title={p.title}
            meta={(() => {
              const gap = p.fields.find((f) => gaps.includes(f));
              if (gap) return `${p.host} · ${FIELD_SKILL[gap]} 역량`;
              return `${p.host} · ${p.category}${p.score >= 2 && p.fields.length ? ' · 내 분야' : ''}`;
            })()}
            right={
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <DDay date={p.deadline} />
                <SaveButton saved={saved} firedAt={fly[p.link]} />
              </View>
            }
            onPress={() => savePick(p)}
            last={i === picks.length - 1}
          />
          <FlyDot trigger={fly[p.link] ?? 0} />
          </View>
        );
      })}
      <Pressable onPress={() => router.push('/picks')} style={styles.more} accessibilityLabel="전체 공고 보기">
        <Caps color={t.text}>MORE</Caps>
        <Text style={{ fontSize: 12, color: t.sub }}>전체 공고 보기  →</Text>
      </Pressable>
      </View>
    </Glass>
  );
  const futureBlock = (
    <>
      {soonForecasts.length > 0 && (
        <View style={styles.picks}>
          <SectionHead label="COMING BACK · 작년 기준" />
          {soonForecasts.map((f, i) => (
            <Row key={f.id} title={f.title} meta={`${f.host} · 작년엔 ${Number(f.date.slice(5, 7))}월`} right={<DDay date={f.date} />} last={i === soonForecasts.length - 1} />
          ))}
        </View>
      )}
      {profile?.goal ? (
        <Pressable onPress={() => router.push('/my')} style={[styles.goal, { borderTopColor: t.line }]}>
          <Caps>HEADING TO</Caps>
          <Text style={[styles.goalText, { color: t.soft }]}>{profile.goal}</Text>
        </Pressable>
      ) : null}
    </>
  );
  
  const upcoming = datedSchedules(postings).filter((s) => diffDays(s.date) >= 0);
  // 링 규칙: 준비가 남은 일정 중 (날짜 - 준비 기간)이 가장 이른 것. 위성을 누르면 그걸로 바꿈
  const [focusKey, setFocusKey] = useState<string | null>(null);
  const cands = ringCandidates(upcoming, postings);
  const hero = cands.find((x) => x.key === focusKey) ?? pickFocus(upcoming, postings) ?? null;
  const days = hero ? diffDays(hero.date) : 0;
  const sats = [
    ...cands
      .filter((x) => diffDays(x.date) <= 30)
      .map((x) => ({ key: x.key, days: diffDays(x.date), school: false, focus: x.key === hero?.key, onPress: () => setFocusKey(x.key) })),
    // 학사 일정은 흐린 점으로만
    ...upcoming.filter((x) => x.school && diffDays(x.date) <= 30).map((x) => ({ key: x.key, days: diffDays(x.date), school: true, focus: false, faint: true })),
  ];
  const nowMs = Date.now();
  const rail = upcoming
    .filter((s) => diffDays(s.date) <= 21)
    .map((s) => {
      const post = postings.find((p) => p.id === s.postingId);
      const fresh = !!post && nowMs - post.createdAt < 4000;
      return {
        key: s.key,
        label: shortName({ title: s.postingTitle, shortName: post?.shortName }, 8),
        days: diffDays(s.date),
        fresh,
        school: s.school,
        onPress: () => router.push({ pathname: '/posting/[id]', params: { id: s.postingId } }),
      };
    });
  // 링: 마감 30일 전부터 차오른다. 가까울수록 꽉 찬다
  const elapsed = hero ? Math.min(1, Math.max(0.03, 1 - days / 30)) : 0;

  // 대시보드 숫자
  const weekCount = upcoming.filter((s) => diffDays(s.date) <= 7).length;
  const activeCount = postings.filter((p) => !isSchool(p.category) && groupOf(p) !== 'archive' && p.status !== 'interest').length;
    const sky = useSky();
  const kinds = starsIn(buildStars(postings).flatMap((b) => b.stars), sky.period).map((x) => x.kind);
  const pLeft = daysLeft(sky.period);
  const pSpan = Math.max(1, sky.period.end - sky.period.start);
  const pDone = Math.min(1, Math.max(0, (nowMs - sky.period.start) / pSpan));
  // 기간이 끝났으면 별자리 공개 화면으로
  useFocusEffect(
    useCallback(() => {
      if (isDue(sky.period, sky.past)) router.push({ pathname: '/reveal', params: { id: sky.period.id } });
    }, [sky.period, sky.past]),
  );

  // 맨 위 카드의 버튼 한 번으로 다음 단계
  const [burst, setBurst] = useState(0);
  const [burstMsg, setBurstMsg] = useState('');
  const heroPost = hero ? postings.find((p) => p.id === hero.postingId) : undefined;
  const fire = (m: string) => {
    setBurstMsg(m);
    setBurst((n) => n + 1);
  };
  const steps = hero ? stepsOf(hero) : [];
  const done = hero ? doneOf(heroPost, hero) : 0;
  const kind = hero ? prepKind(hero) : 'activity';
  // 별이 탭바의 나의 우주로 날아간다
  const [starFly, setStarFly] = useState(0);
  const complete = () => {
    if (!heroPost || !hero) return;
    if (kind === 'school') {
      updatePosting(heroPost.id, { done: true });
      fire('별 하나 켜짐');
      setStarFly((n) => n + 1);
    } else if (kind === 'apply') {
      if (heroPost.status === 'interest') updatePosting(heroPost.id, { status: 'applied' });
      fire('제출 완료 · 별 하나 켜짐');
      setStarFly((n) => n + 1);
    } else if (kind === 'result') {
      showSheet({
        title: heroPost.title,
        message: '결과가 어떻게 나왔어요?',
        options: [
          { label: '합격', lit: true, onPress: () => { updatePosting(heroPost.id, { status: 'passed' }); fire('합격 · 가장 밝은 별'); setStarFly((n) => n + 1); } },
          { label: '불합격', onPress: () => updatePosting(heroPost.id, { status: 'failed' }) },
          { label: '아직 발표 전', onPress: () => updatePosting(heroPost.id, { prep: { ...(heroPost.prep ?? {}), [hero.key]: 0 } }) },
        ],
      });
    } else {
      fire('준비 끝');
    }
    setFocusKey(null);
  };
  const advance = () => {
    if (!heroPost || !hero) return;
    const next = done + 1;
    updatePosting(heroPost.id, { prep: { ...(heroPost.prep ?? {}), [hero.key]: next } });
    if (next >= steps.length) complete();
  };
    const action =
    !heroPost || done >= steps.length
      ? null
      : {
          label: doneLabel(steps[done]),
          run: advance,
        };
  // 앞으로 14일 마감 개수
  const load = Array.from({ length: 14 }, (_, i) => upcoming.filter((s) => diffDays(s.date) === i).length);
  const loadLabels = load.map((_, i) => WEEKDAY[new Date(now.getFullYear(), now.getMonth(), now.getDate() + i).getDay()]);
  const peak = load.indexOf(Math.max(...load));
  const peakDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + peak);
  const loadMsg =
    load[peak] >= 2
      ? `${peak === 0 ? '오늘' : peak === 1 ? '내일' : `${peakDate.getMonth() + 1}/${peakDate.getDate()} ${WEEKDAY[peakDate.getDay()]}요일`}이 가장 바빠요`
      : load.some((v) => v) ? '2주 동안 몰린 날 없이 고르게' : '2주 동안 마감이 없어요';

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: t.bg }]} edges={['top']}>
      <Aurora />
      <View style={styles.header}>
        <Wordmark size={30} />
        <View style={{ alignItems: 'flex-end', gap: 4 }}>
          <Text style={[styles.today, { color: t.text }]}>{`${DAYS[now.getDay()]} ${MONTHS[now.getMonth()]} ${now.getDate()}`}</Text>
          <LiveTag
            label={
              `30일 안에 ${cands.filter((x) => diffDays(x.date) <= 30).length}개`
            }
          />
        </View>
      </View>

      {hero || upcoming.length ? (
        <ScrollView contentContainerStyle={styles.content}>
          {/* 핵심 링: 안쪽은 준비 단계, 바깥 궤도는 다가오는 마감들 */}
          {hero ? (
            <View style={styles.hero}>
              <OrbitRing steps={steps.length} done={done} sats={sats}>
                <Pressable onPress={() => router.push({ pathname: '/posting/[id]', params: { id: hero.postingId } })} style={{ alignItems: 'center' }}>
                  <Caps>NEXT TO LIGHT</Caps>
                  <Text style={[styles.dnum, { color: t.text }]}>{days === 0 ? 'D-DAY' : `D-${days}`}</Text>
                  <Caps color={t.sub}>{done >= steps.length ? 'READY' : `STEP ${done + 1} / ${steps.length}`}</Caps>
                </Pressable>
              </OrbitRing>
              <Pressable onPress={() => router.push({ pathname: '/posting/[id]', params: { id: hero.postingId } })} style={{ alignItems: 'center', gap: 6, paddingHorizontal: 16 }}>
                <Caps color={t.sub}>{`${KIND_EN[kind]} · ${enDate(hero.date)}`}</Caps>
                <Text style={[styles.heroName, { color: t.text }]} numberOfLines={1} adjustsFontSizeToFit>
                  {shortName({ title: hero.postingTitle, shortName: heroPost?.shortName }, 16)}
                </Text>
              </Pressable>
              {steps.length > 1 && <StepTrack steps={steps} done={done} />}
              {action ? <HoldButton label={action.label} onDone={action.run} /> : null}
              {focusKey && (
                <Caps onPress={() => setFocusKey(null)} color={t.muted}>
                  가장 급한 일정으로 돌아가기
                </Caps>
              )}
            </View>
          ) : (
            <View style={styles.hero}>
              <OrbitRing steps={1} done={0} sats={sats}>
                <Caps>NEXT TO LIGHT</Caps>
                <Text style={[styles.heroName, { color: t.text, marginTop: 8 }]}>준비할 도전 없음</Text>
              </OrbitRing>
              <Pressable onPress={() => router.push('/picks')} style={({ pressed }) => [styles.act, { borderColor: t.dark ? 'transparent' : 'rgba(38,36,33,0.2)' }, pressed && { transform: [{ scale: 0.96 }] }]}>
                <Text style={{ fontSize: 15, fontWeight: '600', color: '#262421' }}>다음 도전 찾기</Text>
              </Pressable>
            </View>
          )}

          {rail.length > 0 && (
            <Glass style={{ marginTop: 10 }}>
              <SectionHead label="TIME RAIL" right={<Caps color={t.muted}>{`${rail.length} LIGHTS · 21D`}</Caps>} />
              <View style={{ marginTop: 6 }}>
                <TimeRail items={rail} />
              </View>
            </Glass>
          )}
          {picksBlock}
          {futureBlock}
        </ScrollView>
      ) : (
        <ScrollView contentContainerStyle={styles.emptyScroll}>
        <View style={styles.empty}>
          <View>
            <Text style={[styles.emptyL, { color: t.line2 }]}>L</Text>
            <View style={styles.emptyDot}>
              <BreathingDot size={6} />
            </View>
          </View>
          <Text style={[styles.emptyTitle, { color: t.text }]}>아직 켜진 불이 없어요</Text>
          <Text style={[styles.emptyBody, { color: t.sub }]}>
            내 학교 학사일정이나{'\n'}공고 링크부터 켜 봐요
          </Text>
          <View style={{ width: 200, marginTop: 26, gap: 10 }}>
            {!profile?.school && <OutlineButton label="내 학교 일정 켜기" lit onPress={() => router.push('/school')} />}
            <OutlineButton label="+ 공고 · 마감 추가" onPress={() => router.push('/posting/new')} />
          </View>
        </View>
        {picksBlock}
        {futureBlock}
        </ScrollView>
      )}
      <Toast trigger={toast} message={msg} />
      <LightBurst trigger={burst} message={burstMsg} />
      <FlyStar trigger={starFly} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 22, paddingTop: 12 },
  today: { fontFamily: HEADING, fontSize: 20, letterSpacing: 0.5 },
  content: { paddingHorizontal: 20, paddingBottom: 130 },
  hero: { alignItems: 'center', paddingTop: 6, paddingBottom: 22, gap: 12 },
  dnum: { fontFamily: HEADING, fontSize: 64, lineHeight: 72, marginVertical: 2 },
  heroName: { fontFamily: HEADING, fontSize: 24, lineHeight: 31, textAlign: 'center', letterSpacing: -0.6 },
  steps: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 6 },
  step: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 11, paddingVertical: 6 },
  numberWrap: { flexDirection: 'row', alignItems: 'flex-start', marginTop: 8 },
  number: { fontFamily: HEADING, fontSize: 104, lineHeight: 112 },
  numberDot: { marginTop: 26, marginLeft: 4 },
  heroTitleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginTop: 20 },
  heroTitle: { fontSize: 18, fontWeight: '400', textAlign: 'center', flexShrink: 1 },
  heroMeta: { fontSize: 12, marginTop: 2 },
  emptyScroll: { flexGrow: 1, paddingHorizontal: 26, paddingBottom: 40 },
  empty: { flexGrow: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 80 },
  picks: { marginTop: 10 },
  kpis: { flexDirection: 'row', gap: 8, marginTop: 10 },
  act: { backgroundColor: '#FFEE6E', borderWidth: 1, borderRadius: 999, paddingHorizontal: 28, minHeight: 44, alignItems: 'center', justifyContent: 'center', shadowColor: '#FFEE6E', shadowOpacity: 0.6, shadowRadius: 12, shadowOffset: { width: 0, height: 0 } },
  kpiN: { fontFamily: HEADING, fontSize: 30, lineHeight: 36, marginTop: 4 },
  kpiS: { fontSize: 11 },
  prog: { height: 6, borderRadius: 3, marginTop: 6, overflow: 'hidden' },
  progFill: { height: 6, borderRadius: 3, borderWidth: 1 },
  goal: { marginTop: 40, paddingTop: 18, borderTopWidth: StyleSheet.hairlineWidth, gap: 6, alignItems: 'center' },
  goalText: { fontSize: 14, textAlign: 'center' },
  chip: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, minHeight: 30, justifyContent: 'center' },
  more: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 44, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: 'rgba(128,128,128,0.25)' },
  glass: { borderRadius: 22, borderWidth: 1, paddingHorizontal: 16, paddingTop: 14, paddingBottom: 2 },
  picksHead: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  emptyL: { fontFamily: HEADING, fontSize: 120, lineHeight: 128 },
  emptyDot: { position: 'absolute', right: -6, top: 26 },
  emptyTitle: { fontSize: 16, fontWeight: '400', marginTop: 20 },
  emptyBody: { fontSize: 13, textAlign: 'center', lineHeight: 21, marginTop: 8 },
});

/** 링 가운데에서 탭바의 나의 우주(오른쪽 아래)로 별 하나가 날아간다 */
function FlyStar({ trigger }: { trigger: number }) {
  const { width, height } = useWindowDimensions();
  const p = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!trigger) return;
    p.setValue(0);
    Animated.timing(p, { toValue: 1, duration: 1100, easing: Easing.inOut(Easing.cubic), useNativeDriver: true }).start();
  }, [trigger, p]);
  if (!trigger) return null;
  const sx = width / 2 - 14;
  const sy = 250;
  const ex = width - 70;
  const ey = height - 70;
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        opacity: p.interpolate({ inputRange: [0, 0.1, 0.85, 1], outputRange: [0, 1, 1, 0] }),
        transform: [
          { translateX: p.interpolate({ inputRange: [0, 1], outputRange: [sx, ex] }) },
          { translateY: p.interpolate({ inputRange: [0, 0.4, 1], outputRange: [sy, sy + 40, ey] }) },
          { scale: p.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0.4, 1.4, 0.6] }) },
        ],
      }}>
      <Sparkle size={28} />
    </Animated.View>
  );
}
