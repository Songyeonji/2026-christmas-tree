import { useFrame } from '@react-three/fiber';
import { useRef, useState } from 'react';
import * as THREE from 'three';
import { SKY } from '@/lib/palette';
import { GROUND_Y } from './CodeTree';
import { createSnowGeometry, SNOW_HEIGHT } from './geometry';
import { motion, pointScale } from './motion';
import { forestFragment, groundFragment, skyFragment, snowFragment, snowVertex, worldVertex } from './shaders';

const color = (hex: string) => ({ value: new THREE.Color(hex) });

/** 하늘과 설산, 침엽수 숲, 눈밭. 멀리 있는 것부터 그린다. */
export function Landscape() {
  const [sky] = useState(() => ({
    uniforms: { uTime: { value: 0 }, uTop: color(SKY.top), uMiddle: color(SKY.middle), uHorizon: color(SKY.horizon) },
    vertexShader: worldVertex,
    fragmentShader: skyFragment,
    depthWrite: false,
  }));
  const [forest] = useState(() => ({
    uniforms: { uNear: color('#091330'), uFar: color('#14244A'), uHorizon: color(SKY.horizon) },
    vertexShader: worldVertex,
    fragmentShader: forestFragment,
    transparent: true,
    depthWrite: false,
  }));
  const [ground] = useState(() => ({
    uniforms: { uOn: { value: 0 }, uHorizon: color(SKY.horizon) },
    vertexShader: worldVertex,
    fragmentShader: groundFragment,
    transparent: true, // 불투명한 하늘 다음에 그리기 위해서
    depthWrite: false,
  }));
  const skyMaterial = useRef<THREE.ShaderMaterial>(null);
  const groundMaterial = useRef<THREE.ShaderMaterial>(null);

  useFrame(() => {
    if (skyMaterial.current) skyMaterial.current.uniforms.uTime.value = motion.time;
    if (groundMaterial.current) groundMaterial.current.uniforms.uOn.value = motion.light;
  });

  return (
    <>
      <mesh position={[0, 12, -30]} renderOrder={-10} raycast={() => null}>
        <planeGeometry args={[140, 56]} />
        <shaderMaterial ref={skyMaterial} args={[sky]} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, GROUND_Y, 0]} renderOrder={-6} raycast={() => null}>
        <circleGeometry args={[30, 72]} />
        <shaderMaterial ref={groundMaterial} args={[ground]} />
      </mesh>
      <mesh position={[0, GROUND_Y + 3, -17]} renderOrder={-5} raycast={() => null}>
        <planeGeometry args={[100, 6]} />
        <shaderMaterial args={[forest]} />
      </mesh>
    </>
  );
}

export function Snow({ count }: { count: number }) {
  const [geometry] = useState(() => createSnowGeometry(count));
  const [args] = useState(() => ({
    uniforms: { uTime: { value: 0 }, uHeight: { value: SNOW_HEIGHT }, uScale: { value: 1 }, uFocus: { value: 15 } },
    vertexShader: snowVertex,
    fragmentShader: snowFragment,
    transparent: true,
    depthWrite: false,
  }));
  const material = useRef<THREE.ShaderMaterial>(null);

  useFrame((state) => {
    if (!material.current) return;
    const { uniforms } = material.current;
    uniforms.uTime.value = motion.time;
    uniforms.uScale.value = pointScale(state);
    uniforms.uFocus.value = state.camera.position.z - 2; // 트리 앞면에 초점
  });

  return (
    <points geometry={geometry} frustumCulled={false} renderOrder={2} raycast={() => null}>
      <shaderMaterial ref={material} args={[args]} />
    </points>
  );
}
