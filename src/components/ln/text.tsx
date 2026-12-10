import { forwardRef } from 'react';
import {
  StyleSheet,
  Text as RNText,
  TextInput as RNTextInput,
  type StyleProp,
  type TextInputProps,
  type TextProps,
  type TextStyle,
} from 'react-native';

import { HEADING, PRETENDARD } from '@/lib/fonts';

/** 본문(Pretendard)은 작은 크기에서 +2~3px 키운다. 큰 제목·숫자(HEADING)는 그대로 */
const BUMP = 2;
const BUMP_MAX = 24;

/** fontWeight를 보고 알맞은 Pretendard 굵기로 바꿔 준다. fontFamily를 직접 준 글자는 그대로 둔다 */
function withFont(style: StyleProp<TextStyle>): StyleProp<TextStyle> {
  const flat = StyleSheet.flatten(style) ?? {};
  if (flat.fontFamily === HEADING) {
    // 큰 숫자·제목: 크면 가늘게(Light), 작으면 또렷하게(Medium), 자간은 좁게
    const size = flat.fontSize ?? 14;
    return [
      style,
      {
        fontFamily: size < 28 ? PRETENDARD['500'] : PRETENDARD['300'],
        fontWeight: 'normal',
        letterSpacing: flat.letterSpacing ?? -Math.round(size * 0.035 * 10) / 10,
      },
    ];
  }
  if (flat.fontFamily) return style;
  const family = PRETENDARD[String(flat.fontWeight ?? '400')] ?? PRETENDARD['400'];
  const size = flat.fontSize ?? 14;
  const extra: TextStyle = { fontFamily: family, fontWeight: 'normal' };
  if (size <= BUMP_MAX) {
    // 작은 글자일수록 조금 더 (16 이하 +3, 그 위 +2)
    const b = size <= 16 ? BUMP + 1 : BUMP;
    extra.fontSize = size + b;
    if (flat.lineHeight) extra.lineHeight = flat.lineHeight + b + 1;
  }
  return [style, extra];
}

export function Text(props: TextProps) {
  return <RNText {...props} style={withFont(props.style)} />;
}

export const TextInput = forwardRef<RNTextInput, TextInputProps>(function TextInput(props, ref) {
  return <RNTextInput ref={ref} {...props} style={withFont(props.style)} />;
});
