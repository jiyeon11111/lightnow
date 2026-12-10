import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { useT } from '@/lib/colors';
import { DATE_ERROR, formatKo, isValidYmd } from '@/lib/date';
import type { DateValue } from '@/lib/types';

import { Text, TextInput } from './text';
import { Caps, DDay, ErrorText, OutlineButton, UnderlineTabs } from './ui';

type Mode = DateValue['kind'];
const MODES = ['date', 'tbd', 'none'] as const;
const MODE_LABELS = { date: '날짜', tbd: '미정', none: '없음' };

export function DateField({
  label,
  value,
  onSave,
  allowNone = true,
  last,
}: {
  label: string;
  value: DateValue;
  onSave: (v: DateValue) => void;
  allowNone?: boolean;
  last?: boolean;
}) {
  const t = useT();
  const [editing, setEditing] = useState(false);
  const [mode, setMode] = useState<Mode>(value.kind);
  const [text, setText] = useState(value.kind === 'date' ? value.date : '');
  const [error, setError] = useState('');

  const open = () => {
    setMode(value.kind);
    setText(value.kind === 'date' ? value.date : '');
    setError('');
    setEditing(true);
  };

  const save = () => {
    if (mode === 'date') {
      const v = text.trim();
      if (!isValidYmd(v)) {
        setError(DATE_ERROR);
        return;
      }
      onSave({ kind: 'date', date: v });
    } else {
      onSave({ kind: mode });
    }
    setEditing(false);
  };

  return (
    <View style={{ borderBottomWidth: last ? 0 : StyleSheet.hairlineWidth, borderBottomColor: t.line }}>
      <Pressable onPress={editing ? undefined : open} style={({ pressed }) => [styles.row, pressed && { opacity: 0.55 }]}>
        <Text style={[styles.label, { color: t.text }]}>{label}</Text>
        <View style={styles.valueBox}>
          {value.kind === 'date' && <Text style={[styles.value, { color: t.sub }]}>{formatKo(value.date).slice(5)}</Text>}
          {value.kind === 'date' && <DDay date={value.date} />}
          {value.kind === 'tbd' && <Text style={[styles.value, { color: t.muted }]}>미정</Text>}
          {value.kind === 'none' && <Text style={[styles.value, { color: t.muted }]}>없음</Text>}
          {!editing && <Caps style={{ marginLeft: 4 }}>수정</Caps>}
        </View>
      </Pressable>

      {editing && (
        <View style={styles.editBox}>
          <UnderlineTabs
            options={allowNone ? MODES : (['date', 'tbd'] as const)}
            value={mode}
            onChange={(m) => {
              setMode(m);
              setError('');
            }}
            labels={MODE_LABELS}
          />
          {mode === 'date' && (
            <TextInput
              value={text}
              onChangeText={(v) => {
                setText(v);
                setError('');
              }}
              placeholder="2026-12-10"
              placeholderTextColor={t.muted}
              keyboardType="numbers-and-punctuation"
              autoFocus
              style={[styles.input, { color: t.text, borderBottomColor: t.text }]}
            />
          )}
          <ErrorText>{error}</ErrorText>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}>
              <OutlineButton label="취소" onPress={() => setEditing(false)} />
            </View>
            <View style={{ flex: 1 }}>
              <OutlineButton label="저장" lit onPress={save} />
            </View>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 15 },
  label: { fontSize: 15, fontWeight: '400' },
  valueBox: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  value: { fontSize: 12 },
  editBox: { gap: 14, paddingBottom: 18 },
  input: { fontSize: 18, paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth * 2 },
});
