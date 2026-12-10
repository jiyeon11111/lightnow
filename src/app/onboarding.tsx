import { router } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BreathingDot, LightBurst } from '@/components/ln/light';
import { SchoolSearch } from '@/components/ln/school-search';
import { Text, TextInput } from '@/components/ln/text';
import { ChromeText } from '@/components/ln/chrome';
import { Ring } from '@/components/ln/motion';
import { Caps } from '@/components/ln/ui';
import { useT } from '@/lib/colors';
import { diffDays } from '@/lib/date';
import { HEADING } from '@/lib/fonts';
import { SCHOOLS } from '@/lib/presets';
import { turnOnNotify } from '@/lib/notify';
import { useStore } from '@/lib/store';
import { FIELDS, GRADES, KINDS } from '@/lib/universities';

const STEPS = 6;
const WORDS = ['', 'Name', 'School', 'Year', 'Field', 'Type', 'Future'];

/** 레몬으로 채운 큰 알약 버튼 (꺼져 있으면 회색) */
function LitButton({ label, on = true, onPress }: { label: string; on?: boolean; onPress: () => void }) {
  const t = useT();
  return (
    <Pressable
      onPress={on ? onPress : undefined}
      style={({ pressed }) => [
        styles.lit,
        on
          ? { backgroundColor: t.lemon, shadowColor: t.lemon, shadowOpacity: 0.5 * t.glow, shadowRadius: 18, shadowOffset: { width: 0, height: 0 } }
          : { backgroundColor: t.line },
        pressed && { transform: [{ scale: 0.97 }] },
      ]}>
      <Text style={{ fontSize: 15, fontWeight: '500', color: on ? t.onLemon : t.muted }}>{label}</Text>
    </Pressable>
  );
}

/** 단계가 바뀔 때마다 아래에서 떠오른다 */
function StepIn({ k, children }: { k: number; children: React.ReactNode }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    v.setValue(0);
    Animated.timing(v, { toValue: 1, duration: 450, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [k, v]);
  return (
    <Animated.View style={{ opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [18, 0] }) }] }}>
      {children}
    </Animated.View>
  );
}

/** 여러 개 고르는 알약 버튼 */
function Chips({ options, value, onToggle }: { options: readonly string[]; value: string[]; onToggle: (o: string) => void }) {
  const t = useT();
  return (
    <View style={styles.chips}>
      {options.map((o) => {
        const on = value.includes(o);
        return (
          <Pressable
            key={o}
            onPress={() => onToggle(o)}
            style={({ pressed }) => [
              styles.chip,
              on ? { backgroundColor: t.text, borderColor: t.text } : { borderColor: t.line2, backgroundColor: t.dark ? 'rgba(255,255,255,0.03)' : 'rgba(38,36,33,0.03)' },
              pressed && { transform: [{ scale: 0.96 }] },
            ]}>
            <Text style={[styles.chipText, { color: on ? t.bg : t.soft }, on && { fontWeight: '500' }]}>{o}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function Onboarding() {
  const t = useT();
  const { setProfile, addMany } = useStore();
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const [goal, setGoal] = useState('');
  const [school, setSchool] = useState<string | null>(null);
  const [grade, setGrade] = useState<string | null>(null);
  const [fields, setFields] = useState<string[]>([]);
  const [kinds, setKinds] = useState<string[]>([]);
  const [burst, setBurst] = useState(0);

  const toggle = (list: string[], set: (v: string[]) => void) => (o: string) =>
    set(list.includes(o) ? list.filter((x) => x !== o) : [...list, o]);

  const finish = () => {
    setProfile({ name: name.trim(), goal: goal.trim(), school, grade: grade ?? '', fields, kinds });
    const preset = SCHOOLS.find((s) => s.name === school);
    if (preset) {
      addMany(
        preset.items
          .filter((i) => diffDays(i.deadline) >= 0)
          .map((i) => ({ ...i, host: preset.name, link: '' })),
      );
    }
    setBurst((b) => b + 1);
    // 불이 켜진 뒤 마감 알림 허용을 묻는다 (아이폰에서만)
    setTimeout(() => {
      turnOnNotify().catch(() => {});
      router.replace('/home');
    }, 1400);
  };

  const canNext = [true, name.trim().length > 0, true, grade !== null, fields.length > 0][step] ?? true;
  const next = () => (step < STEPS ? setStep(step + 1) : finish());

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: t.bg }]}>
      {step === 0 ? (
        <View style={styles.welcome}>
          <LinearGradient
            pointerEvents="none"
            colors={[t.dark ? 'rgba(255,238,110,0.14)' : 'rgba(255,238,110,0.35)', 'rgba(255,238,110,0)']}
            style={styles.glow}
          />
          <Ring size={170} progress={1}>
            <BreathingDot size={12} />
          </Ring>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', marginTop: 30 }}>
            <ChromeText style={styles.brand}>LightNow</ChromeText>
            <Text style={[styles.brand, { color: t.lemon }]}>.</Text>
          </View>
          <Text style={[styles.motto, { color: t.sub }]}>LIGHT UP YOUR DEADLINES</Text>
          <Text style={[styles.tagline, { color: t.soft }]}>
            흩어진 마감을 한 곳에 켜 두는 곳{'\n'}대외활동, 공모전, 인턴, 학교 마감까지
          </Text>
          <View style={{ alignSelf: 'stretch', marginTop: 48 }}>
            <LitButton label="시작하기" onPress={next} />
          </View>
          <Text style={[styles.small, { color: t.muted }]}>로그인은 곧 지원돼요</Text>
        </View>
      ) : (
        <>
          <View style={styles.top}>
            <Text style={[styles.back, { color: t.sub }]} onPress={() => setStep(step - 1)}>
              ‹  이전
            </Text>
            <View style={styles.dots}>
              {Array.from({ length: STEPS }, (_, i) => {
                const done = i < step - 1;
                const now = i === step - 1;
                return (
                  <View
                    key={i}
                    style={[
                      styles.dot,
                      now
                        ? { width: 22, backgroundColor: t.text }
                        : done
                          ? { backgroundColor: t.lemon, shadowColor: t.lemon, shadowOpacity: 0.8 * t.glow, shadowRadius: 6, shadowOffset: { width: 0, height: 0 } }
                          : { backgroundColor: t.line2 },
                    ]}
                  />
                );
              })}
            </View>
          </View>

          <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
            <StepIn k={step}>
            {step === 1 && (
              <>
                <Caps>STEP 1 / 6</Caps>
                <ChromeText style={styles.word}>{WORDS[1]}</ChromeText>
                <Text style={[styles.q, { color: t.text }]}>뭐라고 부를까요?</Text>
                <Text style={[styles.hint, { color: t.sub }]}>이름이나 닉네임, 나중에 바꿀 수 있어요</Text>
                <TextInput
                  value={name}
                  onChangeText={(v) => setName(v.slice(0, 12))}
                  placeholder="예: 지연"
                  placeholderTextColor={t.muted}
                  autoFocus
                  returnKeyType="next"
                  onSubmitEditing={() => name.trim() && next()}
                  style={[styles.nameInput, { color: t.text, borderBottomColor: name ? t.text : t.line2 }]}
                />
              </>
            )}
            {step === 2 && (
              <>
                <Caps>STEP 2 / 6</Caps>
                <ChromeText style={styles.word}>{WORDS[2]}</ChromeText>
                <Text style={[styles.q, { color: t.text }]}>어느 학교 다녀요?</Text>
                <Text style={[styles.hint, { color: t.sub }]}>학사일정이 있는 학교는 시험, 수강신청 마감이 바로 켜져요</Text>
                <View style={{ marginTop: 22 }}>
                  <SchoolSearch value={school} onPick={setSchool} />
                </View>
              </>
            )}
            {step === 3 && (
              <>
                <Caps>STEP 3 / 6</Caps>
                <ChromeText style={styles.word}>{WORDS[3]}</ChromeText>
                <Text style={[styles.q, { color: t.text }]}>몇 학년이에요?</Text>
                <View style={{ marginTop: 26 }}>
                  <Chips options={GRADES} value={grade ? [grade] : []} onToggle={setGrade} />
                </View>
              </>
            )}
            {step === 4 && (
              <>
                <Caps>STEP 4 / 6</Caps>
                <ChromeText style={styles.word}>{WORDS[4]}</ChromeText>
                <Text style={[styles.q, { color: t.text }]}>어떤 일에 관심 있어요?</Text>
                <Text style={[styles.hint, { color: t.sub }]}>여러 개 골라도 돼요. 이 분야에 맞춰 공고를 추천해요</Text>
                <View style={{ marginTop: 26 }}>
                  <Chips options={FIELDS} value={fields} onToggle={toggle(fields, setFields)} />
                </View>
              </>
            )}
            {step === 5 && (
              <>
                <Caps>STEP 5 / 6</Caps>
                <ChromeText style={styles.word}>{WORDS[5]}</ChromeText>
                <Text style={[styles.q, { color: t.text }]}>어떤 기회를 찾고 있어요?</Text>
                <Text style={[styles.hint, { color: t.sub }]}>안 골라도 괜찮아요</Text>
                <View style={{ marginTop: 26 }}>
                  <Chips options={KINDS} value={kinds} onToggle={toggle(kinds, setKinds)} />
                </View>
              </>
            )}
            {step === 6 && (
              <>
                <Caps>STEP 6 / 6</Caps>
                <ChromeText style={styles.word}>{WORDS[6]}</ChromeText>
                <Text style={[styles.q, { color: t.text }]}>어디로 가고 싶어요?</Text>
                <Text style={[styles.hint, { color: t.sub }]}>되고 싶은 모습을 한 줄로. 비워 둬도 되고 나중에 바꿀 수 있어요</Text>
                <TextInput
                  value={goal}
                  onChangeText={(v) => setGoal(v.slice(0, 40))}
                  placeholder="예: 핀테크 서비스 기획자 · 2028 취업"
                  placeholderTextColor={t.muted}
                  returnKeyType="done"
                  onSubmitEditing={next}
                  style={[styles.nameInput, { fontSize: 18, color: t.text, borderBottomColor: goal ? t.text : t.line2 }]}
                />
              </>
            )}
            </StepIn>
          </ScrollView>

          <View style={styles.bottom}>
            {step === 2 && !school && (
              <Text style={[styles.skip, { color: t.sub }]} onPress={next}>
                학교 없이 시작
              </Text>
            )}
            <View>
              <LitButton label={step === STEPS ? '켜기' : '다음'} on={canNext} onPress={next} />
            </View>
          </View>
        </>
      )}
      <LightBurst trigger={burst} message="Lit." />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  welcome: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 26 },
  glow: { position: 'absolute', top: 0, left: 0, right: 0, height: 420 },
  brand: { fontFamily: HEADING, fontSize: 56, lineHeight: 62 },
  motto: { fontSize: 10, letterSpacing: 4, marginTop: 10 },
  tagline: { fontSize: 14, lineHeight: 23, textAlign: 'center', marginTop: 18 },
  word: { fontFamily: HEADING, fontSize: 52, lineHeight: 58, marginTop: 6 },
  lit: { minHeight: 54, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  small: { fontSize: 11, marginTop: 14 },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 26, paddingTop: 10 },
  back: { fontSize: 13 },
  dots: { flexDirection: 'row', gap: 6 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  content: { paddingHorizontal: 26, paddingTop: 34, paddingBottom: 40 },
  q: { fontSize: 22, fontWeight: '500', marginTop: 4 },
  hint: { fontSize: 13, lineHeight: 20, marginTop: 8 },
  nameInput: { fontSize: 24, paddingVertical: 10, marginTop: 30, borderBottomWidth: StyleSheet.hairlineWidth * 2, outlineStyle: 'none' } as object,
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  chip: { paddingHorizontal: 16, paddingVertical: 10, borderRadius: 22, borderWidth: StyleSheet.hairlineWidth * 2 },
  chipText: { fontSize: 14 },
  bottom: { paddingHorizontal: 26, paddingBottom: 18, gap: 14 },
  skip: { fontSize: 13, textAlign: 'center' },
});
