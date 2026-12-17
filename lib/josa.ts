// 이름 뒤 목적격 조사: 마지막 글자의 받침에 따라 "을"/"를". 한글이 아니면 "을(를)" (decisions.md D-018)
export function eulReul(name: string): string {
  const last = name.trim().slice(-1);
  const code = last.charCodeAt(0) - 0xac00;
  if (code < 0 || code > 11171) return "을(를)";
  return code % 28 === 0 ? "를" : "을";
}

// "~로/~으로": 받침이 없거나 ㄹ이면 "로", 있으면 "으로". 숫자로 끝나면 읽는 소리로 정한다
// (여행 제목 "일본 1/27" → "로", "일본 1/20"(이십) → "으로"). 그 밖의 글자는 "(으)로" (decisions.md D-025, S-03은 D-033)
export function roEuro(word: string): string {
  const last = word.trim().slice(-1);
  if (/[0-9]/.test(last)) return "036".includes(last) ? "으로" : "로"; // 0은 끝자리 '십'(10, 20, 30). 3 삼, 6 육만 받침이 있다
  const code = last.charCodeAt(0) - 0xac00;
  if (code < 0 || code > 11171) return "(으)로";
  const jong = code % 28;
  return jong === 0 || jong === 8 ? "로" : "으로";
}
