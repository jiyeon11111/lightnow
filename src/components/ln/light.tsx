import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, type ReactNode } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';

import { useT } from '@/lib/colors';
import { lit as hapticLit } from '@/lib/haptics';
import { HEADING } from '@/lib/fonts';

/** 숨 쉬듯 밝아졌다 어두워지는 레몬 불빛 점 */
export function BreathingDot({ size = 7 }: { size?: number }) {
  const t = useT();
  const v = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(v, { toValue: 1, duration: 1700, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(v, { toValue: 0.4, duration: 1700, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [v]);

  const halo = size * 4;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View
        pointerEvents="none"
        style={{
          position: 'absolute',
          width: halo,
          height: halo,
          borderRadius: halo / 2,
          backgroundColor: t.lemon,
          opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0, t.dark ? 0.22 : 0.12] }),
          transform: [{ scale: v }],
        }}
      />
      <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: t.lemon, borderWidth: t.dark ? 0 : 1, borderColor: t.dotRing }} />
    </View>
  );
}

/** 화면에 들어올 때마다 낡은 전등처럼 한두 번 깜빡이다 켜진다 */
export function LightOn({ children }: { children: ReactNode }) {
  const o = useRef(new Animated.Value(1)).current;

  useFocusEffect(
    useCallback(() => {
      o.setValue(0.15);
      Animated.sequence([
        Animated.delay(120),
        Animated.timing(o, { toValue: 0.7, duration: 60, useNativeDriver: true }),
        Animated.timing(o, { toValue: 0.2, duration: 80, useNativeDriver: true }),
        Animated.timing(o, { toValue: 1, duration: 420, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      ]).start();
    }, [o]),
  );

  return <Animated.View style={{ opacity: o }}>{children}</Animated.View>;
}

/** 합격하거나 할 일을 끝냈을 때 화면 가운데서 빛이 은은하게 퍼진다. trigger가 바뀔 때마다 재생 */
export function LightBurst({ trigger, message }: { trigger: number; message: string }) {
  const t = useT();
  const p = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (trigger === 0) return;
    hapticLit();
    p.setValue(0);
    Animated.timing(p, { toValue: 1, duration: 1800, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [trigger, p]);

  if (trigger === 0) return null;

  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.wrap]}>
      <Animated.View
        style={{
          width: 240,
          height: 240,
          borderRadius: 120,
          backgroundColor: t.lemon,
          opacity: p.interpolate({ inputRange: [0, 0.2, 1], outputRange: [0, 0.35, 0] }),
          transform: [{ scale: p.interpolate({ inputRange: [0, 1], outputRange: [0.2, 3] }) }],
        }}
      />
      <Animated.Text
        style={[
          styles.text,
          {
            color: t.text,
            opacity: p.interpolate({ inputRange: [0, 0.2, 0.75, 1], outputRange: [0, 1, 1, 0] }),
          },
        ]}>
        {message}
      </Animated.Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', justifyContent: 'center', zIndex: 50 },
  text: { position: 'absolute', fontFamily: HEADING, fontSize: 40 },
});
