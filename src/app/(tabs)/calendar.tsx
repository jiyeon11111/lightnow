import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Text } from '@/components/ln/text';
import { BigTitle, Caps, DDay, GlowDot, Row } from '@/components/ln/ui';
import { useT } from '@/lib/colors';
import { HEADING } from '@/lib/fonts';
import { diffDays, toYmd, todayYmd } from '@/lib/date';
import { datedSchedules, useStore } from '@/lib/store';
import { Aurora, Glass, LoadBars } from '@/components/ln/glass';

const WEEK = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DOW_FULL = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function Calendar() {
  const t = useT();
  const { postings } = useStore();
  const now = new Date();
  const [ym, setYm] = useState({ y: now.getFullYear(), m: now.getMonth() });
  const [selected, setSelected] = useState(todayYmd());

  const schedules = datedSchedules(postings);
  const byDate = new Map<string, typeof schedules>();
  for (const s of schedules) byDate.set(s.date, [...(byDate.get(s.date) ?? []), s]);
  const nearest = schedules.find((s) => diffDays(s.date) >= 0)?.date;

  const first = new Date(ym.y, ym.m, 1);
  const days = new Date(ym.y, ym.m + 1, 0).getDate();
  const cells: (string | null)[] = [
    ...Array.from({ length: first.getDay() }, () => null),
    ...Array.from({ length: days }, (_, i) => toYmd(new Date(ym.y, ym.m, i + 1))),
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  // 달이 바뀌면 달력이 옆에서 미끄러져 들어온다
  const slide = useRef(new Animated.Value(1)).current;
  const dir = useRef(1);
  useEffect(() => {
    slide.setValue(0);
    Animated.timing(slide, { toValue: 1, duration: 380, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [ym, slide]);
  const inMonth = schedules.filter((s) => s.date.startsWith(`${ym.y}-${String(ym.m + 1).padStart(2, '0')}`));
  const monthCount = inMonth.length;
  const schoolCount = inMonth.filter((s) => s.school).length;
  // 가장 바쁜 주 (달력 줄 기준)
  const weekLoad = Array.from({ length: Math.ceil((first.getDay() + days) / 7) }, () => 0);
  inMonth.forEach((s) => { weekLoad[Math.floor((first.getDay() + Number(s.date.slice(8)) - 1) / 7)] += 1; });
  const busyWeek = weekLoad.indexOf(Math.max(...weekLoad));
  // 앞으로 14일
  const KO = ['일', '월', '화', '수', '목', '금', '토'];
  const load = Array.from({ length: 14 }, (_, i) => schedules.filter((s) => diffDays(s.date) === i).length);
  const loadLabels = load.map((_, i) => KO[new Date(now.getFullYear(), now.getMonth(), now.getDate() + i).getDay()]);
  const peak = load.indexOf(Math.max(...load));
  const peakD = new Date(now.getFullYear(), now.getMonth(), now.getDate() + peak);
  const loadMsg = load[peak] >= 2 ? `${peak === 0 ? '오늘' : peak === 1 ? '내일' : `${peakD.getMonth() + 1}/${peakD.getDate()}(${KO[peakD.getDay()]})`}에 ${load[peak]}개 몰려요` : load.some((v) => v) ? '몰린 날 없이 고르게' : '2주 동안 마감 없음';

  const move = (delta: number) => {
    dir.current = delta;
    const d = new Date(ym.y, ym.m + delta, 1);
    setYm({ y: d.getFullYear(), m: d.getMonth() });
  };

  const today = todayYmd();
  const list = byDate.get(selected) ?? [];
  const sel = new Date(Number(selected.slice(0, 4)), Number(selected.slice(5, 7)) - 1, Number(selected.slice(8)));

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: t.bg }]} edges={['top']}>
      <Aurora />
      <ScrollView contentContainerStyle={styles.content}>
        <BigTitle
          caption={`${ym.y} · 이번 달 마감 ${monthCount}개`}
          right={
            <View style={{ flexDirection: 'row', gap: 22 }}>
              <Text style={[styles.arrow, { color: t.sub }]} onPress={() => move(-1)}>
                ‹
              </Text>
              <Text style={[styles.arrow, { color: t.sub }]} onPress={() => move(1)}>
                ›
              </Text>
            </View>
          }>
          {MONTHS[ym.m]}
        </BigTitle>

        {/* 앞으로 2주: 마감이 몰린 날 */}
        <Glass style={{ marginTop: 18 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Caps>NEXT 2 WEEKS</Caps>
            <Text style={{ fontSize: 11, color: t.sub }}>{loadMsg}</Text>
          </View>
          <LoadBars counts={load} labels={loadLabels} />
        </Glass>

        <Glass style={{ marginTop: 10 }} pad={10}>
        <Animated.View
          style={[
            styles.grid,
            {
              opacity: slide,
              transform: [{ translateX: slide.interpolate({ inputRange: [0, 1], outputRange: [24 * dir.current, 0] }) }],
            },
          ]}>
          {WEEK.map((w, i) => (
            <Caps key={`${w}${i}`} color={t.muted} style={styles.week}>
              {w}
            </Caps>
          ))}
          {cells.map((d, i) => {
            if (!d) return <View key={`e${i}`} style={styles.cell} />;
            const items = byDate.get(d) ?? [];
            const isSel = d === selected;
            const isToday = d === today;
            const past = diffDays(d) < 0;
            return (
              <Pressable key={d} style={styles.cell} onPress={() => setSelected(d)}>
                <View
                  style={[
                    styles.day,
                    !isSel && items.length >= 2 && { backgroundColor: t.lemon, borderColor: t.dark ? 'transparent' : 'rgba(38,36,33,0.25)' },
                    !isSel && items.length === 1 && { backgroundColor: t.dark ? 'rgba(255,238,110,0.16)' : 'rgba(255,238,110,0.45)' },
                    isSel && { backgroundColor: t.text },
                    !isSel && isToday && { borderColor: t.dark ? t.lemon : t.text },
                  ]}>
                  <Text
                    style={[
                      styles.dayText,
                      { color: isSel ? t.bg : !isSel && items.length >= 2 ? '#262421' : past ? t.muted : t.text },
                      (isToday || isSel) && { fontWeight: '600' },
                    ]}>
                    {Number(d.slice(8))}
                  </Text>
                </View>
                <View style={styles.mark}>
                  {d === nearest ? (
                    <GlowDot size={5} />
                  ) : (
                    items.slice(0, 3).map((it, k) => (
                      <View
                        key={k}
                        style={[
                          styles.pip,
                          it.school ? { borderWidth: 1, borderColor: past ? t.muted : t.sub } : { backgroundColor: past ? t.muted : t.text },
                        ]}
                      />
                    ))
                  )}
                </View>
              </Pressable>
            );
          })}
        </Animated.View>
        </Glass>

        <View style={styles.selHead}>
          <Text style={[styles.selDay, { color: t.text }]}>{`${DOW_FULL[sel.getDay()]} ${Number(selected.slice(8))}`}</Text>
          <Caps>{list.length ? `${list.length}개 일정` : ''}</Caps>
        </View>
        {list.length === 0 ? (
          <Text style={[styles.empty, { color: t.muted }]}>이 날은 일정이 없어요</Text>
        ) : (
          <Glass pad={0}>
          <View style={{ paddingHorizontal: 16 }}>
          {list.map((s, i) => (
            <Row
              key={s.key}
              school={s.school}
              title={s.postingTitle}
              meta={s.label}
              right={<DDay date={s.date} />}
              onPress={() => router.push({ pathname: '/posting/[id]', params: { id: s.postingId } })}
              last={i === list.length - 1}
            />
          ))}
          </View>
          </Glass>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { paddingHorizontal: 22, paddingTop: 10, paddingBottom: 130 },
  arrow: { fontSize: 22, paddingHorizontal: 4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  kpis: { flexDirection: 'row', gap: 8, marginTop: 18 },
  kpiN: { fontFamily: HEADING, fontSize: 28, lineHeight: 34, marginTop: 4 },
  week: { width: `${100 / 7}%`, textAlign: 'center', paddingBottom: 10 },
  cell: { width: `${100 / 7}%`, alignItems: 'center', height: 50 },
  day: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'transparent' },
  dayText: { fontSize: 14 },
  mark: { height: 7, flexDirection: 'row', gap: 3, alignItems: 'center', justifyContent: 'center', marginTop: 3 },
  pip: { width: 4, height: 4, borderRadius: 2 },
  selHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 18, marginBottom: 8 },
  selDay: { fontFamily: HEADING, fontSize: 30, lineHeight: 34 },
  glass: { borderRadius: 20, borderWidth: 1, paddingHorizontal: 16 },
  empty: { fontSize: 13, paddingVertical: 16 },
});
