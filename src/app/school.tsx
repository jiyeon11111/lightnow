import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { LightBurst } from '@/components/ln/light';
import { SchoolSearch } from '@/components/ln/school-search';
import { Text } from '@/components/ln/text';
import { BigTitle } from '@/components/ln/ui';
import { useT } from '@/lib/colors';
import { diffDays } from '@/lib/date';
import { SCHOOLS } from '@/lib/presets';
import { useStore } from '@/lib/store';

export default function SchoolScreen() {
  const t = useT();
  const { profile, setProfile, addMany } = useStore();
  const [burst, setBurst] = useState(0);
  const [msg, setMsg] = useState('');

  const pick = (name: string) => {
    setProfile({ school: name, grade: profile?.grade ?? '', fields: profile?.fields ?? [], kinds: profile?.kinds ?? [] });
    const preset = SCHOOLS.find((s) => s.name === name);
    if (!preset) {
      setMsg(`${name}로 바꿨어요. 학사일정은 준비 중이에요`);
      return;
    }
    const n = addMany(
      preset.items.filter((i) => diffDays(i.deadline) >= 0).map((i) => ({ ...i, host: preset.name, link: '' })),
    );
    setMsg(n > 0 ? `학사일정 ${n}개를 켰어요` : '학사일정이 이미 켜져 있어요');
    if (n > 0) {
      setBurst((b) => b + 1);
      setTimeout(() => router.back(), 1500);
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: t.bg }]} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={[styles.back, { color: t.sub }]} onPress={() => router.back()}>
          ‹  뒤로
        </Text>
        <BigTitle caption="SCHOOL" sub="학교를 고르면 학사일정이 켜져요">Your school</BigTitle>
        {msg ? <Text style={[styles.msg, { color: t.litText }]}>{msg}</Text> : null}
        <SchoolSearch value={profile?.school ?? null} onPick={pick} />
        <Text style={[styles.note, { color: t.muted }]}>학사일정은 학교 사정에 따라 바뀔 수 있어요</Text>
      </ScrollView>
      <LightBurst trigger={burst} message="Lit." />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { paddingHorizontal: 26, paddingTop: 10, paddingBottom: 40 },
  back: { fontSize: 13, marginBottom: 14 },
  msg: { fontSize: 13, marginTop: 14 },
  note: { fontSize: 11, textAlign: 'center', marginTop: 40 },
});
