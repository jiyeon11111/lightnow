import { FIELD_SKILL } from './types';

/**
 * LightNow Picks: 직접 고른 추천 공고 후보 (매주 10개 정도 교체).
 * 사용자가 INTRO에서 고른 분야/형태와 겹치는 순으로 3개를 홈에 보여준다.
 * fields가 비어 있으면 분야 상관없이 누구에게나 맞는 공고(장학금 등).
 * 날짜는 각 링커리어 공고의 접수기간 기준 (2026-12-08 확인).
 */
export type Pick = {
  title: string;
  host: string;
  category: string;
  link: string;
  deadline: string;
  fields: string[];
  /** 졸업(예정)자만 지원 가능한 공고 */
  seniorOnly?: boolean;
};

/**
 * 서버(Supabase)에 연결돼 있으면 lib/remote.ts가 앱 시작 때 PICKS와 week를 서버 값으로 바꿔 넣는다.
 * 아래 값은 서버가 없거나 연결이 안 될 때 쓰는 기본값이다.
 */
export const PICKS_META = { week: 'DEC W2' };
export const PICKS: Pick[] = [
  // 누구에게나
  { title: '2027 에몬스 장학생 19기', host: '에몬스가구', category: '장학금',
    link: 'https://linkareer.com/activity/366054', deadline: '2027-01-08', fields: [] },
  // 이공계 장학금 (학교 추천 방식이라 학교별 마감이 다름. 한국외대 공지 기준 12/18)
  { title: '2027학년도 운해장학재단 장학생', host: '운해장학재단', category: '장학금',
    link: 'https://community.linkareer.com/honeytips/2471127', deadline: '2026-12-18',
    fields: ['반도체', '개발/IT', '데이터/AI'] },
  // 인턴
  { title: '2027년 상반기 체험형 인턴', host: '헨켈코리아', category: '인턴',
    link: 'https://linkareer.com/activity/369467', deadline: '2026-12-22',
    fields: ['기획/전략', '마케팅/광고', '금융/경제'], seniorOnly: true },
  { title: '데이터 사업 PM 인턴', host: '플리토', category: '인턴',
    link: 'https://linkareer.com/activity/369243', deadline: '2026-12-13',
    fields: ['데이터/AI', '기획/전략'] },
  { title: '2027년 신입사원 공개채용 (채용연계형 인턴)', host: '하나손해보험', category: '인턴',
    link: 'https://linkareer.com/activity/367821', deadline: '2026-12-13',
    fields: ['금융/경제', '데이터/AI', '개발/IT'], seniorOnly: true },
  // 콘텐츠·마케팅
  { title: '유니즈 크리에이터 1기', host: '에브리유니즈', category: '대외활동',
    link: 'https://linkareer.com/activity/369521', deadline: '2026-12-20',
    fields: ['콘텐츠/미디어', '마케팅/광고', '디자인'] },
  { title: '제38기 대법원 대학생 기자단', host: '대법원', category: '대외활동',
    link: 'https://linkareer.com/activity/366670', deadline: '2026-12-15',
    fields: ['콘텐츠/미디어'] },
  { title: 'UGC 크리에이터 1기', host: 'UGC Ninja', category: '대외활동',
    link: 'https://linkareer.com/activity/367065', deadline: '2026-12-26',
    fields: ['콘텐츠/미디어', '마케팅/광고'] },
  // 사회공헌·교육
  { title: '지역밀착형 사회문제 해결지원 프로젝트', host: '더컴퍼니씨 · 대구', category: '공모전',
    link: 'https://linkareer.com/activity/366955', deadline: '2026-12-27',
    fields: ['사회공헌', '기획/전략'] },
  { title: '대학생 프로젝트 봉사단 WE DO', host: 'WE DO · 서울', category: '대외활동',
    link: 'https://linkareer.com/activity/327613', deadline: '2026-12-31',
    fields: ['사회공헌', '교육'] },
  { title: '교육봉사단체 우리누리 19기 멘토', host: '세종 우리누리 · 세종', category: '대외활동',
    link: 'https://linkareer.com/activity/350100', deadline: '2027-01-01',
    fields: ['교육', '사회공헌'] },
];

/** 분야가 겹칠수록 +2, 형태가 맞으면 +1, 분야 무관 공고는 +1, 비어 있는 역량 분야면 +1. 같으면 마감 빠른 순 */
export function picksFor(
  fields: string[],
  kinds: string[],
  isOpen: (deadline: string) => boolean,
  grade = '',
  gaps: string[] = [],
  limit = 3,
  pool: Pick[] = PICKS,
) {
  const senior = grade === '' || grade === '4학년 이상';
  const score = (p: Pick) =>
    (p.fields.length === 0 ? 1 : p.fields.filter((f) => fields.includes(f)).length * 2) +
    (kinds.includes(p.category) ? 1 : 0) +
    // 아직 역량이 비어 있는 관심 분야면 한 번 더 밀어준다
    p.fields.filter((f) => gaps.includes(f)).length;
  return pool.filter((p) => isOpen(p.deadline) && (senior || !p.seniorOnly))
    .map((p) => ({ ...p, score: score(p) }))
    .sort((a, b) => b.score - a.score || a.deadline.localeCompare(b.deadline))
    .slice(0, limit);
}

/** 이 공고가 나한테 맞는 이유 (점수 근거를 그대로 말로). 카드와 TOP PICK이 같이 쓴다 */
export function reasonsFor(p: Pick, fields: string[], kinds: string[], gaps: string[] = []) {
  const out: string[] = [];
  const hit = p.fields.find((f) => fields.includes(f));
  if (p.fields.length === 0) out.push('누구나 지원');
  else if (hit) out.push(`${hit} 분야`);
  if (kinds.includes(p.category)) out.push(`${p.category} 희망`);
  const gap = p.fields.find((f) => gaps.includes(f));
  if (gap && FIELD_SKILL[gap]) out.push(`${FIELD_SKILL[gap]} 역량 채우기`);
  return out.slice(0, 2);
}
