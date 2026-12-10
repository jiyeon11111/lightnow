import { useFocusEffect } from 'expo-router';
import { forwardRef, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, LayoutChangeEvent, Platform, Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, Polyline } from 'react-native-svg';

import { Text } from '@/components/ln/text';
import { useT } from '@/lib/colors';
import { HEADING } from '@/lib/fonts';
import { lit as hapticLit } from '@/lib/haptics';
import type { PathSemester, StarBand } from '@/lib/path';
import { SchoolIcon } from './icons';

// 웹에서 Animated가 넘기는 collapsable 속성이 SVG 태그에 붙어 경고가 뜨는 걸 막는다
const CircleNC = forwardRef<Circle, React.ComponentProps<typeof Circle> & { collapsable?: boolean }>(({ collapsable, ...p }, ref) => (
  <Circle ref={ref} {...p} />
));
const PolylineNC = forwardRef<Polyline, React.ComponentProps<typeof Polyline> & { collapsable?: boolean }>(({ collapsable, ...p }, ref) => (
  <Polyline ref={ref} {...p} />
));
const AnimatedCircle = Animated.createAnimatedComponent(CircleNC);
const AnimatedPolyline = Animated.createAnimatedComponent(PolylineNC);

/** 반복 애니메이션 하나 (0 → 1) */
function useLoop(duration: number, delay = 0, easing = Easing.linear) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([Animated.delay(delay), Animated.timing(v, { toValue: 1, duration, easing, useNativeDriver: true })]),
    );
    loop.start();
    return () => loop.stop();
  }, [v, duration, delay, easing]);
  return v;
}

/** 화면에 들어올 때마다 0부터 target까지 숫자가 올라간다 */
export function useCountUp(target: number) {
  const [n, setN] = useState(target);
  useFocusEffect(
    useCallback(() => {
      if (target <= 0) {
        setN(0);
        return;
      }
      setN(0);
      const step = Math.max(40, Math.min(140, 1100 / target));
      let i = 0;
      const id = setInterval(() => {
        i += 1;
        setN(i);
        if (i >= target) clearInterval(id);
      }, step);
      return () => clearInterval(id);
    }, [target]),
  );
  return n;
}

/** 홈 히어로: 마감까지 지난 시간을 그리는 링 + 천천히 도는 궤도 */
export function Ring({ size = 188, progress, children }: { size?: number; progress: number; children: React.ReactNode }) {
  const t = useT();
  const spin = useLoop(14000);
  const draw = useRef(new Animated.Value(0)).current;
  const r = size / 2 - 12;
  const c = 2 * Math.PI * r;

  useFocusEffect(
    useCallback(() => {
      draw.setValue(0);
      Animated.timing(draw, { toValue: progress, duration: 1400, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
    }, [draw, progress]),
  );

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={t.line} strokeWidth={2} fill="none" />
        {/* 진행선 뒤 은은한 레몬 번짐 (테두리 대신) */}
        <AnimatedCircle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={t.lemon}
          strokeOpacity={t.dark ? 0.18 : 0.45}
          strokeWidth={10}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={`${c} ${c}`}
          strokeDashoffset={draw.interpolate({ inputRange: [0, 1], outputRange: [c, 0] })}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
        <AnimatedCircle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={t.lemon}
          strokeWidth={t.dark ? 2 : 3}
          strokeLinecap="round"
          fill="none"
          strokeDasharray={`${c} ${c}`}
          strokeDashoffset={draw.interpolate({ inputRange: [0, 1], outputRange: [c, 0] })}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <Animated.View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, { transform: [{ rotate: spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) }] }]}>
        <Svg width={size} height={size}>
          <Circle cx={size / 2} cy={size / 2} r={size / 2 - 3} stroke={t.muted} strokeWidth={1} strokeDasharray="2 6" fill="none" />
          <Circle cx={size / 2} cy={3} r={3} fill={t.text} />
        </Svg>
      </Animated.View>
      {children}
    </View>
  );
}

export type RailItem = { key: string; label: string; days: number; fresh?: boolean; school?: boolean; onPress?: () => void };
const RAIL_DAYS = 21;

/** 숨 쉬는 빛 점. 마운트될 때 톡 튀어나온다 */
function Orb({ size, lit, delay, onPress }: { size: number; lit: boolean; delay: number; onPress?: () => void }) {
  const t = useT();
  const pop = useRef(new Animated.Value(0)).current;
  const breathe = useLoop(2600, delay, Easing.inOut(Easing.sin));
  useEffect(() => {
    Animated.spring(pop, { toValue: 1, friction: 4, tension: 120, delay, useNativeDriver: true }).start();
  }, [pop, delay]);
  const scale = Animated.multiply(pop, breathe.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 1.25, 1] }));
  // 라이트: 먹색 심 + 레몬 빛 번짐으로 별처럼 / 다크: 빛나는 점
  const halo = size * 2.2;
  return (
    <Pressable onPress={onPress} hitSlop={10} style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      {!t.dark && (
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute',
            width: halo,
            height: halo,
            borderRadius: halo / 2,
            backgroundColor: t.lemon,
            opacity: lit ? 0.75 : 0.45,
            ...(Platform.OS === 'web'
              ? ({ filter: `blur(${size * 0.35}px)` } as object)
              : { shadowColor: t.lemon, shadowOpacity: 1, shadowRadius: size * 0.8, shadowOffset: { width: 0, height: 0 } }),
            transform: [{ scale }],
          }}
        />
      )}
      <Animated.View
        style={{
          width: t.dark ? size : size * 0.62,
          height: t.dark ? size : size * 0.62,
          borderRadius: size / 2,
          backgroundColor: lit ? t.lemon : t.text,
          opacity: t.dark ? (lit ? 1 : Math.max(0.45, 1 - size / 60)) : 1,
          borderWidth: lit && !t.dark ? 1 : 0,
          borderColor: t.dotRing,
          shadowColor: lit ? t.lemon : t.text,
          shadowOpacity: t.dark ? (lit ? 0.9 : 0.35) * t.glow : 0,
          shadowRadius: size,
          shadowOffset: { width: 0, height: 0 },
          transform: [{ scale }],
        }}
      />
    </Pressable>
  );
}

/** 홈: 앞으로 21일을 한 줄 시간 축으로. 가까운 마감일수록 크고 밝다 */
export function TimeRail({ items }: { items: RailItem[] }) {
  const t = useT();
  const [w, setW] = useState(0);
  const scan = useLoop(3600, 400, Easing.bezier(0.4, 0, 0.2, 1));
  const LINE = 44;
  const LABEL_W = 84;

  // 같은 날 마감은 빛 하나로 묶는다 (숫자로 개수 표시)
  const groups = useMemo(() => {
    const byDay = new Map<number, RailItem[]>();
    [...items].sort((a, b) => a.days - b.days).forEach((o) => {
      const d = Math.min(o.days, RAIL_DAYS);
      byDay.set(d, [...(byDay.get(d) ?? []), o]);
    });
    return [...byDay.entries()].map(([days, list]) => ({
      key: list.map((o) => o.key).join('|'),
      days,
      list,
      fresh: list.some((o) => o.fresh),
      label: list.length > 1 ? `${list[0].label} 외 ${list.length - 1}` : list[0].label,
      school: list[0].school,
      onPress: list[0].onPress,
    }));
  }, [items]);

  // 이름표 자리: 선 아래 줄 먼저, 겹치면 위 줄, 둘 다 차면 이름표 없이 빛만
  const placed = useMemo(() => {
    if (!w) return [];
    const rows: [number, number][][] = [[], [[0, 50]]]; // 위 줄 왼쪽은 TODAY 자리
    const free = (row: [number, number][], l: number, r: number) => row.every(([a, b]) => r <= a || l >= b);
    // 가까운 것, 방금 켠 것부터 자리를 잡는다
    const order = [...groups].sort((a, b) => Number(b.fresh) - Number(a.fresh) || a.days - b.days);
    const spot: Record<string, { row: number; left: number } | null> = {};
    for (const g of order) {
      const x = (g.days / RAIL_DAYS) * w;
      const left = Math.min(Math.max(x - LABEL_W / 2, 0), w - LABEL_W);
      const r = left + LABEL_W;
      const row = free(rows[0], left, r) ? 0 : free(rows[1], left, r) ? 1 : -1;
      if (row >= 0) rows[row].push([left, r]);
      spot[g.key] = row >= 0 ? { row, left } : null;
    }
    return groups.map((g) => ({ ...g, x: (g.days / RAIL_DAYS) * w, spot: spot[g.key] }));
  }, [groups, w]);

  return (
    <View onLayout={(e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width)} style={{ height: 92 }}>
      <View style={[styles.railLine, { top: LINE, backgroundColor: t.line2 }]} />
      <View style={[styles.railToday, { top: LINE - 6, backgroundColor: t.text }]} />
      <Text style={[styles.railTodayText, { top: LINE - 24, color: t.sub }]}>TODAY</Text>
      {w > 0 && (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.scan,
            {
              top: LINE - 16,
              backgroundColor: t.dark ? t.lemon : t.text,
              shadowColor: t.lemon,
              shadowOpacity: t.dark ? 1 : 0,
              opacity: scan.interpolate({ inputRange: [0, 0.1, 0.9, 1], outputRange: [0, 0.9, 0.9, 0] }),
              transform: [{ translateX: scan.interpolate({ inputRange: [0, 1], outputRange: [0, w] }) }],
            },
          ]}
        />
      )}
      {placed.map((g, i) => {
        const size = Math.max(8, 20 - g.days * 0.7) + (g.list.length > 1 ? 4 : 0);
        return (
          <View key={g.key} pointerEvents="box-none" style={StyleSheet.absoluteFill}>
            <View style={{ position: 'absolute', left: g.x - size / 2, top: LINE - size / 2, alignItems: 'center', justifyContent: 'center' }}>
              <Orb size={size} lit={g.fresh} delay={i * 120} onPress={g.onPress} />
              {g.list.length > 1 && (
                <Text pointerEvents="none" style={[styles.railCount, { color: g.fresh ? t.onLemon : t.bg }]}>
                  {g.list.length}
                </Text>
              )}
            </View>
            {g.spot && (
              <View style={[styles.railLabel, { width: LABEL_W, left: g.spot.left }, g.spot.row === 0 ? { top: LINE + 14 } : { top: LINE - 46 }]}>
                {g.spot.row === 1 && <Text style={[styles.railLabelD, { color: t.sub }]}>{g.days === 0 ? 'TODAY' : `D-${g.days}`}</Text>}
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3, maxWidth: LABEL_W }}>
                  {g.school && (
                    <View
                      style={
                        Platform.OS === 'web'
                          ? ({ filter: `drop-shadow(0 0 4px ${g.fresh ? t.lemon : t.text})` } as object)
                          : {
                              shadowColor: g.fresh ? t.lemon : t.text,
                              shadowOpacity: (g.fresh ? 0.9 : 0.6) * t.glow,
                              shadowRadius: 5,
                              shadowOffset: { width: 0, height: 0 },
                            }
                      }>
                      <SchoolIcon color={g.fresh ? t.litText : t.text} size={12} />
                    </View>
                  )}
                  <Text style={[styles.railLabelText, { color: g.fresh ? t.litText : t.text, flexShrink: 1 }]} numberOfLines={1}>
                    {g.label}
                  </Text>
                </View>
                {g.spot.row === 0 && <Text style={[styles.railLabelD, { color: t.sub }]}>{g.days === 0 ? 'TODAY' : `D-${g.days}`}</Text>}
              </View>
            )}
          </View>
        );
      })}
    </View>
  );
}

/** 담기를 누르면 빛 한 점이 위로 날아간다. key가 바뀔 때마다 재생 */
export function FlyDot({ trigger }: { trigger: number }) {
  const t = useT();
  const p = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!trigger) return;
    p.setValue(0);
    Animated.timing(p, { toValue: 1, duration: 800, easing: Easing.in(Easing.cubic), useNativeDriver: true }).start();
  }, [trigger, p]);
  if (!trigger) return null;
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        right: 20,
        top: 18,
        width: 10,
        height: 10,
        borderRadius: 5,
        backgroundColor: t.lemon,
        shadowColor: t.lemon,
        shadowOpacity: 1,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 0 },
        opacity: p.interpolate({ inputRange: [0, 0.8, 1], outputRange: [1, 1, 0] }),
        transform: [
          { translateX: p.interpolate({ inputRange: [0, 1], outputRange: [0, -150] }) },
          { translateY: p.interpolate({ inputRange: [0, 1], outputRange: [0, -240] }) },
          { scale: p.interpolate({ inputRange: [0, 1], outputRange: [1, 0.4] }) },
        ],
      }}
    />
  );
}

/** 아래에서 올라왔다 사라지는 한 줄 알림 */
export function Toast({ trigger, message }: { trigger: number; message: string }) {
  const t = useT();
  const p = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!trigger) return;
    p.setValue(0);
    Animated.timing(p, { toValue: 1, duration: 2400, easing: Easing.linear, useNativeDriver: true }).start();
  }, [trigger, p]);
  if (!trigger) return null;
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.toast,
        {
          backgroundColor: t.dark ? 'rgba(24,24,27,0.92)' : 'rgba(255,254,242,0.96)',
          borderColor: t.dark ? 'rgba(255,238,110,0.4)' : t.text,
          opacity: p.interpolate({ inputRange: [0, 0.12, 0.82, 1], outputRange: [0, 1, 1, 0] }),
          transform: [{ translateY: p.interpolate({ inputRange: [0, 0.12, 1], outputRange: [16, 0, 0] }) }],
        },
      ]}>
      <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: t.lemon, borderWidth: t.dark ? 0 : 1, borderColor: t.dotRing }} />
      <Text style={{ fontSize: 12, color: t.text }}>{message}</Text>
    </Animated.View>
  );
}

/**
 * 담기 버튼. firedAt이 바뀌는 순간(담은 순간):
 * 버튼이 꾹 눌렸다 튀어 오르고, 레몬 빛 고리가 퍼지고, 글자가 "켜짐"으로 빛났다가 "담음"으로 가라앉는다.
 */
export function SaveButton({ saved, firedAt }: { saved: boolean; firedAt?: number }) {
  const t = useT();
  const press = useRef(new Animated.Value(0)).current;
  const ripple = useRef(new Animated.Value(1)).current;
  const [flash, setFlash] = useState(false);

  useEffect(() => {
    if (!firedAt) return;
    hapticLit();
    setFlash(true);
    press.setValue(0);
    ripple.setValue(0);
    Animated.parallel([
      Animated.sequence([
        Animated.timing(press, { toValue: 1, duration: 90, useNativeDriver: true }),
        Animated.spring(press, { toValue: 0, friction: 3, tension: 180, useNativeDriver: true }),
      ]),
      Animated.timing(ripple, { toValue: 1, duration: 750, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
    ]).start();
    const id = setTimeout(() => setFlash(false), 1000);
    return () => clearTimeout(id);
  }, [firedAt, press, ripple]);

  const lit = !saved || flash;
  return (
    <View>
      <Animated.View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          {
            borderRadius: 999,
            borderWidth: 1.5,
            borderColor: t.dark ? t.lemon : t.text,
            opacity: ripple.interpolate({ inputRange: [0, 1], outputRange: [0.9, 0] }),
            transform: [{ scale: ripple.interpolate({ inputRange: [0, 1], outputRange: [1, 2.2] }) }],
          },
        ]}
      />
      <Animated.View
        style={[
          styles.saveBtn,
          lit
            ? {
                backgroundColor: t.lemon,
                shadowColor: t.lemon,
                shadowOpacity: (flash ? 0.9 : 0.35) * t.glow,
                shadowRadius: flash ? 18 : 10,
                shadowOffset: { width: 0, height: 0 },
              }
            : { borderColor: t.line2, borderWidth: 1 },
          { transform: [{ scale: press.interpolate({ inputRange: [0, 1], outputRange: [1, 0.86] }) }] },
        ]}>
        <Text style={{ fontSize: 11, fontWeight: lit ? '500' : '400', color: lit ? t.onLemon : t.muted }}>
          {flash ? '켜짐' : saved ? '담음' : '+ 담기'}
        </Text>
      </Animated.View>
    </View>
  );
}

type Star = { x: number; y: number; r: number; kind: 'passed' | 'tried' | 'done' | 'note'; name?: string };

/** 0~1 사이 고정된 난수 (같은 글자는 늘 같은 자리) */
function seeded(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return ((h >>> 0) % 1000) / 1000;
}

/** 나의 길: 학기마다 켠 불이 별처럼 하나씩 켜지고 선으로 이어진다 */
export function Constellation({ path }: { path: PathSemester[] }) {
  const t = useT();
  const [w, setW] = useState(0);
  const band = 150;
  const progress = useRef(new Animated.Value(0)).current;

  const bands = useMemo(() => {
    if (!w) return [];
    return path.map((sem, bi) => {
      const kinds: Star['kind'][] = [
        ...Array(sem.passed).fill('passed'),
        ...Array(Math.max(0, sem.tried - sem.passed)).fill('tried'),
        ...Array(sem.schoolDone).fill('done'),
        ...Array(sem.reflections).fill('note'),
      ].slice(0, 14);
      const passedNames = sem.items.filter((it) => it.kind === 'passed').map((it) => it.title);
      const n = kinds.length;
      // 학기마다 자리 8개(이상)를 깔아 두고, 켠 불만큼 채운다. 남은 자리는 흐린 빈 별
      const slots = Math.max(n, 8);
      const pos = (i: number) => ({
        x: 16 + ((i + 0.5) / slots) * (w - 32) + (seeded(`${sem.key}x${i}`) - 0.5) * 18,
        y: bi * band + 40 + seeded(`${sem.key}y${i}`) * (band - 64),
      });
      const order = Array.from({ length: slots }, (_, i) => i).sort((a, b) => seeded(`${sem.key}o${a}`) - seeded(`${sem.key}o${b}`));
      const stars: Star[] = kinds
        .map((k, i) => ({ kind: k, ...pos(order[i]), r: k === 'passed' ? 6 : k === 'tried' ? 4 : 3 }) as Star)
        .sort((a, b) => a.x - b.x);
      const ghosts = order.slice(n).map((i) => pos(i));
      let named = 0;
      stars.forEach((s) => {
        if (s.kind === 'passed' && passedNames[named]) s.name = passedNames[named++];
      });
      return { key: sem.key, title: `${sem.title.toUpperCase()} · ${sem.term}`, top: bi * band, stars, ghosts };
    });
  }, [path, w]);

  const total = bands.reduce((n, b) => n + b.stars.length, 0);

  useFocusEffect(
    useCallback(() => {
      progress.setValue(0);
      if (!total) return;
      Animated.timing(progress, { toValue: total, duration: Math.min(3200, 260 * total + 600), easing: Easing.out(Easing.quad), useNativeDriver: false }).start();
    }, [progress, total]),
  );

  let idx = 0;
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ height: Math.max(1, path.length) * band }}>
      {w > 0 && (
        <Svg width={w} height={path.length * band} style={StyleSheet.absoluteFill}>
          {bands.map((b, bi) => {
            const start = idx;
            idx += b.stars.length;
            const pts = b.stars.map((s) => `${s.x},${s.y}`).join(' ');
            const len = b.stars.reduce((L, s, i) => (i ? L + Math.hypot(s.x - b.stars[i - 1].x, s.y - b.stars[i - 1].y) : 0), 0) || 1;
            const end = Math.max(start + 1, idx);
            return [
              bi > 0 ? (
                <Polyline key={`${b.key}-sep`} points={`0,${b.top} ${w},${b.top}`} stroke={t.line} strokeWidth={1} strokeDasharray="3 5" />
              ) : null,
              b.stars.length > 1 ? (
                <AnimatedPolyline
                  key={`${b.key}-line`}
                  points={pts}
                  fill="none"
                  stroke={t.muted}
                  strokeWidth={1}
                  strokeDasharray={`${len} ${len}`}
                  strokeDashoffset={progress.interpolate({ inputRange: [start, end], outputRange: [len, 0], extrapolate: 'clamp' })}
                />
              ) : null,
              ...b.ghosts.map((g, gi) => (
                <Circle key={`${b.key}-g${gi}`} cx={g.x} cy={g.y} r={3} fill="none" stroke={t.line2} strokeWidth={1} strokeDasharray="1.5 2" />
              )),
              ...b.stars.map((s, i) => {
                const k = start + i;
                const fill = s.kind === 'passed' ? t.lemon : s.kind === 'tried' ? t.text : s.kind === 'done' ? t.muted : 'none';
                return (
                  <AnimatedCircle
                    key={`${b.key}-${i}`}
                    cx={s.x}
                    cy={s.y}
                    r={progress.interpolate({ inputRange: [k, k + 0.6, k + 1], outputRange: [0, s.r * 1.7, s.r], extrapolate: 'clamp' })}
                    fill={fill}
                    stroke={s.kind === 'note' ? (t.dark ? t.lemon : t.text) : s.kind === 'passed' && !t.dark ? t.dotRing : 'none'}
                    strokeWidth={s.kind === 'note' ? 1.5 : 1}
                  />
                );
              }),
            ];
          })}
        </Svg>
      )}
      {bands.map((b) => (
        <View key={`${b.key}-labels`} pointerEvents="none" style={StyleSheet.absoluteFill}>
          <Text style={[styles.bandTitle, { top: b.top + 10, color: t.sub }]}>{b.title}</Text>
          {b.stars
            .filter((s) => s.name)
            .map((s, i) => (
              <Text
                key={i}
                numberOfLines={1}
                style={[styles.starName, { left: Math.min(s.x + 10, w - 130), top: s.y - 20, color: t.text }]}>
                {s.name}
              </Text>
            ))}
        </View>
      ))}
    </View>
  );
}

/**
 * 나의 길 (구체화): 최근 학기가 위, 맨 위에는 목표 별.
 * 학기마다 자리 8개를 깔고 켠 불만큼 별이 켜지며 선으로 이어진다. 가장 최근 별에서 목표 별까지 점선.
 * 별을 누르면 onSelect(id).
 */
export function StarMap({
  bands,
  goal,
  selected,
  onSelect,
}: {
  bands: StarBand[];
  goal?: string;
  selected?: string;
  onSelect: (id: string) => void;
}) {
  const t = useT();
  const [w, setW] = useState(0);
  const GOAL_H = goal ? 96 : 10;
  const BAND = 190;
  const progress = useRef(new Animated.Value(0)).current;
  const pulse = useLoop(3000, 0, Easing.inOut(Easing.sin));

  const laid = useMemo(() => {
    if (!w) return [];
    return bands.map((b, bi) => {
      const top = GOAL_H + bi * BAND;
      const n = b.stars.length;
      const slots = Math.max(n, 8);
      const pos = (i: number) => ({
        x: 18 + ((i + 0.5) / slots) * (w - 36) + (seeded(`${b.key}x${i}`) - 0.5) * 16,
        y: top + 64 + seeded(`${b.key}y${i}`) * (BAND - 92),
      });
      const order = Array.from({ length: slots }, (_, i) => i).sort((a, c) => seeded(`${b.key}o${a}`) - seeded(`${b.key}o${c}`));
      const stars = b.stars.map((s, i) => ({ ...s, ...pos(order[i]), r: s.kind === 'passed' ? 7 : s.kind === 'tried' ? 4.5 : 3.5 }));
      const ghosts = order.slice(n).map((i) => pos(i));
      return { band: b, top, stars, ghosts, line: [...stars].sort((a, c) => a.x - c.x) };
    });
  }, [bands, w, GOAL_H]);

  const total = laid.reduce((n, b) => n + b.stars.length, 0);
  useFocusEffect(
    useCallback(() => {
      progress.setValue(0);
      if (!total) return;
      Animated.timing(progress, { toValue: total + 1, duration: Math.min(3400, 240 * total + 900), easing: Easing.out(Easing.quad), useNativeDriver: false }).start();
    }, [progress, total]),
  );

  const goalPt = { x: w - 40, y: 34 };
  const lead = laid[0]?.stars.length ? [...laid[0].stars].sort((a, b) => a.y - b.y)[0] : null;
  const height = GOAL_H + Math.max(1, bands.length) * BAND;

  // 아래에서 위로: 오래된 학기의 별부터 켜진다
  const seq: Record<string, number> = {};
  let k = 0;
  [...laid].reverse().forEach((b) => b.stars.forEach((s) => (seq[s.id] = k++)));

  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ height }}>
      {w > 0 && goal ? (
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: goalPt.x - 18,
            top: goalPt.y - 18,
            width: 36,
            height: 36,
            borderRadius: 18,
            backgroundColor: t.lemon,
            opacity: pulse.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.08 * t.glow + 0.04, 0.3 * t.glow + 0.06, 0.08 * t.glow + 0.04] }),
            transform: [{ scale: pulse.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 1.5, 1] }) }],
          }}
        />
      ) : null}
      {w > 0 && (
        <Svg width={w} height={height} style={StyleSheet.absoluteFill}>
          {goal ? <Circle cx={goalPt.x} cy={goalPt.y} r={6} fill="none" stroke={t.dark ? t.lemon : t.text} strokeWidth={1.2} strokeDasharray="2 2" /> : null}
          {goal && lead ? (
            <AnimatedPolyline
              points={`${lead.x},${lead.y} ${goalPt.x},${goalPt.y}`}
              fill="none"
              stroke={t.dark ? t.lemon : t.text}
              strokeWidth={1}
              strokeDasharray="3 5"
              opacity={progress.interpolate({ inputRange: [total, total + 1], outputRange: [0, 0.6], extrapolate: 'clamp' })}
            />
          ) : null}
          {laid.map((b, bi) =>
            [
              bi > 0 ? <Polyline key={`${b.band.key}-sep`} points={`0,${b.top} ${w},${b.top}`} stroke={t.line} strokeWidth={1} strokeDasharray="3 5" /> : null,
              ...b.ghosts.map((gp, gi) => (
                <Circle key={`${b.band.key}-g${gi}`} cx={gp.x} cy={gp.y} r={3} fill="none" stroke={t.line2} strokeWidth={1} strokeDasharray="1.5 2" />
              )),
              b.line.length > 1 ? (() => {
                const len = b.line.reduce((L, s, i) => (i ? L + Math.hypot(s.x - b.line[i - 1].x, s.y - b.line[i - 1].y) : 0), 0) || 1;
                const first = Math.min(...b.stars.map((s) => seq[s.id]));
                const last = Math.max(...b.stars.map((s) => seq[s.id])) + 1;
                return (
                  <AnimatedPolyline
                    key={`${b.band.key}-line`}
                    points={b.line.map((s) => `${s.x},${s.y}`).join(' ')}
                    fill="none"
                    stroke={t.muted}
                    strokeWidth={1}
                    strokeDasharray={`${len} ${len}`}
                    strokeDashoffset={progress.interpolate({ inputRange: [first, last], outputRange: [len, 0], extrapolate: 'clamp' })}
                  />
                );
              })() : null,
              ...b.stars.map((s) => {
                const q = seq[s.id];
                const fill = s.kind === 'passed' ? t.lemon : s.kind === 'tried' ? t.text : s.kind === 'done' ? t.muted : 'none';
                return [
                  s.id === selected ? (
                    <Circle key={`${s.id}-sel`} cx={s.x} cy={s.y} r={s.r + 6} fill="none" stroke={t.text} strokeWidth={1} />
                  ) : null,
                  <AnimatedCircle
                    key={s.id}
                    cx={s.x}
                    cy={s.y}
                    r={progress.interpolate({ inputRange: [q, q + 0.6, q + 1], outputRange: [0, s.r * 1.7, s.r], extrapolate: 'clamp' })}
                    fill={fill}
                    stroke={s.kind === 'note' ? (t.dark ? t.lemon : t.text) : s.kind === 'passed' && !t.dark ? t.dotRing : 'none'}
                    strokeWidth={s.kind === 'note' ? 1.5 : 1}
                  />,
                ];
              }),
            ],
          )}
        </Svg>
      )}
      {w > 0 && goal ? (
        <View pointerEvents="none" style={{ position: 'absolute', right: 64, top: 18, width: w - 90, alignItems: 'flex-end' }}>
          <Text style={{ fontSize: 9, letterSpacing: 2, color: t.sub }}>HEADING TO</Text>
          <Text style={{ fontSize: 13, color: t.text, marginTop: 2 }} numberOfLines={1}>
            {goal}
          </Text>
        </View>
      ) : null}
      {laid.map((b) => (
        <View key={`${b.band.key}-label`} pointerEvents="none" style={{ position: 'absolute', left: 0, top: b.top + 12 }}>
          <Text style={{ fontFamily: HEADING, fontSize: 22, color: t.text }}>
            {b.band.title} <Text style={{ fontSize: 12, color: t.sub }}>{b.band.term}</Text>
          </Text>
          <Text style={{ fontSize: 10, color: t.sub, marginTop: 2 }}>{b.band.summary || '아직 켠 불이 없어요'}</Text>
        </View>
      ))}
      {laid.map((b) =>
        b.stars.map((s) => (
          <Pressable
            key={`${s.id}-hit`}
            accessibilityLabel={s.title}
            onPress={() => onSelect(s.id)}
            style={{ position: 'absolute', left: s.x - 20, top: s.y - 20, width: 40, height: 40, borderRadius: 20 }}
          />
        )),
      )}
    </View>
  );
}

/** 실시간처럼 깜빡이는 점 + 글자 */
export function LiveTag({ label }: { label: string }) {
  const t = useT();
  const blink = useLoop(1400);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      <Animated.View
        style={{
          width: 5,
          height: 5,
          borderRadius: 3,
          backgroundColor: t.text,
          opacity: blink.interpolate({ inputRange: [0, 0.5, 0.51, 1], outputRange: [1, 1, 0.15, 0.15] }),
        }}
      />
      <Text style={{ fontSize: 10, letterSpacing: 1.5, color: t.sub }}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  railLine: { position: 'absolute', left: 0, right: 0, top: 30, height: 1 },
  railToday: { position: 'absolute', left: 0, top: 24, width: 1, height: 12 },
  railTodayText: { position: 'absolute', left: 0, top: 4, fontSize: 9, letterSpacing: 1.5 },
  scan: { position: 'absolute', left: 0, top: 14, width: 2, height: 32, borderRadius: 1, shadowRadius: 10, shadowOffset: { width: 0, height: 0 } },
  railLabel: { position: 'absolute', alignItems: 'center' },
  railCount: { position: 'absolute', fontSize: 9, fontWeight: '600' },
  railLabelText: { fontSize: 10 },
  railLabelD: { fontSize: 10, letterSpacing: 0.5, marginTop: 1 },
  saveBtn: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, minHeight: 30, minWidth: 58, alignItems: 'center', justifyContent: 'center' },
  toast: {
    position: 'absolute',
    alignSelf: 'center',
    bottom: 104,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 1,
  },
  bandTitle: { position: 'absolute', left: 0, fontSize: 10, letterSpacing: 2 },
  starName: { position: 'absolute', width: 130, fontSize: 10 },
});
