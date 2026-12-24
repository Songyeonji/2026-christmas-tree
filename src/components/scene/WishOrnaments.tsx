import { type ThreeEvent, useFrame } from '@react-three/fiber';
import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { playChime } from '@/audio/engine';
import { ORNAMENTS } from '@/lib/palette';
import { SLOTS, wishPosition } from '@/lib/tree';
import type { Wish } from '@/lib/types';
import { useStore } from '@/store';
import { glow } from './geometry';
import { motion } from './motion';

const RADIUS = 0.13;
const HIT_RADIUS = 0.24;
const DRAG_TOLERANCE = 6; // 이보다 많이 움직였으면 클릭이 아니라 드래그
const FLIGHT_SECONDS = 1.8;

const colorOf = (wish: Wish) => ORNAMENTS[wish.color] ?? ORNAMENTS[0];

export function WishOrnaments({ wishes }: { wishes: Wish[] }) {
  const balls = useRef<THREE.InstancedMesh>(null);
  const hits = useRef<THREE.InstancedMesh>(null);
  const grown = useRef(0);
  const flying = useStore((s) => s.flying);
  const selected = useStore((s) => s.selected);
  const set = useStore((s) => s.set);
  const shown = flying ? wishes.filter((w) => w.id !== flying.id) : wishes;

  function layout(grow: number) {
    if (!balls.current || !hits.current) return;
    const matrix = new THREE.Matrix4();
    const color = new THREE.Color();
    shown.forEach((wish, i) => {
      matrix.makeScale(grow, grow, grow).setPosition(...wishPosition(wish.id));
      balls.current?.setMatrixAt(i, matrix);
      hits.current?.setMatrixAt(i, matrix);
      balls.current?.setColorAt(i, color.set(colorOf(wish).hex));
    });
    for (const mesh of [balls.current, hits.current]) {
      mesh.count = shown.length;
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere(); // 빠뜨리면 새 구슬이 클릭되지 않는다
    }
    if (balls.current.instanceColor) balls.current.instanceColor.needsUpdate = true;
  }

  useEffect(() => layout(grown.current));

  useFrame(() => {
    const target = THREE.MathUtils.smoothstep(motion.light, 0.5, 1);
    if (target === grown.current) return;
    grown.current = target;
    layout(target);
  });

  function onClick(e: ThreeEvent<MouseEvent>) {
    e.stopPropagation();
    if (e.delta > DRAG_TOLERANCE || e.instanceId === undefined) return;
    const wish = shown[e.instanceId];
    if (wish) set({ selected: wish, hovered: null });
  }

  function onPointerMove(e: ThreeEvent<PointerEvent>) {
    e.stopPropagation();
    if (e.pointerType !== 'mouse' || e.instanceId === undefined) return;
    const wish = shown[e.instanceId];
    if (wish) set({ hovered: { nickname: wish.nickname, x: e.clientX, y: e.clientY } });
  }

  const marked = selected && shown.some((w) => w.id === selected.id) ? selected : null;

  return (
    <>
      <instancedMesh ref={balls} args={[undefined, undefined, SLOTS]} frustumCulled={false} raycast={() => null}>
        <sphereGeometry args={[RADIUS, 20, 14]} />
        <meshStandardMaterial roughness={0.28} metalness={0.15} />
      </instancedMesh>
      <instancedMesh
        ref={hits}
        args={[undefined, undefined, SLOTS]}
        frustumCulled={false}
        onClick={onClick}
        onPointerMove={onPointerMove}
        onPointerOut={() => set({ hovered: null })}
      >
        <sphereGeometry args={[HIT_RADIUS, 8, 6]} />
        <meshBasicMaterial colorWrite={false} depthWrite={false} />
      </instancedMesh>
      {marked && <Marker key={marked.id} wish={marked} />}
    </>
  );
}

/** 선택한 구슬만 빛나게 덧그린다. */
function Marker({ wish }: { wish: Wish }) {
  const mesh = useRef<THREE.Mesh>(null);
  const [color] = useState(() => glow(colorOf(wish).hex, 1.15, 1.7));
  useFrame(() => mesh.current?.scale.setScalar(1.3 + Math.sin(motion.time * 3) * 0.12));
  return (
    <mesh ref={mesh} position={wishPosition(wish.id)} raycast={() => null}>
      <sphereGeometry args={[RADIUS, 20, 14]} />
      <meshBasicMaterial color={color} toneMapped={false} />
    </mesh>
  );
}

/** 새 소원이 화면 앞에서 자기 자리로 날아간다. 도착하면 카드가 열린다. */
export function FlyingWish({ wish, tree }: { wish: Wish; tree: React.RefObject<THREE.Group | null> }) {
  const mesh = useRef<THREE.Mesh>(null);
  const elapsed = useRef(0);
  const set = useStore((s) => s.set);
  const [color] = useState(() => glow(colorOf(wish).hex, 1.3, 1.7));

  useFrame(({ camera }, dt) => {
    if (!mesh.current || !tree.current) return;
    elapsed.current += Math.min(dt, 0.1);
    const t = Math.min(elapsed.current / FLIGHT_SECONDS, 1);
    const p = t * t * (3 - 2 * t);
    const start = new THREE.Vector3(-0.8, -1.4, -5).applyMatrix4(camera.matrixWorld);
    const end = tree.current.localToWorld(new THREE.Vector3(...wishPosition(wish.id)));
    const middle = start.clone().lerp(end, 0.5).add(new THREE.Vector3(1.6, 2.2, 1.5));
    mesh.current.position.copy(start.lerp(middle, p).lerp(middle.lerp(end, p), p));
    if (t === 1) {
      playChime();
      set({ flying: null, selected: wish });
    }
  });

  return (
    <mesh ref={mesh} raycast={() => null}>
      <sphereGeometry args={[RADIUS * 1.2, 20, 14]} />
      <meshBasicMaterial color={color} toneMapped={false} />
    </mesh>
  );
}
