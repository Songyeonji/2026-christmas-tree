import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { useMedia, useReducedMotion } from '@/hooks/use-media';
import { BACKGROUND } from '@/lib/palette';
import { facingRotation, shortestTurn, TREE, wishPosition } from '@/lib/tree';
import type { Wish } from '@/lib/types';
import { useStore } from '@/store';
import { CodeTree, Lights, Star } from './CodeTree';
import { Gifts } from './Gifts';
import { Landscape, Snow } from './Landscape';
import { motion, resetZoom, zoomBy } from './motion';
import { Surprises } from './Surprises';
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
      <Surprises reduced={reduced} />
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
  const look = useRef(3.35);
  const focused = useRef<number | undefined>(undefined);
  const flying = useStore((s) => s.flying);
  useGestures();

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
      const rotation = tree.current.rotation;
      const wish = flying ?? selected;
      if (wish?.id !== focused.current) {
        focused.current = wish?.id;
        motion.focusing = wish !== null;
      }
      rotation.y += motion.drag;
      motion.drag = 0;
      if (wish && motion.focusing) {
        rotation.y += shortestTurn(rotation.y, facingRotation(wish.id)) * (reduced ? 1 : 1 - Math.exp(-dt * 3.5));
      } else if (!wish && !reduced) {
        rotation.y += (dt * (0.12 + motion.party * 1.6)) / Math.max(motion.zoom, 1); // 카드를 읽는 동안은 멈춘다
      }
    }
    motion.wind += dt * motion.storm * 15;

    motion.zoom += (motion.zoomTarget - motion.zoom) * (1 - Math.exp(-dt * 9));
    const { zoom } = motion;

    // 세로 화면에서도 트리 좌우가 잘리지 않는 거리. 아래 입력창 자리만큼 트리를 올린다.
    const aspect = size.width / size.height;
    const portrait = aspect < 0.8;
    const distance = Math.max(17.6, 10.8 / aspect) / zoom;
    const home = portrait ? 2.5 : 3.35;

    // 확대할수록 위아래로 움직일 수 있는 폭이 넓어지고, 고른 소원이 있으면 그 높이를 본다
    const room = THREE.MathUtils.clamp((zoom - 1) / 1.2, 0, 1);
    const wish = flying ?? selected;
    motion.pan = THREE.MathUtils.clamp(motion.pan, (0.2 - home) * room, (TREE.height + 0.3 - home) * room);
    if (wish && motion.focusing && zoom > 1.05) motion.pan = (wishPosition(wish.id)[1] - home) * room;
    const lookY = home + motion.pan;

    const sway = reduced || compact ? 0 : 1 / Math.max(zoom, 1);
    const ease = 1 - Math.exp(-dt * (zoom > 1.05 ? 7 : 2.5));
    const settled = motion.light > 0 || motion.build > 0;
    look.current += (lookY - look.current) * (settled ? ease : 1);
    camera.position.x += (pointer.x * 0.9 * sway - camera.position.x) * ease;
    camera.position.y += (look.current + 0.6 / Math.max(zoom, 1) + pointer.y * 0.4 * sway - camera.position.y) * ease;
    camera.position.z += (distance - camera.position.z) * (settled ? 1 - Math.exp(-dt * 9) : 1);
    camera.lookAt(0, look.current, 0);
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

/** 끌면 회전하고 위아래로 움직인다. 휠, 두 손가락, +와 - 키로 확대한다. */
function useGestures() {
  const canvas = useThree((s) => s.gl.domElement);

  useEffect(() => {
    const pointers = new Map<number, { x: number; y: number }>();
    let spread = 0;
    let start = { x: 0, y: 0 };

    const distance = () => {
      const [a, b] = [...pointers.values()];
      return Math.hypot(a.x - b.x, a.y - b.y);
    };
    const down = (e: PointerEvent) => {
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 1) start = { x: e.clientX, y: e.clientY };
      if (pointers.size === 2) spread = distance();
    };
    const move = (e: PointerEvent) => {
      const last = pointers.get(e.pointerId);
      if (!last) return;
      const dx = e.clientX - last.x;
      const dy = e.clientY - last.y;
      last.x = e.clientX;
      last.y = e.clientY;
      if (pointers.size === 1) {
        if (Math.hypot(e.clientX - start.x, e.clientY - start.y) > 8) motion.focusing = false;
        motion.drag += (dx * 0.006) / Math.max(motion.zoom, 1);
        if (motion.zoomTarget > 1) motion.pan += (dy * 13) / canvas.clientHeight / motion.zoom;
      } else if (pointers.size === 2) {
        const next = distance();
        if (spread > 0) zoomBy(next / spread);
        spread = next;
      }
    };
    const up = (e: PointerEvent) => {
      pointers.delete(e.pointerId);
      spread = 0;
    };
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      const pixels = e.deltaMode === WheelEvent.DOM_DELTA_LINE ? e.deltaY * 16 : e.deltaY;
      // 트랙패드로 벌리는 동작은 ctrl이 눌린 작은 휠 이벤트로 온다
      zoomBy(Math.exp(-THREE.MathUtils.clamp(pixels, -120, 120) * (e.ctrlKey ? 0.01 : 0.0016)));
    };
    const key = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || (e.target as HTMLElement).closest?.('input, textarea')) return;
      if (e.key === '+' || e.key === '=') zoomBy(1.25);
      if (e.key === '-') zoomBy(0.8);
      if (e.key === '0') resetZoom();
    };
    const blockPageZoom = (e: Event) => e.preventDefault(); // iOS Safari

    canvas.addEventListener('pointerdown', down);
    canvas.addEventListener('wheel', wheel, { passive: false });
    canvas.addEventListener('gesturestart', blockPageZoom);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    window.addEventListener('keydown', key);
    return () => {
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('wheel', wheel);
      canvas.removeEventListener('gesturestart', blockPageZoom);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      window.removeEventListener('keydown', key);
    };
  }, [canvas]);
}
