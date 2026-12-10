import { useColorScheme } from 'react-native';

import type { Status } from './types';

const dark = {
  dark: true,
  bg: '#0E0D0B',
  text: '#EDE8DC',
  soft: '#D8D3C6',
  sub: '#8C877C',
  muted: '#5E5A52',
  line: '#24221E',
  line2: '#2E2B26',
  lemon: '#FFEE6E',
  onLemon: '#0E0D0B',
  red: '#E0736A',
  /** 빛 번짐 세기 (라이트는 약하게) */
  glow: 1,
  /** 켜진 글자색: 다크는 레몬, 라이트는 먹(레몬은 칠하는 포인트로만) */
  litText: '#FFEE6E',
  /** 레몬 점 테두리: 라이트에서만 먹 테두리 */
  dotRing: 'transparent',
};

const light: typeof dark = {
  dark: false,
  bg: '#FFFEF2',
  text: '#262421',
  soft: '#3A3732',
  sub: '#78746C',
  muted: '#B4B0A6',
  line: '#E2DED0',
  line2: '#D6D0C4',
  lemon: '#FFEE6E',
  onLemon: '#262421',
  red: '#B5473E',
  glow: 0.35,
  litText: '#262421',
  dotRing: '#262421',
};

export type Theme = typeof dark;

export function useT(): Theme {
  return useColorScheme() === 'dark' ? dark : light;
}

export const STATUS: Record<Status, { label: string }> = {
  interest: { label: '관심' },
  applied: { label: '지원 완료' },
  waiting: { label: '결과 대기' },
  passed: { label: '합격' },
  failed: { label: '불합격' },
};

export const STATUS_ORDER: Status[] = ['interest', 'applied', 'waiting', 'passed', 'failed'];
