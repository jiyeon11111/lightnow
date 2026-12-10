import type { ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, View, type TextInputProps } from 'react-native';

import { useT } from '@/lib/colors';
import { ddayLabel, diffDays } from '@/lib/date';
import { HEADING, PRETENDARD } from '@/lib/fonts';

import { Text, TextInput } from './text';
import { ChromeText } from './chrome';
import { SchoolIcon } from './icons';
import Svg, { Path } from 'react-native-svg';

/** 작은 영어 대문자 라벨 (자간 넓게) */
export function Caps({ children, color, style, onPress }: { children: ReactNode; color?: string; style?: object; onPress?: () => void }) {
  const t = useT();
  const ko = typeof children === 'string' && /[가-힣]/.test(children);
  return (
    <Text onPress={onPress} suppressHighlighting style={[styles.caps, { color: color ?? t.sub }, ko && { letterSpacing: 0.3, fontSize: 12 }, style]}>
      {children}
    </Text>
  );
}

/** 얇은 선 별 (LightNow 마크): 길고 가는 십자 빛줄기 + 짧은 대각선 */
export const STAR_LONG = 'M11.45 12L12 0L12.55 12L12 24ZM12 11.45L24 12L12 12.55L0 12Z';
export const STAR_DIAG = 'M15.6 8.4L12.28 12.28L8.4 15.6L11.72 11.72ZM8.4 8.4L12.28 11.72L15.6 15.6L11.72 12.28Z';
export function Sparkle({ size = 12, color, glow = true, diag = true }: { size?: number; color?: string; glow?: boolean; diag?: boolean }) {
  const t = useT();
  const c = color ?? t.lemon;
  // 라이트에서도 같은 레몬, 아주 얇은 먹색 테두리로 형태만 잡아 줌
  const edge = t.dark ? undefined : { stroke: t.text, strokeWidth: 0.35, strokeLinejoin: 'round' as const };
  return (
    <View
      style={
        Platform.OS === 'web'
          ? ({ width: size, height: size, filter: glow && t.dark ? `drop-shadow(0 0 ${size * 0.2}px ${c})` : undefined } as object)
          : {
              width: size,
              height: size,
              shadowColor: c,
              shadowOpacity: glow && t.dark ? 0.9 : 0,
              shadowRadius: size * 0.25,
              shadowOffset: { width: 0, height: 0 },
            }
      }
    >
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Path d={STAR_LONG} fill={c} {...edge} />
        {diag ? <Path d={STAR_DIAG} fill={c} {...edge} /> : null}
        <Path d="M12 10.9A1.1 1.1 0 1 1 12 13.1A1.1 1.1 0 1 1 12 10.9Z" fill={c} {...edge} />
      </Svg>
    </View>
  );
}

/** LightNow 워드마크: SemiBold + 좁은 자간 + 얇은 선 별 */
export function Wordmark({ size = 18 }: { size?: number }) {
  const t = useT();
  const d = Math.max(12, Math.round(size * 0.66));
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
      <Text style={{ fontFamily: PRETENDARD['600'], fontSize: size, lineHeight: size * 1.2, letterSpacing: -size * 0.04, color: t.text }}>LightNow</Text>
      <View style={{ marginLeft: size * 0.08, marginTop: -size * 0.12 }}>
        <Sparkle size={d} />
      </View>
    </View>
  );
}

/** 홈 맨 위 신문 제호: 가운데 워드마크 + 두 줄 선 + 날짜 줄 */
export function Masthead({ date, right }: { date: string; right: string }) {
  const t = useT();
  const rule = t.dark ? t.soft : t.text;
  return (
    <View style={{ alignItems: 'center' }}>
      <Wordmark size={30} />
      <View style={{ alignSelf: 'stretch', marginTop: 6, borderTopWidth: 1.5, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: rule, height: 4 }} />
      <View style={{ alignSelf: 'stretch', flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 5, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: rule }}>
        <Caps style={{ letterSpacing: 1 }}>{date}</Caps>
        <Caps style={{ letterSpacing: 1 }}>{right}</Caps>
      </View>
    </View>
  );
}

/** 섹션 라벨 한 줄 (왼쪽 라벨, 오른쪽 보조) */
export function SectionHead({ label, right }: { label: string; right?: ReactNode }) {
  const t = useT();
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingBottom: 6 }}>
      <Caps>{label}</Caps>
      {right}
    </View>
  );
}

/** 레몬 불빛 점 */
export function GlowDot({ size = 6 }: { size?: number }) {
  const t = useT();
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: t.lemon,
        borderWidth: t.dark ? 0 : 1,
        borderColor: t.dotRing,
        shadowColor: t.lemon,
        shadowOpacity: 0.9 * t.glow,
        shadowRadius: size * 1.6,
        shadowOffset: { width: 0, height: 0 },
      }}
    />
  );
}

export function BigTitle({ children, caption, right, sub }: { children: ReactNode; caption?: ReactNode; right?: ReactNode; sub?: string }) {
  const t = useT();
  return (
    <View style={{ gap: 4 }}>
      {(caption || right) && (
        <View style={styles.between}>
          {typeof caption === 'string' ? <Caps>{caption}</Caps> : caption ?? <View />}
          {right}
        </View>
      )}
      <ChromeText style={styles.bigTitle}>{children}</ChromeText>
      {sub ? <Text style={[styles.bigSub, { color: t.sub }]}>{sub}</Text> : null}
    </View>
  );
}

/** 고딕 숫자 D-day. 7일 넘게 남으면 흐리게 */
export function DDay({ date, size = 20, glow = false }: { date: string | null; size?: number; glow?: boolean }) {
  const t = useT();
  if (!date) return <Text style={{ fontSize: 12, color: t.muted }}>미정</Text>;
  const far = diffDays(date) > 7 || diffDays(date) < 0;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 3 }}>
      <Text style={{ fontFamily: HEADING, fontSize: size, color: far ? t.sub : t.text }}>{ddayLabel(date)}</Text>
      {glow && (
        <View style={{ marginTop: 3 }}>
          <GlowDot size={5} />
        </View>
      )}
    </View>
  );
}

/** 얇은 밑줄로 나뉜 한 줄 */
export function Row({
  title,
  meta,
  right,
  onPress,
  onLongPress,
  last,
  school,
}: {
  school?: boolean;
  title: string;
  meta?: string;
  right?: ReactNode;
  onPress?: () => void;
  onLongPress?: () => void;
  last?: boolean;
}) {
  const t = useT();
  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      delayLongPress={350}
      style={({ pressed }) => [
        styles.row,
        { borderBottomColor: t.line, borderBottomWidth: last ? 0 : StyleSheet.hairlineWidth },
        pressed && { opacity: 0.55 },
      ]}>
      <View style={{ flex: 1, gap: 3 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          {school && <SchoolIcon color={t.sub} size={15} />}
          <Text style={[styles.rowTitle, { color: t.text, flexShrink: 1 }]} numberOfLines={1}>
            {title}
          </Text>
        </View>
        {meta ? (
          <Text style={[styles.rowMeta, { color: t.sub }]} numberOfLines={1}>
            {meta}
          </Text>
        ) : null}
      </View>
      {right}
    </Pressable>
  );
}

export function Hairline({ color }: { color?: string }) {
  const t = useT();
  return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: color ?? t.line2 }} />;
}

/** 테두리만 있는 알약 버튼. lit이면 레몬 테두리 */
export function OutlineButton({ label, onPress, lit = false, danger = false }: { label: string; onPress: () => void; lit?: boolean; danger?: boolean }) {
  const t = useT();
  // 라이트의 강조 버튼은 레몬 대신 먹으로 꽉 채움 (큰 면에 레몬을 칠하면 싸 보임)
  const solid = lit && !t.dark;
  const color = danger ? t.red : solid ? t.bg : lit ? t.litText : t.text;
  const fill = solid ? { backgroundColor: t.text, borderColor: t.text } : null;
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.outline, { borderColor: color }, fill, pressed && (solid ? { opacity: 0.8 } : { backgroundColor: t.line })]}>
      <Text style={[styles.outlineText, { color }, /[가-힣]/.test(label) && { letterSpacing: 0.5, fontSize: 13 }]}>{label}</Text>
    </Pressable>
  );
}

/** 라벨 + 밑줄 입력칸 */
export function LineField({ label, active, ...props }: { label: string; active?: boolean } & TextInputProps) {
  const t = useT();
  return (
    <View style={{ gap: 2 }}>
      <Caps>{label}</Caps>
      <TextInput
        placeholderTextColor={t.muted}
        style={[styles.lineInput, { color: t.text, borderBottomColor: active ? t.text : t.line2 }]}
        {...props}
      />
    </View>
  );
}

/** 밑줄로 선택을 표시하는 글자 탭 */
export function UnderlineTabs<T extends string>({
  options,
  value,
  onChange,
  labels,
}: {
  options: readonly T[];
  value: T;
  onChange: (v: T) => void;
  labels?: Partial<Record<T, string>>;
}) {
  const t = useT();
  return (
    <View style={styles.tabs}>
      {options.map((o) => {
        const on = o === value;
        return (
          <Pressable key={o} onPress={() => onChange(o)} hitSlop={6}>
            <Text
              style={[
                styles.tabText,
                { color: on ? t.text : t.muted, borderBottomColor: on ? t.text : 'transparent' },
                on && { fontWeight: '400' },
              ]}>
              {labels?.[o] ?? o}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function ErrorText({ children }: { children: ReactNode }) {
  const t = useT();
  if (!children) return null;
  return <Text style={{ fontSize: 12, color: t.red }}>{children}</Text>;
}

const styles = StyleSheet.create({
  caps: { fontSize: 10, letterSpacing: 3, fontWeight: '400' },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  bigTitle: { fontFamily: HEADING, fontSize: 46, lineHeight: 52 },
  bigSub: { fontSize: 12, marginTop: 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 15 },
  rowTitle: { fontSize: 15, fontWeight: '400' },
  rowMeta: { fontSize: 12 },
  outline: { height: 48, borderRadius: 24, borderWidth: StyleSheet.hairlineWidth * 2, alignItems: 'center', justifyContent: 'center' },
  outlineText: { fontSize: 11, letterSpacing: 3, fontWeight: '400' },
  lineInput: { fontSize: 16, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth * 2 },
  tabs: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 18, rowGap: 12 },
  tabText: { fontSize: 13, paddingBottom: 4, borderBottomWidth: StyleSheet.hairlineWidth * 2 },
});
