import { type ThreeEvent, useFrame } from '@react-three/fiber';
import { useRef, useState } from 'react';
import * as THREE from 'three';
import { playSfx } from '@/audio/engine';
import { KINDS, type SurpriseKind } from '@/lib/surprises';
import { useStore } from '@/store';
import { GROUND_Y } from './CodeTree';
import { motion } from './motion';
import { haloVertex, moundFragment, moundVertex, shadowFragment } from './shaders';

type Gift = { at: [number, number]; size: [number, number, number]; turn: number; paper: string; ribbon: string; snow?: boolean };

const GIFTS: Gift[] = [
  { at: [-2.35, 3.0], size: [0.95, 0.68, 0.8], turn: 0.35, paper: '#A8323A', ribbon: '#F0C982', snow: true },
  { at: [-1.35, 3.65], size: [0.55, 0.46, 0.55], turn: -0.3, paper: '#E9E2D0', ribbon: '#A8323A' },
  { at: [2.5, 2.8], size: [0.7, 0.92, 0.7], turn: 0.5, paper: '#35558F', ribbon: '#E9E2D0', snow: true },
  { at: [1.5, 3.5], size: [0.75, 0.52, 0.62], turn: -0.25, paper: '#2C6E57', ribbon: '#F0C982' },
  { at: [0.55, 4.0], size: [0.44, 0.34, 0.44], turn: 0.7, paper: '#D79A45', ribbon: '#F7EFDC' },
  { at: [-3.35, 2.2], size: [0.6, 0.44, 0.6], turn: 0.1, paper: '#35558F', ribbon: '#F0C982' },
  { at: [3.4, 2.05], size: [0.52, 0.42, 0.52], turn: -0.5, paper: '#A8323A', ribbon: '#F7EFDC' },
];

/** 쌓인 눈 [x, z, 반지름, 높이] */
const MOUNDS: [number, number, number, number][] = [
  [0, 0.6, 1.5, 0.34],
  [-2.95, 3.35, 0.62, 0.2],
  [-1.85, 3.95, 0.46, 0.13],
  [1.05, 3.85, 0.5, 0.15],
  [2.15, 3.45, 0.6, 0.18],
  [3.1, 2.75, 0.55, 0.17],
  [-3.95, 2.5, 0.5, 0.14],
];

export function Gifts({ compact }: { compact: boolean }) {
  const spread = compact ? 0.76 : 1; // 세로 화면에서는 가운데로 모은다
  const warm = useRef<THREE.PointLight>(null);
  const firstMound = useRef<THREE.ShaderMaterial>(null);
  const [mound] = useState(() => ({
    uniforms: { uOn: { value: 0 } },
    vertexShader: moundVertex,
    fragmentShader: moundFragment,
    transparent: true,
  }));

  useFrame(() => {
    if (!warm.current || !firstMound.current) return;
    firstMound.current.uniforms.uOn.value = motion.light; // 눈더미끼리 uniform을 함께 쓴다
    warm.current.intensity = motion.light * 26;
  });

  return (
    <>
      <pointLight ref={warm} position={[0, 1.6, 5.2]} color="#FFB868" intensity={0} distance={11} decay={1.7} />
      {MOUNDS.map(([x, z, r, h], i) => (
        <mesh key={`${x},${z}`} position={[x * spread, GROUND_Y - 0.03, z]} scale={[r, h, r * 0.75]} raycast={() => null}>
          <sphereGeometry args={[1, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <shaderMaterial ref={i === 0 ? firstMound : undefined} args={[mound]} />
        </mesh>
      ))}
      {GIFTS.map((gift, i) => (
        <GiftBox key={gift.at.join()} gift={gift} order={i} kind={KINDS[i]} x={gift.at[0] * spread} />
      ))}
    </>
  );
}

function GiftBox({ gift, order, kind, x }: { gift: Gift; order: number; kind: SurpriseKind; x: number }) {
  const [w, h, d] = gift.size;
  const root = useRef<THREE.Group>(null);
  const lid = useRef<THREE.Group>(null);
  const glowing = useRef<THREE.Mesh>(null);
  const open = useRef(0);
  const [shadow] = useState(() => ({
    vertexShader: haloVertex,
    fragmentShader: shadowFragment,
    transparent: true,
    depthWrite: false,
  }));

  const band = Math.min(w, d) * 0.16;
  const lidHeight = h * 0.2;
  const boxHeight = h - lidHeight;

  useFrame((_, dt) => {
    if (!root.current || !lid.current || !glowing.current) return;
    // 트리가 다 지어질 무렵 하나씩 톡 놓인다
    const p = THREE.MathUtils.clamp(motion.light * 3.2 - order * 0.22, 0, 1);
    const pop = p === 1 ? 1 : 1 + 2.4 * (p - 1) ** 3 + 1.4 * (p - 1) ** 2;
    root.current.visible = p > 0;
    root.current.scale.setScalar(Math.max(pop, 0.001));

    // 가끔 혼자 들썩여서 뭔가 들어 있다는 걸 알린다
    const beat = (motion.time + order * 3.1) % 21;
    const shake = beat < 0.7 ? Math.sin(beat * 42) * Math.sin((beat / 0.7) * Math.PI) : 0;
    root.current.rotation.z = shake * 0.05;

    const isOpen = useStore.getState().surprise?.kind === kind;
    open.current += ((isOpen ? 1 : 0) - open.current) * (1 - Math.exp(-Math.min(dt, 0.1) * (isOpen ? 14 : 5)));
    const o = open.current;
    lid.current.position.set(-w * 0.62 * o, boxHeight + h * 0.35 * Math.sin(o * Math.PI * 0.75), 0);
    lid.current.rotation.z = 1.15 * o;
    glowing.current.visible = o > 0.05;
  });

  function onClick(e: ThreeEvent<MouseEvent>) {
    e.stopPropagation();
    const { surprise, found, set } = useStore.getState();
    if (e.delta > 6 || surprise || motion.light < 1) return;
    playSfx('pop');
    set({
      surprise: { id: Date.now(), kind, at: [x, GROUND_Y + h, gift.at[1]] },
      found: found.includes(kind) ? found : [...found, kind],
      hovered: null,
    });
  }

  const paper = <meshStandardMaterial color={gift.paper} roughness={0.58} />;
  const ribbon = <meshStandardMaterial color={gift.ribbon} roughness={0.45} />;

  return (
    <group
      ref={root}
      position={[x, GROUND_Y, gift.at[1]]}
      rotation={[0, gift.turn, 0]}
      onClick={onClick}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => { document.body.style.cursor = ''; }}
    >
      <mesh position={[0, boxHeight / 2, 0]}>
        <boxGeometry args={[w, boxHeight, d]} />
        {paper}
      </mesh>
      <mesh position={[0, boxHeight / 2, 0]}>
        <boxGeometry args={[band, boxHeight - 0.002, d * 1.015]} />
        {ribbon}
      </mesh>
      <mesh position={[0, boxHeight / 2, 0]}>
        <boxGeometry args={[w * 1.015, boxHeight - 0.002, band]} />
        {ribbon}
      </mesh>
      <mesh ref={glowing} rotation={[-Math.PI / 2, 0, 0]} position={[0, boxHeight + 0.004, 0]} visible={false}>
        <planeGeometry args={[w * 0.9, d * 0.9]} />
        <meshBasicMaterial color={[2.6, 1.7, 0.7]} toneMapped={false} />
      </mesh>
      <group ref={lid} position={[0, boxHeight, 0]}>
        <mesh position={[0, lidHeight / 2, 0]}>
          <boxGeometry args={[w * 1.07, lidHeight, d * 1.07]} />
          {paper}
        </mesh>
        <mesh position={[0, lidHeight / 2 + 0.004, 0]}>
          <boxGeometry args={[band, lidHeight + 0.01, d * 1.085]} />
          {ribbon}
        </mesh>
        <mesh position={[0, lidHeight / 2 + 0.004, 0]}>
          <boxGeometry args={[w * 1.085, lidHeight + 0.01, band]} />
          {ribbon}
        </mesh>
        {[-1, 1].map((side) => (
          <mesh key={side} position={[side * band * 0.85, lidHeight + band * 0.5, 0]} rotation={[0, 0, side * -0.75]} scale={[1, 0.62, 1]}>
            <torusGeometry args={[band * 0.75, band * 0.2, 8, 20]} />
            {ribbon}
          </mesh>
        ))}
        {gift.snow && (
          <mesh position={[w * 0.24, lidHeight, -d * 0.2]} scale={[w * 0.32, 0.075, d * 0.34]}>
            <sphereGeometry args={[1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshStandardMaterial color="#DDE7F7" roughness={1} />
          </mesh>
        )}
      </group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]} renderOrder={-3} raycast={() => null}>
        <planeGeometry args={[w * 1.9, d * 1.9]} />
        <shaderMaterial args={[shadow]} />
      </mesh>
      {/* 손가락으로도 누르기 쉽게 넓힌 영역 */}
      <mesh position={[0, h * 0.6, 0]}>
        <boxGeometry args={[Math.max(w, 0.7), Math.max(h * 1.3, 0.7), Math.max(d, 0.7)]} />
        <meshBasicMaterial colorWrite={false} depthWrite={false} />
      </mesh>
    </group>
  );
}
