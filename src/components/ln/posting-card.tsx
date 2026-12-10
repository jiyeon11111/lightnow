import { router } from 'expo-router';

import { STATUS } from '@/lib/colors';
import { diffDays, formatKo } from '@/lib/date';
import { schedulesOf, useStore } from '@/lib/store';
import { isSchool, type Posting } from '@/lib/types';

import { pickStatus } from './status-stepper';
import { DDay, Row } from './ui';

export function upcomingOf(p: Posting) {
  const dated = schedulesOf(p)
    .filter((s) => s.value.kind === 'date')
    .map((s) => ({ label: s.label, date: (s.value as { date: string }).date }))
    .sort((a, b) => a.date.localeCompare(b.date));
  return dated.find((s) => diffDays(s.date) >= 0) ?? dated[dated.length - 1] ?? null;
}

export function statusText(p: Posting) {
  if (isSchool(p.category)) return p.done ? '완료' : p.category;
  return STATUS[p.status].label;
}

export function PostingRow({ posting, glow, last }: { posting: Posting; glow?: boolean; last?: boolean }) {
  const { updatePosting } = useStore();
  const next = upcomingOf(posting);
  const school = isSchool(posting.category);
  return (
    <Row
      school={school}
      title={posting.title}
      meta={`${statusText(posting)}${next && !school ? ` · ${next.label} ${formatKo(next.date).slice(5, 10)}` : ''}`}
      right={next && !(school && posting.done) ? <DDay date={next.date} glow={glow} /> : null}
      onPress={() => router.push({ pathname: '/posting/[id]', params: { id: posting.id } })}
      onLongPress={
        school
          ? () => updatePosting(posting.id, { done: !posting.done })
          : () => pickStatus(posting.title, (s) => updatePosting(posting.id, { status: s }))
      }
      last={last}
    />
  );
}
