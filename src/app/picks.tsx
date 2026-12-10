import { router } from 'expo-router';
import { openBrowserAsync } from 'expo-web-browser';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Aurora, Glass, NIGHT, NightCard } from '@/components/ln/glass';
import { FlyDot, SaveButton, Toast } from '@/components/ln/motion';
import { Text } from '@/components/ln/text';
import { BigTitle, Caps, DDay } from '@/components/ln/ui';
import { useT } from '@/lib/colors';
import { ddayLabel, diffDays } from '@/lib/date';
import { HEADING } from '@/lib/fonts';
import { gapFields, skillCounts } from '@/lib/path';
import { PICKS_META, picksFor, reasonsFor } from '@/lib/picks';
import { useRemoteContent } from '@/lib/remote';
import { useStore } from '@/lib/store';
import { useSaveToggle } from '@/lib/use-save';

type Sort = 'fit' | 'deadline';
const ALL = '전체';
const MINE = '내 분야';
const SOON = '이번 주 마감';

/** 카드가 순서대로 아래에서 떠오른다 */
function Rise({ index, children }: { index: number; children: React.ReactNode }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, { toValue: 1, duration: 500, delay: 70 * index, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [v, index]);
  return (
    <Animated.View style={{ opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }] }}>
      {children}
    </Animated.View>
  );
}

/** 공고 원문 열기 (앱 안 브라우저) */
const openLink = (url: string) => {
  openBrowserAsync(url).catch(() => {});
};

export default function PicksScreen() {
  const t = useT();
  const { postings, profile } = useStore();
  useRemoteContent();
  const [filter, setFilter] = useState(ALL);
  const [sort, setSort] = useState<Sort>('fit');
  const { fly, toast, msg, isSaved, toggle: save } = useSaveToggle('별 하나 담김 · 링 후보에 올렸어요');

  const fields = profile?.fields ?? [];
  const kinds = profile?.kinds ?? [];
  const gaps = gapFields(fields, skillCounts(postings));
  const all = picksFor(fields, kinds, (d) => diffDays(d) >= 0, profile?.grade ?? '', gaps, Infinity);
  const mine = (p: (typeof all)[number]) => p.fields.some((f) => fields.includes(f));
  const soon = (p: (typeof all)[number]) => diffDays(p.deadline) <= 7;

  const categories = useMemo(() => Array.from(new Set(all.map((p) => p.category))), [all]);
  const chips = [
    { label: ALL, n: all.length },
    ...(fields.length ? [{ label: MINE, n: all.filter(mine).length }] : []),
    { label: SOON, n: all.filter(soon).length },
    ...categories.map((c) => ({ label: c, n: all.filter((p) => p.category === c).length })),
  ];

  // TOP PICK: 아직 안 담은 것 중 점수 1위. '전체'일 때만 따로 크게 보여준다
  const top = all.find((p) => !isSaved(p.link));
  const showTop = filter === ALL;

  const shown = all
    .filter((p) => (filter === ALL ? true : filter === MINE ? mine(p) : filter === SOON ? soon(p) : p.category === filter))
    .filter((p) => !(showTop && top && p.link === top.link))
    .sort((a, b) => (sort === 'deadline' ? a.deadline.localeCompare(b.deadline) : 0));

  const lemonBorder = t.dark ? 'rgba(255,238,110,0.45)' : 'rgba(214,190,40,0.7)';

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: t.bg }]} edges={['top']}>
      <Aurora />
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.back, { color: t.sub }]} onPress={() => router.back()}>
          ‹  뒤로
        </Text>
        <BigTitle caption={`LIGHTNOW PICKS · ${PICKS_META.week}`} sub="매주 직접 고른 공고예요">
          This week
        </BigTitle>

        {/* 맨 위 하나: 불투명 밤 카드 */}
        {showTop && (
          <NightCard style={{ marginTop: 18 }}>
            {all.length === 0 ? (
              <>
                <Text style={styles.nightCap}>TOP PICK</Text>
                <Text style={styles.topTitle}>이번 주 Picks는 모두 마감됐어요</Text>
                <Text style={styles.topSub}>새 Picks는 월요일에 와요</Text>
                <Pressable onPress={() => router.push('/posting/new')} style={styles.topBtn}>
                  <Text style={styles.topBtnText}>직접 추가</Text>
                </Pressable>
              </>
            ) : !top ? (
              <>
                <Text style={styles.nightCap}>TOP PICK</Text>
                <Text style={styles.topTitle}>이번 주 Picks를 다 담았어요</Text>
                <Text style={styles.topSub}>이제 링에서 하나씩 준비하면 돼요</Text>
                <Pressable onPress={() => router.navigate('/home')} style={styles.topBtn}>
                  <Text style={styles.topBtnText}>홈 링 보기</Text>
                </Pressable>
              </>
            ) : (
              <Pressable onPress={() => openLink(top.link)} accessibilityLabel={`${top.title} 원문 보기`}>
                <View style={styles.between}>
                  <Text style={styles.nightCap}>TOP PICK</Text>
                  <Text style={styles.nightCap}>{top.category.toUpperCase()}</Text>
                </View>
                <Text style={styles.topTitle} numberOfLines={2}>
                  {top.title}
                </Text>
                <Text style={styles.topSub}>{top.host}</Text>
                {reasonsFor(top, fields, kinds, gaps).length > 0 && (
                  <Text style={styles.topReason}>{`✦ ${reasonsFor(top, fields, kinds, gaps).join(' · ')}`}</Text>
                )}
                <View style={[styles.between, { marginTop: 16, alignItems: 'center' }]}>
                  <Text style={styles.topDday}>{ddayLabel(top.deadline)}</Text>
                  <Pressable onPress={() => save(top)} hitSlop={10} accessibilityLabel="담기">
                    <SaveButton saved={isSaved(top.link)} firedAt={fly[top.link]} />
                  </Pressable>
                </View>
                <FlyDot trigger={fly[top.link] ?? 0} />
              </Pressable>
            )}
          </NightCard>
        )}

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {chips.map(({ label, n }) => {
            const on = filter === label;
            return (
              <Pressable
                key={label}
                onPress={() => setFilter(label)}
                style={[styles.chip, on ? { backgroundColor: t.text, borderColor: t.text } : { borderColor: t.line2 }]}>
                <Text style={{ fontSize: 13, color: on ? t.bg : t.sub }}>{label}</Text>
                <Text style={{ fontSize: 12, fontFamily: HEADING, color: on ? t.bg : t.sub }}>{n}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <View style={styles.sortRow}>
          <Caps>{`${shown.length} PICKS`}</Caps>
          <View style={{ flexDirection: 'row', gap: 14 }}>
            {(['fit', 'deadline'] as Sort[]).map((s) => (
              <Text
                key={s}
                onPress={() => setSort(s)}
                style={{ fontSize: 13, color: sort === s ? t.text : t.sub, fontWeight: sort === s ? '600' : '400' }}>
                {s === 'fit' ? '추천순' : '마감순'}
              </Text>
            ))}
          </View>
        </View>

        {shown.map((p, i) => {
          const saved = isSaved(p.link);
          const reasons = reasonsFor(p, fields, kinds, gaps);
          const urgent = diffDays(p.deadline) <= 3;
          return (
            <Rise key={`${filter}-${sort}-${p.link}`} index={i}>
              <Glass style={[{ marginBottom: 10 }, saved ? { borderColor: lemonBorder, borderWidth: 1 } : {}]} pad={16}>
                <Pressable onPress={() => openLink(p.link)} accessibilityLabel={`${p.title} 원문 보기`}>
                  <View style={styles.cardTop}>
                    <Text style={[styles.cat, { color: t.sub, borderColor: t.line2 }]}>{p.category}</Text>
                    {saved ? (
                      <Text style={[styles.cat, { color: t.litText, borderColor: lemonBorder }]}>담음</Text>
                    ) : urgent ? (
                      <Text style={[styles.cat, { color: t.litText, borderColor: lemonBorder }]}>마감 임박</Text>
                    ) : null}
                  </View>
                  <Text style={[styles.title, { color: t.text }]} numberOfLines={2}>
                    {p.title}
                  </Text>
                  <Text style={[styles.host, { color: t.sub }]} numberOfLines={1}>
                    {p.host}
                  </Text>
                  {reasons.length > 0 && (
                    <Text style={[styles.reason, { color: t.text }]} numberOfLines={1}>
                      {`✦ ${reasons.join(' · ')}`}
                    </Text>
                  )}
                  <View style={styles.cardBottom}>
                    <DDay date={p.deadline} size={22} glow={urgent} />
                    <Pressable onPress={() => save(p)} hitSlop={10} accessibilityLabel={saved ? '담기 취소' : '담기'}>
                      <SaveButton saved={saved} firedAt={fly[p.link]} />
                    </Pressable>
                  </View>
                  <FlyDot trigger={fly[p.link] ?? 0} />
                </Pressable>
              </Glass>
            </Rise>
          );
        })}

        {shown.length === 0 && filter !== ALL && (
          <View style={{ alignItems: 'center', marginTop: 24, gap: 12 }}>
            <Text style={{ color: t.sub, fontSize: 14 }}>이 조건의 공고는 이번 주에 없어요</Text>
            <Pressable onPress={() => setFilter(ALL)} style={[styles.chip, { borderColor: t.line2 }]}>
              <Text style={{ fontSize: 13, color: t.sub }}>전체 보기</Text>
            </Pressable>
          </View>
        )}

        {all.length > 0 && (
          <View style={styles.footer}>
            <Text style={{ fontSize: 12, color: t.sub }}>이번 주 Picks는 여기까지 · 매주 월요일 교체</Text>
            <Pressable onPress={() => router.push('/posting/new')} hitSlop={8}>
              <Text style={{ fontSize: 13, color: t.sub }}>직접 추가  →</Text>
            </Pressable>
          </View>
        )}
      </ScrollView>
      <Toast trigger={toast} message={msg} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 10, paddingBottom: 80 },
  back: { fontSize: 14, paddingVertical: 10 },
  between: { flexDirection: 'row', justifyContent: 'space-between' },
  nightCap: { fontSize: 12, letterSpacing: 2.2, color: NIGHT.sub },
  topTitle: { fontSize: 20, lineHeight: 27, color: NIGHT.text, marginTop: 12 },
  topSub: { fontSize: 13, color: NIGHT.sub, marginTop: 4 },
  topReason: { fontSize: 13, color: NIGHT.lemon, marginTop: 10 },
  topDday: {
    fontFamily: HEADING,
    fontSize: 34,
    lineHeight: 38,
    color: NIGHT.lemon,
    textShadowColor: 'rgba(255,238,110,0.55)',
    textShadowRadius: 14,
    textShadowOffset: { width: 0, height: 0 },
  },
  topBtn: {
    alignSelf: 'flex-start',
    marginTop: 16,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,238,110,0.5)',
  },
  topBtnText: { fontSize: 13, color: NIGHT.lemon },
  chips: { gap: 8, paddingVertical: 18 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    minHeight: 36,
  },
  sortRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  cardTop: { flexDirection: 'row', gap: 6, flexWrap: 'wrap' },
  cat: { fontSize: 12, borderWidth: 1, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2, overflow: 'hidden' },
  title: { fontSize: 17, lineHeight: 23, marginTop: 10 },
  host: { fontSize: 13, marginTop: 2 },
  reason: { fontSize: 13, marginTop: 8 },
  cardBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 12 },
  footer: { alignItems: 'center', gap: 10, marginTop: 18 },
});
