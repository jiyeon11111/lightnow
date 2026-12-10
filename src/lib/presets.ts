/**
 * 학교 학사일정 프리셋.
 * 국민대: www.kookmin.ac.kr 학사일정 페이지 기준 (2026-12-08 확인). 학교 사정으로 바뀔 수 있음.
 * 포스텍: gradsemi.postech.ac.kr 학사안내의 2학기 기말고사 일정 기준 (2026-12-08 확인).
 */
export type PresetItem = { title: string; category: string; deadline: string };
export type School = { id: string; name: string; source: string; items: PresetItem[] };

export const SCHOOLS: School[] = [
  {
    id: 'kookmin',
    name: '국민대학교',
    source: 'kookmin.ac.kr 학사일정',
    items: [
      { title: '2학기 기말시험 끝', category: '시험', deadline: '2026-12-14' },
      { title: '동계방학 시작', category: '학사일정', deadline: '2026-12-22' },
      { title: '2학기 성적 이의신청·정정 마감', category: '학사일정', deadline: '2026-12-28' },
      { title: '동계 계절학기 수업 끝', category: '학사일정', deadline: '2027-01-13' },
      { title: '2027-1학기 휴학·복학 신청 마감', category: '학사일정', deadline: '2027-01-22' },
      { title: '2027-1학기 수강신청 시작', category: '수강신청', deadline: '2027-02-11' },
      { title: '2027-1학기 등록 마감', category: '학사일정', deadline: '2027-02-26' },
    ],
  },
  {
    id: 'postech',
    name: '포항공과대학교 (POSTECH)',
    source: 'postech.ac.kr 학사안내',
    items: [
      { title: '2학기 기말고사 시작', category: '시험', deadline: '2026-12-21' },
      { title: '2학기 기말고사 끝', category: '시험', deadline: '2026-12-24' },
    ],
  },
];

/** 다음에 추가할 학교들 (아직 데이터 없음) */
export const SOON_SCHOOLS = ['연세대학교', '고려대학교', '성균관대학교', '한양대학교'];
