export type TokenKind = 'keyword' | 'name' | 'call' | 'string' | 'number' | 'comment' | 'punct';
export type Token = { text: string; kind: TokenKind };

/** 트리를 감는 코드. 줄 순서대로 바닥부터 이어 붙인다. */
const SOURCE = `
import { snow, lights } from 'winter';
import type { Wish } from './wishes';
const tree = new Tree({ height: 8, tiers: 7 });
export async function christmas() {
await snow.fall({ speed: 0.4 });
for (const wish of wishes) { tree.hang(wish); }
return <Star glow={true} />;
}
const lights = useMemo(() => spiral(260), []);
useEffect(() => { carol.play(); }, [night]);
if (everyone.isHome) return 'merry';
// TODO: be kind
type Gift = { from: string; to: Friend[] };
const warm = await Promise.all(family.map(hug));
git commit -m 'feat: hope'
tree.on('click', (e) => open(e.wish));
while (snowing) { cocoa.refill(); }
try { sleep(8); } catch { nap(); }
export default christmas;
npm run christmas
// no bugs tonight
let peace: World = { onEarth: true };
wishes.filter(Boolean).sort(byStar);
`;

const KEYWORDS = new Set(
  'import from type const new export async function await for of return if while try catch default let true git npm run'.split(' '),
);

export function tokenize(source: string): Token[] {
  const tokens: Token[] = [];
  for (const line of source.trim().split('\n')) {
    if (line.startsWith('//')) {
      tokens.push({ text: line, kind: 'comment' });
      continue;
    }
    for (const match of line.matchAll(/'[^']*'|[A-Za-z_][\w]*|\d+(?:\.\d+)?|=>|\/>|[^\s\w']{1,3}/g)) {
      const text = match[0];
      const next = line[match.index + text.length];
      let kind: TokenKind = 'punct';
      if (text.startsWith("'")) kind = 'string';
      else if (/^\d/.test(text)) kind = 'number';
      else if (KEYWORDS.has(text)) kind = 'keyword';
      else if (/^\w/.test(text)) kind = next === '(' ? 'call' : 'name';
      tokens.push({ text, kind });
    }
  }
  return tokens;
}

export const CODE = tokenize(SOURCE);

/** 가지 사이에 크게 띄우는 말. */
export const HEADLINES: Token[] = [
  { text: '<Tree />', kind: 'name' },
  { text: 'git push', kind: 'keyword' },
  { text: 'await', kind: 'keyword' },
  { text: "'merry'", kind: 'string' },
  { text: 'snow()', kind: 'call' },
  { text: 'const', kind: 'keyword' },
  { text: '() => {}', kind: 'punct' },
  { text: 'return', kind: 'keyword' },
  { text: 'wish[]', kind: 'name' },
  { text: 'npm run', kind: 'keyword' },
];

/** 잎처럼 촘촘히 뿌리는 기호. */
export const NEEDLES: Token[] = ['{', '}', '<', '>', ';', '=', '(', ')', '[', ']', '/', '*', '=>', '&&', '#', '$'].map(
  (text) => ({ text, kind: 'punct' }),
);
