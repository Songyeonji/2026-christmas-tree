import type { RootState } from '@react-three/fiber';
import * as THREE from 'three';

/** 매 프레임 바뀌는 값. React 상태가 아니라 useFrame에서만 읽고 쓴다. */
export const motion = {
  /** 조립 진행도 0~1 */
  build: 0,
  /** 조명 진행도 0~1 */
  light: 0,
  /** 연출용 시계. 움직임 줄이기에서는 멈춘다. */
  time: 0,
  /** 드래그로 더해진 회전량 */
  drag: 0,
  /** 확대 배율과, 그 배율로 가는 중인 목표값 */
  zoom: 1,
  zoomTarget: 1,
  /** 확대했을 때 위아래로 옮긴 거리 */
  pan: 0,
  /** 고른 소원을 정면으로 돌리는 중인지. 손으로 끌면 바로 풀린다. */
  focusing: false,
  /** 선물 상자의 장난: 눈보라 세기, 바람에 밀린 거리, 전구 파티 세기 */
  storm: 0,
  wind: 0,
  party: 0,
};

/** 월드 크기 1이 거리 1에서 차지하는 픽셀 수. */
export function pointScale({ camera, size, viewport }: RootState) {
  const fov = (camera as THREE.PerspectiveCamera).fov;
  return (size.height * viewport.dpr) / (2 * Math.tan(THREE.MathUtils.degToRad(fov / 2)));
}

export const ZOOM = { min: 0.65, max: 3.2 } as const;

export function zoomBy(factor: number) {
  motion.zoomTarget = THREE.MathUtils.clamp(motion.zoomTarget * factor, ZOOM.min, ZOOM.max);
  if (motion.zoomTarget <= 1) motion.pan = 0;
}

export function resetZoom() {
  motion.zoomTarget = 1;
  motion.pan = 0;
}
