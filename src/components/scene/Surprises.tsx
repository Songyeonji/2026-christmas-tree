import { useFrame } from '@react-three/fiber';
import { type RefObject, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { playSfx } from '@/audio/engine';
import { type Surprise, type SurpriseKind, SURPRISES } from '@/lib/surprises';
import { CHARS, WORDS } from '@/lib/tree-text';
import { useStore } from '@/store';
import { atlasCell, getAtlas, random } from './geometry';
import { motion } from './motion';
import { fireworkFragment, fireworkVertex, ghostFragment, ghostVertex } from './shaders';

type Props = { at: [number, number, number]; clock: RefObject<number>; reduced: boolean };

const { clamp, smoothstep } = THREE.MathUtils;
const between = (t: number, from: number, to: number) => clamp((t - from) / (to - from), 0, 1);
const backOut = (p: number) => 1 + 2.7 * (p - 1) ** 3 + 1.7 * (p - 1) ** 2;
/** 카메라 앞의 한 점을 월드 좌표로 바꾼다. */
const inFront = (camera: THREE.Camera, x: number, y: number, z: number) =>
  new THREE.Vector3(x, y, z).applyMatrix4(camera.matrixWorld);
const hit = (kind: 'splat' | 'frost') => useStore.getState().set({ impact: { id: Date.now(), kind } });

const ACTS: Record<SurpriseKind, (props: Props) => React.ReactNode> = {
  snowman: Snowman,
  snowball: Snowballs,
  ghost: Ghosts,
  blizzard: Blizzard,
  fireworks: Fireworks,
  party: Party,
  missing: Missing,
};

export function Surprises({ reduced }: { reduced: boolean }) {
  const surprise = useStore((s) => s.surprise);
  return surprise && <Act key={surprise.id} surprise={surprise} reduced={reduced} />;
}

function Act({ surprise, reduced }: { surprise: Surprise; reduced: boolean }) {
  const clock = useRef(0);
  const Scene = ACTS[surprise.kind];
  useFrame((_, dt) => {
    clock.current += Math.min(dt, 0.1);
    if (clock.current > SURPRISES[surprise.kind].seconds) useStore.getState().set({ surprise: null });
  });
  return <Scene at={surprise.at} clock={clock} reduced={reduced} />;
}

/** 정해진 시각에 한 번만 부른다. */
function useCue(clock: RefObject<number>, cues: [number, () => void][]) {
  const next = useRef(0);
  useFrame(() => {
    while (next.current < cues.length && clock.current >= cues[next.current][0]) cues[next.current++][1]();
  });
}

// ---------------------------------------------------------------- 눈사람: 폴짝 뛰다가 화면을 덮친다

function Snowman({ at, clock, reduced }: Props) {
  const body = useRef<THREE.Group>(null);
  useCue(clock, reduced ? [] : [
    [1.9, () => playSfx('whoosh')],
    [2.35, () => { playSfx('splat'); hit('splat'); }],
  ]);

  useFrame(({ camera }) => {
    if (!body.current) return;
    const t = clock.current;
    const out = backOut(between(t, 0.1, 0.7));
    const hop = Math.abs(Math.sin(between(t, 0.7, 1.9) * Math.PI * 3)) * 0.55;
    const home = new THREE.Vector3(at[0], at[1] - 0.15 + hop, at[2] + 0.1);
    let scale = 0.46 * out;

    const lunge = reduced ? 0 : between(t, 1.9, 2.35) ** 2;
    const fall = reduced ? between(t, 4.4, 5.2) : between(t, 3.5, 4.4) ** 2;
    if (lunge > 0) {
      const shiver = between(t, 2.35, 2.4) * Math.exp(-(t - 2.35) * 4) * Math.sin(t * 60) * 0.05;
      home.lerp(inFront(camera, shiver, -2.92 - fall * 4, -2), lunge);
      scale += (1.5 - scale) * lunge;
    } else {
      home.y -= fall * 1.5;
      scale *= 1 - fall;
    }
    body.current.position.copy(home);
    body.current.scale.setScalar(Math.max(scale, 0.001));
    body.current.lookAt(camera.position.x, home.y, camera.position.z);
    body.current.rotateZ(Math.sin(t * 9) * 0.09 * (1 - lunge));
  });

  const snow = <meshStandardMaterial color="#E8EFFB" roughness={0.95} />;
  const coal = <meshStandardMaterial color="#15171F" roughness={0.6} />;
  return (
    <group ref={body} scale={0.001}>
      <mesh position={[0, 0.55, 0]}><sphereGeometry args={[0.62, 32, 24]} />{snow}</mesh>
      <mesh position={[0, 1.3, 0]}><sphereGeometry args={[0.46, 32, 24]} />{snow}</mesh>
      <mesh position={[0, 1.92, 0]}><sphereGeometry args={[0.36, 32, 24]} />{snow}</mesh>
      {[-0.13, 0.13].map((x) => (
        <mesh key={x} position={[x, 2.0, 0.32]}><sphereGeometry args={[0.045, 12, 12]} />{coal}</mesh>
      ))}
      <mesh position={[0, 1.91, 0.48]} rotation={[Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.05, 0.32, 12]} />
        <meshStandardMaterial color="#F08A3C" roughness={0.7} />
      </mesh>
      {[-2, -1, 0, 1, 2].map((i) => (
        <mesh key={i} position={[i * 0.055, 1.77 + Math.abs(i) * 0.018, 0.335]}><sphereGeometry args={[0.02, 8, 8]} />{coal}</mesh>
      ))}
      {[1.15, 1.35].map((y) => (
        <mesh key={y} position={[0, y, 0.45]}><sphereGeometry args={[0.04, 10, 10]} />{coal}</mesh>
      ))}
      <mesh position={[0, 1.63, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.31, 0.075, 12, 32]} />
        <meshStandardMaterial color="#C93C45" roughness={0.8} />
      </mesh>
      <mesh position={[0.17, 1.4, 0.4]} rotation={[0.15, 0, -0.15]}>
        <boxGeometry args={[0.13, 0.42, 0.05]} />
        <meshStandardMaterial color="#C93C45" roughness={0.8} />
      </mesh>
      <mesh position={[0, 2.22, 0]}><cylinderGeometry args={[0.37, 0.37, 0.04, 32]} />{coal}</mesh>
      <mesh position={[0, 2.41, 0]}><cylinderGeometry args={[0.23, 0.25, 0.38, 32]} />{coal}</mesh>
      <mesh position={[0, 2.28, 0]}>
        <cylinderGeometry args={[0.256, 0.258, 0.07, 32]} />
        <meshStandardMaterial color="#C93C45" roughness={0.8} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * 0.66, 1.46, 0.05]} rotation={[0, 0, side * -1.05]}>
          <cylinderGeometry args={[0.018, 0.028, 0.62, 8]} />
          <meshStandardMaterial color="#5B3B26" roughness={1} />
        </mesh>
      ))}
    </group>
  );
}

// ---------------------------------------------------------------- 눈덩이: 화면에 퍽퍽 맞는다

const THROWS = [
  { start: 0.35, x: -0.3, y: 0.12 },
  { start: 0.95, x: 0.32, y: 0.26 },
  { start: 1.5, x: 0.02, y: -0.05 },
] as const;

function Snowballs({ at, clock, reduced }: Props) {
  const balls = useRef<THREE.Group>(null);
  useCue(clock, THROWS.flatMap(({ start }): [number, () => void][] => [
    [start, () => playSfx('whoosh')],
    [start + 0.62, () => { playSfx('splat'); if (!reduced) hit('splat'); }],
  ]));

  useFrame(({ camera, viewport }) => {
    balls.current?.children.forEach((ball, i) => {
      const { start, x, y } = THROWS[i];
      const p = between(clock.current, start, start + 0.62);
      ball.visible = p > 0 && p < 1;
      const from = new THREE.Vector3(...at);
      const to = reduced ? from.clone().add(new THREE.Vector3(x * 4, 0, 2)) : inFront(camera, x * Math.min(viewport.aspect, 1.4), y, -1.4);
      ball.position.lerpVectors(from, to, p * p);
      ball.position.y += Math.sin(p * Math.PI) * 1.1;
      ball.rotation.x = p * 9;
      ball.scale.setScalar(0.16 + p * 0.1);
    });
  });

  return (
    <group ref={balls}>
      {THROWS.map(({ start }) => (
        <mesh key={start} visible={false}>
          <icosahedronGeometry args={[1, 3]} />
          <meshStandardMaterial color="#EDF3FD" roughness={1} />
        </mesh>
      ))}
    </group>
  );
}

// ---------------------------------------------------------------- 유령: 트리를 맴돌다 화면으로 달려든다

const GHOSTS = [
  { delay: 0, size: 0.62, leader: true },
  { delay: 0.55, size: 0.36, leader: false },
  { delay: 1.0, size: 0.28, leader: false },
] as const;

const GHOST_PROFILE = (() => {
  const points: THREE.Vector2[] = [];
  for (let i = 0; i <= 16; i++) {
    const a = (i / 16) * (Math.PI / 2);
    points.push(new THREE.Vector2(Math.sin(a) * 0.5, 0.35 + Math.cos(a) * 0.55));
  }
  for (let i = 1; i <= 12; i++) points.push(new THREE.Vector2(0.5 + (i / 12) ** 2 * 0.16, 0.35 - i * 0.1));
  return points;
})();

function Ghosts({ at, clock, reduced }: Props) {
  useCue(clock, [
    [0.25, () => playSfx('ghost')],
    ...(reduced ? [] : [[4.5, () => playSfx('boo')] as [number, () => void]]),
  ]);
  return GHOSTS.map((ghost) => <Ghost key={ghost.delay} at={at} clock={clock} reduced={reduced} {...ghost} />);
}

function Ghost({ at, clock, reduced, delay, size, leader }: Props & (typeof GHOSTS)[number]) {
  const root = useRef<THREE.Group>(null);
  const mouth = useRef<THREE.Mesh>(null);
  const sheet = useRef<THREE.ShaderMaterial>(null);
  const [geometry] = useState(() => new THREE.LatheGeometry(GHOST_PROFILE, 48));
  const [args] = useState(() => ({
    uniforms: { uTime: { value: 0 }, uAlpha: { value: 0 } },
    vertexShader: ghostVertex,
    fragmentShader: ghostFragment,
    transparent: true,
  }));

  useFrame(({ camera }) => {
    if (!root.current || !sheet.current || !mouth.current) return;
    const t = Math.max(clock.current - delay, 0);
    const from = new THREE.Vector3(...at);
    const rise = smoothstep(t, 0, 1.1);
    const orbit = smoothstep(t, 0.7, 4.2);
    const a = Math.PI * 0.5 + orbit * Math.PI * 2;
    const path = new THREE.Vector3(Math.cos(a) * 3.7, 2.2 + orbit * 2.4 + Math.sin(t * 2.4) * 0.25, Math.sin(a) * 3.9 + 0.6);
    const position = from.lerp(path, rise);

    const rush = leader && !reduced ? between(t, 4.2, 4.75) ** 2 : 0;
    position.lerp(inFront(camera, 0, -0.28, -1.5), rush);
    const leave = leader && !reduced ? between(t, 5.4, 6.2) : between(t, 4.6, 5.8);
    position.y += leave * 1.6;

    root.current.position.copy(position);
    root.current.scale.setScalar(Math.max(size * rise * (1 + rush * 0.55), 0.001));
    root.current.lookAt(camera.position);
    root.current.rotateZ(Math.sin(t * 2.1) * 0.14 * (1 - rush));
    mouth.current.scale.set(1, 1 + rush * 1.3, 1);
    sheet.current.uniforms.uTime.value = t;
    sheet.current.uniforms.uAlpha.value = rise * (1 - leave);
    root.current.visible = leave < 1;
  });

  const dark = <meshBasicMaterial color="#070A16" />;
  return (
    <group ref={root} scale={0.001}>
      <mesh geometry={geometry} renderOrder={3}>
        <shaderMaterial ref={sheet} args={[args]} />
      </mesh>
      {[-0.17, 0.17].map((x) => (
        <mesh key={x} position={[x, 0.46, 0.45]} scale={[0.07, 0.11, 0.04]}><sphereGeometry args={[1, 16, 16]} />{dark}</mesh>
      ))}
      <mesh ref={mouth} position={[0, 0.2, 0.49]}>
        <sphereGeometry args={[0.075, 16, 16]} />
        {dark}
      </mesh>
    </group>
  );
}

// ---------------------------------------------------------------- 눈보라와 전구 파티: 장면 전체를 바꾼다

/** 서서히 올랐다가 내려오는 0~1 값. 도중에 사라져도 0으로 되돌린다. */
function useSwell(clock: RefObject<number>, key: 'storm' | 'party', seconds: number, peak: number) {
  useFrame(() => {
    motion[key] = peak * smoothstep(clock.current, 0.2, 1.2) * (1 - smoothstep(clock.current, seconds - 1.8, seconds - 0.1));
  });
  useEffect(() => () => { motion[key] = 0; }, [key]);
}

function Blizzard({ clock, reduced }: Props) {
  useSwell(clock, 'storm', SURPRISES.blizzard.seconds, reduced ? 0.15 : 1);
  useCue(clock, [[0.3, () => playSfx('wind')], [0.9, () => hit('frost')]]);
  return null;
}

function Party({ clock, reduced }: Props) {
  useSwell(clock, 'party', SURPRISES.party.seconds, reduced ? 0.6 : 1);
  useCue(clock, [[0.3, () => playSfx('party')]]);
  return null;
}

// ---------------------------------------------------------------- 문자열 불꽃놀이

const BURSTS = [
  { at: [-3.4, 5.6, 2.5], start: 0.15 },
  { at: [3.3, 6.6, 2.5], start: 0.75 },
  { at: [0, 7.2, 3.6], start: 1.4 },
] as const;
const SPARKS = ['#FF8A8F', '#FFD08A', '#9BEBC6', '#9CC4FF', '#FFFFFF'];

function createFireworks() {
  const rand = random(2027);
  const perBurst = 110;
  const n = BURSTS.length * perBurst;
  const data = {
    aDirection: new Float32Array(n * 3),
    aTarget: new Float32Array(n * 3),
    aColor: new Float32Array(n * 3),
    aCell: new Float32Array(n * 4),
    aShape: new Float32Array(n * 4),
  };
  const direction = new THREE.Vector3();
  const color = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const burst = BURSTS[Math.floor(i / perBurst)];
    direction.set(rand() - 0.5, rand() - 0.5, rand() - 0.5).normalize().multiplyScalar(0.55 + rand() * 0.5);
    direction.toArray(data.aDirection, i * 3);
    data.aTarget.set(burst.at, i * 3);
    color.set(SPARKS[Math.floor(rand() * SPARKS.length)]).toArray(data.aColor, i * 3);
    const text = i % 9 === 0 ? WORDS[Math.floor(rand() * WORDS.length)].text : CHARS[Math.floor(rand() * CHARS.length)];
    const { uv, aspect } = atlasCell(text);
    const height = 0.24 + rand() * 0.2;
    data.aCell.set(uv, i * 4);
    data.aShape.set([height * aspect, height, burst.start, rand()], i * 4);
  }
  const quad = new THREE.PlaneGeometry(1, 1);
  const g = new THREE.InstancedBufferGeometry();
  g.index = quad.index;
  g.setAttribute('position', quad.getAttribute('position'));
  g.setAttribute('uv', quad.getAttribute('uv'));
  for (const [name, array] of Object.entries(data)) {
    g.setAttribute(name, new THREE.InstancedBufferAttribute(array, array.length / n));
  }
  g.instanceCount = n;
  return g;
}

function Fireworks({ at, clock }: Props) {
  const material = useRef<THREE.ShaderMaterial>(null);
  const [geometry] = useState(createFireworks);
  const [args] = useState(() => ({
    uniforms: { uTime: { value: 0 }, uFrom: { value: new THREE.Vector3(...at) }, uAtlas: { value: getAtlas() } },
    vertexShader: fireworkVertex,
    fragmentShader: fireworkFragment,
    side: THREE.DoubleSide,
  }));
  useCue(clock, BURSTS.flatMap(({ start }): [number, () => void][] => [
    [start, () => playSfx('whoosh')],
    [start + 0.75, () => playSfx('burst')],
  ]));
  useFrame(() => {
    if (material.current) material.current.uniforms.uTime.value = clock.current;
  });
  return (
    <mesh geometry={geometry} frustumCulled={false} raycast={() => null}>
      <shaderMaterial ref={material} args={[args]} />
    </mesh>
  );
}

// ---------------------------------------------------------------- 빈 상자: 용수철 달린 404

function createSign() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 288;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#F7EFDC';
    ctx.fillRect(0, 0, 512, 288);
    ctx.strokeStyle = '#A8323A';
    ctx.lineWidth = 12;
    ctx.strokeRect(14, 14, 484, 260);
    ctx.fillStyle = '#A8323A';
    ctx.textAlign = 'center';
    ctx.font = '700 130px "JetBrains Mono Variable", monospace';
    ctx.fillText('404', 256, 152);
    ctx.fillStyle = '#26324F';
    ctx.font = '700 38px "JetBrains Mono Variable", monospace';
    ctx.fillText('Gift Not Found', 256, 222);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createSpring() {
  const points = Array.from({ length: 121 }, (_, i) => {
    const a = (i / 120) * Math.PI * 2 * 7;
    return new THREE.Vector3(Math.cos(a) * 0.09, i / 120, Math.sin(a) * 0.09);
  });
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 240, 0.014, 6);
}

function Missing({ at, clock }: Props) {
  const spring = useRef<THREE.Mesh>(null);
  const sign = useRef<THREE.Mesh>(null);
  const [texture] = useState(createSign);
  const [coil] = useState(createSpring);
  useCue(clock, [[0.15, () => playSfx('boing')]]);

  useFrame(({ camera }) => {
    if (!spring.current || !sign.current) return;
    const t = Math.max(clock.current - 0.1, 0);
    const down = smoothstep(clock.current, 4.6, 5.4);
    const length = Math.max((1 - Math.exp(-3.2 * t) * Math.cos(t * 13)) * 1.15 * (1 - down), 0.001);
    const lean = Math.exp(-0.9 * t) * Math.sin(t * 7) * 0.3;
    spring.current.scale.y = length;
    spring.current.rotation.z = lean;
    sign.current.position.set(-Math.sin(lean) * length, Math.cos(lean) * length + 0.44, 0.3);
    sign.current.rotation.set(0, Math.atan2(camera.position.x - at[0], camera.position.z - at[2]), lean * 0.8);
    sign.current.scale.setScalar(Math.max(Math.min(length * 1.2, 1), 0.001));
  });

  return (
    <group position={[at[0], at[1] - 0.15, at[2]]}>
      <mesh ref={spring} geometry={coil}>
        <meshStandardMaterial color="#C9D3E6" metalness={0.6} roughness={0.35} />
      </mesh>
      <mesh ref={sign}>
        <planeGeometry args={[1.75, 0.985]} />
        <meshBasicMaterial map={texture} side={THREE.DoubleSide} color="#D8D8D8" />
      </mesh>
    </group>
  );
}
