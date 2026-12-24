import { useFrame } from '@react-three/fiber';
import { useRef, useState } from 'react';
import * as THREE from 'three';
import { createSnowGeometry, SNOW_HEIGHT } from './geometry';
import { motion, pointScale } from './motion';
import { groundFragment, groundVertex, snowFragment, snowVertex } from './shaders';

export function Snow({ count }: { count: number }) {
  const [geometry] = useState(() => createSnowGeometry(count));
  const [args] = useState(() => ({
    uniforms: { uTime: { value: 0 }, uHeight: { value: SNOW_HEIGHT }, uScale: { value: 1 } },
    vertexShader: snowVertex,
    fragmentShader: snowFragment,
    transparent: true,
    depthWrite: false,
  }));
  const material = useRef<THREE.ShaderMaterial>(null);

  useFrame((state) => {
    if (!material.current) return;
    material.current.uniforms.uTime.value = motion.time;
    material.current.uniforms.uScale.value = pointScale(state);
  });

  return (
    <points geometry={geometry} frustumCulled={false} renderOrder={2}>
      <shaderMaterial ref={material} args={[args]} />
    </points>
  );
}

export function Ground() {
  const [args] = useState(() => ({
    uniforms: { uOn: { value: 0 } },
    vertexShader: groundVertex,
    fragmentShader: groundFragment,
    transparent: true,
    depthWrite: false,
  }));
  const material = useRef<THREE.ShaderMaterial>(null);

  useFrame(() => {
    if (material.current) material.current.uniforms.uOn.value = motion.light;
  });

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.8, 0]}>
      <circleGeometry args={[16, 64]} />
      <shaderMaterial ref={material} args={[args]} />
    </mesh>
  );
}
