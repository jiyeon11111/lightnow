import { forwardRef, useEffect, useRef, useState as useReactState, type ReactNode } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { Text } from '@/components/ln/text';
import { useT } from '@/lib/colors';

import { STAR_DIAG, STAR_LONG } from './ui';

const CircleNC = forwardRef<Circle, React.ComponentProps<typeof Circle> & { collapsable?: boolean }>(({ collapsable, ...p }, ref) => (
  <Circle ref={ref} {...p} />
));
const AnimatedCircle = Animated.createAnimatedComponent(CircleNC);

export type Satellite = { key: string; days: number; school: boolean; focus: boolean; faint?: boolean; onPress?: () => void };

const DAYS = 30;
const MS = 650; // 길게 누르는 시간

function useLoop(duration: number) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.timing(v, { toValue: 1, duration, easing: Easing.linear, useNativeDriver: true }));
    loop.start();
    return () => loop.stop();
  }, [v, duration]);
  return v;
}

/** 작은 별 하나 (궤도 위성) */
function Glyph({ size, color }: { size: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d={STAR_LONG} fill={color} />
      <Path d={STAR_DIAG} fill={color} />
      <Circle cx={12} cy={12} r={1.4} fill={color} />
    </Svg>
  );
}

/**
 * 홈의 핵심 링.
 * - 안쪽 링: 지금 일정의 준비 단계 (칸 = 단계, 끝낸 칸은 레몬)
 * - 바깥 점선 궤도: 앞으로 30일 마감들 (12시 = 오늘, 시계 방향으로 갈수록 나중). 누르면 그 일정이 가운데로
 * - 궤도를 도는 작은 점: 흐르는 시간
 */
export function OrbitRing({ size = 280, steps, done, sats, children }: { size?: number; steps: number; done: number; sats: Satellite[]; children: ReactNode }) {
  const t = useT();
  const spin = useLoop(16000);
  const c0 = size / 2;
  const O = size / 2 - 16; // 궤도
  const R = O - 24; // 준비 링
  const circ = 2 * Math.PI * R;

  // 방금 끝낸 칸이 차오르는 애니메이션
  const grow = useRef(new Animated.Value(1)).current;
  const prev = useRef(done);
  useEffect(() => {
    if (done > prev.current) {
      grow.setValue(0);
      Animated.timing(grow, { toValue: 1, duration: 700, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
    }
    prev.current = done;
  }, [done, grow]);

  const gap = steps > 1 ? 0.035 : 0;
  const seg = (i: number) => {
    const a0 = i / steps + gap / 2;
    const len = 1 / steps - gap;
    return { a0, len };
  };
  const pos = (days: number) => {
    const a = (Math.min(days, DAYS) / DAYS) * 2 * Math.PI - Math.PI / 2;
    return [c0 + O * Math.cos(a), c0 + O * Math.sin(a), a] as const;
  };
  // 이름 대신 D-숫자: 가까운 것 3개만 (지금 일정 제외)
  const labeled = new Set(
    [...sats]
      .filter((s) => !s.focus && !s.faint)
      .sort((a, b) => a.days - b.days)
      .slice(0, 3)
      .map((s) => s.key),
  );
  const ink = t.dark ? '#EDE8DC' : t.text;

  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        {/* 궤도 */}
        <Circle cx={c0} cy={c0} r={O} stroke={t.dark ? 'rgba(255,255,255,0.22)' : 'rgba(38,36,33,0.25)'} strokeWidth={1} strokeDasharray="2 6" fill="none" />
        {/* 오늘 = 12시 */}
        <Circle cx={c0} cy={c0 - O} r={3} fill={ink} />
        {/* 준비 칸 */}
        {Array.from({ length: steps }, (_, i) => {
          const { a0, len } = seg(i);
          const on = i < done;
          return (
            <AnimatedCircle
              key={`s${i}`}
              cx={c0}
              cy={c0}
              r={R}
              stroke={on ? t.lemon : t.dark ? 'rgba(255,255,255,0.10)' : 'rgba(38,36,33,0.10)'}
              strokeOpacity={on && i === done - 1 ? grow : 1}
              strokeWidth={10}
              strokeLinecap={steps > 1 ? 'round' : 'butt'}
              fill="none"
              strokeDasharray={`${circ * len} ${circ}`}
              strokeDashoffset={-circ * a0}
              transform={`rotate(-90 ${c0} ${c0})`}
            />
          );
        })}
        {/* 끝낸 칸 뒤 레몬 번짐 */}
        {done > 0 && (
          <Circle
            cx={c0}
            cy={c0}
            r={R}
            stroke={t.lemon}
            strokeOpacity={t.dark ? 0.16 : 0.4}
            strokeWidth={20}
            fill="none"
            strokeDasharray={`${circ * (done / steps)} ${circ}`}
            transform={`rotate(-90 ${c0} ${c0})`}
          />
        )}
      </Svg>

      {/* 궤도를 도는 점 (흐르는 시간) */}
      <Animated.View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { transform: [{ rotate: spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }]}>
        <View style={{ position: 'absolute', left: c0 - 2.5, top: c0 - O - 2.5, width: 5, height: 5, borderRadius: 3, backgroundColor: t.dark ? t.lemon : t.text, opacity: 0.8 }} />
      </Animated.View>

      {/* 위성: 다가오는 마감들 */}
      {sats.map((s) => {
        const [x, y, a] = pos(s.days);
        if (s.faint) {
          // 학사 일정: 링에 올라오지 않는 흐린 점 (바쁜 시기만 알려줌)
          return <View key={s.key} pointerEvents="none" style={{ position: 'absolute', left: x - 2.5, top: y - 2.5, width: 5, height: 5, borderRadius: 3, backgroundColor: ink, opacity: 0.3 }} />;
        }
        const g = s.focus ? 26 : s.school ? 10 : 16;
        const halo = s.focus ? 34 : g * 1.9;
        return (
          <Pressable key={s.key} onPress={s.onPress} hitSlop={8} style={{ position: 'absolute', left: x - 18, top: y - 18, width: 36, height: 36, alignItems: 'center', justifyContent: 'center' }}>
            <View
              pointerEvents="none"
              style={{
                position: 'absolute',
                width: halo,
                height: halo,
                borderRadius: halo / 2,
                backgroundColor: t.lemon,
                opacity: s.focus ? 0.55 : t.dark ? 0.12 : 0.4,
                ...(Platform.OS === 'web' ? ({ filter: `blur(${halo * 0.18}px)` } as object) : {}),
              }}
            />
            {s.focus && <View pointerEvents="none" style={{ position: 'absolute', width: 30, height: 30, borderRadius: 15, borderWidth: 1, borderColor: ink }} />}
            {s.school && !s.focus ? (
              <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: ink }} />
            ) : (
              <Glyph size={g} color={s.focus ? (t.dark ? t.lemon : '#F5D93C') : ink} />
            )}
            {labeled.has(s.key) && (
              <Text
                pointerEvents="none"
                style={[
                  styles.dlabel,
                  { color: t.sub, left: 18 + Math.cos(a) * 26 - 20, top: 18 + Math.sin(a) * 20 - 8 },
                ]}>
                {s.days === 0 ? '오늘' : `D-${s.days}`}
              </Text>
            )}
          </Pressable>
        );
      })}

      <View pointerEvents="box-none" style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
        {children}
      </View>
    </View>
  );
}

const trk = StyleSheet.create({
  line: { position: 'absolute', height: 1.5, top: 7 },
  node: { width: 11, height: 11, borderRadius: 6, borderWidth: 1, marginTop: 2.5 },
});
const hold = StyleSheet.create({
  box: { minWidth: 240, height: 54, borderRadius: 999, borderWidth: 1, overflow: 'hidden', justifyContent: 'center' },
  fill: { position: 'absolute', left: 0, top: 0, bottom: 0, opacity: 0.9 },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, paddingHorizontal: 26 },
});

const styles = StyleSheet.create({
  dlabel: { position: 'absolute', width: 40, textAlign: 'center', fontSize: 9 },
});

/** 준비 단계를 노드로 잇는 트랙. 끝낸 노드는 레몬으로 빛나고, 지금 단계는 숨 쉬듯 깜빡인다 */
export function StepTrack({ steps, done }: { steps: string[]; done: number }) {
  const t = useT();
  const pulse = useLoop(1800);
  const ink = t.dark ? '#EDE8DC' : t.text;
  const glowOn = Platform.OS === 'web' ? ({ filter: `drop-shadow(0 0 5px ${t.lemon})` } as object) : { shadowColor: t.lemon, shadowOpacity: 1, shadowRadius: 6, shadowOffset: { width: 0, height: 0 } };
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', alignSelf: 'stretch', paddingHorizontal: 8 }}>
      {steps.map((st, i) => {
        const on = i < done;
        const cur = i === done;
        return (
          <View key={st} style={{ flex: 1, alignItems: 'center' }}>
            <View style={{ height: 16, alignSelf: 'stretch', justifyContent: 'center' }}>
              {i > 0 && <View style={[trk.line, { left: 0, right: '50%', backgroundColor: i <= done ? t.lemon : t.dark ? 'rgba(255,255,255,0.15)' : 'rgba(38,36,33,0.15)' }]} />}
              {i < steps.length - 1 && <View style={[trk.line, { left: '50%', right: 0, backgroundColor: i < done ? t.lemon : t.dark ? 'rgba(255,255,255,0.15)' : 'rgba(38,36,33,0.15)' }]} />}
              <View style={{ alignItems: 'center' }}>
                {cur && (
                  <Animated.View
                    style={{
                      position: 'absolute',
                      top: -5,
                      width: 20,
                      height: 20,
                      borderRadius: 10,
                      backgroundColor: t.lemon,
                      opacity: pulse.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.15, 0.55, 0.15] }),
                      transform: [{ scale: pulse.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.8, 1.25, 0.8] }) }],
                    }}
                  />
                )}
                <View
                  style={[
                    trk.node,
                    on
                      ? [{ backgroundColor: t.lemon, borderColor: t.dark ? t.lemon : 'rgba(38,36,33,0.35)' }, glowOn]
                      : cur
                        ? { backgroundColor: t.dark ? '#0E0D0B' : '#FFFEF2', borderColor: t.dark ? t.lemon : ink, borderWidth: 1.5 }
                        : { backgroundColor: t.dark ? '#0E0D0B' : '#FFFEF2', borderColor: t.dark ? 'rgba(255,255,255,0.25)' : 'rgba(38,36,33,0.25)' },
                  ]}
                />
              </View>
            </View>
            <Text style={{ fontSize: 11, marginTop: 6, color: cur ? ink : t.sub, letterSpacing: 0.2 }} numberOfLines={1}>
              {st}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

/** 길게 눌러 완료: 누르는 동안 레몬 빛이 차오르고, 다 차면 완료 */
export function HoldButton({ label, onDone }: { label: string; onDone: () => void }) {
  const t = useT();
  const fill = useRef(new Animated.Value(0)).current;
  const anim = useRef<Animated.CompositeAnimation | null>(null);
  const [w, setW] = useStateW();
  const start = () => {
    anim.current?.stop();
    anim.current = Animated.timing(fill, { toValue: 1, duration: MS * (1 - (fill as unknown as { _value: number })._value), easing: Easing.linear, useNativeDriver: false });
    anim.current.start(({ finished }) => {
      if (finished) {
        onDone();
        Animated.timing(fill, { toValue: 0, duration: 400, delay: 250, useNativeDriver: false }).start();
      }
    });
  };
  const cancel = () => {
    anim.current?.stop();
    Animated.timing(fill, { toValue: 0, duration: 220, useNativeDriver: false }).start();
  };
  return (
    <Pressable onPressIn={start} onPressOut={cancel} style={{ alignSelf: 'center' }}>
      <View
        onLayout={(e) => setW(e.nativeEvent.layout.width)}
        style={[
          hold.box,
          {
            borderColor: t.dark ? 'rgba(255,238,110,0.55)' : 'rgba(38,36,33,0.22)',
            backgroundColor: t.dark ? 'rgba(255,255,255,0.05)' : 'rgba(255,255,255,0.45)',
          },
        ]}>
        <Animated.View style={[hold.fill, { backgroundColor: t.lemon, width: fill.interpolate({ inputRange: [0, 1], outputRange: [0, w || 240] }) }]} />
        <View style={hold.row}>
          <Text style={{ fontSize: 10, letterSpacing: 2, color: t.dark ? t.lemon : t.sub }}>HOLD</Text>
          <View style={{ width: 1, height: 14, backgroundColor: t.dark ? 'rgba(255,255,255,0.2)' : 'rgba(38,36,33,0.2)' }} />
          <Text style={{ fontSize: 15, fontWeight: '600', color: t.dark ? '#F4F3EF' : t.text }}>{label}</Text>
        </View>
      </View>
    </Pressable>
  );
}

function useStateW() {
  const [w, setW] = useReactState(0);
  return [w, setW] as const;
}
