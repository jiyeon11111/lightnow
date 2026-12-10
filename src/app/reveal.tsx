import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';

import { layoutShape } from '@/components/ln/sky';
import { Text } from '@/components/ln/text';
import { STAR_DIAG, STAR_LONG } from '@/components/ln/ui';
import { HEADING } from '@/lib/fonts';
import { lit, tick } from '@/lib/haptics';
import { buildStars, type StarInfo } from '@/lib/path';
import { shapeFor, starsIn, useSky, type Period } from '@/lib/sky';
import type { Shape } from '@/lib/constellations';
import { useStore } from '@/lib/store';

const C = { bg: '#08080A', text: '#F4F3EF', sub: '#9C988F', lemon: '#FFEE6E' };
const OUTLINE = 'M12 2C12.7 8.4 15.6 11.3 22 12C15.6 12.7 12.7 15.6 12 22C11.3 15.6 8.4 12.7 2 12C8.4 11.3 11.3 8.4 12 2Z';

function Glyph({ kind }: { kind: StarInfo['kind'] }) {
  if (kind === 'note') {
    return (
      <Svg width={16} height={16} viewBox="0 0 24 24">
        <Path d={OUTLINE} fill="none" stroke={C.lemon} strokeWidth={2} />
      </Svg>
    );
  }
  const size = kind === 'passed' ? 34 : kind === 'tried' ? 22 : 16;
  const color = kind === 'passed' ? C.lemon : C.text;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {kind === 'passed' ? <Circle cx={12} cy={12} r={6} fill={C.lemon} opacity={0.22} /> : null}
      <Path d={STAR_LONG} fill={color} opacity={kind === 'done' ? 0.7 : 1} />
      {kind !== 'done' ? <Path d={STAR_DIAG} fill={color} /> : null}
      <Circle cx={12} cy={12} r={1.3} fill={color} />
    </Svg>
  );
}

/**
 * 기간이 끝난 날: 모은 별이 하나씩 켜지고, 선이 이어지고, 별자리 이름이 뜬다.
 * preview=1 이면 기록하지 않고 미리보기만.
 */
export default function Reveal() {
  const { id, preview } = useLocalSearchParams<{ id?: string; preview?: string }>();
  const { postings, profile } = useStore();
  const sky = useSky();
  const { width } = useWindowDimensions();
  const W = Math.min(width, 420) - 40;
  const H = 340;

  // 공개 중에 기간이 기록으로 옮겨가도 같은 기간을 계속 보여주도록 id로 찾는다
  const p = (id && (sky.past.find((x) => x.id === id) ?? (sky.period.id === id ? sky.period : null))) || sky.period;
  const stars = useMemo(() => starsIn(buildStars(postings).flatMap((b) => b.stars), p), [postings, p]);
  const name = profile?.name ?? '';
  const shape = useMemo(() => shapeFor(p, stars.length, name), [p, stars.length, name]);
  const pts = useMemo(() => layoutShape(shape, W, H, 30), [shape, W]);

  // 연결 많은 점에 합격 별부터
  const slots = useMemo(() => {
    const deg = shape.pts.map(() => 0);
    shape.edges.forEach(([a, b]) => { deg[a]++; deg[b]++; });
    const order = shape.pts.map((_, i) => i).sort((a, b) => deg[b] - deg[a] || a - b);
    const rank = { passed: 0, tried: 1, done: 2, note: 3 } as const;
    const sorted = [...stars].sort((a, b) => rank[a.kind] - rank[b.kind]);
    const out: StarInfo['kind'][] = shape.pts.map(() => 'done');
    order.forEach((idx, i) => { out[idx] = sorted[i]?.kind ?? 'done'; });
    return out;
  }, [shape, stars]);

  return <Play key={p.id} p={p} count={stars.length} shape={shape} pts={pts} slots={slots} name={name} preview={!!preview} W={W} H={H} onDone={() => sky.reveal(p, stars.length, shape.id)} />;
}

function Play({ p, count, shape, pts, slots, name, preview, W, H, onDone }: {
  p: Period;
  count: number;
  shape: Shape;
  pts: [number, number][];
  slots: StarInfo['kind'][];
  name: string;
  preview: boolean;
  W: number;
  H: number;
  onDone: () => void;
}) {
  const intro = useRef(new Animated.Value(0)).current;
  const starV = useRef(shape.pts.map(() => new Animated.Value(0))).current;
  const edgeV = useRef(shape.edges.map(() => new Animated.Value(0))).current;
  const nameV = useRef(new Animated.Value(0)).current;
  const [done, setDone] = useState(false);

  useEffect(() => {
    const anim = Animated.sequence([
      Animated.timing(intro, { toValue: 1, duration: 700, useNativeDriver: true }),
      Animated.delay(500),
      Animated.stagger(
        140,
        starV.map((v) => Animated.timing(v, { toValue: 1, duration: 420, easing: Easing.out(Easing.back(2)), useNativeDriver: true })),
      ),
      Animated.delay(300),
      Animated.stagger(
        160,
        edgeV.map((v) => Animated.timing(v, { toValue: 1, duration: 380, easing: Easing.out(Easing.cubic), useNativeDriver: true })),
      ),
      Animated.delay(250),
      Animated.timing(nameV, { toValue: 1, duration: 800, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
    ]);
    const ticks = starV.map((_, i) => setTimeout(tick, 1200 + i * 140));
    const end = setTimeout(lit, 1200 + starV.length * 140 + 300 + edgeV.length * 160 + 250);
    anim.start(() => {
      setDone(true);
      if (!preview) onDone();
    });
    return () => {
      anim.stop();
      ticks.forEach(clearTimeout);
      clearTimeout(end);
    };
    // 한 번만
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: C.bg }]}>
      <Animated.View style={{ opacity: intro, alignItems: 'center', marginTop: 28, gap: 6 }}>
        <Text style={{ fontSize: 10, letterSpacing: 3, color: C.sub }}>{`${p.title} · 끝`}</Text>
        <Text style={{ fontSize: 15, color: C.text }}>{`${count}개의 별을 켰어요`}</Text>
      </Animated.View>

      <View style={{ width: W, height: H, alignSelf: 'center', marginTop: 24 }}>
        {shape.edges.map(([a, b], i) => {
          const [x1, y1] = pts[a];
          const [x2, y2] = pts[b];
          const len = Math.hypot(x2 - x1, y2 - y1);
          const ang = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
          return (
            <Animated.View
              key={`e${i}`}
              style={[
                styles.edge,
                {
                  left: (x1 + x2) / 2 - len / 2,
                  top: (y1 + y2) / 2,
                  width: len,
                  opacity: edgeV[i],
                  transform: [{ rotate: `${ang}deg` }, { scaleX: edgeV[i] }],
                },
              ]}
            />
          );
        })}
        {pts.map(([x, y], i) => (
          <Animated.View
            key={`s${i}`}
            style={[
              styles.star,
              { left: x - 20, top: y - 20, opacity: starV[i], transform: [{ scale: starV[i].interpolate({ inputRange: [0, 1], outputRange: [0.2, 1] }) }] },
            ]}>
            <Glyph kind={slots[i]} />
          </Animated.View>
        ))}
      </View>

      <Animated.View style={{ opacity: nameV, alignItems: 'center', marginTop: 18, transform: [{ translateY: nameV.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }] }}>
        <Text style={{ fontSize: 12, color: C.sub }}>{name ? `${name}님의 별자리는` : '나의 별자리는'}</Text>
        <Text style={styles.name}>{shape.ko}</Text>
        <Text style={{ fontSize: 10, letterSpacing: 3, color: C.sub }}>{shape.en}</Text>
        <Text style={{ fontSize: 13, color: C.text, marginTop: 14, textAlign: 'center', paddingHorizontal: 30 }}>{shape.note}</Text>
      </Animated.View>

      <View style={{ flex: 1 }} />
      <Animated.View style={{ opacity: nameV, paddingHorizontal: 20, paddingBottom: 16, gap: 10 }} pointerEvents={done ? 'auto' : 'none'}>
        <Pressable onPress={() => router.replace({ pathname: '/recap', params: { key: p.id } })} style={[styles.btn, { backgroundColor: C.lemon }]}>
          <Text style={{ fontSize: 15, fontWeight: '600', color: '#0A0A0C' }}>카드로 간직하기</Text>
        </Pressable>
        <Pressable onPress={() => router.back()} style={styles.btnGhost}>
          <Text style={{ fontSize: 14, color: C.sub }}>{preview ? '미리보기 닫기' : '나의 우주에 담기'}</Text>
        </Pressable>
      </Animated.View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  edge: { position: 'absolute', height: 1, backgroundColor: 'rgba(244,243,239,0.45)' },
  star: { position: 'absolute', width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  name: { fontFamily: HEADING, fontSize: 44, lineHeight: 54, color: C.lemon, marginTop: 4, textShadowColor: 'rgba(255,238,110,0.5)', textShadowRadius: 20 },
  btn: { minHeight: 54, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  btnGhost: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
});
