import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PostingRow, upcomingOf } from '@/components/ln/posting-card';
import { Text } from '@/components/ln/text';
import { BigTitle, Caps } from '@/components/ln/ui';
import { HEADING } from '@/lib/fonts';
import { useT } from '@/lib/colors';
import { diffDays } from '@/lib/date';
import { groupOf, useStore, type ListGroup } from '@/lib/store';
import { isSchool } from '@/lib/types';
import { Aurora, Glass, NIGHT, NightCard } from '@/components/ln/glass';

/** 줄이 하나씩 아래에서 떠오른다 */
function Rise({ index, children }: { index: number; children: React.ReactNode }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, { toValue: 1, duration: 420, delay: 60 * index, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [v, index]);
  return <Animated.View style={{ opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }] }}>{children}</Animated.View>;
}

const LABEL = { active: '진행 중', doing: '활동 중', archive: '보관' } as const;

export default function List() {
  const t = useT();
  const { postings } = useStore();
  const [group, setGroup] = useState<ListGroup>('active');

  const counts = { active: 0, doing: 0, archive: 0 };
  for (const p of postings) counts[groupOf(p)] += 1;

  const sortKey = (p: (typeof postings)[number]) => upcomingOf(p)?.date ?? p.deadline;
  const items = postings.filter((p) => groupOf(p) === group).sort((a, b) => sortKey(a).localeCompare(sortKey(b)));
  // 지원 흐름: 담음 → 지원 → 결과 대기 → 합격 (학사 일정 제외)
  const own = postings.filter((p) => !isSchool(p.category));
  const tried = own.filter((p) => p.status !== 'interest');
  const flow = [
    { label: '담음', n: own.length },
    { label: '지원', n: tried.length },
    { label: '대기', n: own.filter((p) => p.status === 'waiting' || p.status === 'applied').length },
    { label: '합격', n: own.filter((p) => p.status === 'passed').length },
  ];
  const decided = own.filter((p) => p.status === 'passed' || p.status === 'failed').length;
  const rate = decided ? Math.round((flow[3].n / decided) * 100) : null;
  const flowMax = Math.max(1, ...flow.map((f) => f.n));
  const nearestId = items.find((p) => {
    const n = upcomingOf(p);
    return n && diffDays(n.date) >= 0;
  })?.id;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: t.bg }]} edges={['top']}>
      <Aurora />
      <ScrollView contentContainerStyle={styles.content}>
        <BigTitle
          caption={`${postings.length} LIGHTS`}
          sub="지원 중인 것, 합격한 활동, 지난 기록">
          My list
        </BigTitle>

        {/* 불투명 밤 카드: 지원 흐름 */}
        <NightCard style={{ marginTop: 18 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <Text style={styles.nightCap}>APPLY FLOW</Text>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={styles.rate}>{rate === null ? '–' : `${rate}%`}</Text>
              <Text style={{ fontSize: 10, color: NIGHT.sub }}>결과 나온 것 중 합격</Text>
            </View>
          </View>
          <View style={{ gap: 8, marginTop: 10 }}>
            {flow.map((f, i) => (
              <View key={f.label} style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <Text style={{ width: 30, fontSize: 11, color: NIGHT.sub }}>{f.label}</Text>
                <View style={{ flex: 1, height: 10, borderRadius: 5, backgroundColor: 'rgba(255,255,255,0.08)', overflow: 'hidden' }}>
                  <View
                    style={{
                      width: `${(f.n / flowMax) * 100}%`,
                      height: 10,
                      borderRadius: 5,
                      backgroundColor: i === 3 ? NIGHT.lemon : `rgba(242,238,227,${0.25 + i * 0.15})`,
                    }}
                  />
                </View>
                <Text style={{ width: 22, textAlign: 'right', fontFamily: HEADING, fontSize: 16, color: i === 3 ? NIGHT.lemon : NIGHT.text }}>{f.n}</Text>
              </View>
            ))}
          </View>
        </NightCard>

        {/* 진행 · 활동 · 보관: 숫자 타일이 곧 탭 */}
        <View style={styles.tiles}>
          {(['active', 'doing', 'archive'] as const).map((g) => {
            const on = group === g;
            return (
              <Pressable key={g} onPress={() => setGroup(g)} style={{ flex: 1 }}>
                {on ? (
                  <View style={[styles.tile, { backgroundColor: t.text, borderColor: t.text }]}>
                    <Text style={[styles.tileNum, { color: t.bg }]}>{counts[g]}</Text>
                    <Text style={{ fontSize: 11, color: t.bg }}>{LABEL[g]}</Text>
                  </View>
                ) : (
                  <Glass pad={0}>
                    <View style={[styles.tile, { borderWidth: 0 }]}>
                      <Text style={[styles.tileNum, { color: t.text }]}>{counts[g]}</Text>
                      <Text style={{ fontSize: 11, color: t.sub }}>{LABEL[g]}</Text>
                    </View>
                  </Glass>
                )}
              </Pressable>
            );
          })}
        </View>

        {items.length === 0 ? (
          <Text style={[styles.empty, { color: t.muted }]}>
            {group === 'active' ? '+ 버튼으로 공고나 마감을 추가해 보세요' : group === 'doing' ? '합격한 활동이 여기 모여요' : '끝난 것들이 여기 보관돼요'}
          </Text>
        ) : (
          <Glass pad={0}>
            <View style={{ paddingHorizontal: 16 }}>
              {items.map((p, i) => (
                <Rise key={`${group}-${p.id}`} index={i}>
                  <PostingRow posting={p} glow={p.id === nearestId} last={i === items.length - 1} />
                </Rise>
              ))}
            </View>
          </Glass>
        )}

        {items.length > 0 && <Caps color={t.muted} style={styles.hint}>길게 눌러 상태 바꾸기</Caps>}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { paddingHorizontal: 22, paddingTop: 10, paddingBottom: 130 },
  tiles: { flexDirection: 'row', gap: 8, marginTop: 10, marginBottom: 10 },
  nightCap: { fontSize: 10, letterSpacing: 2.2, color: NIGHT.sub },
  rate: { fontFamily: HEADING, fontSize: 30, lineHeight: 34, color: NIGHT.lemon },
  tile: { borderWidth: 1, borderRadius: 24, paddingVertical: 12, alignItems: 'center', gap: 2 },
  tileNum: { fontFamily: HEADING, fontSize: 30, lineHeight: 34 },
  glass: { borderRadius: 20, borderWidth: 1, paddingHorizontal: 16 },
  empty: { fontSize: 13, paddingVertical: 22 },
  hint: { textAlign: 'center', marginTop: 22 },
});
