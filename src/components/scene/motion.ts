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
};

/** 월드 크기 1이 거리 1에서 차지하는 픽셀 수. */
export function pointScale({ camera, size, viewport }: RootState) {
  const fov = (camera as THREE.PerspectiveCamera).fov;
  return (size.height * viewport.dpr) / (2 * Math.tan(THREE.MathUtils.degToRad(fov / 2)));
}
