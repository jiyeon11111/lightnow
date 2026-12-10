import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import * as Sharing from 'expo-sharing';
import { useMemo, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { captureRef } from 'react-native-view-shot';

import { showSheet } from '@/components/ln/sheet';
import { Text } from '@/components/ln/text';
import { ConstellationArt } from '@/components/ln/sky';
import { Caps, Wordmark } from '@/components/ln/ui';
import { useT } from '@/lib/colors';
import { HEADING } from '@/lib/fonts';
import { lit } from '@/lib/haptics';
import { semesterPeriod, shapeFor, starsIn, useSky, type Period } from '@/lib/sky';
import { buildStars } from '@/lib/path';
import { useStore } from '@/lib/store';

/**
 * 학기 마무리 카드 (인스타 스토리 9:16).
 * "이미지로 저장 · 공유"를 누르면 카드만 PNG로 찍어서 공유창을 연다 → 사진 저장 / 인스타 스토리.
 * 카드는 앱 테마와 상관없이 늘 어두운 유리 톤(공유했을 때 똑같이 보이도록).
 */
export default function Recap() {
  const t = useT();
  const { key } = useLocalSearchParams<{ key: string }>();
  const { postings, profile } = useStore();
  const card = useRef<View>(null);
  const [busy, setBusy] = useState(false);
  const [artW, setArtW] = useState(300);
  const sky = useSky();
  // key: 공개한 기간 id, 지금 기간 id, 또는 학기 key("2026-2")
  const range: Period = useMemo(() => {
    const hit = sky.past.find((x) => x.id === key) ?? (sky.period.id === key ? sky.period : null);
    if (hit) return hit;
    const [y, term] = String(key).split('-').map(Number);
    return semesterPeriod(new Date(y, term === 1 ? 3 : 9, 1).getTime());
  }, [key, sky.past, sky.period]);
  const stars = useMemo(() => starsIn(buildStars(postings).flatMap((b) => b.stars), range), [postings, range]);
  const kinds = useMemo(() => stars.map((x) => x.kind).slice(0, 24), [stars]);
  const shape = useMemo(() => shapeFor(range, stars.length, profile?.name ?? ''), [range, stars.length, profile?.name]);

  if (!stars.length) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: t.bg, alignItems: 'center', justifyContent: 'center', gap: 16 }]}>
        <Text style={{ color: t.sub }}>이 기간의 기록이 아직 없어요</Text>
        <Caps onPress={() => router.back()}>‹  돌아가기</Caps>
      </SafeAreaView>
    );
  }

  const count = (k: string) => stars.filter((x) => x.kind === k).length;
  const lights = stars.length;
  const total = lights;
  const goal = undefined as number | undefined;
  // 이름이 영어든 한글이든 자연스럽게: "J님이 밝힌 것들"
  const who = profile?.name ? `${profile.name}님이 밝힌 것들` : '내가 밝힌 것들';
  const quote = stars.find((x) => x.kind === 'note' && x.memo.trim())?.memo.trim();
  const stats = [
    { n: count('tried') + count('passed'), label: '도전' },
    { n: count('passed'), label: '합격' },
    { n: count('done'), label: '끝낸 마감' },
    { n: count('note'), label: '회고' },
  ];
  const fmt = (ms: number) => { const d = new Date(ms); return `${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()}`; };
  const sem = { title: range.title, sub: `${fmt(range.start)} – ${fmt(range.end)}` };

  const share = async () => {
    if (busy) return;
    if (Platform.OS === 'web') {
      showSheet({ title: '아이폰 앱에서 할 수 있어요', message: '웹에서는 화면을 캡처해 주세요.', options: [] });
      return;
    }
    try {
      setBusy(true);
      const uri = await captureRef(card, { format: 'png', quality: 1, result: 'tmpfile' });
      lit();
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, { mimeType: 'image/png', dialogTitle: `${sem.title} 카드`, UTI: 'public.png' });
      }
    } catch {
      showSheet({ title: '이미지를 만들지 못했어요', message: '잠시 뒤에 다시 눌러 주세요.', options: [] });
    } finally {
      setBusy(false);
    }
  };

  // 카드 안 색 (늘 어두운 유리)
  const C = { text: '#F4F3EF', sub: '#9C988F', line: 'rgba(255,255,255,0.10)', glass: 'rgba(255,255,255,0.06)', lemon: '#FFEE6E' };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: '#000' }]}>
      <View style={styles.top}>
        <Caps onPress={() => router.back()}>‹  뒤로</Caps>
        <Caps>{`${sem.title} 카드`}</Caps>
      </View>

      <View style={styles.center}>
        <View ref={card} collapsable={false} style={styles.card}>
          <LinearGradient colors={['#1C1C21', '#0A0A0C']} start={{ x: 0, y: 0 }} end={{ x: 0.4, y: 1 }} style={StyleSheet.absoluteFill} />
          {/* 은은한 빛: 오른쪽 위 레몬, 왼쪽 아래 푸른 기운 */}
          <LinearGradient colors={['rgba(255,238,110,0.20)', 'rgba(255,238,110,0)']} start={{ x: 1, y: 0 }} end={{ x: 0.35, y: 0.45 }} style={StyleSheet.absoluteFill} />
          <LinearGradient colors={['rgba(150,165,255,0.10)', 'rgba(150,165,255,0)']} start={{ x: 0, y: 1 }} end={{ x: 0.5, y: 0.6 }} style={StyleSheet.absoluteFill} />

          <View style={styles.cardTop}>
            <Wordmark size={17} />
            <Text style={{ fontSize: 10, letterSpacing: 2, color: C.sub }}>{sem.sub}</Text>
          </View>

          <Text style={[styles.semTitle, { color: C.text }]} numberOfLines={1}>{sem.title}</Text>
          <Text style={[styles.who, { color: C.sub }]}>{who}</Text>

          {/* 이번 학기 별자리 */}
          <View style={{ marginTop: 6, marginHorizontal: -8 }} onLayout={(e) => setArtW(e.nativeEvent.layout.width)}>
            <ConstellationArt shape={shape} kinds={kinds} width={artW} height={236} lemon={C.lemon} ivory={C.text} />
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ fontFamily: HEADING, fontSize: 24, lineHeight: 30, color: C.lemon }}>{shape.ko}</Text>
              <Text style={{ fontSize: 9, letterSpacing: 2, color: C.sub }}>{shape.en}</Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={{ fontFamily: HEADING, fontSize: 30, lineHeight: 34, color: C.text }}>
                {lights}
                {goal ? <Text style={{ fontSize: 16, color: C.sub }}>{` / ${total}`}</Text> : null}
              </Text>
              <Text style={{ fontSize: 9, letterSpacing: 2, color: C.sub }}>LIGHTS ON</Text>
            </View>
          </View>

          <View style={[styles.stats, { backgroundColor: C.glass, borderColor: C.line }]}>
            {stats.map((s, i) => (
              <View key={s.label} style={[styles.stat, i > 0 && { borderLeftColor: C.line, borderLeftWidth: 1 }]}>
                <Text style={[styles.statN, { color: s.label === '합격' && s.n > 0 ? C.lemon : C.text }]}>{s.n}</Text>
                <Text style={{ fontSize: 10, color: C.sub }}>{s.label}</Text>
              </View>
            ))}
          </View>

          {quote ? (
            <View style={[styles.quote, { borderLeftColor: C.lemon }]}>
              <Text style={{ fontSize: 13, lineHeight: 20, color: C.text }} numberOfLines={2}>
                {`“${quote}”`}
              </Text>
            </View>
          ) : null}

          <View style={{ flex: 1 }} />

          {profile?.goal ? (
            <View style={[styles.goal, { backgroundColor: C.glass, borderColor: C.line }]}>
              <Text style={{ fontSize: 9, letterSpacing: 2, color: C.sub }}>HEADING TO</Text>
              <Text style={{ fontSize: 13, color: C.text }} numberOfLines={1}>
                {profile.goal}
              </Text>
            </View>
          ) : null}
          <Text style={[styles.footer, { color: C.sub }]}>made with LightNow</Text>
        </View>

        <Pressable
          onPress={share}
          style={({ pressed }) => [
            styles.shareBtn,
            { backgroundColor: t.lemon, shadowColor: t.lemon, opacity: busy ? 0.6 : 1 },
            pressed && { transform: [{ scale: 0.97 }] },
          ]}>
          <Text style={{ fontSize: 14, fontWeight: '600', color: '#0A0A0C' }}>{busy ? '만드는 중…' : '이미지로 저장 · 공유'}</Text>
        </Pressable>
        <Text style={{ fontSize: 11, color: '#6E6A62', marginTop: 8 }}>공유창에서 사진 저장 또는 인스타 스토리를 고르면 돼요</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  top: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 22, paddingVertical: 10 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16, paddingBottom: 12 },
  card: {
    width: '100%',
    maxWidth: 360,
    aspectRatio: 9 / 16,
    borderRadius: 28,
    padding: 24,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  semTitle: { fontFamily: HEADING, fontSize: 32, lineHeight: 38, marginTop: 22 },
  who: { fontSize: 14, marginTop: 4 },
  lightsRow: { flexDirection: 'row', alignItems: 'flex-start', marginTop: 18 },
  lights: { fontFamily: HEADING, fontSize: 84, lineHeight: 90 },
  dot: { width: 9, height: 9, borderRadius: 5, marginTop: 20, marginLeft: 4, shadowOpacity: 1, shadowRadius: 8, shadowOffset: { width: 0, height: 0 } },
  stats: { flexDirection: 'row', marginTop: 16, borderRadius: 18, borderWidth: 1, paddingVertical: 12 },
  stat: { flex: 1, alignItems: 'center', gap: 2 },
  statN: { fontFamily: HEADING, fontSize: 26, lineHeight: 30 },
  quote: { borderLeftWidth: 2, paddingLeft: 12, marginTop: 16 },
  dots: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginTop: 14, marginBottom: 12 },
  lightDot: { width: 9, height: 9, borderRadius: 5, shadowOffset: { width: 0, height: 0 } },
  footer: { fontSize: 10, letterSpacing: 1, textAlign: 'center', marginTop: 12 },
  hDot: { width: 6, height: 6, borderRadius: 3, marginTop: 7 },
  goal: { marginBottom: 2, borderRadius: 16, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 10, gap: 3 },
  shareBtn: { marginTop: 16, alignSelf: 'stretch', maxWidth: 360, width: '100%', minHeight: 52, borderRadius: 999, alignItems: 'center', justifyContent: 'center', shadowOpacity: 0.5, shadowRadius: 16, shadowOffset: { width: 0, height: 0 } },
});
