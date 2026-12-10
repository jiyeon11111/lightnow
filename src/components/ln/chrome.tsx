import type { ReactNode } from 'react';
import type { StyleProp, TextStyle } from 'react-native';

import { useT } from '@/lib/colors';

import { Text } from './text';

/**
 * 예전엔 크롬 금속 글씨였던 자리.
 * 2026-12-10 깔끔한 유리 톤으로 바꾸면서 금속 효과는 빼고 또렷한 글자로만 쓴다.
 * (부르는 곳이 많아 이름은 그대로 둔다)
 */
export function ChromeText({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  const t = useT();
  return <Text style={[{ color: t.text }, style]}>{children}</Text>;
}
