export type TokenKind = 'char' | 'spark' | 'keyword' | 'name' | 'call' | 'string';
export type Token = { text: string; kind: TokenKind };

/** 트리를 감는 문자열에 쓰는 낱글자. */
export const CHARS = [...'abcdefghijklmnopqrstuvwxyz0123456789{}[]()<>/*+=;:$#&%!?_'];

/** 문자열 사이에 가끔 나타나는 단어. 자유롭게 바꾸거나 더해도 된다. */
export const WORDS: Token[] = [
  { text: 'christmas', kind: 'call' },
  { text: 'wish', kind: 'name' },
  { text: 'snow', kind: 'call' },
  { text: 'merry', kind: 'string' },
  { text: 'const', kind: 'keyword' },
  { text: 'love', kind: 'string' },
  { text: 'await', kind: 'keyword' },
  { text: 'hope', kind: 'string' },
  { text: 'return', kind: 'keyword' },
  { text: 'peace', kind: 'name' },
  { text: 'git push', kind: 'keyword' },
  { text: 'family', kind: 'name' },
  { text: 'carol', kind: 'call' },
  { text: '<Tree />', kind: 'name' },
  { text: 'joy', kind: 'string' },
  { text: 'true', kind: 'keyword' },
  { text: 'friends', kind: 'name' },
  { text: 'noel', kind: 'call' },
];

/** 가지 끝에 잎처럼 흩어지는 기호. */
export const NEEDLES = [...'{}<>;=()[]/*+:'];
