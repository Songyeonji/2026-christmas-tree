export const SLOTS = 300;
export const TREE = { height: 8, radius: 3, tiers: 7 } as const;
export const GOLDEN = Math.PI * (3 - Math.sqrt(5));

/** 높이 비율 t(0 바닥, 1 꼭대기)에서의 반지름. 층마다 아래가 넓어 전나무 실루엣이 된다. */
export function treeRadius(t: number) {
  const tier = (t * TREE.tiers) % 1;
  return (1 - t) * TREE.radius * (1.12 - 0.34 * tier);
}

/** 층의 끝을 이은 매끈한 바깥선. 전구 줄과 큰 글자가 이 선을 따른다. */
export function treeEnvelope(t: number) {
  return (1 - t) * TREE.radius * 1.06 + 0.04;
}

/** 소원 id로 자리를 정한다. 연속한 id 300개는 서로 다른 자리를 갖는다. */
export function wishPosition(id: number): [number, number, number] {
  const slot = (id * 181) % SLOTS; // 181은 300과 서로소
  const t = 1 - Math.sqrt(1 - (slot + 0.5) / SLOTS);
  // 층 경계에서는 위층 가지에 묻히지 않도록 바깥쪽 반지름을 쓴다
  const r = Math.max(treeRadius(t), treeRadius(Math.min(t + 0.03, 0.999))) + 0.12;
  const a = slot * GOLDEN;
  return [Math.cos(a) * r, t * TREE.height, Math.sin(a) * r];
}

/** 소원이 카메라(+z)를 보게 하는 트리의 y 회전값. */
export function facingRotation(id: number) {
  const [x, , z] = wishPosition(id);
  return Math.atan2(z, x) - Math.PI / 2;
}

/** from에서 to까지 가까운 방향의 각도 차이(-π ~ π). */
export function shortestTurn(from: number, to: number) {
  const d = (to - from) % (Math.PI * 2);
  if (d > Math.PI) return d - Math.PI * 2;
  if (d < -Math.PI) return d + Math.PI * 2;
  return d;
}
