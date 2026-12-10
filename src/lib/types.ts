export type Status = 'interest' | 'applied' | 'waiting' | 'passed' | 'failed';

export type DateValue =
  | { kind: 'date'; date: string }
  | { kind: 'tbd' }
  | { kind: 'none' };

export type Activity = { id: string; name: string; date: string };

export type Posting = {
  id: string;
  title: string;
  host: string;
  category: string;
  link: string;
  status: Status;
  colorIndex: number;
  deadline: string;
  docResult: DateValue;
  interview: DateValue;
  finalResult: DateValue;
  activities: Activity[];
  memo: string;
  done: boolean;
  createdAt: number;
  /** 언제 지원·합격·완료했는지 (나의 길 타임라인용) */
  appliedAt?: number;
  passedAt?: number;
  doneAt?: number;
  /** 합격한 활동에서 쌓은 역량 */
  skills?: string[];
  /** 링·레일에 쓰는 짧은 이름 (없으면 자동으로 줄임) */
  shortName?: string;
  /** 일정별 준비 단계 진행 (일정 key → 끝낸 단계 수) */
  prep?: Record<string, number>;
};

/** 내년에도 열릴 것 같은 공고 예고 */
export type Forecast = {
  id: string;
  postingId: string;
  title: string;
  host: string;
  category: string;
  link: string;
  /** 작년 마감일에 1년을 더한 예상 날짜 */
  date: string;
};

/** 역량 태그 */
export const SKILLS = ['기획', '마케팅', '데이터', '개발', '디자인', '콘텐츠', '금융', '연구', '봉사', '교육', '리더십', '협업', '발표', '글쓰기'];

/** 관심 분야 → 그 분야에서 쌓이는 역량 */
export const FIELD_SKILL: Record<string, string> = {
  '마케팅/광고': '마케팅',
  '기획/전략': '기획',
  '개발/IT': '개발',
  '데이터/AI': '데이터',
  디자인: '디자인',
  '금융/경제': '금융',
  반도체: '연구',
  '콘텐츠/미디어': '콘텐츠',
  사회공헌: '봉사',
  교육: '교육',
};

export type Schedule = {
  key: string;
  postingId: string;
  postingTitle: string;
  colorIndex: number;
  /** 학교 일정(과제·시험·학사일정)인지 */
  school?: boolean;
  label: string;
  value: DateValue;
};

export const APPLY_CATEGORIES = ['대외활동', '공모전', '서포터즈', '인턴', '채용', '장학금', '교내 프로그램', '기타'];
export const SCHOOL_CATEGORIES = ['과제', '시험', '수강신청', '학사일정'];
export const CATEGORIES = [...APPLY_CATEGORIES, ...SCHOOL_CATEGORIES];

/** 학교 마감(과제·시험 등)은 지원 단계 없이 마감과 완료만 관리한다 */
export const isSchool = (category: string) => SCHOOL_CATEGORIES.includes(category);
