import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Keyboard, KeyboardAvoidingView, Platform, Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DateField } from '@/components/ln/date-field';
import { LightBurst } from '@/components/ln/light';
import { statusText, upcomingOf } from '@/components/ln/posting-card';
import { showSheet } from '@/components/ln/sheet';
import { StatusStepper } from '@/components/ln/status-stepper';
import { Text, TextInput } from '@/components/ln/text';
import { Caps, DDay, ErrorText, GlowDot, Hairline, LineField, OutlineButton, Row, UnderlineTabs } from '@/components/ln/ui';
import { useT } from '@/lib/colors';
import { diffDays, formatKo, isValidYmd } from '@/lib/date';
import { useStore } from '@/lib/store';
import { Aurora, Glass } from '@/components/ln/glass';
import { shortName } from '@/lib/prep';
import { toYmd } from '@/lib/date';
import { APPLY_CATEGORIES, SCHOOL_CATEGORIES, SKILLS, isSchool } from '@/lib/types';

const MEMO_MAX = 1000;

export default function Detail() {
  const t = useT();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { postings, updatePosting, deletePosting, addActivity, removeActivity, forecasts, toggleForecast } = useStore();
  const p = postings.find((x) => x.id === id);

  const [actName, setActName] = useState('');
  const [actDate, setActDate] = useState('');
  const [actError, setActError] = useState('');
  const [customDate, setCustomDate] = useState(false);
  const [memo, setMemo] = useState(p?.memo ?? '');
  const [memoSaved, setMemoSaved] = useState(false);
  const [editing, setEditing] = useState(false);
  const [eTitle, setETitle] = useState('');
  const [eHost, setEHost] = useState('');
  const [eCategory, setECategory] = useState('');
  const [eLink, setELink] = useState('');
  const [eShort, setEShort] = useState('');
  const [infoError, setInfoError] = useState('');
  const [burst, setBurst] = useState(0);
  const [burstMsg, setBurstMsg] = useState('');

  if (!p) {
    return (
      <View style={[styles.missing, { backgroundColor: t.bg }]}>
        <Text style={{ color: t.sub }}>찾을 수 없어요</Text>
      </View>
    );
  }

  const school = isSchool(p.category);
  const next = upcomingOf(p);
  const lit = p.status === 'passed' || (school && p.done);

  const celebrate = (msg: string) => {
    setBurstMsg(msg);
    setBurst((b) => b + 1);
  };

  const startEdit = () => {
    setETitle(p.title);
    setEHost(p.host);
    setECategory(p.category);
    setELink(p.link);
    setEShort(p.shortName ?? '');
    setInfoError('');
    setEditing(true);
  };

  const saveInfo = () => {
    if (!eTitle.trim()) {
      setInfoError('이름은 꼭 입력해 주세요');
      return;
    }
    const l = eLink.trim().split(/\s+/)[0] ?? '';
    if (l && !/^https?:\/\/\S+\.\S+/.test(l)) {
      setInfoError('링크는 https://로 시작해야 해요');
      return;
    }
    updatePosting(p.id, { title: eTitle.trim(), host: eHost.trim(), category: eCategory, link: l, shortName: eShort.trim().slice(0, 12) || undefined });
    setEditing(false);
  };

  const addAct = () => {
    if (!actName.trim()) {
      setActError('일정 이름을 입력해 주세요');
      return;
    }
    if (!isValidYmd(actDate.trim())) {
      setActError('날짜를 2026-12-14처럼 입력해 주세요');
      return;
    }
    addActivity(p.id, { name: actName.trim(), date: actDate.trim() });
    setActName('');
    setActDate('');
    setActError('');
  };

  const confirmDelete = () =>
    showSheet({
      title: '삭제할까요?',
      message: '일정과 기록이 모두 지워져요.',
      options: [
        {
          label: '삭제',
          danger: true,
          onPress: () => {
            deletePosting(p.id);
            router.back();
          },
        },
      ],
    });

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: t.bg }} edges={['top']}>
      <Aurora />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <View style={styles.topBar}>
          <Pressable onPress={() => router.back()} hitSlop={10}>
            <Caps>‹  뒤로</Caps>
          </Pressable>
          <Pressable onPress={editing ? () => setEditing(false) : startEdit} hitSlop={10}>
            <Caps color={editing ? t.text : t.sub}>{editing ? '취소' : '수정'}</Caps>
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {editing ? (
            <View style={{ gap: 24, paddingTop: 10 }}>
              <LineField label="제목" value={eTitle} onChangeText={setETitle} />
              <LineField label="짧은 이름 · 홈 링과 레일에 보여요" value={eShort} onChangeText={setEShort} placeholder={shortName({ title: eTitle || p.title })} />
              <LineField label={school ? '과목' : '주최'} value={eHost} onChangeText={setEHost} />
              <View style={{ gap: 12 }}>
                <Caps>분류</Caps>
                <UnderlineTabs options={school ? SCHOOL_CATEGORIES : APPLY_CATEGORIES} value={eCategory} onChange={setECategory} />
              </View>
              {!school && (
                <LineField label="링크" value={eLink} onChangeText={setELink} placeholder="https://" autoCapitalize="none" autoCorrect={false} keyboardType="url" />
              )}
              <ErrorText>{infoError}</ErrorText>
              <OutlineButton label="저장" lit onPress={saveInfo} />
            </View>
          ) : (
            <View style={styles.head}>
              <Caps>{[p.category, p.host].filter(Boolean).join('  —  ')}</Caps>
              <Text style={[styles.title, { color: t.text }]}>{p.title}</Text>
              {lit && (
                <View style={styles.litRow}>
                  <GlowDot size={5} />
                  <Caps color={t.text}>{school ? 'DONE' : 'PASSED'}</Caps>
                </View>
              )}
              {p.link ? (
                <Pressable onPress={() => Linking.openURL(p.link)} hitSlop={8} style={{ marginTop: 14 }}>
                  <Caps>OPEN POSTING  ↗</Caps>
                </Pressable>
              ) : null}
            </View>
          )}

          {next && !(school && p.done) && (
            <Glass pad={16}>
              <View style={[styles.nextRow, { paddingVertical: 0 }]}>
                <View>
                  <Caps>NEXT</Caps>
                  <Text style={[styles.nextText, { color: t.text }]}>
                    {next.label} · {formatKo(next.date).slice(5)}
                  </Text>
                </View>
                <DDay date={next.date} size={40} glow={diffDays(next.date) >= 0 && diffDays(next.date) <= 7} />
              </View>
            </Glass>
          )}

          {school ? (
            <Glass style={{ marginTop: 12 }} pad={16}>
            <View style={{ gap: 16 }}>
              <Caps>STATUS</Caps>
              <Text style={{ color: t.text, fontSize: 15 }}>{statusText(p)}</Text>
              <OutlineButton
                label={p.done ? '다시 진행 중으로' : '끝냈어요'}
                lit={!p.done}
                onPress={() => {
                  if (!p.done) celebrate('Done.');
                  updatePosting(p.id, { done: !p.done });
                }}
              />
              <Caps style={{ marginTop: 10 }}>DEADLINE</Caps>
              <DateField
                label="마감"
                value={{ kind: 'date', date: p.deadline }}
                allowNone={false}
                onSave={(v) => v.kind === 'date' && updatePosting(p.id, { deadline: v.date })}
                last
              />
            </View>
            </Glass>
          ) : (
            <>
              <Glass style={{ marginTop: 12 }} pad={16}>
              <Caps style={{ marginBottom: 14 }}>STATUS</Caps>
              <StatusStepper
                status={p.status}
                onChange={(s) => {
                  if (s === 'passed' && p.status !== 'passed') celebrate('Congrats.');
                  updatePosting(p.id, { status: s });
                }}
              />
              </Glass>

              <Glass style={{ marginTop: 12 }} pad={16}>
              <Caps style={{ marginBottom: 4 }}>SCHEDULE</Caps>
              <DateField
                label="마감"
                value={{ kind: 'date', date: p.deadline }}
                allowNone={false}
                onSave={(v) => v.kind === 'date' && updatePosting(p.id, { deadline: v.date })}
              />
              <DateField label="서류 발표" value={p.docResult} onSave={(v) => updatePosting(p.id, { docResult: v })} />
              <DateField label="면접" value={p.interview} onSave={(v) => updatePosting(p.id, { interview: v })} />
              <DateField label="최종 발표" value={p.finalResult} onSave={(v) => updatePosting(p.id, { finalResult: v })} last />
              </Glass>

              {/* 내년 예고 */}
              {(() => {
                const on = forecasts.some((f) => f.postingId === p.id);
                const [y, m, d] = p.deadline.split('-');
                return (
                  <Pressable
                    onPress={() => toggleForecast(p)}
                    style={({ pressed }) => [styles.forecast, { borderColor: on ? t.text : t.line2 }, pressed && { opacity: 0.6 }]}>
                    <View style={{ flex: 1, gap: 3 }}>
                      <Text style={[styles.forecastTitle, { color: t.text }]}>내년에도 알려줘</Text>
                      <Text style={[styles.forecastSub, { color: t.sub }]}>
                        {on ? `${Number(y) + 1}년 ${Number(m)}월 ${Number(d)}일 즈음 미리 켜 둘게요` : '매년 열리는 공고면 내년 이맘때 미리 켜 둬요'}
                      </Text>
                    </View>
                    {on ? <GlowDot /> : <Caps>켜기</Caps>}
                  </Pressable>
                );
              })()}

              {p.status === 'passed' && (
                <>
                  <Glass style={{ marginTop: 12 }} pad={16}>
                  <Caps style={{ marginBottom: 6 }}>SKILLS</Caps>
                  <Text style={[styles.forecastSub, { color: t.sub, marginBottom: 12 }]}>이 활동으로 무엇을 키웠나요? 마이의 역량 지도에 쌓여요</Text>
                  <View style={styles.skillWrap}>
                    {SKILLS.map((k) => {
                      const on = (p.skills ?? []).includes(k);
                      return (
                        <Pressable
                          key={k}
                          onPress={() =>
                            updatePosting(p.id, {
                              skills: on ? (p.skills ?? []).filter((x) => x !== k) : [...(p.skills ?? []), k],
                            })
                          }
                          style={[styles.skill, { borderColor: on ? t.text : t.line2 }, on && { backgroundColor: t.text }]}>
                          <Text style={[styles.skillText, { color: on ? t.bg : t.soft }]}>{k}</Text>
                        </Pressable>
                      );
                    })}
                  </View>

                  </Glass>

                  {/* 활동 기록: 지난 것은 켜지고, 앞으로 할 것은 빈 점 */}
                  {(() => {
                    const acts = [...p.activities].sort((x, y) => x.date.localeCompare(y.date));
                    const doneN = acts.filter((a) => diffDays(a.date) <= 0).length;
                    const nextA = acts.find((a) => diffDays(a.date) > 0);
                    const pick = (d: Date) => {
                      setActDate(toYmd(d));
                      setCustomDate(false);
                      setActError('');
                    };
                    const today = new Date();
                    const chips = [
                      { label: '오늘', d: today },
                      { label: '내일', d: new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1) },
                      { label: '다음 주', d: new Date(today.getFullYear(), today.getMonth(), today.getDate() + 7) },
                    ];
                    return (
                      <Glass style={{ marginTop: 12 }} pad={16}>
                        <View style={styles.memoHead}>
                          <Caps>ACTIVITY LOG</Caps>
                          <Caps color={t.muted}>{acts.length ? `${doneN} / ${acts.length}` : ''}</Caps>
                        </View>
                        {acts.length > 0 && (
                          <>
                            <View style={[styles.prog, { backgroundColor: t.dark ? 'rgba(255,255,255,0.1)' : 'rgba(38,36,33,0.08)' }]}>
                              <View style={[styles.progFill, { width: `${(doneN / acts.length) * 100}%`, backgroundColor: t.lemon, borderColor: t.dark ? 'transparent' : 'rgba(38,36,33,0.3)' }]} />
                            </View>
                            <Text style={{ fontSize: 12, color: t.sub, marginTop: 6 }}>
                              {nextA ? `다음: ${nextA.name} · D-${diffDays(nextA.date)}` : '기록한 활동을 모두 마쳤어요'}
                            </Text>
                          </>
                        )}
                        <View style={{ marginTop: 14 }}>
                          {acts.map((a, i) => {
                            const past = diffDays(a.date) <= 0;
                            return (
                              <Pressable
                                key={a.id}
                                onLongPress={() =>
                                  showSheet({ title: a.name, message: '이 활동 기록을 지울까요?', options: [{ label: '삭제', danger: true, onPress: () => removeActivity(p.id, a.id) }] })
                                }
                                style={styles.tlRow}>
                                <View style={{ width: 16, alignItems: 'center' }}>
                                  <View style={[styles.tlDot, past ? { backgroundColor: t.lemon, borderColor: t.dark ? t.lemon : t.text } : { borderColor: t.sub }]} />
                                  {i < acts.length - 1 && <View style={[styles.tlLine, { backgroundColor: t.line2 }]} />}
                                </View>
                                <View style={{ flex: 1, paddingBottom: 14 }}>
                                  <Text style={{ fontSize: 15, color: past ? t.text : t.sub }}>{a.name}</Text>
                                  <Text style={{ fontSize: 11, color: t.muted, marginTop: 2 }}>{formatKo(a.date).slice(5)}</Text>
                                </View>
                                {!past && <DDay date={a.date} />}
                              </Pressable>
                            );
                          })}
                        </View>
                        <LineField label="활동 이름" value={actName} onChangeText={setActName} placeholder="OT, 정기 모임, 결과 발표" />
                        <View style={styles.chipRow}>
                          {chips.map((c) => {
                            const on = !customDate && actDate === toYmd(c.d);
                            return (
                              <Pressable key={c.label} onPress={() => pick(c.d)} style={[styles.dChip, on ? { backgroundColor: t.text, borderColor: t.text } : { borderColor: t.line2 }]}>
                                <Text style={{ fontSize: 12, color: on ? t.bg : t.text }}>{c.label}</Text>
                              </Pressable>
                            );
                          })}
                          <Pressable onPress={() => { setCustomDate(true); setActDate(''); }} style={[styles.dChip, customDate ? { backgroundColor: t.text, borderColor: t.text } : { borderColor: t.line2 }]}>
                            <Text style={{ fontSize: 12, color: customDate ? t.bg : t.text }}>날짜 입력</Text>
                          </Pressable>
                        </View>
                        {customDate && (
                          <View style={{ marginTop: 10 }}>
                            <LineField label="날짜" value={actDate} onChangeText={setActDate} placeholder="2026-12-14" keyboardType="numbers-and-punctuation" />
                          </View>
                        )}
                        <ErrorText>{actError}</ErrorText>
                        <View style={{ marginTop: 10 }}>
                          <OutlineButton label="+ 기록하기" lit={!!actName.trim() && !!actDate} onPress={addAct} />
                        </View>
                      </Glass>
                    );
                  })()}

                  <Glass style={{ marginTop: 12 }} pad={16}>
                  <View style={styles.memoHead}>
                    <Caps>REFLECTION</Caps>
                    <Caps color={t.muted}>{`${memo.length} / ${MEMO_MAX}`}</Caps>
                  </View>
                  <View style={[styles.chipRow, { marginBottom: 10 }]}>
                    {['배운 점', '성과', '아쉬운 점', '포트폴리오 한 줄'].map((k) => (
                      <Pressable
                        key={k}
                        onPress={() => {
                          setMemo((m) => `${m}${m && !m.endsWith('\n') ? '\n' : ''}[${k}] `.slice(0, MEMO_MAX));
                          setMemoSaved(false);
                        }}
                        style={[styles.dChip, { borderColor: t.line2 }]}>
                        <Text style={{ fontSize: 12, color: t.text }}>{`+ ${k}`}</Text>
                      </Pressable>
                    ))}
                  </View>
                  <View style={[styles.memoBox, { borderLeftColor: t.line2 }]}>
                    <TextInput
                      value={memo}
                      onChangeText={(v) => {
                        setMemo(v.slice(0, MEMO_MAX));
                        setMemoSaved(false);
                      }}
                      placeholder="배운 점, 성과, 포트폴리오에 쓸 내용을 적어 두세요"
                      placeholderTextColor={t.muted}
                      multiline
                      style={[styles.memo, { color: t.soft }]}
                    />
                  </View>
                  <View style={{ marginTop: 14 }}>
                    <OutlineButton
                      label={memoSaved ? '저장됨' : '회고 저장'}
                      lit={!memoSaved}
                      onPress={() => {
                        const first = !p.memo.trim() && memo.trim().length > 0;
                        updatePosting(p.id, { memo });
                        setMemoSaved(true);
                        Keyboard.dismiss();
                        if (!memo.trim()) return;
                        // 처음 쓴 회고는 나의 길에 별 하나로 켜진다
                        celebrate(first ? 'Noted.' : 'Saved.');
                        setTimeout(() => (router.canGoBack() ? router.back() : router.replace('/my')), 1500);
                      }}
                    />
                  </View>
                  </Glass>
                </>
              )}
            </>
          )}

          <Pressable onPress={confirmDelete} style={{ alignItems: 'center', marginTop: 48 }} hitSlop={10}>
            <Caps color={t.red}>삭제</Caps>
          </Pressable>
        </ScrollView>
        <LightBurst trigger={burst} message={burstMsg} />
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  forecast: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 24, borderWidth: StyleSheet.hairlineWidth * 2, borderRadius: 16, padding: 16 },
  forecastTitle: { fontSize: 15, fontWeight: '500' },
  forecastSub: { fontSize: 12, lineHeight: 18 },
  skillWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  skill: { paddingHorizontal: 13, paddingVertical: 7, borderRadius: 16, borderWidth: StyleSheet.hairlineWidth * 2 },
  skillText: { fontSize: 13 },
  missing: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 26, paddingTop: 10, paddingBottom: 6 },
  content: { paddingHorizontal: 26, paddingBottom: 60 },
  head: { paddingTop: 30, paddingBottom: 26, gap: 10 },
  title: { fontSize: 24, lineHeight: 33, fontWeight: '300' },
  litRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  nextRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 18 },
  nextText: { fontSize: 14, fontWeight: '400', marginTop: 6 },
  section: { marginTop: 34, marginBottom: 12 },
  memoHead: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  prog: { height: 6, borderRadius: 3, overflow: 'hidden' },
  progFill: { height: 6, borderRadius: 3, borderWidth: 1 },
  tlRow: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  tlDot: { width: 11, height: 11, borderRadius: 6, borderWidth: 1.5, marginTop: 5 },
  tlLine: { width: 1.5, flex: 1, marginTop: 3 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 12 },
  dChip: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  memoBox: { borderLeftWidth: 1, paddingLeft: 14 },
  memo: { minHeight: 120, fontSize: 14, lineHeight: 24, textAlignVertical: 'top' },
});
