import { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Text } from '@/components/ln/text';
import { useT } from '@/lib/colors';

/** 아래에서 올라오는 선택창. 아이폰과 웹에서 똑같이 보인다 */
export type SheetOption = { label: string; onPress: () => void; danger?: boolean; lit?: boolean };
type SheetReq = { title: string; message?: string; options: SheetOption[] };

let push: ((r: SheetReq | null) => void) | null = null;

export function showSheet(req: SheetReq) {
  push?.(req);
}

/** 앱 맨 바깥(_layout)에 한 번만 둔다 */
export function SheetHost() {
  const t = useT();
  const insets = useSafeAreaInsets();
  const [req, setReq] = useState<SheetReq | null>(null);
  useEffect(() => {
    push = setReq;
    return () => {
      push = null;
    };
  }, []);
  const close = () => setReq(null);

  return (
    <Modal visible={req !== null} transparent animationType="fade" onRequestClose={close}>
      <Pressable style={styles.dim} onPress={close}>
        <Pressable
          style={[styles.sheet, { backgroundColor: t.bg, borderColor: t.line2, paddingBottom: Math.max(insets.bottom, 16) + 8 }]}
          onPress={() => {}}>
          {req && (
            <>
              <Text style={[styles.title, { color: t.text }]} numberOfLines={2}>
                {req.title}
              </Text>
              {req.message ? <Text style={[styles.message, { color: t.sub }]}>{req.message}</Text> : null}
              <View style={{ marginTop: 14 }}>
                {req.options.map((o, i) => (
                  <Pressable
                    key={o.label}
                    onPress={() => {
                      close();
                      o.onPress();
                    }}
                    style={({ pressed }) => [
                      styles.option,
                      { borderTopColor: t.line, borderTopWidth: i === 0 ? 0 : StyleSheet.hairlineWidth },
                      pressed && { opacity: 0.5 },
                    ]}>
                    <Text style={[styles.optionText, { color: o.danger ? t.red : o.lit ? t.litText : t.text }]}>{o.label}</Text>
                  </Pressable>
                ))}
              </View>
              <Pressable onPress={close} style={[styles.cancel, { borderColor: t.line2 }]}>
                <Text style={[styles.cancelText, { color: t.sub }]}>취소</Text>
              </Pressable>
            </>
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  dim: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'flex-end' },
  sheet: {
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 26,
    paddingTop: 24,
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
  },
  title: { fontSize: 17, fontWeight: '500' },
  message: { fontSize: 13, marginTop: 6 },
  option: { paddingVertical: 16 },
  optionText: { fontSize: 16 },
  cancel: { marginTop: 10, height: 48, borderRadius: 24, borderWidth: StyleSheet.hairlineWidth * 2, alignItems: 'center', justifyContent: 'center' },
  cancelText: { fontSize: 14 },
});
