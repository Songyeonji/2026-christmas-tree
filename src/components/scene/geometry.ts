import * as THREE from 'three';
import { GOLDEN, TREE, treeRadius } from '@/lib/tree';

/** 새로고침해도 같은 트리가 나오도록 시드를 고정한 난수. */
function random(seed: number) {
  let s = seed;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const attr = (data: Float32Array, size: number) => new THREE.BufferAttribute(data, size);

export function createTreeGeometry(count: number) {
  const rand = random(1224);
  const position = new Float32Array(count * 3);
  const scatter = new Float32Array(count * 3);
  const color = new Float32Array(count * 3);
  const delay = new Float32Array(count);
  const glyph = new Float32Array(count);
  const size = new Float32Array(count);
  const deep = new THREE.Color('#1C6A50');
  const leaf = new THREE.Color('#3FA67E');
  const tip = new THREE.Color('#8FE3BD');
  const frost = new THREE.Color('#E4F2F0');
  const c = new THREE.Color();

  for (let i = 0; i < count; i++) {
    const t = 1 - Math.sqrt(1 - (i + 0.5) / count); // 원뿔 표면에 고른 밀도
    const depth = rand();
    const r = treeRadius(t) * (0.84 + 0.18 * depth);
    const a = i * GOLDEN + (rand() - 0.5) * 0.12;
    position.set([Math.cos(a) * r, t * TREE.height, Math.sin(a) * r], i * 3);

    const sr = 4 + rand() * 9;
    const sa = rand() * Math.PI * 2;
    scatter.set([Math.cos(sa) * sr, rand() * 11 - 1.5, Math.sin(sa) * sr], i * 3);

    // 층의 아래쪽 끝(가지 끝)일수록 밝고, 일부는 눈이 앉은 흰 글자
    const edge = 1 - ((t * TREE.tiers) % 1);
    if (rand() < 0.03 + 0.11 * edge ** 3) c.copy(frost).multiplyScalar(0.75);
    else c.copy(deep).lerp(leaf, depth).lerp(tip, edge ** 3 * 0.65);
    color.set([c.r, c.g, c.b], i * 3);

    delay[i] = t;
    glyph[i] = Math.floor(rand() * 16);
    size[i] = 0.15 + rand() * 0.09;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', attr(position, 3));
  g.setAttribute('aScatter', attr(scatter, 3));
  g.setAttribute('aColor', attr(color, 3));
  g.setAttribute('aDelay', attr(delay, 1));
  g.setAttribute('aGlyph', attr(glyph, 1));
  g.setAttribute('aSize', attr(size, 1));
  return g;
}

/** 뒤편 글자와 구슬을 가리는 안쪽 몸통. */
export function createCoreGeometry() {
  const points: THREE.Vector2[] = [];
  for (let i = 0; i <= 140; i++) {
    const t = i / 140;
    points.push(new THREE.Vector2(treeRadius(Math.min(t, 0.999)) * 0.8, t * TREE.height));
  }
  return new THREE.LatheGeometry(points, 48);
}

/** 트리를 나선으로 감는 전구 줄. 간격이 고르다. */
export function createLightsGeometry(count: number) {
  const rand = random(25);
  const position = new Float32Array(count * 3);
  const seed = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const t = (1 - Math.sqrt(1 - (i + 0.5) / count)) * 0.98;
    const a = t * Math.PI * 2 * 8.5;
    const r = treeRadius(t) + 0.03;
    position.set([Math.cos(a) * r, t * TREE.height, Math.sin(a) * r], i * 3);
    seed[i] = rand();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', attr(position, 3));
  g.setAttribute('aSeed', attr(seed, 1));
  return g;
}

export const SNOW_HEIGHT = 16;

export function createSnowGeometry(count: number) {
  const rand = random(7);
  const position = new Float32Array(count * 3);
  const speed = new Float32Array(count);
  const seed = new Float32Array(count);
  const size = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    position.set([(rand() - 0.5) * 30, rand() * SNOW_HEIGHT, (rand() - 0.5) * 30], i * 3);
    speed[i] = 0.35 + rand() * 0.55;
    seed[i] = rand() * Math.PI * 2;
    size[i] = 0.03 + rand() ** 2 * 0.075;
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

const GLYPHS = ['{', '}', '<', '>', ';', '=', '(', ')', '[', ']', '/', '*', '+', '&', '#', '$'];

export function createGlyphAtlas() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const texture = new THREE.CanvasTexture(canvas);
  texture.flipY = false; // gl_PointCoord의 원점이 왼쪽 위라서 뒤집지 않는다

  const draw = () => {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.font = '700 52px "JetBrains Mono Variable", ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff';
    GLYPHS.forEach((g, i) => ctx.fillText(g, (i % 4) * 64 + 32, Math.floor(i / 4) * 64 + 34));
    texture.needsUpdate = true;
  };
  draw();
  // 웹폰트가 늦게 도착하면 다시 그린다
  document.fonts.load('700 52px "JetBrains Mono Variable"').then(draw, () => {});
  return texture;
}

/** 밝기가 1을 넘어야 Bloom에 잡히므로, 색조는 두고 밝기만 맞춘다. */
export function glow(hex: string, luminance: number, saturation = 1) {
  const c = new THREE.Color(hex);
  c.setRGB(c.r ** saturation, c.g ** saturation, c.b ** saturation);
  return c.multiplyScalar(luminance / (0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b));
}
