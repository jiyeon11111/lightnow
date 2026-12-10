import type { DatedSchedule } from './store';
import { diffDays } from './date';
import type { Posting } from './types';

/**
 * 홈 링의 규칙.
 * - 링이 차는 기준: 시간이 아니라 일정마다의 준비 단계
 * - 링에 띄울 일정: 날짜 - 준비에 걸리는 날(리드타임)이 가장 이른 것. 준비를 다 끝낸 일정은 건너뜀
 */
export type PrepKind = 'school' | 'apply' | 'interview' | 'result' | 'activity';

export function prepKind(s: DatedSchedule): PrepKind {
  if (s.school) return 'school';
  if (s.key.endsWith('-deadline')) return 'apply';
  if (s.key.endsWith('-interview')) return 'interview';
  if (s.key.endsWith('-doc') || s.key.endsWith('-final')) return 'result';
  return 'activity';
}

export const STEPS: Record<PrepKind, string[]> = {
  school: ['공부 시작', '복습', '끝'],
  apply: ['공고 읽기', '자소서 초안', '다듬기', '제출'],
  interview: ['예상 질문', '연습', '면접 보기'],
  result: ['결과 확인'],
  activity: ['준비', '참여'],
};

/** 준비에 며칠 걸리는지: 이만큼 앞당겨서 링에 올린다 */
const LEAD: Record<PrepKind, number> = { school: 3, apply: 5, interview: 3, result: 0, activity: 1 };

/** 시험이 아닌 학사 일정(방학 시작, 성적 공개 등)은 확인 한 번이면 끝 */
const isExam = (s: DatedSchedule) => /시험|퀴즈|과제|발표|제출/.test(`${s.label} ${s.postingTitle}`);
export const stepsOf = (s: DatedSchedule) => (prepKind(s) === 'school' && !isExam(s) ? ['확인'] : STEPS[prepKind(s)]);

/** 버튼에 쓰는 말: 명사로 짧게 */
const DONE: Record<string, string> = {
  '공부 시작': '공부 시작',
  복습: '복습 완료',
  끝: '시험 끝',
  확인: '확인 완료',
  '공고 읽기': '공고 읽기 완료',
  '자소서 초안': '초안 완료',
  다듬기: '다듬기 완료',
  제출: '제출 완료',
  '예상 질문': '질문 정리 완료',
  연습: '연습 완료',
  '면접 보기': '면접 완료',
  '결과 확인': '결과 확인',
  준비: '준비 완료',
  참여: '참여 완료',
};
export const doneLabel = (step: string) => DONE[step] ?? `${step} 완료`;
export const doneOf = (p: Posting | undefined, s: DatedSchedule) => Math.min(p?.prep?.[s.key] ?? 0, stepsOf(s).length);

/** 링 후보: 오늘 이후, 준비가 남은 공고·활동 일정. 담기만 한 공고는 마감 14일 안부터 */
export function ringCandidates(list: DatedSchedule[], postings: Posting[]) {
  return list.filter((s) => {
    const d = diffDays(s.date);
    if (d < 0) return false;
    // 링은 미래를 위한 일만: 학사 일정은 궤도의 흐린 점으로만
    if (s.school) return false;
    const p = postings.find((x) => x.id === s.postingId);
    if (doneOf(p, s) >= stepsOf(s).length) return false;
    if (p && p.status === 'interest' && d > 14) return false;
    return true;
  });
}

/** 지금 가장 먼저 손대야 할 일정 */
export function pickFocus(list: DatedSchedule[], postings: Posting[]) {
  const c = ringCandidates(list, postings);
  return [...c].sort((a, b) => diffDays(a.date) - LEAD[prepKind(a)] - (diffDays(b.date) - LEAD[prepKind(b)]) || a.date.localeCompare(b.date))[0] ?? null;
}

/** 긴 이름 줄이기: 연도·회차·'모집/공고' 같은 말을 떼고, 그래도 길면 자른다 */
export function shortName(p: Pick<Posting, 'title' | 'shortName'>, max = 10) {
  if (p.shortName?.trim()) return p.shortName.trim();
  let n = p.title
    .replace(/\(.*?\)|\[.*?\]/g, ' ')
    .replace(/20\d\d(학년도|년도|년)?/g, ' ')
    .replace(/제?\s?\d+\s?(회|기|차)/g, ' ')
    .replace(/(모집|공고|선발|안내|신청)(\s|$)/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!n) n = p.title.trim();
  return n.length > max ? `${n.slice(0, max - 1)}…` : n;
}
