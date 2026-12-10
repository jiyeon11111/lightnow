import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

/** 손끝 진동. 웹에서는 아무것도 하지 않는다 */
const on = Platform.OS === 'ios' || Platform.OS === 'android';

/** 탭 이동처럼 가벼운 선택 */
export const tick = () => {
  if (on) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
};
/** + 버튼처럼 눌렀다는 느낌 */
export const tap = () => {
  if (on) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
};
/** 불이 켜지는 순간: 담기, 합격, 완료 */
export const lit = () => {
  if (!on) return;
  // 딱-딱 두 번 + 성공 진동: 불이 켜지는 느낌을 확실하게
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy).catch(() => {});
  setTimeout(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {}), 120);
};
