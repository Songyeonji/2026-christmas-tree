// 트리에 달지 않을 표현. 필요하면 여기에 추가한다.
const BLOCKED: RegExp[] = [
  /(?<![다혹역])시발(?![점역])/, // "다시발표", "시발점"은 통과
  /씨발|씨팔|ㅅㅂ|ㅆㅂ/,
  /병신|ㅂㅅ|ㅄ/,
  /개새끼|좆|지랄|느금마|니애미/,
  /\bfuck|\bshit\b|\bbitch/i,
  /https?:\/\/|www\./i, // 홍보 링크
  /01[016789][-.\s]?\d{3,4}[-.\s]?\d{4}/, // 휴대폰 번호
];

/** 글자 사이에 끼운 기호는 지우고 검사한다. 띄어쓰기는 "다시 발레" 같은 문장 때문에 남긴다. */
export function isBlocked(...texts: string[]) {
  return texts.some((text) => {
    const squashed = text.replace(/(?<=[ㄱ-ㅎ가-힣])[\d.,*~!@^_\-]+(?=[ㄱ-ㅎ가-힣])/g, '');
    return BLOCKED.some((re) => re.test(text) || re.test(squashed));
  });
}
