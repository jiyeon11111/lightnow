import { Pressable, StyleSheet, View } from 'react-native';

import { showSheet } from './sheet';

import { STATUS, STATUS_ORDER, useT } from '@/lib/colors';
import type { Status } from '@/lib/types';

import { Text } from './text';
import { GlowDot, OutlineButton } from './ui';

const STEPS = [
  { key: 'interest', label: '관심' },
  { key: 'applied', label: '지원 완료' },
  { key: 'waiting', label: '결과 대기' },
  { key: 'result', label: '결과' },
] as const;

const stepIndex = (s: Status) => (s === 'passed' || s === 'failed' ? 3 : STEPS.findIndex((x) => x.key === s));

export function StatusStepper({ status, onChange }: { status: Status; onChange: (s: Status) => void }) {
  const t = useT();
  const current = stepIndex(status);

  return (
    <View style={{ gap: 18 }}>
      <View>
        <View style={styles.labels}>
          {STEPS.map((step, i) => {
            const isNow = i === current;
            const label = i === 3 && (status === 'passed' || status === 'failed') ? STATUS[status].label : step.label;
            return (
              <Pressable
                key={step.key}
                onPress={() => (i < 3 ? onChange(step.key as Status) : askResult(onChange))}
                style={styles.step}
                hitSlop={8}>
                <View style={{ height: 10, justifyContent: 'center' }}>{isNow ? <GlowDot size={5} /> : null}</View>
                <Text
                  style={[
                    styles.label,
                    { color: isNow ? t.text : i < current ? t.sub : t.muted },
                    isNow && { fontWeight: '500' },
                  ]}>
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>
        <View style={[styles.track, { backgroundColor: t.line2 }]}>
          <View style={{ width: `${((current + 0.5) / STEPS.length) * 100}%`, height: '100%', backgroundColor: t.text }} />
        </View>
      </View>

      {status === 'interest' && <OutlineButton label="지원했어요  →" onPress={() => onChange('applied')} />}
      {status === 'applied' && <OutlineButton label="결과 기다리는 중  →" onPress={() => onChange('waiting')} />}
      {status === 'waiting' && (
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}>
            <OutlineButton label="합격" lit onPress={() => onChange('passed')} />
          </View>
          <View style={{ flex: 1 }}>
            <OutlineButton label="불합격" onPress={() => onChange('failed')} />
          </View>
        </View>
      )}
    </View>
  );
}

function askResult(onChange: (s: Status) => void) {
  showSheet({
    title: '결과를 골라 주세요',
    options: [
      { label: '합격', lit: true, onPress: () => onChange('passed') },
      { label: '불합격', onPress: () => onChange('failed') },
    ],
  });
}

/** 리스트에서 길게 눌렀을 때 상태를 바로 바꾸는 선택창 */
export function pickStatus(title: string, onChange: (s: Status) => void) {
  showSheet({
    title,
    message: '상태 바꾸기',
    options: STATUS_ORDER.map((s) => ({ label: STATUS[s].label, lit: s === 'passed', onPress: () => onChange(s) })),
  });
}

const styles = StyleSheet.create({
  labels: { flexDirection: 'row', justifyContent: 'space-between' },
  step: { flex: 1, alignItems: 'center', gap: 6 },
  label: { fontSize: 12 },
  track: { height: StyleSheet.hairlineWidth * 2, marginTop: 10 },
});
