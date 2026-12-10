import type { Posting } from './types';

/**
 * 시연용 예시 기록: 지난 학기와 이번 학기에 걸쳐 도전·합격·끝낸 마감·회고가 고루 있게.
 * link가 'sample:'로 시작해서 나중에 한 번에 지울 수 있다.
 */
const at = (ymd: string) => new Date(`${ymd}T12:00:00`).getTime();
const tbd = { kind: 'tbd' } as const;

type Seed = {
  key: string;
  title: string;
  host: string;
  category: string;
  status: Posting['status'];
  deadline: string;
  applied?: string;
  passed?: string;
  done?: string;
  skills?: string[];
  memo?: string;
  activities?: { name: string; date: string }[];
};

/** 기준 연도(올해)로 날짜를 만든다. 1학기 3~6월, 2학기 9~12월 */
function seeds(y: number): Seed[] {
  return [
    // 지난(1)학기
    { key: 'press', title: '대학생 콘텐츠 기자단 7기', host: '콘텐츠 플랫폼', category: '대외활동', status: 'passed', deadline: `${y}-03-08`, applied: `${y}-03-05`, passed: `${y}-03-20`, skills: ['글쓰기', '콘텐츠'], memo: '팀으로 매주 콘텐츠를 발행하면서 마감 지키는 법을 배움' },
    { key: 'datacon', title: '공공데이터 분석 공모전', host: '데이터 진흥원', category: '공모전', status: 'failed', deadline: `${y}-05-10`, applied: `${y}-05-09` },
    { key: 'mid1', title: '1학기 중간고사 끝', host: '학교', category: '시험', status: 'interest', deadline: `${y}-04-24`, done: `${y}-04-24` },
    { key: 'final1', title: '1학기 기말고사 끝', host: '학교', category: '시험', status: 'interest', deadline: `${y}-06-19`, done: `${y}-06-19` },
    // 이번(2)학기
    { key: 'pm', title: '데이터 사업 PM 인턴', host: 'AI 데이터 기업', category: '인턴', status: 'passed', deadline: `${y}-11-05`, applied: `${y}-11-04`, passed: `${y}-11-20`, skills: ['기획', '데이터'], memo: '데이터 라벨링 프로젝트 일정을 처음으로 내가 짜 봄', activities: [{ name: '첫 출근', date: `${y}-12-01` }] },
    { key: 'idea', title: '기후변화대응 아이디어 공모전 장려상', host: '교내', category: '공모전', status: 'passed', deadline: `${y}-11-14`, applied: `${y}-11-13`, passed: `${y}-11-28`, skills: ['기획', '발표'], memo: '처음 받은 상. 아이디어를 숫자로 설명하는 게 통했다' },
    { key: 'supporters', title: '증권사 커뮤니티 서포터즈', host: '증권사', category: '서포터즈', status: 'failed', deadline: `${y}-09-14`, applied: `${y}-09-13` },
    { key: 'fin', title: '금융 콘텐츠 크리에이터 랩', host: '보험사', category: '대외활동', status: 'waiting', deadline: `${y}-10-19`, applied: `${y}-10-18` },
    { key: 'mid2', title: '2학기 중간고사 끝', host: '학교', category: '시험', status: 'interest', deadline: `${y}-10-24`, done: `${y}-10-24` },
    { key: 'proj', title: '기말 팀 프로젝트 제출', host: '학교', category: '과제', status: 'interest', deadline: `${y}-12-05`, done: `${y}-12-05` },
  ];
}

export function samplePostings(startColor: number): Posting[] {
  const y = new Date().getFullYear();
  return seeds(y).map((s, i) => ({
    id: `sample-${s.key}`,
    title: s.title,
    host: s.host,
    category: s.category,
    link: `sample:${s.key}`,
    status: s.status,
    colorIndex: startColor + i,
    deadline: s.deadline,
    docResult: tbd,
    interview: tbd,
    finalResult: tbd,
    activities: (s.activities ?? []).map((a, k) => ({ ...a, id: `sample-${s.key}-a${k}` })),
    memo: s.memo ?? '',
    done: !!s.done,
    createdAt: at(s.applied ?? s.done ?? s.deadline) - 86400000 * 3,
    appliedAt: s.applied ? at(s.applied) : undefined,
    passedAt: s.passed ? at(s.passed) : undefined,
    doneAt: s.done ? at(s.done) : undefined,
    skills: s.skills,
  }));
}

export const isSample = (p: Posting) => p.link.startsWith('sample:');
