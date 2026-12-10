// 이름 뒤 목적격 조사: 마지막 글자의 받침에 따라 "을"/"를". 한글이 아니면 "을(를)" (decisions.md D-018)
export function eulReul(name: string): string {
  const last = name.trim().slice(-1);
  const code = last.charCodeAt(0) - 0xac00;
  if (code < 0 || code > 11171) return "을(를)";
  return code % 28 === 0 ? "를" : "을";
}
