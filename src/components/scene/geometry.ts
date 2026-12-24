import * as THREE from 'three';
import { CODE, HEADLINES, NEEDLES, type Token, type TokenKind } from '@/lib/code-tokens';
import { GOLDEN, TREE, treeEnvelope, treeRadius } from '@/lib/tree';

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

/** 서로 다른 단어를 한 장의 텍스처에 줄 맞춰 채운다. */
const CELLS = (() => {
  const cells = new Map<string, Cell>();
  let x = 0;
  let y = 0;
  for (const { text } of [...CODE, ...HEADLINES, ...NEEDLES]) {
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

export function createCodeAtlas() {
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

// ---------------------------------------------------------------- 코드 트리

/** 에디터의 구문 강조처럼 종류마다 색이 다르다. 전체 인상은 초록으로 유지한다. */
const SYNTAX: Record<TokenKind, string> = {
  keyword: '#8FF0C4',
  name: '#46B589',
  call: '#8CD6E6',
  string: '#F0C27A',
  number: '#F2A48C',
  comment: '#5F8F8A',
  punct: '#3BA078',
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

function layoutCode(compact: boolean): Instance[] {
  const rand = random(1224);
  const items: Instance[] = [];

  // 1. 소스 코드를 줄마다 다른 글자 크기로 나무에 감는다
  const lineHeights = compact ? [0.2, 0.28, 0.17, 0.34, 0.22] : [0.13, 0.19, 0.115, 0.26, 0.15, 0.1, 0.21, 0.12];
  let cursor = 0;
  let y = 0.04;
  for (let line = 0; y < TREE.height * 0.965; line++) {
    const t = y / TREE.height;
    const height = lineHeights[line % lineHeights.length] * (1 - 0.42 * t);
    const radius = treeRadius(t);
    let angle = rand() * Math.PI * 2;
    const end = angle - Math.PI * 2;
    while (angle > end) {
      const token = CODE[cursor++ % CODE.length];
      const size = height * (0.86 + rand() * 0.3);
      const half = (token.text.length * size * ADVANCE) / 2 / Math.max(radius, 0.12);
      angle -= half;
      const edge = tierEdge(t);
      items.push({
        token,
        t: THREE.MathUtils.clamp(t + (rand() - 0.5) * height * 0.05, 0.001, 0.985),
        angle,
        radius: radius * (0.955 + rand() * 0.07),
        height: size,
        lean: surfaceLean(t),
        billboard: 0,
        tilt: (rand() - 0.5) * 0.1,
        brightness: (0.5 + 0.85 * edge ** 1.4) * (0.6 + rand() * 0.8),
      });
      angle -= half + (height * 0.42) / Math.max(radius, 0.12);
    }
    y += height * 0.94;
  }

  // 2. 가지 끝에 잎처럼 흩어지는 작은 기호
  const needles = compact ? 2600 : 6200;
  for (let i = 0; i < needles; i++) {
    const u = 1 - Math.sqrt(1 - (i + 0.5) / needles);
    const tier = Math.floor(u * TREE.tiers);
    // 절반 이상을 층의 아래쪽 끝으로 모은다
    const t = rand() < 0.62 ? (tier + rand() ** 2.4 * 0.6) / TREE.tiers : u;
    items.push({
      token: NEEDLES[Math.floor(rand() * NEEDLES.length)],
      t: Math.min(t, 0.985),
      angle: i * GOLDEN + rand() * 0.3,
      radius: treeRadius(Math.min(t, 0.985)) * (0.9 + rand() * 0.18),
      height: (compact ? 0.11 : 0.07) + rand() ** 2 * 0.1,
      lean: 0,
      billboard: 1,
      tilt: (rand() - 0.5) * 1.1,
      brightness: 0.45 + rand() ** 1.4 * 1.5,
    });
  }

  // 3. 크게 떠 있는 키워드
  const headlines = compact ? 26 : 44;
  for (let i = 0; i < headlines; i++) {
    const t = (1 - Math.sqrt(1 - (i + 0.6) / headlines)) * 0.86 + 0.015;
    items.push({
      token: HEADLINES[i % HEADLINES.length],
      t,
      angle: i * GOLDEN + 0.6,
      radius: treeEnvelope(t) * 0.99,
      height: (0.24 + rand() * 0.17) * (1 - 0.45 * t),
      lean: 0.25,
      billboard: 0,
      tilt: (rand() - 0.5) * 0.16,
      brightness: 1.05 + rand() * 0.45,
    });
  }
  return items;
}

export function createCodeGeometry(compact: boolean) {
  const items = layoutCode(compact);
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
    c.copy(frosted ? frost : new THREE.Color(SYNTAX[token.kind])).multiplyScalar(Math.min(item.brightness, 1.35) * (frosted ? 0.8 : 1));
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
    points.push(new THREE.Vector2(treeRadius(t) * 0.86, t * TREE.height));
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
