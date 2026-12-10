/**
 * 마감 알림 (폰 안에서만 도는 로컬 알림, 서버 없음)
 * 일정마다 D-3 · D-1 · 당일 오전 9시. iOS는 예약 알림을 64개까지만 두므로 가까운 순으로 60개.
 * 일정이 바뀔 때마다 전부 지우고 다시 예약한다.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect, useRef, useSyncExternalStore } from 'react';
import { Platform } from 'react-native';

import { datedSchedules, useStore } from '@/lib/store';

const KEY = 'lightnow.notify.v1';
const native = Platform.OS !== 'web';
const OFFSETS = [
  { days: 3, title: (n: string) => `D-3 · ${n}`, body: '사흘 남았어요. 오늘 미리 켜 둘까요?' },
  { days: 1, title: (n: string) => `D-1 · ${n}`, body: '내일이 마감이에요.' },
  { days: 0, title: (n: string) => `오늘 마감 · ${n}`, body: '오늘이에요. 지금 켜면 늦지 않아요.' },
];

if (native) {
  // 앱을 켜 둔 상태에서도 배너로 보여준다
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
  });
}

// 알림 켜짐 여부 (기기 저장)
let enabled = false;
let loaded = false;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());
const setEnabled = (v: boolean) => {
  enabled = v;
  emit();
  AsyncStorage.setItem(KEY, v ? '1' : '0').catch(() => {});
};

export function useNotifyEnabled() {
  useEffect(() => {
    if (loaded) return;
    loaded = true;
    AsyncStorage.getItem(KEY).then((v) => {
      enabled = v === '1';
      emit();
    });
  }, []);
  return useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => subs.delete(f);
    },
    () => enabled,
  );
}

/** 알림 허용을 묻고 켠다. 허용하면 true */
export async function turnOnNotify() {
  if (!native) return false;
  const cur = await Notifications.getPermissionsAsync();
  const res = cur.granted ? cur : await Notifications.requestPermissionsAsync();
  setEnabled(res.granted);
  return res.granted;
}

export async function turnOffNotify() {
  setEnabled(false);
  if (native) await Notifications.cancelAllScheduledNotificationsAsync();
}

/** 루트에 한 번 두면: 일정이 바뀔 때마다 다시 예약하고, 알림을 누르면 그 공고로 간다 */
export function NotifySync() {
  const { postings } = useStore();
  const on = useNotifyEnabled();
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    if (!native) return;
    const sub = Notifications.addNotificationResponseReceivedListener((r) => {
      const id = r.notification.request.content.data?.postingId;
      if (typeof id === 'string') router.push({ pathname: '/posting/[id]', params: { id } });
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (!native) return;
    clearTimeout(timer.current);
    timer.current = setTimeout(async () => {
      await Notifications.cancelAllScheduledNotificationsAsync();
      if (!on) return;
      const now = Date.now();
      const plans: { at: Date; title: string; body: string; postingId: string }[] = [];
      for (const s of datedSchedules(postings)) {
        const [y, m, d] = s.date.split('-').map(Number);
        for (const o of OFFSETS) {
          const at = new Date(y, m - 1, d - o.days, 9, 0, 0);
          if (at.getTime() <= now) continue;
          const name = `${s.postingTitle}${s.label && !s.school ? ` ${s.label}` : ''}`;
          plans.push({ at, title: o.title(name), body: o.body, postingId: s.postingId });
        }
      }
      plans.sort((a, b) => a.at.getTime() - b.at.getTime());
      for (const p of plans.slice(0, 60)) {
        await Notifications.scheduleNotificationAsync({
          content: { title: p.title, body: p.body, data: { postingId: p.postingId } },
          trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: p.at },
        });
      }
    }, 800);
  }, [postings, on]);

  return null;
}

/** 테스트용: 5초 뒤 알림 하나 */
export async function testNotify() {
  if (!native) return;
  await Notifications.scheduleNotificationAsync({
    content: { title: 'D-1 · LightNow 알림 테스트', body: '이렇게 마감 전에 알려줄게요.' },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds: 5 },
  });
}
