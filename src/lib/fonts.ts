/**
 * 2026-12-10 디자인 전환: 크롬하츠 오마주(블랙레터·크롬) → 깔끔한 유리 느낌.
 * 큰 제목·숫자(HEADING)는 Pretendard Light에 자간을 좁혀 쓴다 (text.tsx에서 처리).
 */
export const HEADING = 'Pretendard-Light';

export const PRETENDARD: Record<string, string> = {
  '300': 'Pretendard-Light',
  '400': 'Pretendard-Regular',
  '500': 'Pretendard-Medium',
  '600': 'Pretendard-SemiBold',
  '700': 'Pretendard-Bold',
  '800': 'Pretendard-ExtraBold',
  '900': 'Pretendard-Black',
  normal: 'Pretendard-Regular',
  bold: 'Pretendard-Bold',
};

export const FONT_FILES = {
  'Pretendard-Light': require('pretendard/dist/public/static/Pretendard-Light.otf'),
  'Pretendard-Regular': require('pretendard/dist/public/static/Pretendard-Regular.otf'),
  'Pretendard-Medium': require('pretendard/dist/public/static/Pretendard-Medium.otf'),
  'Pretendard-SemiBold': require('pretendard/dist/public/static/Pretendard-SemiBold.otf'),
  'Pretendard-Bold': require('pretendard/dist/public/static/Pretendard-Bold.otf'),
  'Pretendard-ExtraBold': require('pretendard/dist/public/static/Pretendard-ExtraBold.otf'),
  'Pretendard-Black': require('pretendard/dist/public/static/Pretendard-Black.otf'),
};
