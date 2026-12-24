import { useFrame } from '@react-three/fiber';
import { useRef, useState } from 'react';
import * as THREE from 'three';
import { GROUND_Y } from './CodeTree';
import { motion } from './motion';
import { haloVertex, moundFragment, moundVertex, shadowFragment } from './shaders';

type Gift = { at: [number, number]; size: [number, number, number]; turn: number; paper: string; ribbon: string; snow?: boolean };

const GIFTS: Gift[] = [
  { at: [-2.35, 3.0], size: [0.95, 0.68, 0.8], turn: 0.35, paper: '#A8323A', ribbon: '#F0C982', snow: true },
  { at: [-1.35, 3.65], size: [0.55, 0.46, 0.55], turn: -0.3, paper: '#E9E2D0', ribbon: '#A8323A' },
  { at: [1.5, 3.5], size: [0.75, 0.52, 0.62], turn: -0.25, paper: '#2C6E57', ribbon: '#F0C982' },
  { at: [2.5, 2.8], size: [0.7, 0.92, 0.7], turn: 0.5, paper: '#35558F', ribbon: '#E9E2D0', snow: true },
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
  const group = useRef<THREE.Group>(null);
  const warm = useRef<THREE.PointLight>(null);
  const [shadow] = useState(() => ({
    vertexShader: haloVertex,
    fragmentShader: shadowFragment,
    transparent: true,
    depthWrite: false,
  }));

  const [mound] = useState(() => ({
    uniforms: { uOn: { value: 0 } },
    vertexShader: moundVertex,
    fragmentShader: moundFragment,
    transparent: true,
  }));
  const firstMound = useRef<THREE.ShaderMaterial>(null);

  useFrame(() => {
    if (!group.current || !warm.current || !firstMound.current) return;
    firstMound.current.uniforms.uOn.value = motion.light; // 눈더미끼리 uniform을 함께 쓴다
    // 트리가 다 지어질 무렵 하나씩 톡 놓인다
    group.current.children.forEach((gift, i) => {
      const p = THREE.MathUtils.clamp(motion.light * 3.2 - i * 0.22, 0, 1);
      const pop = p === 1 ? 1 : 1 + 2.4 * (p - 1) ** 3 + 1.4 * (p - 1) ** 2;
      gift.visible = p > 0;
      gift.scale.setScalar(Math.max(pop, 0.001));
    });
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
      <group ref={group}>
        {GIFTS.map((gift) => (
          <group key={gift.at.join()} position={[gift.at[0] * spread, GROUND_Y, gift.at[1]]} rotation={[0, gift.turn, 0]}>
            <GiftBox {...gift} />
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]} renderOrder={-3} raycast={() => null}>
              <planeGeometry args={[gift.size[0] * 1.9, gift.size[2] * 1.9]} />
              <shaderMaterial args={[shadow]} />
            </mesh>
          </group>
        ))}
      </group>
    </>
  );
}

function GiftBox({ size: [w, h, d], paper, ribbon, snow }: Gift) {
  const band = Math.min(w, d) * 0.16;
  const lid = h * 0.2;
  const ribbonMaterial = <meshStandardMaterial color={ribbon} roughness={0.45} />;
  return (
    <>
      <mesh position={[0, (h - lid) / 2, 0]}>
        <boxGeometry args={[w, h - lid, d]} />
        <meshStandardMaterial color={paper} roughness={0.6} />
      </mesh>
      <mesh position={[0, h - lid / 2, 0]}>
        <boxGeometry args={[w * 1.07, lid, d * 1.07]} />
        <meshStandardMaterial color={paper} roughness={0.55} />
      </mesh>
      <mesh position={[0, h / 2 + 0.004, 0]}>
        <boxGeometry args={[band, h + 0.01, d * 1.085]} />
        {ribbonMaterial}
      </mesh>
      <mesh position={[0, h / 2 + 0.004, 0]}>
        <boxGeometry args={[w * 1.085, h + 0.01, band]} />
        {ribbonMaterial}
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * band * 0.85, h + band * 0.5, 0]} rotation={[0, 0, side * -0.75]} scale={[1, 0.62, 1]}>
          <torusGeometry args={[band * 0.75, band * 0.2, 8, 20]} />
          {ribbonMaterial}
        </mesh>
      ))}
      {snow && (
        <mesh position={[w * 0.24, h, -d * 0.2]} scale={[w * 0.32, 0.075, d * 0.34]}>
          <sphereGeometry args={[1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#DDE7F7" roughness={1} />
        </mesh>
      )}
    </>
  );
}
