import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View } from 'react-native';

import { ChromeText } from '@/components/ln/chrome';
import { showSheet } from '@/components/ln/sheet';
import { Text, TextInput } from '@/components/ln/text';
import { Caps } from '@/components/ln/ui';
import { useT } from '@/lib/colors';
import { HEADING } from '@/lib/fonts';
import { perCourse, planFor, planSemester, ruleFor, summarize, useGrades, type Course } from '@/lib/grades';
import { semesterOf } from '@/lib/path';
import type { Profile } from '@/lib/store';

/** 학년으로 입학 학기부터 지금 학기까지의 학기 목록을 만든다 (예: 2학년 2학기 → 4개) */
function semesterList(grade: string | undefined) {
  const now = semesterOf(Date.now());
  const n = Number((grade ?? '').match(/\d/)?.[0] ?? 0);
  const count = n ? (n - 1) * 2 + (now.term === '2학기' ? 2 : 1) : 4;
  const out: { key: string; label: string; short: string }[] = [];
  let y = now.year;
  let term = now.term === '2학기' ? 2 : 1;
  for (let i = 0; i < Math.min(count, 10); i++) {
    out.unshift({ key: `${y}-${term}`, label: `${y} ${term}학기`, short: `${String(y).slice(2)}-${term}` });
    if (term === 2) term = 1;
    else {
      term = 2;
      y -= 1;
    }
  }
  return out;
}

/** 소수 둘째 자리까지 0에서부터 올라가는 숫자 */
function useCountUpFloat(target: number) {
  const [v, setV] = useState(target);
  const [focusKey, setFocusKey] = useState(0);
  useFocusEffect(useCallback(() => setFocusKey((k) => k + 1), []));
  useEffect(() => {
    const a = new Animated.Value(0);
    const id = a.addListener(({ value }) => setV(value));
    Animated.timing(a, { toValue: target, duration: 1100, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start(() => setV(target));
    return () => {
      a.stopAnimation();
      a.removeListener(id);
    };
  }, [target, focusKey]);
  return v;
}

function glass(dark: boolean) {
  return {
    backgroundColor: dark ? 'rgba(255,255,255,0.035)' : 'rgba(38,36,33,0.03)',
    borderColor: dark ? 'rgba(255,255,255,0.07)' : 'rgba(38,36,33,0.1)',
  };
}

/** 마이 패스 > 학점 */
export function GradesView({ profile }: { profile: Profile | null }) {
  const t = useT();
  const g = useGrades();
  const rule = ruleFor(profile?.school);
  const grad = g.grad ?? rule.grad;
  const sems = useMemo(() => semesterList(profile?.grade), [profile?.grade]);
  const cur = sems[sems.length - 1];

  const sum = summarize(rule, g.courses);
  const shownGpa = useCountUpFloat(sum.gpa);
  const semAll = g.courses.filter((c) => c.sem === cur.key);
  const isSem = g.mode === 'sem';
  const goal = isSem ? g.semTarget : g.target;
  const setGoal = (v: number) => (isSem ? g.setSemTarget(v) : g.setTarget(v));
  const plan = isSem ? planSemester(rule, semAll, g.semTarget) : planFor(rule, g.courses, g.target, grad);
  const nowCourses = semAll.filter((c) => !c.grade);
  // 이번 학기를 목표대로 받으면 누적이 어디까지 가는지
  const remCur = nowCourses.reduce((n, c) => n + c.credits, 0);
  const afterSem = remCur && plan.kind === 'ok' ? (sum.points + plan.need * remCur) / (sum.gradedCredits + remCur) : null;
  const need = plan.kind === 'ok' ? plan.need : plan.kind === 'hard' ? rule.max : 0;
  const mins = plan.kind === 'ok' || plan.kind === 'hard' ? perCourse(rule, nowCourses, need) : {};
  const predicted = summarize(rule, g.courses, true);
  // 필요한 평균이 두 등급 사이면 "A~A+"처럼 보여준다
  const band = (() => {
    if (plan.kind !== 'ok') return { low: '', high: '' };
    const asc = [...rule.letters].sort((x, y) => x.point - y.point);
    const i = asc.findIndex((l) => l.label === plan.letter.label);
    const exact = Math.abs(plan.letter.point - plan.need) < 1e-9;
    return { low: exact || i <= 0 ? '' : asc[i - 1].label, high: plan.letter.label };
  })();
  const semPredicted = summarize(rule, g.courses.filter((c) => c.sem === cur.key), true);

  const progress = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(progress, { toValue: Math.min(1, sum.earned / grad), duration: 900, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }, [progress, sum.earned, grad]);

  const letters = [...rule.letters.map((l) => l.label), 'P'];
  const pickGrade = (c: Course, field: 'grade' | 'expect') =>
    showSheet({
      title: field === 'grade' ? `${c.name} 받은 성적` : `${c.name} 예상 성적`,
      options: [
        ...letters.map((l) => ({ label: l, lit: (field === 'grade' ? c.grade : c.expect) === l, onPress: () => g.updateCourse(c.id, { [field]: l }) })),
        ...(field === 'grade' ? [{ label: '아직 안 나옴 (진행 중)', onPress: () => g.updateCourse(c.id, { grade: null }) }] : []),
      ],
    });
  const courseMenu = (c: Course) =>
    showSheet({
      title: c.name,
      message: `${c.credits}학점 · ${c.major ? '전공' : '교양·일반'}`,
      options: [
        { label: c.grade ? `받은 성적 바꾸기 (${c.grade})` : '받은 성적 넣기', onPress: () => pickGrade(c, 'grade') },
        { label: c.major ? '전공에서 빼기' : '전공 과목으로 표시', onPress: () => g.updateCourse(c.id, { major: !c.major }) },
        { label: '과목 삭제', danger: true, onPress: () => g.removeCourse(c.id) },
      ],
    });
  const gradMenu = () =>
    showSheet({
      title: '졸업 학점',
      message: '학과마다 달라요. 학과 사무실 기준으로 골라 주세요',
      options: [120, 130, 133, 140, 150, 166].map((n) => ({ label: `${n}학점`, lit: n === grad, onPress: () => g.setGrad(n) })),
    });

  // 과목 추가 폼
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [credits, setCredits] = useState(3);
  const [sem, setSem] = useState(cur.key);
  const [grade, setGrade] = useState<string | null>(null);
  const [major, setMajor] = useState(false);
  const add = () => {
    if (!name.trim()) return;
    g.addCourse({ name: name.trim().slice(0, 24), credits, sem, grade, major });
    setName('');
    setGrade(null);
  };

  const sample = () =>
    g.replaceAll([
      { sem: sems[Math.max(0, sems.length - 4)].key, name: '경영학원론', credits: 3, grade: rule.letters[1].label, major: true },
      { sem: sems[Math.max(0, sems.length - 4)].key, name: '글쓰기', credits: 3, grade: rule.letters[2].label },
      { sem: sems[Math.max(0, sems.length - 4)].key, name: '대학영어', credits: 2, grade: rule.letters[0].label },
      { sem: sems[Math.max(0, sems.length - 3)].key, name: '경영통계', credits: 3, grade: rule.letters[3].label, major: true },
      { sem: sems[Math.max(0, sems.length - 3)].key, name: '컴퓨터 프로그래밍', credits: 3, grade: rule.letters[1].label },
      { sem: sems[Math.max(0, sems.length - 2)].key, name: '회계원리', credits: 3, grade: rule.letters[2].label, major: true },
      { sem: sems[Math.max(0, sems.length - 2)].key, name: '데이터 분석 기초', credits: 3, grade: rule.letters[0].label, major: true },
      { sem: cur.key, name: '선형대수', credits: 3, grade: null, major: true },
      { sem: cur.key, name: '머신러닝', credits: 3, grade: null, major: true },
      { sem: cur.key, name: 'AI 개발환경의 이해', credits: 3, grade: null, major: true },
      { sem: cur.key, name: '대학 글쓰기', credits: 2, grade: null },
    ]);

  const history = sems
    .map((s) => ({ ...s, s: summarize(rule, g.courses.filter((c) => c.sem === s.key)) }))
    .filter((x) => x.s.gradedCredits > 0);

  return (
    <View>
      {/* 규칙 한 줄 */}
      <Pressable onPress={gradMenu} style={styles.ruleLine}>
        <Caps>{`${profile?.school ?? '학교 미선택'} · ${rule.max} 만점`}</Caps>
        <Caps color={t.text}>{`졸업 ${grad}학점 ›`}</Caps>
      </Pressable>

      {/* 누적 평점 */}
      <View style={[styles.hero, { borderColor: t.line }]}>
        <View style={styles.gpaRow}>
          <ChromeText style={styles.gpa}>{shownGpa.toFixed(2)}</ChromeText>
          <Text style={[styles.max, { color: t.sub }]}>{` / ${rule.max}`}</Text>
        </View>
        <Text style={[styles.heroLabel, { color: t.sub }]}>
          {sum.gradedCredits ? `GPA · 전공 ${sum.majorGpa?.toFixed(2) ?? '-'}` : '성적을 넣으면 평점이 계산돼요'}
        </Text>
        <View style={[styles.bar, { backgroundColor: t.line }]}>
          <Animated.View
            style={{
              height: '100%',
              borderRadius: 3,
              backgroundColor: t.text,
              width: progress.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }),
            }}
          />
        </View>
        <View style={styles.barLabels}>
          <Caps>{`이수 ${sum.earned}학점`}</Caps>
          <Caps>{`남은 ${Math.max(0, grad - sum.earned)}학점`}</Caps>
        </View>
      </View>

      {/* 목표 */}
      <View style={[styles.card, glass(t.dark)]}>
        <View style={styles.between}>
          <View style={[styles.miniSeg, { borderColor: t.line2 }]}>
            {(['sem', 'total'] as const).map((m) => (
              <Pressable key={m} onPress={() => g.setMode(m)} style={[styles.miniItem, g.mode === m && { backgroundColor: t.text }]}>
                <Text style={{ fontSize: 11, color: g.mode === m ? t.bg : t.sub }}>{m === 'sem' ? '이번 학기' : '졸업까지'}</Text>
              </Pressable>
            ))}
          </View>
          <View style={styles.stepper}>
            <Pressable hitSlop={10} onPress={() => setGoal(Math.max(2, goal - 0.05))} accessibilityLabel="목표 낮추기">
              <Text style={[styles.step, { color: t.sub }]}>−</Text>
            </Pressable>
            <Text style={[styles.targetNum, { color: t.text }]}>{goal.toFixed(2)}</Text>
            <Pressable hitSlop={10} onPress={() => setGoal(Math.min(rule.max, goal + 0.05))} accessibilityLabel="목표 올리기">
              <Text style={[styles.step, { color: t.sub }]}>+</Text>
            </Pressable>
          </View>
        </View>
        {plan.kind === 'ok' && (
          <View style={styles.planRow}>
            <View style={[styles.letterBadge, { backgroundColor: t.lemon }]}>
              <Text style={[styles.letter, { color: t.onLemon }, band.low ? styles.letterPair : null]}>{band.low ? `${band.low}/${band.high}` : band.high}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.planMain, { color: t.text }]}>
                {isSem ? `이번 학기 ${plan.remaining}학점에서 평균 ${plan.need.toFixed(2)} 이상` : `졸업까지 ${plan.remaining}학점에서 평균 ${plan.need.toFixed(2)} 이상`}
              </Text>
              <Text style={[styles.planSub, { color: t.sub }]}>
                {band.low ? `${band.low}와 ${band.high}를 섞으면 돼요 · 과목별 최소 등급은 아래` : `모든 과목 ${band.high} 이상이면 돼요`}
              </Text>
              {isSem && afterSem !== null && sum.gradedCredits > 0 && (
                <Text style={[styles.planSub, { color: t.text }]}>{`그러면 누적 ${sum.gpa.toFixed(2)} → ${(Math.round(afterSem * 100) / 100).toFixed(2)}`}</Text>
              )}
            </View>
          </View>
        )}
        {plan.kind === 'easy' && <Text style={[styles.planMain, { color: t.text, marginTop: 12 }]}>이 목표는 무난해요. F만 피하면 돼요</Text>}
        {plan.kind === 'hard' && (
          <Text style={[styles.planMain, { color: t.text, marginTop: 12 }]}>
            {`${isSem ? '이번 학기' : '졸업까지'} ${plan.remaining}학점을 모두 ${rule.letters[0].label} 받아도 ${plan.best.toFixed(2)}까지예요. 목표를 낮춰 볼까요?`}
          </Text>
        )}
        {plan.kind === 'done' && (
          <Text style={[styles.planMain, { color: t.text, marginTop: 12 }]}>
            {isSem ? '이번 학기 과목을 넣으면 과목마다 필요한 등급을 알려줘요' : '졸업 학점을 다 채웠어요'}
          </Text>
        )}
      </View>

      {/* 이번 학기 */}
      <View style={styles.sectionHead}>
        <Caps>{`THIS SEMESTER · ${cur.label}`}</Caps>
        {nowCourses.some((c) => c.expect) && <Caps color={t.text}>{`예상 ${semPredicted.gpa.toFixed(2)}`}</Caps>}
      </View>
      {nowCourses.length === 0 && <Text style={[styles.empty, { color: t.muted }]}>이번 학기 과목을 넣으면 과목마다 몇 점이 필요한지 알려줘요</Text>}
      {nowCourses.map((c) => (
        <Pressable key={c.id} onPress={() => courseMenu(c)} style={[styles.row, { borderBottomColor: t.line }]}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.courseName, { color: t.text }]} numberOfLines={1}>
              {c.name}
            </Text>
            <Text style={[styles.courseMeta, { color: t.sub }]}>{`${c.credits}학점${c.major ? ' · 전공' : ''}`}</Text>
          </View>
          {mins[c.id] && (
            <View style={styles.minWrap}>
              <Text style={[styles.minLabel, { color: t.sub }]}>적어도</Text>
              <Text style={[styles.minLetter, { color: t.text }]}>{mins[c.id].label}</Text>
            </View>
          )}
          <Pressable onPress={() => pickGrade(c, 'expect')} style={[styles.expect, { borderColor: c.expect ? t.text : t.line2 }]} hitSlop={6}>
            <Text style={{ fontSize: 12, color: c.expect ? t.text : t.muted }}>{c.expect ? `예상 ${c.expect}` : '예상'}</Text>
          </Pressable>
        </Pressable>
      ))}
      {nowCourses.some((c) => c.expect) && (
        <Text style={[styles.predict, { color: t.sub }]}>
          {`예상대로면 이번 학기 ${semPredicted.gpa.toFixed(2)} → 누적 ${predicted.gpa.toFixed(2)}`}
          {(isSem ? semPredicted.gpa : predicted.gpa) >= goal ? '  · 목표 달성' : '  · 목표보다 낮아요'}
        </Text>
      )}

      {/* 학기별 평점 막대 */}
      {history.length > 0 && <SemesterBars items={history.map((h) => ({ key: h.key, label: h.short, gpa: h.s.gpa }))} max={rule.max} target={goal} />}

      {/* 지난 학기 과목 */}
      {sems
        .filter((s) => g.courses.some((c) => c.sem === s.key && c.grade))
        .reverse()
        .map((s) => {
          const list = g.courses.filter((c) => c.sem === s.key && c.grade);
          const ss = summarize(rule, list);
          return (
            <View key={s.key} style={{ marginTop: 22 }}>
              <View style={styles.sectionHead}>
                <Caps>{s.label}</Caps>
                <Caps color={t.text}>{`${ss.gpa.toFixed(2)} · ${ss.earned}학점`}</Caps>
              </View>
              {list.map((c) => (
                <Pressable key={c.id} onPress={() => courseMenu(c)} style={[styles.row, { borderBottomColor: t.line }]}>
                  <Text style={[styles.courseName, { color: t.text, flex: 1 }]} numberOfLines={1}>
                    {c.name}
                  </Text>
                  <Text style={[styles.courseMeta, { color: t.sub }]}>{`${c.credits}학점${c.major ? ' · 전공' : ''}`}</Text>
                  <Text style={[styles.gradeText, { color: t.text }]}>{c.grade}</Text>
                </Pressable>
              ))}
            </View>
          );
        })}

      {/* 과목 추가 */}
      {adding ? (
        <View style={[styles.card, glass(t.dark), { marginTop: 22 }]}>
          <Caps>ADD COURSE · 과목 추가</Caps>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="과목 이름 (예: 선형대수)"
            placeholderTextColor={t.muted}
            onSubmitEditing={add}
            style={[styles.input, { color: t.text, borderBottomColor: t.line2 }]}
          />
          <Chips label="학기" items={sems.map((s) => ({ key: s.key, label: s.short }))} value={sem} onChange={setSem} />
          <Chips label="학점" items={[1, 2, 3, 4].map((n) => ({ key: String(n), label: `${n}` }))} value={String(credits)} onChange={(v) => setCredits(Number(v))} />
          <Chips
            label="성적"
            items={[{ key: '', label: '진행 중' }, ...letters.map((l) => ({ key: l, label: l }))]}
            value={grade ?? ''}
            onChange={(v) => setGrade(v || null)}
          />
          <Chips label="구분" items={[{ key: 'n', label: '교양·일반' }, { key: 'y', label: '전공' }]} value={major ? 'y' : 'n'} onChange={(v) => setMajor(v === 'y')} />
          <View style={[styles.between, { marginTop: 14 }]}>
            <Caps onPress={() => setAdding(false)}>닫기</Caps>
            <Pressable onPress={add} style={[styles.addBtn, { backgroundColor: name.trim() ? t.lemon : t.line }]}>
              <Text style={{ fontSize: 13, fontWeight: '500', color: name.trim() ? t.onLemon : t.muted }}>추가</Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <View style={[styles.between, { marginTop: 22 }]}>
          <Pressable onPress={() => setAdding(true)} style={[styles.outline, { borderColor: t.text }]}>
            <Text style={{ fontSize: 13, color: t.text }}>+ 과목 추가</Text>
          </Pressable>
          {g.courses.length === 0 && (
            <Pressable onPress={sample} style={[styles.outline, { borderColor: t.line2 }]}>
              <Text style={{ fontSize: 13, color: t.sub }}>예시로 채워 보기</Text>
            </Pressable>
          )}
        </View>
      )}

      {/* 학교 규정 */}
      <View style={[styles.card, glass(t.dark), { marginTop: 22 }]}>
        <Caps>{rule.verified ? `HOW ${profile?.school ?? ''} COUNTS` : 'HOW IT COUNTS'}</Caps>
        {rule.notes.map((n) => (
          <Text key={n} style={[styles.note, { color: t.soft }]}>
            {`·  ${n}`}
          </Text>
        ))}
        <Text style={[styles.source, { color: t.muted }]}>
          {rule.verified ? '학교 학사 안내 기준 (2026-12 확인). 바뀔 수 있으니 학교 공지를 우선해 주세요' : '우리 학교 규정은 아직 준비 중이에요'}
        </Text>
      </View>
    </View>
  );
}

function Chips({ label, items, value, onChange }: { label: string; items: { key: string; label: string }[]; value: string; onChange: (k: string) => void }) {
  const t = useT();
  return (
    <View style={{ marginTop: 12, gap: 6 }}>
      <Text style={{ fontSize: 11, color: t.sub }}>{label}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {items.map((it) => {
          const on = it.key === value;
          return (
            <Pressable
              key={it.key}
              onPress={() => onChange(it.key)}
              style={[styles.chip, on ? { backgroundColor: t.text, borderColor: t.text } : { borderColor: t.line2 }]}>
              <Text style={{ fontSize: 12, color: on ? t.bg : t.sub }}>{it.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/** 학기별 평점 막대: 목표선 위로 넘은 학기는 밝게 */
function SemesterBars({ items, max, target }: { items: { key: string; label: string; gpa: number }[]; max: number; target: number }) {
  const t = useT();
  const grow = useRef(new Animated.Value(0)).current;
  useFocusEffect(
    useCallback(() => {
      grow.setValue(0);
      Animated.timing(grow, { toValue: 1, duration: 900, delay: 150, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
    }, [grow]),
  );
  const H = 96;
  const floor = 2;
  const y = (v: number) => Math.max(4, ((v - floor) / (max - floor)) * H);
  return (
    <View style={[styles.card, glass(t.dark), { marginTop: 22 }]}>
      <View style={styles.between}>
        <Caps>BY SEMESTER</Caps>
        <Caps color={t.muted}>{`목표 ${target.toFixed(2)}`}</Caps>
      </View>
      <View style={{ height: H + 34, marginTop: 10 }}>
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 20 + y(target), borderTopWidth: 1, borderStyle: 'dashed', borderColor: t.muted }} />
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 12, height: '100%' }}>
          {items.map((it) => {
            const over = it.gpa >= target;
            return (
              <View key={it.key} style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end', height: '100%', gap: 4 }}>
                <Text style={{ fontFamily: HEADING, fontSize: 15, color: over ? t.litText : t.text }}>{it.gpa.toFixed(2)}</Text>
                <Animated.View
                  style={{
                    width: '70%',
                    borderRadius: 6,
                    backgroundColor: over ? t.lemon : t.dark ? 'rgba(237,232,220,0.25)' : 'rgba(38,36,33,0.18)',
                    borderWidth: over && !t.dark ? 1 : 0,
                    borderColor: t.dotRing,
                    height: grow.interpolate({ inputRange: [0, 1], outputRange: [0, y(it.gpa)] }),
                  }}
                />
                <Text style={{ fontSize: 10, color: t.sub, height: 14 }}>{it.label}</Text>
              </View>
            );
          })}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  ruleLine: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 18 },
  hero: { alignItems: 'center', paddingVertical: 22, borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth, marginTop: 10 },
  gpaRow: { flexDirection: 'row', alignItems: 'flex-end' },
  gpa: { fontFamily: HEADING, fontSize: 80, lineHeight: 88 },
  max: { fontFamily: HEADING, fontSize: 24, marginBottom: 12 },
  heroLabel: { fontSize: 11, letterSpacing: 1.5, marginTop: 2 },
  bar: { alignSelf: 'stretch', height: 6, borderRadius: 3, marginTop: 18, overflow: 'hidden' },
  barLabels: { alignSelf: 'stretch', flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 },
  card: { borderRadius: 20, borderWidth: 1, padding: 16, marginTop: 16 },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  step: { fontSize: 22, width: 24, textAlign: 'center' },
  targetNum: { fontFamily: HEADING, fontSize: 26 },
  planRow: { flexDirection: 'row', alignItems: 'center', gap: 14, marginTop: 14 },
  letterBadge: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  letter: { fontFamily: HEADING, fontSize: 24 },
  letterPair: { fontFamily: undefined, fontSize: 14, fontWeight: '600' },
  miniSeg: { flexDirection: 'row', borderWidth: 1, borderRadius: 999, padding: 2 },
  miniItem: { borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5 },
  planMain: { fontSize: 14, lineHeight: 20 },
  planSub: { fontSize: 12, marginTop: 2 },
  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 26, marginBottom: 4 },
  empty: { fontSize: 12, lineHeight: 18, marginTop: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth, minHeight: 52 },
  courseName: { fontSize: 14 },
  courseMeta: { fontSize: 11, marginTop: 2 },
  minWrap: { alignItems: 'center' },
  minLabel: { fontSize: 9 },
  minLetter: { fontFamily: HEADING, fontSize: 20, lineHeight: 22 },
  expect: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 5, minHeight: 30, justifyContent: 'center' },
  predict: { fontSize: 12, marginTop: 10 },
  gradeText: { fontFamily: HEADING, fontSize: 20, minWidth: 30, textAlign: 'right' },
  input: { fontSize: 16, paddingVertical: 8, borderBottomWidth: 1, marginTop: 10, outlineStyle: 'none' } as object,
  chip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6, minHeight: 32, justifyContent: 'center' },
  addBtn: { borderRadius: 999, paddingHorizontal: 22, paddingVertical: 10 },
  outline: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 18, paddingVertical: 11 },
  note: { fontSize: 12, lineHeight: 19, marginTop: 6 },
  source: { fontSize: 10, marginTop: 10, lineHeight: 15 },
});
