import { Redirect } from 'expo-router';

// 템플릿에 있던 화면이에요. 파일 탐색기에서 이 파일을 지워도 돼요.
export default function Explore() {
  return <Redirect href="/home" />;
}
