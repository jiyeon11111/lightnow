import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Text } from '@/components/ln/text';
import { BigTitle, Caps, ErrorText, GlowDot, LineField, OutlineButton, UnderlineTabs } from '@/components/ln/ui';
import { autofillFromLink } from '@/lib/autofill';
import { useT } from '@/lib/colors';
import { isValidYmd } from '@/lib/date';
import { useStore } from '@/lib/store';
import { APPLY_CATEGORIES, SCHOOL_CATEGORIES, isSchool } from '@/lib/types';

const isUrl = (s: string) => /^https?:\/\/\S+\.\S+/.test(s.trim());
type Kind = 'apply' | 'school';

export default function NewLight() {
  const t = useT();
  const { addPosting } = useStore();
  const [kind, setKind] = useState<Kind>('apply');
  const [title, setTitle] = useState('');
  const [host, setHost] = useState('');
  const [category, setCategory] = useState(APPLY_CATEGORIES[0]);
  const [link, setLink] = useState('');
  const [deadline, setDeadline] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState('');
  const [filled, setFilled] = useState(false);

  const switchKind = (k: Kind) => {
    setKind(k);
    setCategory(k === 'apply' ? APPLY_CATEGORIES[0] : SCHOOL_CATEGORIES[0]);
    setError('');
  };

  const runAutofill = async (url: string) => {
    if (!isUrl(url)) {
      setError('링크는 https://로 시작해야 해요');
      return;
    }
    setError('');
    setNotice('');
    setLoading(true);
    const r = await autofillFromLink(url.trim().split(/\s+/)[0]);
    setLoading(false);

    const got: string[] = [];
    if (r.title && !title.trim()) {
      setTitle(r.title);
      got.push('공고명');
    }
    if (r.host && !host.trim()) {
      setHost(r.host);
      got.push('주최');
    }
    if (r.category && !isSchool(r.category)) {
      setCategory(r.category);
      got.push('분야');
    }
    if (r.deadline && !deadline.trim()) {
      setDeadline(r.deadline);
      got.push('마감일');
    }
    setFilled(got.length > 0);
    setNotice(got.length === 0 ? '자동으로 가져오지 못했어요. 직접 입력해 주세요' : `${got.join(', ')}을 채웠어요. 확인해 주세요`);
  };

  const onLinkChange = (v: string) => {
    const pasted = v.length - link.length > 8;
    setLink(v);
    if (pasted && isUrl(v)) runAutofill(v);
  };

  const save = () => {
    if (!title.trim() || !deadline.trim()) {
      setError(kind === 'apply' ? '공고명과 마감일은 꼭 입력해 주세요' : '이름과 마감일은 꼭 입력해 주세요');
      return;
    }
    if (!isValidYmd(deadline.trim())) {
      setError('날짜를 2026-12-10처럼 입력해 주세요');
      return;
    }
    const l = kind === 'apply' ? (link.trim().split(/\s+/)[0] ?? '') : '';
    if (l && !isUrl(l)) {
      setError('링크는 https://로 시작해야 해요');
      return;
    }
    const result = addPosting({ title, host, category, link: l, deadline: deadline.trim() });
    if (!result.ok) {
      setError(result.error);
      return;
    }
    router.replace({ pathname: '/posting/[id]', params: { id: result.id } });
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={{ alignItems: 'flex-end' }}>
          <Pressable onPress={() => router.back()} hitSlop={10}>
            <Caps>닫기</Caps>
          </Pressable>
        </View>
        <BigTitle sub="공고나 마감을 새로 켜요">New light</BigTitle>

        <UnderlineTabs
          options={['apply', 'school'] as const}
          value={kind}
          onChange={switchKind}
          labels={{ apply: '지원 · 공고', school: '학교 · 마감' }}
        />

        {kind === 'apply' && (
          <View style={{ gap: 8 }}>
            <LineField
              label="공고 링크 붙여넣기"
              value={link}
              onChangeText={onLinkChange}
              placeholder="https://"
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
              active={filled}
            />
            <View style={styles.noticeRow}>
              {loading ? (
                <>
                  <ActivityIndicator size="small" color={t.sub} />
                  <Text style={[styles.notice, { color: t.sub }]}>불러오는 중</Text>
                </>
              ) : notice ? (
                <>
                  {filled && <GlowDot size={5} />}
                  <Text style={[styles.notice, { color: t.soft, flex: 1 }]}>{notice}</Text>
                  <Text style={[styles.notice, { color: t.sub }]} onPress={() => runAutofill(link)}>
                    다시
                  </Text>
                </>
              ) : (
                <Text style={[styles.notice, { color: t.muted }]}>링크를 붙여넣으면 아래 칸을 채워요</Text>
              )}
            </View>
          </View>
        )}

        <LineField
          label={kind === 'apply' ? '제목' : '할 일'}
          value={title}
          onChangeText={setTitle}
          placeholder={kind === 'apply' ? 'OO 대학생 서포터즈 5기' : '선형대수 과제 3'}
        />
        <LineField
          label={kind === 'apply' ? '주최' : '과목'}
          value={host}
          onChangeText={setHost}
          placeholder={kind === 'apply' ? 'OO재단' : '선형대수'}
        />
        <View style={{ gap: 12 }}>
          <Caps>분류</Caps>
          <UnderlineTabs
            options={kind === 'apply' ? APPLY_CATEGORIES : SCHOOL_CATEGORIES}
            value={category}
            onChange={setCategory}
          />
        </View>
        <LineField
          label="마감일"
          value={deadline}
          onChangeText={setDeadline}
          placeholder="2026-12-10"
          keyboardType="numbers-and-punctuation"
        />
        <ErrorText>{error}</ErrorText>
        <OutlineButton label="저장" lit onPress={save} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 26, paddingTop: 16, paddingBottom: 60, gap: 26 },
  noticeRow: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 18 },
  notice: { fontSize: 12 },
});
