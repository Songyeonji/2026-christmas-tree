import { useFrame } from '@react-three/fiber';
import { useRef, useState } from 'react';
import * as THREE from 'three';
import { GOLD } from '@/lib/palette';
import { pulse } from '@/lib/pulse';
import { TREE } from '@/lib/tree';
import {
  createCodeGeometry,
  createCoreGeometry,
  createLightsGeometry,
  createStarGeometry,
  createWireGeometry,
  getAtlas,
  glow,
} from './geometry';
import { motion, pointScale } from './motion';
import {
  codeFragment,
  codeVertex,
  haloFragment,
  haloVertex,
  lightsFragment,
  lightsVertex,
  reflectionFragment,
  wireFragment,
  wireVertex,
} from './shaders';

export const GROUND_Y = -0.8;

export function CodeTree({ compact }: { compact: boolean }) {
  const [geometry] = useState(() => createCodeGeometry(compact));
  const [core] = useState(createCoreGeometry);
  const [args] = useState(() => ({
    uniforms: {
      uProgress: { value: 0 },
      uTime: { value: 0 },
      uAtlas: { value: getAtlas() },
      uCutoff: { value: compact ? 0.5 : 0.04 },
    },
    vertexShader: codeVertex,
    fragmentShader: codeFragment,
    side: THREE.DoubleSide,
    alphaToCoverage: !compact, // MSAA가 있을 때 글자 가장자리를 매끈하게
  }));
  const material = useRef<THREE.ShaderMaterial>(null);
  const body = useRef<THREE.Mesh>(null);
  const trunk = useRef<THREE.Mesh>(null);

  useFrame(() => {
    if (!material.current || !body.current || !trunk.current) return;
    material.current.uniforms.uProgress.value = motion.build;
    material.current.uniforms.uTime.value = motion.time;
    const grow = THREE.MathUtils.smoothstep(motion.build, 0.45, 1);
    body.current.visible = trunk.current.visible = grow > 0;
    body.current.scale.set(grow, 1, grow);
    trunk.current.scale.setScalar(Math.max(grow, 0.001));
  });

  return (
    <>
      <mesh geometry={geometry} frustumCulled={false} raycast={() => null}>
        <shaderMaterial ref={material} args={[args]} />
      </mesh>
      {/* 핸들러가 있어야 뒤편 구슬로 클릭이 통과하지 않는다 */}
      <mesh ref={body} geometry={core} onClick={(e) => e.stopPropagation()} onPointerMove={(e) => e.stopPropagation()}>
        <meshBasicMaterial color="#0B3324" side={THREE.DoubleSide} />
      </mesh>
      <mesh ref={trunk} position={[0, -0.4, 0]} visible={false}>
        <cylinderGeometry args={[0.3, 0.4, 0.9, 16]} />
        <meshStandardMaterial color="#3A2618" roughness={1} />
      </mesh>
    </>
  );
}

export function Lights({ count, twinkle }: { count: number; twinkle: boolean }) {
  const [geometry] = useState(() => createLightsGeometry(count));
  const [wire] = useState(createWireGeometry);
  const [uniforms] = useState(() => ({
    uScale: { value: 1 },
    uTime: { value: 0 },
    uPulse: { value: 0 },
    uOn: { value: 0 },
    uTwinkle: { value: 0 },
    uParty: { value: 0 },
    uColor: { value: new THREE.Color(GOLD) },
  }));
  const [bulbs] = useState(() => ({
    uniforms: { ...uniforms, uSoft: { value: 0 } },
    vertexShader: lightsVertex,
    fragmentShader: lightsFragment,
  }));
  const [reflection] = useState(() => ({
    uniforms: { ...uniforms, uSoft: { value: 1 } },
    vertexShader: lightsVertex,
    fragmentShader: reflectionFragment,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  }));
  const [cable] = useState(() => ({ uniforms, vertexShader: wireVertex, fragmentShader: wireFragment }));
  const material = useRef<THREE.ShaderMaterial>(null);

  useFrame((state, dt) => {
    pulse.value = Math.max(0, pulse.value - dt * 3);
    if (!material.current) return;
    // 세 재질이 같은 uniform 객체를 함께 쓴다
    const shared = material.current.uniforms;
    shared.uScale.value = pointScale(state);
    shared.uTime.value = motion.time;
    shared.uOn.value = motion.light;
    shared.uParty.value = motion.party;
    shared.uTwinkle.value = twinkle ? 1 : 0;
    shared.uPulse.value = twinkle ? pulse.value : 0;
  });

  return (
    <>
      <points geometry={geometry} frustumCulled={false} raycast={() => null}>
        <shaderMaterial ref={material} args={[bulbs]} />
      </points>
      <mesh geometry={wire} raycast={() => null}>
        <shaderMaterial args={[cable]} />
      </mesh>
      <points geometry={geometry} position={[0, GROUND_Y * 2, 0]} scale={[1, -1, 1]} frustumCulled={false} renderOrder={-4} raycast={() => null}>
        <shaderMaterial args={[reflection]} />
      </points>
    </>
  );
}

export function Star() {
  const [geometry] = useState(createStarGeometry);
  const [color] = useState(() => glow(GOLD, 1.9));
  const [args] = useState(() => ({
    uniforms: { uOn: { value: 0 }, uTime: { value: 0 }, uColor: { value: new THREE.Color('#FFB95E') } },
    vertexShader: haloVertex,
    fragmentShader: haloFragment,
    transparent: true,
    depthWrite: false,
    depthTest: false,
    blending: THREE.AdditiveBlending,
  }));
  const mesh = useRef<THREE.Mesh>(null);
  const halo = useRef<THREE.ShaderMaterial>(null);

  useFrame(() => {
    if (!mesh.current || !halo.current) return;
    const on = THREE.MathUtils.smoothstep(motion.light, 0.75, 1);
    halo.current.uniforms.uOn.value = on;
    halo.current.uniforms.uTime.value = motion.time;
    mesh.current.visible = on > 0;
    mesh.current.scale.setScalar(Math.max(on, 0.001) * (1 + Math.sin(motion.time * 1.6) * 0.03));
    mesh.current.rotation.y = Math.sin(motion.time * 0.5) * 0.35;
  });

  return (
    <group position={[0, TREE.height + 0.32, 0]}>
      <mesh renderOrder={-1} raycast={() => null}>
        <planeGeometry args={[7, 7]} />
        <shaderMaterial ref={halo} args={[args]} />
      </mesh>
      <mesh ref={mesh} geometry={geometry} visible={false}>
        <meshBasicMaterial color={color} toneMapped={false} />
      </mesh>
    </group>
  );
}
