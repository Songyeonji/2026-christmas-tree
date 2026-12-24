import * as THREE from 'three';
import { GOLDEN, TREE, treeEnvelope, treeRadius } from '@/lib/tree';
import { CHARS, NEEDLES, type Token, type TokenKind, WORDS } from '@/lib/tree-text';

/** 새로고침해도 같은 트리가 나오도록 시드를 고정한 난수. */
export function random(seed: number) {
  let s = seed;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const attr = (data: Float32Array, size: number) => new THREE.BufferAttribute(data, size);

// ---------------------------------------------------------------- 글자 아틀라스

const ATLAS = { width: 2048, height: 1024, font: 54, row: 78, pad: 10 } as const;
const FONT = `700 ${ATLAS.font}px "JetBrains Mono Variable", ui-monospace, monospace`;
const ADVANCE = 0.6; // JetBrains Mono의 글자 폭 / 글자 크기

type Cell = { x: number; y: number; w: number };

/** 글자와 단어를 한 장의 텍스처에 줄 맞춰 채운다. */
const CELLS = (() => {
  const cells = new Map<string, Cell>();
  let x = 0;
  let y = 0;
  for (const text of [...CHARS, ...NEEDLES, ...WORDS.map((w) => w.text)]) {
    if (cells.has(text)) continue;
    const w = Math.ceil(text.length * ATLAS.font * ADVANCE) + ATLAS.pad * 2;
    if (x + w > ATLAS.width) {
      x = 0;
      y += ATLAS.row;
    }
    cells.set(text, { x, y, w });
    x += w;
  }
  return cells;
})();

/** 불꽃놀이처럼 트리 밖에서 글자를 쓸 때의 아틀라스 칸. */
export function atlasCell(text: string) {
  const { x, y, w } = CELLS.get(text) as Cell;
  return {
    uv: [x / ATLAS.width, y / ATLAS.height, w / ATLAS.width, ATLAS.row / ATLAS.height] as const,
    aspect: w / ATLAS.row,
  };
}

let atlas: THREE.CanvasTexture | undefined;
export function getAtlas() {
  return (atlas ??= createCodeAtlas());
}

function createCodeAtlas() {
  const canvas = document.createElement('canvas');
  canvas.width = ATLAS.width;
  canvas.height = ATLAS.height;
  const texture = new THREE.CanvasTexture(canvas);
  texture.flipY = false;
  texture.anisotropy = 8;

  const draw = () => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.font = FONT;
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff';
    for (const [text, cell] of CELLS) {
      ctx.fillText(text, cell.x + ATLAS.pad, cell.y + ATLAS.row / 2, cell.w - ATLAS.pad * 2);
    }
    texture.needsUpdate = true;
  };
  draw();
  document.fonts.load(FONT).then(draw, () => {}); // 웹폰트가 늦게 도착하면 다시 그린다
  return texture;
}

// ---------------------------------------------------------------- 글자 트리

/** 낱글자는 초록 계열로 두고, 단어에만 색을 준다. */
const COLORS: Record<TokenKind, string> = {
  char: '#3FA67E',
  spark: '#9BEBC6',
  keyword: '#8FF0C4',
  name: '#C4F5DD',
  call: '#8CD6E6',
  string: '#F0C27A',
};

type Instance = {
  token: Token;
  t: number;
  angle: number;
  radius: number;
  height: number;
  lean: number;
  billboard: number;
  tilt: number;
  brightness: number;
};

const surfaceLean = (t: number) => {
  const slope = (treeRadius(Math.min(t + 0.004, 1)) - treeRadius(t)) / (0.004 * TREE.height);
  return THREE.MathUtils.clamp(-slope, 0, 1.4) * 0.55;
};

/** 층의 아래쪽 끝이 1, 바로 위 가지에 덮인 안쪽이 0. */
const tierEdge = (t: number) => 1 - ((t * TREE.tiers) % 1);

function layoutText(compact: boolean): Instance[] {
  const rand = random(1224);
  const items: Instance[] = [];
  let nextWord = 0;

  // 1. 조금 크게 떠 있는 단어 몇 개. 아래 문자열이 이 자리를 비켜 간다.
  const accents = compact ? 7 : 10;
  for (let i = 0; i < accents; i++) {
    const t = (1 - Math.sqrt(1 - (i + 0.6) / accents)) * 0.8 + 0.03;
    items.push({
      token: WORDS[(i * 7 + 3) % WORDS.length],
      t,
      angle: i * GOLDEN + 0.6,
      radius: treeEnvelope(t) * 0.985,
      height: (0.23 + rand() * 0.09) * (1 - 0.4 * t),
      lean: 0.25,
      billboard: 0,
      tilt: (rand() - 0.5) * 0.12,
      brightness: 1.3,
    });
  }
  const reserved = [...items];
  const covered = (t: number, angle: number, half: number) =>
    reserved.some((word) => {
      const reach = (word.token.text.length * word.height * ADVANCE) / 2 / word.radius + half;
      const turn = Math.abs(Math.atan2(Math.sin(angle - word.angle), Math.cos(angle - word.angle)));
      return turn < reach && Math.abs(t - word.t) * TREE.height < word.height * 0.85;
    });

  // 2. 낱글자를 띄엄띄엄 이은 문자열로 나무를 감는다. 단어는 가끔만 끼운다.
  const lineHeights = compact ? [0.19, 0.25, 0.16, 0.22] : [0.15, 0.2, 0.13, 0.235, 0.165, 0.12, 0.185];
  let y = 0.05;
  for (let line = 0; y < TREE.height * 0.965; line++) {
    const t = y / TREE.height;
    const height = lineHeights[line % lineHeights.length] * (1 - 0.4 * t);
    const radius = Math.max(treeRadius(t), 0.12);
    const edge = tierEdge(t);
    let angle = rand() * Math.PI * 2;
    const end = angle - Math.PI * 2;
    let untilWord = 8 + rand() * 30;

    while (angle > end) {
      const isWord = untilWord-- < 0 && t < 0.86;
      const token: Token = isWord
        ? WORDS[nextWord++ % WORDS.length]
        : { text: CHARS[Math.floor(rand() * CHARS.length)], kind: rand() < 0.1 ? 'spark' : 'char' };
      if (isWord) untilWord = 26 + rand() * 34;

      const size = height * (isWord ? 1.12 : 0.62 + rand() * 0.62);
      const half = (token.text.length * size * ADVANCE) / 2 / radius;
      // 글자 사이가 붙어 한 덩어리로 보이지 않게 간격을 넉넉히 둔다
      const gap = (height * (isWord ? 0.45 : 0.06 + rand() * 0.26)) / radius;
      angle -= half;
      if (covered(t, angle, half)) {
        angle -= half + gap;
        continue;
      }
      items.push({
        token,
        t: THREE.MathUtils.clamp(t + ((rand() - 0.5) * height * (isWord ? 0.1 : 0.55)) / TREE.height, 0.001, 0.985),
        angle,
        radius: radius * (isWord ? 1.02 : 0.95 + rand() * 0.08),
        height: size,
        lean: surfaceLean(t),
        billboard: 0,
        tilt: (rand() - 0.5) * (isWord ? 0.06 : 0.32),
        brightness: isWord ? 1 + rand() * 0.3 : (0.72 + 0.75 * edge ** 1.3) * (0.5 + rand() * 1.15),
      });
      angle -= half + gap;
    }
    y += height * 0.86;
  }

  // 3. 바탕이 비치지 않도록 뒤에 어두운 문자열을 빽빽하게 한 겹 더 깐다
  const backHeight = compact ? 0.2 : 0.155;
  for (let by = 0.02; by < TREE.height * 0.97; by += backHeight * 0.66) {
    const t = by / TREE.height;
    const height = backHeight * (1 - 0.35 * t);
    const radius = Math.max(treeRadius(t) * 0.915, 0.08);
    const step = (height * ADVANCE * 0.98) / radius;
    const offset = rand() * Math.PI * 2;
    for (let i = 0; i < Math.ceil((Math.PI * 2) / step); i++) {
      items.push({
        token: { text: CHARS[Math.floor(rand() * CHARS.length)], kind: 'char' },
        t,
        angle: offset - i * step,
        radius: radius * (0.99 + rand() * 0.03),
        height: height * (0.9 + rand() * 0.45),
        lean: surfaceLean(t),
        billboard: 0,
        tilt: (rand() - 0.5) * 0.25,
        brightness: (0.26 + 0.3 * tierEdge(t)) * (0.6 + rand() * 0.8),
      });
    }
  }

  // 4. 가지 끝에 잎처럼 흩어지는 작은 기호
  const needles = compact ? 2800 : 6400;
  for (let i = 0; i < needles; i++) {
    const u = 1 - Math.sqrt(1 - (i + 0.5) / needles);
    const tier = Math.floor(u * TREE.tiers);
    // 대부분을 층의 아래쪽 끝으로 모아 가지 모양을 살린다
    const t = Math.min(rand() < 0.74 ? (tier + rand() ** 2.4 * 0.5) / TREE.tiers : u, 0.985);
    items.push({
      token: { text: NEEDLES[Math.floor(rand() * NEEDLES.length)], kind: rand() < 0.12 ? 'spark' : 'char' },
      t,
      angle: i * GOLDEN + rand() * 0.3,
      radius: treeRadius(t) * (0.92 + rand() * 0.17),
      height: (compact ? 0.1 : 0.06) + rand() ** 2 * 0.09,
      lean: 0,
      billboard: 1,
      tilt: (rand() - 0.5) * 1.1,
      brightness: 0.45 + rand() ** 1.4 * 1.4,
    });
  }
  return items;
}

export function createCodeGeometry(compact: boolean) {
  const items = layoutText(compact);
  const rand = random(77);
  const n = items.length;
  const position = new Float32Array(n * 3);
  const scatter = new Float32Array(n * 3);
  const color = new Float32Array(n * 3);
  const cell = new Float32Array(n * 4);
  const size = new Float32Array(n * 2);
  const pose = new Float32Array(n * 4);
  const fx = new Float32Array(n * 2);
  const frost = new THREE.Color('#EAF6F4');
  const c = new THREE.Color();

  items.forEach((item, i) => {
    const { token, angle, radius, t, height } = item;
    position.set([Math.cos(angle) * radius, t * TREE.height, Math.sin(angle) * radius], i * 3);
    const sr = 3.5 + rand() * 9;
    const sa = rand() * Math.PI * 2;
    scatter.set([Math.cos(sa) * sr, rand() * 11 - 1, Math.sin(sa) * sr], i * 3);

    // 가지 끝의 잎 일부에는 눈이 앉는다
    const frosted = item.billboard === 1 && rand() < 0.06 + 0.26 * tierEdge(t) ** 3;
    c.copy(frosted ? frost : new THREE.Color(COLORS[token.kind])).multiplyScalar(Math.min(item.brightness, 1.35) * (frosted ? 0.8 : 1));
    // 전구와 별만 번지도록 글자는 Bloom 기준 밝기 아래에 둔다
    const peak = Math.max(c.r, c.g, c.b);
    if (peak > 0.96) c.multiplyScalar(0.96 / peak);
    color.set([c.r, c.g, c.b], i * 3);

    const rect = CELLS.get(token.text) as Cell;
    cell.set([rect.x / ATLAS.width, rect.y / ATLAS.height, rect.w / ATLAS.width, ATLAS.row / ATLAS.height], i * 4);
    size.set([(rect.w / ATLAS.font) * height, (ATLAS.row / ATLAS.font) * height], i * 2);
    pose.set([angle, item.lean, item.billboard, item.tilt], i * 4);
    fx.set([t, rand()], i * 2);
  });

  const quad = new THREE.PlaneGeometry(1, 1);
  const g = new THREE.InstancedBufferGeometry();
  g.index = quad.index;
  g.setAttribute('position', quad.getAttribute('position'));
  g.setAttribute('uv', quad.getAttribute('uv'));
  const instanced = (data: Float32Array, itemSize: number) => new THREE.InstancedBufferAttribute(data, itemSize);
  g.setAttribute('aPosition', instanced(position, 3));
  g.setAttribute('aScatter', instanced(scatter, 3));
  g.setAttribute('aColor', instanced(color, 3));
  g.setAttribute('aCell', instanced(cell, 4));
  g.setAttribute('aSize', instanced(size, 2));
  g.setAttribute('aPose', instanced(pose, 4));
  g.setAttribute('aFx', instanced(fx, 2));
  g.instanceCount = n;
  return g;
}

/** 뒤편 글자와 구슬을 가리는 안쪽 몸통. */
export function createCoreGeometry() {
  const points: THREE.Vector2[] = [];
  for (let i = 0; i <= 140; i++) {
    const t = Math.min(i / 140, 0.999);
    points.push(new THREE.Vector2(treeRadius(t) * 0.88, t * TREE.height));
  }
  return new THREE.LatheGeometry(points, 56);
}

// ---------------------------------------------------------------- 전구 줄

const TURNS = 6.5;

function garlandPoint(t: number) {
  const a = t * Math.PI * 2 * TURNS;
  const r = treeEnvelope(t) + 0.05;
  // 고리마다 살짝 처지게
  const sag = Math.sin(a * 5) * 0.05 * (1 - t);
  return new THREE.Vector3(Math.cos(a) * r, t * TREE.height + 0.1 + sag, Math.sin(a) * r);
}

export function createLightsGeometry(count: number) {
  const rand = random(25);
  const position = new Float32Array(count * 3);
  const seed = new Float32Array(count);
  const along = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const u = (i + 0.5) / count;
    const t = (1 - Math.sqrt(1 - u)) * 0.98; // 간격을 고르게
    garlandPoint(t).toArray(position, i * 3);
    seed[i] = rand();
    along[i] = u;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', attr(position, 3));
  g.setAttribute('aSeed', attr(seed, 1));
  g.setAttribute('aAlong', attr(along, 1));
  return g;
}

export function createWireGeometry() {
  const points = Array.from({ length: 420 }, (_, i) => garlandPoint((1 - Math.sqrt(1 - i / 420)) * 0.98));
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 900, 0.013, 5);
}

// ---------------------------------------------------------------- 눈과 별

export const SNOW_HEIGHT = 17;

export function createSnowGeometry(count: number) {
  const rand = random(7);
  const position = new Float32Array(count * 3);
  const speed = new Float32Array(count);
  const seed = new Float32Array(count);
  const size = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    position.set([(rand() - 0.5) * 40, rand() * SNOW_HEIGHT, 15 - rand() * 32], i * 3);
    size[i] = 0.025 + rand() ** 3 * 0.085;
    speed[i] = 0.3 + rand() * 0.35 + size[i] * 3; // 큰 눈송이가 조금 더 빨리 내린다
    seed[i] = rand() * Math.PI * 2;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', attr(position, 3));
  g.setAttribute('aSpeed', attr(speed, 1));
  g.setAttribute('aSeed', attr(seed, 1));
  g.setAttribute('aSize', attr(size, 1));
  return g;
}

export function createStarGeometry() {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? 0.42 : 0.18;
    const a = Math.PI / 2 + (i * Math.PI) / 5;
    if (i === 0) shape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  shape.closePath();
  const g = new THREE.ExtrudeGeometry(shape, { depth: 0.08, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.04, bevelSegments: 1 });
  g.center();
  return g;
}

/** 밝기가 1을 넘어야 Bloom에 잡히므로, 색조는 두고 밝기만 맞춘다. */
export function glow(hex: string, luminance: number, saturation = 1) {
  const c = new THREE.Color(hex);
  c.setRGB(c.r ** saturation, c.g ** saturation, c.b ** saturation);
  return c.multiplyScalar(luminance / (0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b));
}
