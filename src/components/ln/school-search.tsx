import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Text, TextInput } from '@/components/ln/text';
import { GlowDot } from '@/components/ln/ui';
import { useT } from '@/lib/colors';
import { SCHOOLS } from '@/lib/presets';
import { UNIVERSITIES } from '@/lib/universities';

export const hasCalendar = (name: string) => SCHOOLS.some((s) => s.name === name);

/** 학교 이름 검색 + 결과 목록. 학사일정이 있는 학교엔 '학사일정' 표시 */
export function SchoolSearch({ value, onPick }: { value: string | null; onPick: (name: string) => void }) {
  const t = useT();
  const [q, setQ] = useState('');
  const query = q.trim().replace(/\s/g, '');
  const list = query
    ? UNIVERSITIES.filter((u) => u.replace(/\s/g, '').toLowerCase().includes(query.toLowerCase()))
    : UNIVERSITIES.filter(hasCalendar);

  return (
    <View>
      <TextInput
        value={q}
        onChangeText={setQ}
        placeholder="학교 이름 검색 (예: 국민)"
        placeholderTextColor={t.muted}
        autoCorrect={false}
        style={[styles.input, { color: t.text, borderBottomColor: q ? t.text : t.line2 }]}
      />
      <Text style={[styles.label, { color: t.sub }]}>{query ? `검색 결과 ${list.length}개` : '학사일정 지원 학교'}</Text>
      {list.slice(0, 8).map((name) => {
        const on = name === value;
        return (
          <Pressable
            key={name}
            onPress={() => onPick(name)}
            style={({ pressed }) => [styles.row, { borderBottomColor: t.line }, pressed && { opacity: 0.55 }]}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={[styles.name, { color: on ? t.text : t.soft }, on && { fontWeight: '500' }]}>{name}</Text>
              <Text style={[styles.meta, { color: hasCalendar(name) ? t.litText : t.muted }]}>
                {hasCalendar(name) ? '학사일정 바로 켜짐' : '학사일정 준비 중'}
              </Text>
            </View>
            {on && <GlowDot />}
          </Pressable>
        );
      })}
      {query.length > 0 && list.length === 0 ? (
        <Text style={[styles.meta, { color: t.muted, marginTop: 12 }]}>목록에 없는 학교예요. 곧 추가할게요</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  input: { fontSize: 18, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth * 2, outlineStyle: 'none' } as object,
  label: { fontSize: 11, marginTop: 18, marginBottom: 2 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth },
  name: { fontSize: 15 },
  meta: { fontSize: 11 },
});
