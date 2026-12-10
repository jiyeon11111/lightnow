import { useMemo } from 'react';
import Svg, { Circle, G, Line, Path } from 'react-native-svg';

import type { Shape } from '@/lib/constellations';
import type { StarInfo } from '@/lib/path';

import { STAR_DIAG, STAR_LONG } from './ui';

/** 속 빈 네 갈래 별 (아직 켜지 않은 별, 회고 별) */
const OUTLINE = 'M12 2C12.7 8.4 15.6 11.3 22 12C15.6 12.7 12.7 15.6 12 22C11.3 15.6 8.4 12.7 2 12C8.4 11.3 11.3 8.4 12 2Z';

type Kind = StarInfo['kind'] | 'empty';

/**
 * 별자리 그림. shape의 점마다 별 하나.
 * 연결이 많은 점부터 합격 → 도전 → 끝낸 마감 → 회고 순으로 채우고, 남는 점은 빈 별(아직 목표).
 */
export function ConstellationArt({
  shape,
  kinds,
  width,
  height,
  lemon = '#FFEE6E',
  ivory = '#EDE8DC',
  pad = 18,
  bg: showBg = true,
  edge,
  next = false,
}: {
  shape: Shape;
  kinds: StarInfo['kind'][];
  width: number;
  height: number;
  lemon?: string;
  ivory?: string;
  pad?: number;
  bg?: boolean;
  /** 라이트 배경에서 레몬 별에 두를 얇은 테두리 색 */
  edge?: string;
  /** 다음에 켜질 빈 별을 레몬 빛으로 표시 */
  next?: boolean;
}) {
  const { pts, slot, bg, nextIdx } = useMemo(() => {
    // 비율 유지하면서 상자 안에 맞춤
    const xs = shape.pts.map((p) => p[0]);
    const ys = shape.pts.map((p) => p[1]);
    const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
    const sw = Math.max(maxX - minX, 0.01), sh = Math.max(maxY - minY, 0.01);
    const k = Math.min((width - pad * 2) / sw, (height - pad * 2) / sh);
    const ox = (width - sw * k) / 2 - minX * k;
    const oy = (height - sh * k) / 2 - minY * k;
    const pts = shape.pts.map(([x, y]) => [ox + x * k, oy + y * k] as [number, number]);

    // 연결 많은 점이 먼저
    const deg = shape.pts.map(() => 0);
    shape.edges.forEach(([a, b]) => { deg[a]++; deg[b]++; });
    const order = shape.pts.map((_, i) => i).sort((a, b) => deg[b] - deg[a] || a - b);
    const rank: Record<StarInfo['kind'], number> = { passed: 0, tried: 1, done: 2, note: 3 };
    const sorted = [...kinds].sort((a, b) => rank[a] - rank[b]);
    const slot: Kind[] = shape.pts.map(() => 'empty');
    order.forEach((idx, i) => { slot[idx] = sorted[i] ?? 'empty'; });
    const nextIdx = order[sorted.length] ?? -1;

    // 배경 잔별 (같은 모양이면 늘 같은 자리)
    let s = 0;
    for (const c of shape.id) s = (s * 31 + c.charCodeAt(0)) >>> 0;
    const rnd = () => ((s = (s * 1103515245 + 12345) >>> 0) / 4294967296);
    const bg = Array.from({ length: 34 }, () => [rnd() * width, rnd() * height, 0.5 + rnd() * 0.8, 0.15 + rnd() * 0.35]);
    return { pts, slot, bg, nextIdx };
  }, [shape, kinds, width, height, pad]);

  const stroke = edge ? { stroke: edge, strokeWidth: 0.5 } : {};
  const star = (kind: Kind, x: number, y: number, i: number) => {
    if (kind === 'empty' && next && i === nextIdx) {
      const r = 8;
      return (
        <G key={i}>
          <Circle cx={x} cy={y} r={11} fill={lemon} opacity={0.35} />
          <Path d={OUTLINE} fill={lemon} stroke={edge ?? lemon} strokeWidth={1.4} transform={`translate(${x - r} ${y - r}) scale(${(r * 2) / 24})`} />
        </G>
      );
    }
    if (kind === 'empty') {
      const r = 6;
      return <Path key={i} d={OUTLINE} fill="none" stroke={ivory} strokeOpacity={0.45} strokeWidth={1.6} transform={`translate(${x - r} ${y - r}) scale(${(r * 2) / 24})`} />;
    }
    if (kind === 'note') {
      const r = 7;
      return <Path key={i} d={OUTLINE} fill="none" stroke={lemon} strokeWidth={1.6} transform={`translate(${x - r} ${y - r}) scale(${(r * 2) / 24})`} />;
    }
    const size = kind === 'passed' ? 30 : kind === 'tried' ? 20 : 14;
    const color = kind === 'passed' ? lemon : ivory;
    const sc = size / 24;
    return (
      <G key={i} transform={`translate(${x - size / 2} ${y - size / 2}) scale(${sc})`}>
        {kind === 'passed' ? <Circle cx={12} cy={12} r={5} fill={lemon} opacity={0.18} /> : null}
        <Path d={STAR_LONG} fill={color} opacity={kind === 'done' ? 0.7 : 1} {...(kind === 'passed' ? stroke : {})} />
        {kind !== 'done' ? <Path d={STAR_DIAG} fill={color} {...(kind === 'passed' ? stroke : {})} /> : null}
        <Circle cx={12} cy={12} r={1.2} fill={color} />
      </G>
    );
  };

  return (
    <Svg width={width} height={height}>
      {showBg && bg.map(([x, y, r, o], i) => (
        <Circle key={`b${i}`} cx={x} cy={y} r={r} fill={ivory} opacity={o} />
      ))}
      {shape.edges.map(([a, b], i) => (
        <Line key={`e${i}`} x1={pts[a][0]} y1={pts[a][1]} x2={pts[b][0]} y2={pts[b][1]} stroke={ivory} strokeOpacity={0.28} strokeWidth={0.8} />
      ))}
      {pts.map(([x, y], i) => star(slot[i], x, y, i))}
    </Svg>
  );
}

/** shape의 점들을 상자 안 좌표로 (비율 유지) */
export function layoutShape(shape: Shape, width: number, height: number, pad: number): [number, number][] {
  const xs = shape.pts.map((p) => p[0]);
  const ys = shape.pts.map((p) => p[1]);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  const sw = Math.max(maxX - minX, 0.01), sh = Math.max(maxY - minY, 0.01);
  const k = Math.min((width - pad * 2) / sw, (height - pad * 2) / sh);
  const ox = (width - sw * k) / 2 - minX * k;
  const oy = (height - sh * k) / 2 - minY * k;
  return shape.pts.map(([x, y]) => [ox + x * k, oy + y * k]);
}

/** 기간 중: 아직 이어지지 않은 별들이 흩어져 있다 (별자리는 끝나는 날 공개) */
export function ScatterSky({ kinds, width, height, seed, lemon = '#FFEE6E', ivory = '#EDE8DC' }: { kinds: StarInfo['kind'][]; width: number; height: number; seed: string; lemon?: string; ivory?: string }) {
  const pts = useMemo(() => {
    let s = 7;
    for (const c of seed) s = (s * 31 + c.charCodeAt(0)) >>> 0;
    const rnd = () => ((s = (s * 1103515245 + 12345) >>> 0) / 4294967296);
    const out: [number, number][] = [];
    const pad = 22;
    for (let i = 0; i < Math.max(kinds.length, 0); i++) {
      let p: [number, number] = [pad + rnd() * (width - pad * 2), pad + rnd() * (height - pad * 2)];
      for (let k = 0; k < 20 && out.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 34); k++) p = [pad + rnd() * (width - pad * 2), pad + rnd() * (height - pad * 2)];
      out.push(p);
    }
    const bg = Array.from({ length: 40 }, () => [rnd() * width, rnd() * height, 0.5 + rnd() * 0.8, 0.12 + rnd() * 0.3]);
    return { out, bg };
  }, [kinds.length, width, height, seed]);
  return (
    <Svg width={width} height={height}>
      {pts.bg.map(([x, y, r, o], i) => (
        <Circle key={`b${i}`} cx={x} cy={y} r={r} fill={ivory} opacity={o} />
      ))}
      {pts.out.map(([x, y], i) => {
        const kind = kinds[i];
        if (kind === 'note') {
          const r = 7;
          return <Path key={i} d={OUTLINE} fill="none" stroke={lemon} strokeWidth={1.6} transform={`translate(${x - r} ${y - r}) scale(${(r * 2) / 24})`} />;
        }
        const size = kind === 'passed' ? 30 : kind === 'tried' ? 20 : 14;
        const color = kind === 'passed' ? lemon : ivory;
        return (
          <G key={i} transform={`translate(${x - size / 2} ${y - size / 2}) scale(${size / 24})`}>
            <Path d={STAR_LONG} fill={color} opacity={kind === 'done' ? 0.7 : 1} />
            {kind !== 'done' ? <Path d={STAR_DIAG} fill={color} /> : null}
            <Circle cx={12} cy={12} r={1.2} fill={color} />
          </G>
        );
      })}
    </Svg>
  );
}
