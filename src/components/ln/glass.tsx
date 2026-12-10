import { BlurView } from 'expo-blur';
import { LinearGradient as LG } from 'expo-linear-gradient';
import { useFocusEffect } from 'expo-router';
import { forwardRef, useCallback, useId, useRef, type ReactNode } from 'react';
import { Animated, Easing, Platform, StyleSheet, View, type ViewStyle } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, RadialGradient, Stop } from 'react-native-svg';

import { Text } from '@/components/ln/text';
import { useT } from '@/lib/colors';
import { HEADING } from '@/lib/fonts';

const CircleNC = forwardRef<Circle, React.ComponentProps<typeof Circle> & { collapsable?: boolean }>(({ collapsable, ...p }, ref) => (
  <Circle ref={ref} {...p} />
));
const AnimatedCircle = Animated.createAnimatedComponent(CircleNC);

/** 화면 뒤에 번지는 빛 (레몬 · 연보라 · 하늘). 라이트에서 진하게, 다크에서 은은하게 */
/** SVG 그라데이션 id는 문서 전체에서 겹치면 안 됨 (웹에서 다른 화면 것을 참조해 안 보이는 문제) */
const useSvgId = (p: string) => `${p}${useId().replace(/[^a-zA-Z0-9]/g, '')}`;

export function Aurora() {
  const t = useT();
  const uid = useSvgId('au');
  const blobs = [
    { id: 'a', x: '92%', y: '4%', r: 200, c: '#FFEE6E', o: t.dark ? 0.22 : 0.85 },
    { id: 'b', x: '0%', y: '42%', r: 190, c: t.dark ? '#8C7CFF' : '#B9AEFF', o: t.dark ? 0.18 : 0.6 },
    { id: 'c', x: '100%', y: '78%', r: 200, c: t.dark ? '#4FA8FF' : '#9ED4FF', o: t.dark ? 0.12 : 0.55 },
    { id: 'd', x: '20%', y: '100%', r: 190, c: t.dark ? '#FF9F7A' : '#FFC9A8', o: t.dark ? 0.08 : 0.55 },
    { id: 'e', x: '75%', y: '62%', r: 150, c: '#FFEE6E', o: t.dark ? 0.1 : 0.5 },
  ];
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%">
        <Defs>
          {blobs.map((b) => (
            <RadialGradient key={b.id} id={`${uid}-${b.id}`} cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor={b.c} stopOpacity={b.o} />
              <Stop offset="0.55" stopColor={b.c} stopOpacity={b.o * 0.45} />
              <Stop offset="1" stopColor={b.c} stopOpacity={0} />
            </RadialGradient>
          ))}
        </Defs>
        {blobs.map((b) => (
          <Circle key={b.id} cx={b.x} cy={b.y} r={b.r} fill={`url(#${uid}-${b.id})`} />
        ))}
      </Svg>
    </View>
  );
}

/** 유리 카드: 뒤가 흐리게 비치는 반투명 판 */
export function Glass({ children, style, pad = 14 }: { children: ReactNode; style?: ViewStyle | ViewStyle[]; pad?: number }) {
  const t = useT();
  // 바깥: 그림자 + 아주 옅은 먹색 외곽선 / 안: 흐림 + 빛 받는 그라데이션 + 흰 테두리
  return (
    <View
      style={[
        {
          borderRadius: 24,
          borderWidth: t.dark ? 0 : StyleSheet.hairlineWidth,
          borderColor: 'rgba(38,36,33,0.10)',
          shadowColor: t.dark ? '#000' : '#5A4A10',
          shadowOpacity: t.dark ? 0.3 : 0.1,
          shadowRadius: 20,
          shadowOffset: { width: 0, height: 10 },
        },
        style,
      ]}>
      <View style={[styles.glass, { borderColor: t.dark ? 'rgba(255,255,255,0.10)' : 'rgba(255,255,255,0.85)' }]}>
        <BlurView
          intensity={t.dark ? 30 : Platform.OS === 'ios' ? 28 : 55}
          tint={t.dark ? 'dark' : Platform.OS === 'ios' ? 'systemUltraThinMaterialLight' : 'light'}
          style={StyleSheet.absoluteFill}
        />
        <LG
          colors={t.dark ? ['rgba(255,255,255,0.08)', 'rgba(255,255,255,0.02)'] : ['rgba(255,255,255,0.42)', 'rgba(255,255,255,0.0)']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
        {/* 위 가장자리에 빛 받은 선 */}
        <LG
          pointerEvents="none"
          colors={['rgba(255,255,255,0)', t.dark ? 'rgba(255,255,255,0.35)' : 'rgba(255,255,255,1)', 'rgba(255,255,255,0)']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.sheen}
        />
        <View style={{ padding: pad }}>{children}</View>
      </View>
    </View>
  );
}

/** 불투명한 밤 카드: 라이트에서도 늘 어둡게. 오른쪽 위에 레몬 빛 */
export const NIGHT = { bg: '#171614', text: '#F2EEE3', sub: '#8E897F', lemon: '#FFEE6E' };
export function NightCard({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return (
    <View style={[styles.night, style]}>
      <Glow color="#FFEE6E" opacity={0.32} />
      {children}
    </View>
  );
}

/** 맨 위 카드: 다크는 밤 카드, 라이트는 흰 유리 + 레몬 빛 */
export function HeroCard({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  const t = useT();
  if (t.dark) return <NightCard style={style}>{children}</NightCard>;
  return (
    <View style={{ borderRadius: 28, shadowColor: '#3C3214', shadowOpacity: 0.12, shadowRadius: 22, shadowOffset: { width: 0, height: 14 } }}>
      <View style={[styles.night, { backgroundColor: 'transparent', shadowOpacity: 0, borderWidth: 1, borderColor: 'rgba(38,36,33,0.08)' }, style]}>
        <BlurView intensity={40} tint="light" style={StyleSheet.absoluteFill} />
        <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(255,255,255,0.72)' }]} />
        <Glow color="#FFEE6E" opacity={0.6} />
        {children}
      </View>
    </View>
  );
}

function Glow({ color, opacity }: { color: string; opacity: number }) {
  const uid = useSvgId('glow');
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%">
        <Defs>
          <RadialGradient id={uid} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={color} stopOpacity={opacity} />
            <Stop offset="1" stopColor={color} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Circle cx="88%" cy="8%" r={120} fill={`url(#${uid})`} />
      </Svg>
    </View>
  );
}

/** 레몬 그라데이션 링 (들어올 때마다 차오름) */
export function GlowRing({ progress, size = 92, label }: { progress: number; size?: number; label: string }) {
  const draw = useRef(new Animated.Value(0)).current;
  const uid = useSvgId('ring');
  const r = size / 2 - 8;
  const c = 2 * Math.PI * r;
  useFocusEffect(
    useCallback(() => {
      draw.setValue(0);
      Animated.timing(draw, { toValue: progress, duration: 1300, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
    }, [draw, progress]),
  );
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id={uid} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#FFF7B8" />
            <Stop offset="1" stopColor="#FFE14A" />
          </LinearGradient>
        </Defs>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(255,255,255,0.12)" strokeWidth={7} fill="none" />
        <Circle cx={size / 2} cy={size / 2} r={r} stroke="#FFEE6E" strokeOpacity={0.12} strokeWidth={14} fill="none" />
        <AnimatedCircle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={`url(#${uid})`}
          strokeWidth={7}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={`${c} ${c}`}
          strokeDashoffset={draw.interpolate({ inputRange: [0, 1], outputRange: [c, 0] })}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <Text style={{ fontFamily: HEADING, fontSize: 17, color: NIGHT.text }}>{label}</Text>
    </View>
  );
}

/** 앞으로 14일 마감 막대. 2개 이상인 날은 레몬으로 빛남 */
export function LoadBars({ counts, labels }: { counts: number[]; labels: string[] }) {
  const t = useT();
  const max = Math.max(3, ...counts);
  return (
    <View>
      <View style={styles.bars}>
        {counts.map((v, i) => {
          const h = 8 + (v / max) * 58;
          const heavy = v >= 2;
          return (
            <View key={i} style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end' }}>
              <View
                style={[
                  styles.bar,
                  { height: h },
                  heavy
                    ? { backgroundColor: t.lemon, borderWidth: t.dark ? 0 : 1, borderColor: 'rgba(38,36,33,0.22)', shadowColor: t.lemon, shadowOpacity: 0.8, shadowRadius: 8, shadowOffset: { width: 0, height: 0 } }
                    : v
                      ? { backgroundColor: t.text, opacity: 0.72 }
                      : { backgroundColor: t.dark ? 'rgba(255,255,255,0.10)' : 'rgba(38,36,33,0.10)' },
                  i === 0 && { borderWidth: 1.5, borderColor: t.text },
                ]}
              />
            </View>
          );
        })}
      </View>
      <View style={{ flexDirection: 'row', gap: 5, marginTop: 6 }}>
        {labels.map((l, i) => (
          <Text key={i} style={{ flex: 1, textAlign: 'center', fontSize: 9, color: i === 0 ? t.text : t.sub }}>
            {l}
          </Text>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  glass: { borderRadius: 24, borderWidth: 1, overflow: 'hidden', flexGrow: 1 },
  sheen: { position: 'absolute', top: 0, left: 16, right: 16, height: 1 },
  night: {
    borderRadius: 28,
    backgroundColor: NIGHT.bg,
    padding: 18,
    overflow: 'hidden',
    shadowColor: '#14120A',
    shadowOpacity: 0.25,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 14 },
  },
  bars: { flexDirection: 'row', alignItems: 'flex-end', gap: 5, height: 70, marginTop: 12 },
  bar: { width: '100%', borderRadius: 6 },
});
