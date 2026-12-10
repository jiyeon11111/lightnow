/** 이름 뒤 주격 조사: 받침 있으면 '이', 없으면 '가' (지연이, 민수가) */
export function subj(name: string) {
  const c = name.charCodeAt(name.length - 1);
  if (c < 0xac00 || c > 0xd7a3) return `${name}이`;
  return (c - 0xac00) % 28 ? `${name}이` : `${name}가`;
}
