import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/ln/text';
import { useT } from '@/lib/colors';

/** 켠 불 하나하나를 점으로 보여준다 */
export type LightKind = 'passed' | 'tried' | 'done' | 'note';

export function LightDots({
  counts,
  size = 9,
  max = 60,
  center = false,
  right = false,
}: {
  counts: Record<LightKind, number>;
  size?: number;
  max?: number;
  center?: boolean;
  right?: boolean;
}) {
  const t = useT();
  const order: LightKind[] = ['passed', 'tried', 'done', 'note'];
  const dots = order.flatMap((k) => Array.from({ length: counts[k] }, () => k)).slice(0, max);
  const style = (k: LightKind) => {
    if (k === 'passed') return { backgroundColor: t.lemon, borderWidth: t.dark ? 0 : 1, borderColor: t.dotRing, shadowColor: t.lemon, shadowOpacity: 0.8 * t.glow, shadowRadius: 4 };
    if (k === 'tried') return { backgroundColor: t.text };
    if (k === 'done') return { backgroundColor: t.sub };
    return { borderWidth: 1.5, borderColor: t.dark ? t.lemon : t.text };
  };
  return (
    <View style={[styles.dots, { gap: size * 0.6 }, center && { justifyContent: 'center' }, right && { justifyContent: 'flex-end' }]}>
      {dots.map((k, i) => (
        <View key={i} style={[{ width: size, height: size, borderRadius: size / 2 }, style(k)]} />
      ))}
    </View>
  );
}

/** 점 색 설명 한 줄 */
export function LightLegend() {
  const t = useT();
  const items: [LightKind, string][] = [
    ['passed', '합격'],
    ['tried', '도전'],
    ['done', '끝낸 마감'],
    ['note', '회고'],
  ];
  return (
    <View style={styles.legend}>
      {items.map(([k, label]) => (
        <View key={k} style={styles.legendItem}>
          <LightDots counts={{ passed: 0, tried: 0, done: 0, note: 0, [k]: 1 }} size={6} />
          <Text style={[styles.legendText, { color: t.sub }]}>{label}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  dots: { flexDirection: 'row', flexWrap: 'wrap' },
  legend: { flexDirection: 'row', gap: 10 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendText: { fontSize: 11 },
});
