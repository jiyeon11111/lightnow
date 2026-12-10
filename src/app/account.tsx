import { Redirect } from 'expo-router';

/** 예전 주소 호환용. 설정은 마이 탭으로 옮겼다 */
export default function SettingsRedirect() {
  return <Redirect href="/my" />;
}
