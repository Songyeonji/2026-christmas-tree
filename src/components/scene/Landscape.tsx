import { useFrame } from '@react-three/fiber';
import { useRef, useState } from 'react';
import * as THREE from 'three';
import { SKY } from '@/lib/palette';
import { GROUND_Y } from './CodeTree';
import { createSnowGeometry, SNOW_HEIGHT } from './geometry';
import { motion, pointScale } from './motion';
import { backdropFragment, forestFragment, groundFragment, skyFragment, snowFragment, snowVertex, worldVertex } from './shaders';

const color = (hex: string) => ({ value: new THREE.Color(hex) });

const SKY_SIZE = [140, 40] as const;
const SKY_POSITION = [0, 12, -30] as const;

/** 설산이 있는 하늘을 텍스처에 한 번 그려 둔다. 매 프레임 계산하면 내장 그래픽에서 무겁다. */
function bakeSky(gl: THREE.WebGLRenderer, target: THREE.WebGLRenderTarget) {
  const material = new THREE.ShaderMaterial({
    uniforms: { uTop: color(SKY.top), uMiddle: color(SKY.middle), uHorizon: color(SKY.horizon) },
    vertexShader: worldVertex,
    fragmentShader: skyFragment,
    blending: THREE.NoBlending,
  });
  const [w, h] = SKY_SIZE;
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
  plane.position.set(...SKY_POSITION);
  const scene = new THREE.Scene().add(plane);
  const camera = new THREE.OrthographicCamera(-w / 2, w / 2, h / 2, -h / 2, 0.1, 10);
  camera.position.set(SKY_POSITION[0], SKY_POSITION[1], SKY_POSITION[2] + 5);

  const previous = gl.getRenderTarget();
  gl.setRenderTarget(target);
  gl.render(scene, camera);
  gl.setRenderTarget(previous);
  plane.geometry.dispose();
  material.dispose();
}

/** 하늘과 설산, 침엽수 숲, 눈밭. 멀리 있는 것부터 그린다. */
export function Landscape({ compact }: { compact: boolean }) {
  const [target] = useState(() => {
    const width = compact ? 2048 : 3584;
    return new THREE.WebGLRenderTarget(width, Math.round((width * SKY_SIZE[1]) / SKY_SIZE[0]), {
      type: THREE.HalfFloatType,
      depthBuffer: false,
    });
  });
  const baked = useRef(false);
  const [sky] = useState(() => ({
    uniforms: { uTime: { value: 0 }, uSky: { value: target.texture } },
    vertexShader: worldVertex,
    fragmentShader: backdropFragment,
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

  useFrame(({ gl }) => {
    if (!baked.current) {
      bakeSky(gl, target);
      baked.current = true;
    }
    if (skyMaterial.current) skyMaterial.current.uniforms.uTime.value = motion.time;
    if (groundMaterial.current) groundMaterial.current.uniforms.uOn.value = motion.light;
  });

  return (
    <>
      <mesh position={SKY_POSITION} renderOrder={-10} raycast={() => null}>
        <planeGeometry args={[...SKY_SIZE]} />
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
    uniforms: { uTime: { value: 0 }, uHeight: { value: SNOW_HEIGHT }, uScale: { value: 1 }, uFocus: { value: 15 }, uStorm: { value: 0 }, uWind: { value: 0 } },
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
    uniforms.uStorm.value = motion.storm;
    uniforms.uWind.value = motion.wind;
    uniforms.uFocus.value = Math.max(state.camera.position.z - 2, 5); // 트리 앞면에 초점
  });

  return (
    <points geometry={geometry} frustumCulled={false} renderOrder={2} raycast={() => null}>
      <shaderMaterial ref={material} args={[args]} />
    </points>
  );
}
