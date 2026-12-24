import { useFrame } from '@react-three/fiber';
import { useRef, useState } from 'react';
import * as THREE from 'three';
import { GOLD } from '@/lib/palette';
import { pulse } from '@/lib/pulse';
import { TREE } from '@/lib/tree';
import { createCoreGeometry, createGlyphAtlas, createLightsGeometry, createStarGeometry, createTreeGeometry, glow } from './geometry';
import { motion, pointScale } from './motion';
import { lightsFragment, lightsVertex, treeFragment, treeVertex } from './shaders';

export function CodeTree({ count }: { count: number }) {
  const [geometry] = useState(() => createTreeGeometry(count));
  const [core] = useState(createCoreGeometry);
  const [args] = useState(() => ({
    uniforms: { uProgress: { value: 0 }, uScale: { value: 1 }, uTime: { value: 0 }, uAtlas: { value: createGlyphAtlas() } },
    vertexShader: treeVertex,
    fragmentShader: treeFragment,
  }));
  const material = useRef<THREE.ShaderMaterial>(null);
  const body = useRef<THREE.Mesh>(null);
  const trunk = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (!material.current || !body.current) return;
    const { uniforms } = material.current;
    uniforms.uProgress.value = motion.build;
    uniforms.uScale.value = pointScale(state);
    uniforms.uTime.value = motion.time;
    const grow = THREE.MathUtils.smoothstep(motion.build, 0.35, 1);
    body.current.visible = grow > 0;
    body.current.scale.set(grow, 1, grow);
    if (trunk.current) trunk.current.visible = grow > 0;
  });

  return (
    <>
      <points geometry={geometry} frustumCulled={false}>
        <shaderMaterial ref={material} args={[args]} />
      </points>
      {/* 핸들러가 있어야 뒤편 구슬로 클릭이 통과하지 않는다 */}
      <mesh ref={body} geometry={core} onClick={(e) => e.stopPropagation()} onPointerMove={(e) => e.stopPropagation()}>
        <meshBasicMaterial color="#06120F" side={THREE.DoubleSide} />
      </mesh>
      <mesh ref={trunk} position={[0, -0.4, 0]} visible={false}>
        <cylinderGeometry args={[0.28, 0.36, 0.9, 16]} />
        <meshBasicMaterial color="#1A120C" />
      </mesh>
    </>
  );
}

export function Lights({ count, twinkle }: { count: number; twinkle: boolean }) {
  const [geometry] = useState(() => createLightsGeometry(count));
  const [args] = useState(() => ({
    uniforms: {
      uScale: { value: 1 }, uTime: { value: 0 }, uPulse: { value: 0 }, uOn: { value: 0 }, uTwinkle: { value: 0 },
      uColor: { value: new THREE.Color(GOLD) },
    },
    vertexShader: lightsVertex,
    fragmentShader: lightsFragment,
  }));
  const material = useRef<THREE.ShaderMaterial>(null);

  useFrame((state, dt) => {
    pulse.value = Math.max(0, pulse.value - dt * 3);
    if (!material.current) return;
    const { uniforms } = material.current;
    uniforms.uScale.value = pointScale(state);
    uniforms.uTime.value = motion.time;
    uniforms.uOn.value = motion.light;
    uniforms.uTwinkle.value = twinkle ? 1 : 0;
    uniforms.uPulse.value = twinkle ? pulse.value : 0;
  });

  return (
    <points geometry={geometry} frustumCulled={false}>
      <shaderMaterial ref={material} args={[args]} />
    </points>
  );
}

export function Star() {
  const [geometry] = useState(createStarGeometry);
  const [color] = useState(() => glow(GOLD, 1.9));
  const mesh = useRef<THREE.Mesh>(null);

  useFrame(() => {
    if (!mesh.current) return;
    const on = THREE.MathUtils.smoothstep(motion.light, 0.8, 1);
    mesh.current.visible = on > 0;
    mesh.current.scale.setScalar(on * (1 + Math.sin(motion.time * 1.6) * 0.03));
    mesh.current.rotation.y = Math.sin(motion.time * 0.5) * 0.35;
  });

  return (
    <mesh ref={mesh} geometry={geometry} position={[0, TREE.height + 0.3, 0]} visible={false}>
      <meshBasicMaterial color={color} toneMapped={false} />
    </mesh>
  );
}
