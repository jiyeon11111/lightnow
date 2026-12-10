import Svg, { Circle, Path, Rect } from 'react-native-svg';

/** 탭 바 아이콘 (선 아이콘, 24 기준) */
type P = { color: string; size?: number };
const base = (size: number, color: string) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: color,
  strokeWidth: 1.6,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
});

export function HomeIcon({ color, size = 22 }: P) {
  return (
    <Svg {...base(size, color)}>
      <Path d="M4 11l8-6 8 6v8a1 1 0 0 1-1 1h-4v-6h-6v6H5a1 1 0 0 1-1-1z" />
    </Svg>
  );
}

export function CalendarIcon({ color, size = 22 }: P) {
  return (
    <Svg {...base(size, color)}>
      <Rect x={4} y={5} width={16} height={15} rx={3} />
      <Path d="M4 10h16M9 3v4M15 3v4" />
    </Svg>
  );
}

export function ListIcon({ color, size = 22 }: P) {
  return (
    <Svg {...base(size, color)}>
      <Path d="M9 7h11M9 12h11M9 17h11" />
      <Circle cx={5} cy={7} r={1} />
      <Circle cx={5} cy={12} r={1} />
      <Circle cx={5} cy={17} r={1} />
    </Svg>
  );
}

/** 별자리처럼 이어진 점: 나의 길 */
export function PathIcon({ color, size = 22 }: P) {
  return (
    <Svg {...base(size, color)}>
      <Circle cx={6} cy={18} r={2} />
      <Circle cx={12} cy={8} r={2} />
      <Circle cx={18} cy={14} r={2} />
      <Path d="M7.3 16.5l3.4-6.8M13.6 9.4l3 3.4" />
    </Svg>
  );
}

export function PlusIcon({ color, size = 20 }: P) {
  return (
    <Svg {...base(size, color)} strokeWidth={2.2}>
      <Path d="M12 5v14M5 12h14" />
    </Svg>
  );
}

/** 학교 일정 표시: 학사모 */
export function SchoolIcon({ color, size = 14 }: P) {
  return (
    <Svg {...base(size, color)} strokeWidth={1.8}>
      <Path d="M2 9l10-5 10 5-10 5z" />
      <Path d="M6 11v5c0 1.5 2.7 3 6 3s6-1.5 6-3v-5" />
      <Path d="M22 9v6" />
    </Svg>
  );
}
