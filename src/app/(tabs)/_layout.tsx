import { Redirect, router, Tabs, usePathname } from 'expo-router';
import { BlurView } from 'expo-blur';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CalendarIcon, HomeIcon, ListIcon, PathIcon, PlusIcon } from '@/components/ln/icons';
import { useT } from '@/lib/colors';
import { tap, tick } from '@/lib/haptics';
import { useStore } from '@/lib/store';

const TABS = [
  { name: 'home', path: '/home', label: '홈', Icon: HomeIcon },
  { name: 'calendar', path: '/calendar', label: '캘린더', Icon: CalendarIcon },
  { name: 'list', path: '/list', label: '리스트', Icon: ListIcon },
  { name: 'my', path: '/my', label: '마이 패스', Icon: PathIcon },
] as const;

/** 떠 있는 유리 탭 바: 아이콘 4개 + 가운데 레몬 + (새로 켜기) */
function GlassTabBar() {
  const t = useT();
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const tab = (item: (typeof TABS)[number]) => {
    const on = pathname === item.path;
    const { Icon } = item;
    return (
      <Pressable key={item.name} onPress={() => {
          if (!on) tick();
          router.navigate(item.path);
        }} style={styles.tab} hitSlop={4} accessibilityLabel={item.label}>
        <Icon color={on ? t.text : t.muted} />
        <View style={[styles.onDot, { backgroundColor: on ? t.text : 'transparent' }]} />
      </Pressable>
    );
  };
  return (
    <View pointerEvents="box-none" style={[styles.float, { paddingBottom: Math.max(insets.bottom, 14) }]}>
      <BlurView
        intensity={t.dark ? 45 : 60}
        tint={t.dark ? 'dark' : 'light'}
        style={[
          styles.pill,
          {
            backgroundColor: t.dark ? 'rgba(28,28,31,0.55)' : 'rgba(255,255,255,0.55)',
            borderColor: t.dark ? 'rgba(255,255,255,0.1)' : 'rgba(38,36,33,0.12)',
          },
        ]}>
        {tab(TABS[0])}
        {tab(TABS[1])}
        <Pressable
          accessibilityLabel="새로 켜기"
          onPress={() => {
            tap();
            router.push('/posting/new');
          }}
          style={({ pressed }) => [
            styles.plus,
            { backgroundColor: t.lemon, shadowColor: t.lemon, shadowOpacity: 0.55 * t.glow },
            pressed && { transform: [{ scale: 0.94 }] },
          ]}>
          <PlusIcon color={t.onLemon} />
        </Pressable>
        {tab(TABS[2])}
        {tab(TABS[3])}
      </BlurView>
    </View>
  );
}

export default function TabsLayout() {
  const t = useT();
  const { profile } = useStore();
  if (!profile) return <Redirect href="/onboarding" />;
  return (
    <Tabs
      tabBar={() => <GlassTabBar />}
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: t.bg } }}>
      <Tabs.Screen name="home" />
      <Tabs.Screen name="calendar" />
      <Tabs.Screen name="list" />
      <Tabs.Screen name="my" />
      <Tabs.Screen name="settings" options={{ href: null }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  float: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 16 },
  pill: {
    height: 64,
    borderRadius: 32,
    borderWidth: 1,
    overflow: 'hidden',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 6,
  },
  tab: { minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center', gap: 4 },
  onDot: { width: 3, height: 3, borderRadius: 2 },
  plus: {
    width: 56,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 0 },
  },
});
