import { useRef, useState } from 'react';

import { showSheet } from '@/components/ln/sheet';
import { tap } from '@/lib/haptics';
import { useStore } from '@/lib/store';

type Pickable = { title: string; host: string; category: string; link: string; deadline: string };

/**
 * 추천 공고 담기 / 담기 취소.
 * 담기: 빛이 날아간 뒤(0.65초) 저장. 담음을 다시 누르면 취소.
 * 이미 지원·합격처럼 기록이 쌓였으면 지우기 전에 한 번 묻는다.
 */
export function useSaveToggle(savedMsg: string) {
  const { postings, addPosting, deletePosting } = useStore();
  const [fly, setFly] = useState<Record<string, number>>({});
  const [toast, setToast] = useState(0);
  const [msg, setMsg] = useState(savedMsg);
  const pending = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  const isSaved = (link: string) => postings.some((p) => p.link === link) || !!fly[link];

  const unsave = (link: string) => {
    clearTimeout(pending.current[link]);
    const post = postings.find((p) => p.link === link);
    const done = () => {
      if (post) deletePosting(post.id);
      setFly((f) => {
        const next = { ...f };
        delete next[link];
        return next;
      });
      tap();
      setMsg('담기 취소 · 시간 축에서 뺐어요');
      setToast((n) => n + 1);
    };
    const hasHistory = !!post && (post.status !== 'interest' || post.activities.length > 0 || post.memo.trim().length > 0);
    if (hasHistory) {
      showSheet({
        title: '담기를 취소할까요?',
        message: '지원 상태와 기록까지 함께 지워져요.',
        options: [{ label: '취소하고 지우기', danger: true, onPress: done }],
      });
    } else done();
  };

  const toggle = (p: Pickable) => {
    if (isSaved(p.link)) return unsave(p.link);
    setFly((f) => ({ ...f, [p.link]: Date.now() }));
    setMsg(savedMsg);
    setToast((n) => n + 1);
    pending.current[p.link] = setTimeout(
      () => addPosting({ title: p.title, host: p.host, category: p.category, link: p.link, deadline: p.deadline }),
      650,
    );
  };

  return { fly, toast, msg, isSaved, toggle };
}
