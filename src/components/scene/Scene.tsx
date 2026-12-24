import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { useMedia, useReducedMotion } from '@/hooks/use-media';
import { BACKGROUND } from '@/lib/palette';
import { facingRotation, shortestTurn } from '@/lib/tree';
import type { Wish } from '@/lib/types';
import { useStore } from '@/store';
import { CodeTree, Lights, Star } from './CodeTree';
import { Gifts } from './Gifts';
import { Landscape, Snow } from './Landscape';
import { motion } from './motion';
import { FlyingWish, WishOrnaments } from './WishOrnaments';

const BUILD_SECONDS = 3.4;
const LIGHT_SECONDS = 1.8;

export default function Scene({ wishes }: { wishes: Wish[] }) {
  // 기기 성능에 맞춘 개수는 처음 한 번만 정한다
  const compactNow = useMedia('(max-width: 767px), (pointer: coarse)');
  const [compact] = useState(compactNow);
  const reduced = useReducedMotion();

  return (
    <Canvas
      dpr={compact ? [1, 1.5] : [1, 1.75]}
      camera={{ fov: 40, near: 0.1, far: 80, position: [0, 3.9, 17.6] }}
      gl={{ alpha: false, antialias: false, powerPreference: 'high-performance' }}
      style={{ touchAction: 'none' }}
    >
      <color attach="background" args={[BACKGROUND]} />
      <ambientLight intensity={0.75} color="#8FA9DE" />
      <directionalLight position={[4, 8, 9]} intensity={1.7} color="#FFF1DC" />
      <Stage reduced={reduced} wishes={wishes} compact={compact} />
      <Landscape compact={compact} />
      <AdaptiveResolution />
      <Gifts compact={compact} />
      <Star />
      <Snow count={compact ? 1400 : 3600} />
      <EffectComposer multisampling={compact ? 0 : 4}>
        <Bloom mipmapBlur luminanceThreshold={1} intensity={1.05} radius={0.78} />
        <Vignette offset={0.25} darkness={compact ? 0 : 0.55} />
      </EffectComposer>
    </Canvas>
  );
}

function Stage({ wishes, compact, reduced }: { wishes: Wish[]; compact: boolean; reduced: boolean }) {
  const tree = useRef<THREE.Group>(null);
  const flying = useStore((s) => s.flying);
  useDragRotation();

  useFrame(({ camera, pointer, size }, rawDt) => {
    const dt = Math.min(rawDt, 0.1); // 탭을 오래 떠났다 와도 튀지 않게
    const { phase, selected, flying, set } = useStore.getState();
    if (!reduced) motion.time += dt;

    if (phase === 'building') {
      motion.build = reduced ? 1 : Math.min(1, motion.build + dt / BUILD_SECONDS);
      if (motion.build === 1) set({ phase: 'lit' });
    } else if (phase === 'lit') {
      motion.build = 1;
      motion.light = reduced ? 1 : Math.min(1, motion.light + dt / LIGHT_SECONDS);
    }

    if (tree.current) {
      const focus = flying ?? selected;
      const rotation = tree.current.rotation;
      if (focus) {
        rotation.y += shortestTurn(rotation.y, facingRotation(focus.id)) * (reduced ? 1 : 1 - Math.exp(-dt * 3.5));
        motion.drag = 0;
      } else {
        rotation.y += motion.drag + (reduced ? 0 : dt * 0.12);
        motion.drag = 0;
      }
    }

    // 세로 화면에서도 트리 좌우가 잘리지 않는 거리. 아래 입력창 자리만큼 트리를 올린다.
    const aspect = size.width / size.height;
    const portrait = aspect < 0.8;
    const distance = Math.max(17.6, 10.8 / aspect);
    const lookY = portrait ? 2.5 : 3.35;
    const sway = reduced || compact ? 0 : 1;
    const ease = 1 - Math.exp(-dt * 2.5);
    camera.position.x += (pointer.x * 0.9 * sway - camera.position.x) * ease;
    camera.position.y += (lookY + 0.6 + pointer.y * 0.4 * sway - camera.position.y) * ease;
    camera.position.z += (distance - camera.position.z) * (motion.light === 0 && motion.build === 0 ? 1 : ease);
    camera.lookAt(0, lookY, 0);
  });

  return (
    <>
      <group ref={tree}>
        <CodeTree compact={compact} />
        <Lights count={compact ? 170 : 300} twinkle={!reduced} />
        <WishOrnaments wishes={wishes} />
      </group>
      {flying && <FlyingWish key={flying.id} wish={flying} tree={tree} />}
    </>
  );
}

const SLOW_FRAME = 1 / 38;

/** 프레임이 계속 느리면 해상도를 한 단계씩 낮춘다. 글자가 읽히도록 1배까지만. */
function AdaptiveResolution() {
  const setDpr = useThree((s) => s.setDpr);
  const sample = useRef({ frames: 0, time: 0 });

  useFrame(({ viewport }, dt) => {
    // 뒤에 있는 탭은 브라우저가 일부러 늦추므로 재지 않는다
    if (dt > 0.25 || document.hidden) {
      sample.current = { frames: 0, time: 0 };
      return;
    }
    sample.current.frames += 1;
    sample.current.time += dt;
    if (sample.current.time < 1.5) return;
    const average = sample.current.time / sample.current.frames;
    sample.current = { frames: 0, time: 0 };
    if (average > SLOW_FRAME && viewport.dpr > 1) setDpr(Math.max(1, viewport.dpr * 0.8));
  });
  return null;
}

/** 좌우로 끌면 트리가 돈다. */
function useDragRotation() {
  const canvas = useThree((s) => s.gl.domElement);
  useEffect(() => {
    let lastX: number | null = null;
    const down = (e: PointerEvent) => { lastX = e.isPrimary ? e.clientX : null; };
    const move = (e: PointerEvent) => {
      if (lastX === null || !e.isPrimary) return;
      motion.drag += (e.clientX - lastX) * 0.006;
      lastX = e.clientX;
    };
    const up = () => { lastX = null; };
    canvas.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    return () => {
      canvas.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
    };
  }, [canvas]);
}
