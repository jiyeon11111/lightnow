/**
 * 별자리 데이터. 좌표는 0~1 정규화(위가 0), 실제 별 배치를 단순화한 모양.
 * 목표 개수(n)에 맞는 별자리를 추천하고, 없으면 나만의 별자리를 만든다.
 */
export type Pt = [number, number];
export type Shape = {
  id: string;
  ko: string;
  en: string;
  pts: Pt[];
  edges: [number, number][];
  note: string;
};

const chain = (n: number, from = 0): [number, number][] => Array.from({ length: n - 1 }, (_, i) => [from + i, from + i + 1]);

export const SHAPES: Shape[] = [
  { id: 'triangle', ko: '여름의 대삼각형', en: 'SUMMER TRIANGLE', pts: [[0.3, 0.2], [0.82, 0.32], [0.46, 0.86]], edges: [[0, 1], [1, 2], [2, 0]], note: '직녀, 견우, 데네브가 만드는 큰 삼각형' },
  { id: 'sagitta', ko: '화살자리', en: 'SAGITTA', pts: [[0.1, 0.42], [0.14, 0.66], [0.55, 0.5], [0.95, 0.36]], edges: [[0, 2], [1, 2], [2, 3]], note: '가장 작은 별자리 중 하나, 날아가는 화살' },
  { id: 'delphinus', ko: '돌고래자리', en: 'DELPHINUS', pts: [[0.55, 0.22], [0.42, 0.44], [0.6, 0.56], [0.74, 0.34], [0.18, 0.78]], edges: [[0, 3], [3, 2], [2, 1], [1, 0], [1, 4]], note: '물 위로 뛰어오르는 돌고래' },
  { id: 'cepheus', ko: '세페우스자리', en: 'CEPHEUS', pts: [[0.3, 0.88], [0.7, 0.88], [0.72, 0.48], [0.5, 0.1], [0.28, 0.48]], edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0], [4, 2]], note: '지붕 있는 집 모양' },
  { id: 'lyra', ko: '거문고자리', en: 'LYRA', pts: [[0.5, 0.08], [0.34, 0.14], [0.42, 0.36], [0.64, 0.42], [0.6, 0.86], [0.38, 0.8]], edges: [[0, 1], [0, 2], [2, 3], [3, 4], [4, 5], [5, 2]], note: '직녀성 베가가 있는 하프' },
  { id: 'crb', ko: '북쪽왕관자리', en: 'CORONA BOREALIS', pts: [[0.08, 0.28], [0.2, 0.58], [0.38, 0.78], [0.58, 0.82], [0.76, 0.7], [0.88, 0.46], [0.92, 0.2]], edges: chain(7), note: '반원으로 이어진 작은 왕관' },
  { id: 'aquila', ko: '독수리자리', en: 'AQUILA', pts: [[0.52, 0.42], [0.46, 0.31], [0.58, 0.53], [0.42, 0.61], [0.31, 0.83], [0.29, 0.19], [0.79, 0.67]], edges: [[1, 0], [0, 2], [0, 3], [3, 4], [1, 5], [2, 6]], note: '날개 편 독수리, 견우성' },
  { id: 'andromeda', ko: '안드로메다자리', en: 'ANDROMEDA', pts: [[0.08, 0.62], [0.3, 0.53], [0.52, 0.45], [0.86, 0.22], [0.3, 0.38], [0.5, 0.29], [0.58, 0.12]], edges: [[0, 1], [1, 2], [2, 3], [1, 4], [4, 5], [5, 6]], note: '안드로메다 은하를 품은 두 갈래 빛' },
  { id: 'cygnus', ko: '백조자리', en: 'CYGNUS', pts: [[0.5, 0.08], [0.5, 0.44], [0.5, 0.68], [0.5, 0.95], [0.26, 0.34], [0.08, 0.22], [0.74, 0.56], [0.92, 0.7]], edges: [[0, 1], [1, 2], [2, 3], [5, 4], [4, 1], [1, 6], [6, 7]], note: '은하수 위를 나는 백조' },
  { id: 'grus', ko: '두루미자리', en: 'GRUS', pts: [[0.2, 0.1], [0.25, 0.27], [0.31, 0.4], [0.41, 0.51], [0.55, 0.62], [0.58, 0.86], [0.83, 0.66], [0.27, 0.7]], edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [4, 6], [3, 7]], note: '긴 목을 뻗고 나는 두루미' },
  { id: 'gemini', ko: '쌍둥이자리', en: 'GEMINI', pts: [[0.22, 0.08], [0.42, 0.11], [0.2, 0.32], [0.18, 0.55], [0.12, 0.78], [0.06, 0.93], [0.44, 0.35], [0.5, 0.58], [0.58, 0.81]], edges: [[0, 1], [0, 2], [2, 3], [3, 4], [4, 5], [1, 6], [6, 7], [7, 8], [3, 7]], note: '손잡은 두 형제' },
  { id: 'leo', ko: '사자자리', en: 'LEO', pts: [[0.12, 0.2], [0.2, 0.08], [0.32, 0.14], [0.3, 0.32], [0.2, 0.5], [0.34, 0.62], [0.72, 0.5], [0.92, 0.66], [0.7, 0.74]], edges: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 5]], note: '물음표 갈기와 삼각형 몸통' },
  { id: 'perseus', ko: '페르세우스자리', en: 'PERSEUS', pts: [[0.3, 0.06], [0.38, 0.22], [0.48, 0.36], [0.6, 0.33], [0.73, 0.27], [0.46, 0.53], [0.38, 0.67], [0.42, 0.83], [0.58, 0.91], [0.62, 0.52], [0.72, 0.68], [0.2, 0.42]], edges: [[0, 1], [1, 2], [2, 3], [3, 4], [2, 5], [5, 6], [6, 7], [7, 8], [5, 9], [9, 10], [1, 11]], note: '메두사를 물리친 영웅' },
  { id: 'hercules', ko: '헤르쿨레스자리', en: 'HERCULES', pts: [[0.4, 0.36], [0.6, 0.34], [0.62, 0.56], [0.42, 0.58], [0.3, 0.2], [0.18, 0.08], [0.72, 0.2], [0.82, 0.06], [0.34, 0.78], [0.22, 0.93], [0.7, 0.76], [0.84, 0.89]], edges: [[0, 1], [1, 2], [2, 3], [3, 0], [0, 4], [4, 5], [1, 6], [6, 7], [3, 8], [8, 9], [2, 10], [10, 11]], note: '팔다리를 뻗은 거인' },
  { id: 'draco', ko: '용자리', en: 'DRACO', pts: [[0.62, 0.12], [0.72, 0.07], [0.77, 0.19], [0.65, 0.22], [0.5, 0.33], [0.36, 0.31], [0.24, 0.42], [0.3, 0.58], [0.48, 0.62], [0.6, 0.73], [0.52, 0.86], [0.32, 0.92], [0.14, 0.84]], edges: [[0, 1], [1, 2], [2, 3], [3, 0], ...chain(10, 3)], note: '북극성을 감싸 흐르는 용' },
  { id: 'scorpius', ko: '전갈자리', en: 'SCORPIUS', pts: [[0.78, 0.08], [0.72, 0.16], [0.7, 0.27], [0.61, 0.24], [0.55, 0.33], [0.5, 0.41], [0.45, 0.52], [0.42, 0.64], [0.4, 0.76], [0.31, 0.88], [0.19, 0.87], [0.11, 0.77], [0.15, 0.68], [0.23, 0.64]], edges: [[0, 1], [1, 2], [1, 3], ...chain(11, 3)], note: '붉은 심장과 휘어 올라간 꼬리' },
];

/** 개수 n에 맞는 별자리들 */
export const shapesFor = (n: number) => SHAPES.filter((s) => s.pts.length === n);

/** 목표 개수에 맞는 추천. 같은 개수가 여럿이면 학기(seed)마다 돌아가며. 없으면 나만의 별자리. */
export function recommend(n: number, seed: string, name = ''): Shape {
  const list = shapesFor(n);
  if (list.length) return list[hash(seed) % list.length];
  return generate(Math.max(1, n), seed, name);
}

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}
function rng(seed: number) {
  let a = seed || 1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 나만의 별자리: 같은 기록이면 항상 같은 모양. 한 줄기에 가지 몇 개. */
export function generate(n: number, seed: string, name = ''): Shape {
  const r = rng(hash(seed));
  const pts: Pt[] = [];
  const edges: [number, number][] = [];
  const step = n <= 5 ? 0.26 : n <= 9 ? 0.2 : 0.16;
  let ang = r() * Math.PI * 2;
  let cur: Pt = [0.5, 0.5];
  pts.push(cur);
  for (let i = 1; i < n; i++) {
    const branch = i > 2 && r() < 0.22;
    const from = branch ? Math.floor(r() * (i - 1)) : i - 1;
    const base = pts[from];
    let best: Pt | null = null;
    for (let k = 0; k < 24; k++) {
      ang += (r() - 0.5) * 1.6;
      const d = step * (0.7 + r() * 0.6);
      const p: Pt = [base[0] + Math.cos(ang) * d, base[1] + Math.sin(ang) * d];
      const ok = pts.every((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) > step * 0.6);
      if (ok) { best = p; break; }
    }
    cur = best ?? [base[0] + (r() - 0.5) * step, base[1] + (r() - 0.5) * step];
    pts.push(cur);
    edges.push([from, i]);
  }
  // 0~1 상자 안으로 맞춤
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const minX = Math.min(...xs), minY = Math.min(...ys);
  const span = Math.max(Math.max(...xs) - minX, Math.max(...ys) - minY, 0.001);
  const fit = pts.map(([x, y]) => [0.08 + ((x - minX) / span) * 0.84, 0.08 + ((y - minY) / span) * 0.84] as Pt);
  const label = name ? `${name}자리` : '나의 별자리';
  return { id: `own-${hash(seed)}`, ko: label, en: 'YOUR OWN', pts: fit, edges, note: '지금까지의 기록으로 만든 하나뿐인 별자리' };
}
