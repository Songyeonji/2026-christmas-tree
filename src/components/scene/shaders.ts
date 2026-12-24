/** 셰이더끼리 함께 쓰는 노이즈. */
const noise = /* glsl */ `
// sin 기반 해시는 GPU마다 반올림이 달라 무늬가 끊긴다. 정수 연산으로 어디서나 같은 값을 만든다.
float hash(vec2 p) {
  uvec2 q = uvec2(ivec2(floor(p)) + 32768);
  q = q * 1664525u + 1013904223u;
  q.x += q.y * 1664525u;
  q.y += q.x * 1664525u;
  q ^= q >> 16u;
  q.x += q.y * 1664525u;
  return float((q.x ^ (q.x >> 16u)) & 0xffffffu) / 16777215.0;
}
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { v += a * vnoise(p); p = p * 2.03 + 17.1; a *= 0.5; }
  return v;
}`;

export const codeVertex = /* glsl */ `
uniform float uProgress, uTime;
attribute vec3 aPosition, aScatter, aColor;
attribute vec4 aCell;    // 아틀라스 칸: u, v, 너비, 높이
attribute vec2 aSize;    // 월드 크기
attribute vec4 aPose;    // 둘레 각도, 바깥으로 눕는 정도, 화면을 보는 정도, 기울기
attribute vec2 aFx;      // 조립 지연 0~1, 반짝임 시드
varying vec2 vUv;
varying vec3 vColor;

void main() {
  float p = clamp(uProgress * 1.6 - aFx.x * 0.6, 0.0, 1.0);
  p = 1.0 - pow(1.0 - p, 3.0);

  vec3 center = mix(aScatter, aPosition, p);
  float swirl = (1.0 - p) * 4.0;
  center.xz = mat2(cos(swirl), sin(swirl), -sin(swirl), cos(swirl)) * center.xz;
  center.x += sin(uTime * 0.9 + center.y * 1.3) * 0.012 * p;

  // 표면에 붙은 글자는 나무 둘레를 따라 눕고, 잎은 항상 화면을 본다
  vec2 corner = position.xy * aSize;
  float c = cos(aPose.w), s = sin(aPose.w);
  corner = mat2(c, s, -s, c) * corner;
  vec3 right = vec3(sin(aPose.x), 0.0, -cos(aPose.x));
  vec3 outward = vec3(cos(aPose.x), 0.0, sin(aPose.x));
  vec3 up = normalize(vec3(0.0, 1.0, 0.0) - outward * aPose.y);
  vec3 onTree = mat3(modelViewMatrix) * (right * corner.x + up * corner.y);
  vec3 onScreen = vec3(corner, 0.0);

  vec4 mv = modelViewMatrix * vec4(center, 1.0);
  float facing = dot(normalize(mat3(modelViewMatrix) * outward), normalize(-mv.xyz));
  mv.xyz += mix(onScreen, onTree, p * (1.0 - aPose.z));
  gl_Position = projectionMatrix * mv;

  vUv = vec2(aCell.x + uv.x * aCell.z, aCell.y + (1.0 - uv.y) * aCell.w);
  float shimmer = 1.0 + 0.22 * sin(uTime * (0.6 + aFx.y) + aFx.y * 60.0);
  float shade = mix(0.3, 1.0, smoothstep(-0.25, 0.45, facing)); // 뒤로 돌아갈수록 어둡게
  vColor = aColor * shimmer * mix(0.5, shade, p);
}`;

export const codeFragment = /* glsl */ `
uniform sampler2D uAtlas;
uniform float uCutoff;
varying vec2 vUv;
varying vec3 vColor;

void main() {
  float a = texture2D(uAtlas, vUv).a;
  a = clamp((a - 0.45) / max(fwidth(a), 0.001) + 0.5, 0.0, 1.0);
  if (a < uCutoff) discard;
  gl_FragColor = vec4(vColor, a);
}`;

const garland = /* glsl */ `
uniform float uParty;
vec3 partyColor(vec3 base, float along) {
  vec3 hue = 0.5 + 0.5 * cos(6.2832 * (along * 5.0 - uTime * 0.7 + vec3(0.0, 0.33, 0.67)));
  return mix(base, hue * hue * 1.5 + 0.03, uParty);
}
// 바닥부터 꼭대기까지 차례로 켜지고, 켜진 뒤에는 밝은 물결이 나선을 타고 오른다
float litAt(float y) { return smoothstep(0.0, 0.12, uOn * 1.12 - y / 8.0); }
float chase(float along) { return pow(0.5 + 0.5 * sin(along * 44.0 - uTime * 1.5), 6.0); }`;

export const lightsVertex = /* glsl */ `
uniform float uScale, uTime, uPulse, uOn, uTwinkle, uSoft;
attribute float aSeed, aAlong;
varying float vGlow;
varying float vFade;
varying vec3 vTint;
uniform vec3 uColor;
${garland}

void main() {
  float lit = litAt(position.y);
  vTint = partyColor(uColor, aAlong);
  float twinkle = 0.8 + 0.2 * sin(uTime * (1.0 + fract(aSeed * 7.3)) + aSeed * 40.0);
  vGlow = lit * mix(1.0, twinkle + chase(aAlong) * 0.9, uTwinkle);
  vGlow *= 1.0 + uPulse * 0.6 * step(0.5, fract(aSeed * 3.7));
  vFade = exp(-position.y * 0.55);
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  float size = mix(0.1 + 0.06 * fract(aSeed * 5.1), 0.75, uSoft);
  gl_PointSize = max(size * uScale / -mv.z, 2.0) * step(0.01, lit);
}`;

export const lightsFragment = /* glsl */ `
varying vec3 vTint;
varying float vGlow;

void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  if (d > 1.0) discard;
  gl_FragColor = vec4(vTint * vGlow * mix(3.6, 1.7, d), 1.0);
}`;

/** 눈밭에 비친 전구. 아래로 뒤집은 전구를 넓고 흐리게 그린다. */
export const reflectionFragment = /* glsl */ `
varying vec3 vTint;
varying float vGlow;
varying float vFade;

void main() {
  vec2 q = (gl_PointCoord - 0.5) * vec2(3.4, 2.0); // 세로로 길게 번진다
  float a = exp(-dot(q, q) * 3.5) * vFade * vGlow;
  gl_FragColor = vec4(vTint * a * 0.34, a * 0.34);
}`;

export const wireVertex = /* glsl */ `
varying vec2 vUv;
varying float vY;
void main() {
  vUv = uv;
  vY = position.y;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

export const wireFragment = /* glsl */ `
uniform float uOn, uTime, uTwinkle;
uniform vec3 uColor;
varying vec2 vUv;
varying float vY;
${garland}

void main() {
  float lit = litAt(vY);
  if (lit < 0.01) discard;
  gl_FragColor = vec4(partyColor(uColor, vUv.x) * lit * (0.55 + chase(vUv.x) * 1.5 * uTwinkle), 1.0);
}`;

export const haloVertex = /* glsl */ `
varying vec2 vPos;
void main() {
  vPos = uv * 2.0 - 1.0;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

export const haloFragment = /* glsl */ `
uniform float uOn, uTime;
uniform vec3 uColor;
varying vec2 vPos;

void main() {
  float d = length(vPos);
  float soft = exp(-d * d * 7.0) * 0.55 + exp(-d * 3.2) * 0.35;
  // 별에서 뻗는 가는 빛줄기
  float ray = exp(-abs(vPos.x) * 46.0) * exp(-abs(vPos.y) * 3.6) + exp(-abs(vPos.y) * 46.0) * exp(-abs(vPos.x) * 4.4);
  float a = (soft + ray * 0.45) * smoothstep(1.0, 0.55, d) * uOn * (0.92 + 0.08 * sin(uTime * 1.6));
  gl_FragColor = vec4(uColor * a, a);
}`;

export const snowVertex = /* glsl */ `
uniform float uTime, uHeight, uScale, uFocus, uStorm, uWind;
attribute float aSpeed, aSeed, aSize;
varying float vAlpha;
varying float vBlur;

void main() {
  vec3 pos = position;
  pos.y = mod(position.y - uTime * aSpeed, uHeight) - 1.0;
  pos.x = mod(position.x + 20.0 + uWind * (0.7 + fract(aSeed * 3.3) * 0.8), 40.0) - 20.0; // 눈보라에 떠밀린다
  pos.x += sin(uTime * 0.5 + aSeed) * 0.4;
  pos.z += cos(uTime * 0.35 + aSeed * 1.7) * 0.3;
  vec4 mv = modelViewMatrix * vec4(pos, 1.0);
  gl_Position = projectionMatrix * mv;

  // 초점은 트리에 맞고, 카메라에 가까울수록 크고 흐려진다
  float dist = -mv.z;
  vBlur = clamp((uFocus - dist) / (uFocus - 3.0), 0.0, 1.0);
  vBlur *= vBlur;
  gl_PointSize = clamp(aSize * (1.0 + vBlur * 1.6) * (1.0 + uStorm * 1.3) * uScale / dist, 1.0, 90.0);
  vAlpha = mix(0.9, 0.2, vBlur);
  vAlpha *= mix(1.0, 0.45, smoothstep(uFocus, uFocus + 14.0, dist)); // 먼 눈은 작고 옅다
  vAlpha *= smoothstep(1.2, 3.0, dist) * smoothstep(-0.9, 0.0, pos.y) * smoothstep(uHeight - 1.0, uHeight - 3.0, pos.y);
}`;

export const snowFragment = /* glsl */ `
varying float vAlpha;
varying float vBlur;

void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  float a = smoothstep(1.0, mix(0.35, 0.0, vBlur), d) * vAlpha;
  if (a < 0.008) discard;
  gl_FragColor = vec4(0.80, 0.87, 0.97, a);
}`;

export const worldVertex = /* glsl */ `
varying vec2 vPos;
varying vec3 vWorld;
void main() {
  vPos = uv * 2.0 - 1.0;
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}`;

/** 네이비 밤하늘과 두 겹의 설산. 무거워서 처음 한 번만 텍스처에 그린다. */
export const skyFragment = /* glsl */ `
uniform vec3 uTop, uMiddle, uHorizon;
varying vec3 vWorld;
${noise}

// 꺾은선 노이즈를 겹쳐 뾰족한 봉우리를 만든다
float crag(float x) {
  float i = floor(x);
  return mix(hash(vec2(i, 17.0)), hash(vec2(i + 1.0, 17.0)), x - i);
}
float ridge(float x, float seed) {
  x += seed * 31.0;
  float v = pow(crag(x * 0.115), 1.35) * 7.4;
  v += crag(x * 0.31 + 9.0) * 2.3;
  v += crag(x * 0.83 + 3.0) * 0.85;
  v += crag(x * 2.3) * 0.28;
  return v + crag(x * 6.1) * 0.09;
}

vec3 mountain(vec3 sky, float base, float seed, vec3 shadow, vec3 snow, float clarity) {
  float x = vWorld.x, y = vWorld.y;
  float top = base + ridge(x, seed);
  float body = smoothstep(0.05, -0.05, y - top);
  if (body <= 0.0) return sky; // 하늘에서는 아래 계산을 건너뛴다
  float below = top - y;
  // 능선에서 비스듬히 흘러내리는 면마다 빛과 그늘이 갈린다
  float bend = (fbm(vec2(x * 0.7, y * 0.7 + seed)) - 0.5) * 2.2;
  float side = ridge(x + below * 0.42 + bend + 0.3, seed) - ridge(x + below * 0.42 + bend - 0.3, seed);
  float light = smoothstep(-0.35, 0.35, side);
  float streak = fbm(vec2(x * 2.6 + y * 1.1, y * 0.55 + seed));
  light *= 0.72 + 0.5 * streak;
  vec3 color = mix(shadow, snow, light);
  color = mix(uHorizon, color, clarity * smoothstep(-1.5, 8.0, y));
  return mix(sky, color, body);
}

void main() {
  float h = clamp((vWorld.y + 0.8) / 24.0, 0.0, 1.0);
  vec3 color = mix(uHorizon, uMiddle, smoothstep(0.0, 0.42, h));
  color = mix(color, uTop, smoothstep(0.3, 1.0, h));

  vec3 clear = color;
  color = mountain(color, 4.4, 2.0, uMiddle * 1.7, vec3(0.110, 0.158, 0.275), 0.42);
  color = mountain(color, 0.6, 5.0, uMiddle * 1.05, vec3(0.098, 0.142, 0.250), 0.62);
  gl_FragColor = vec4(color, all(equal(color, clear)) ? 1.0 : 0.0);
}`;

/** 저장해 둔 하늘에 별의 깜빡임만 더한다. */
export const backdropFragment = /* glsl */ `
uniform sampler2D uSky;
uniform float uTime;
varying vec2 vPos;
varying vec3 vWorld;
${noise}

void main() {
  vec3 color = texture2D(uSky, vPos * 0.5 + 0.5).rgb;
  float sky = texture2D(uSky, vPos * 0.5 + 0.5).a; // 산이면 0
  vec2 g = vWorld.xy * 1.5;
  vec2 id = floor(g);
  if (hash(id) > 0.985) {
    float d = length(fract(g) - 0.5 - (vec2(hash(id + 3.0), hash(id + 9.0)) - 0.5) * 0.6);
    float blink = 0.6 + 0.4 * sin(uTime * 0.8 + hash(id + 5.0) * 40.0);
    color += smoothstep(0.07, 0.0, d) * blink * smoothstep(8.0, 16.0, vWorld.y) * sky * vec3(0.55, 0.65, 0.85);
  }
  color += (hash(gl_FragCoord.xy) - 0.5) / 255.0; // 그라데이션 띠 방지
  gl_FragColor = vec4(color, 1.0);
}`;

/** 침엽수 숲 실루엣. */
export const forestFragment = /* glsl */ `
uniform vec3 uNear, uFar, uHorizon;
varying vec3 vWorld;
${noise}

float conifers(vec2 p, float width, float tall, float seed) {
  float hit = 0.0;
  float cell = floor(p.x / width);
  for (float k = -1.0; k <= 1.0; k++) {
    float id = cell + k;
    float r = hash(vec2(id, seed));
    float height = tall * (0.55 + 0.75 * r) * (0.7 + 0.5 * vnoise(vec2(id * 0.21, seed)));
    float x = abs(p.x - (id + 0.5 + (hash(vec2(id, seed + 2.0)) - 0.5) * 0.7) * width);
    float t = p.y / height;
    if (t > 1.0) continue;
    float layer = fract(t * 7.0 + r);
    float half_ = height * 0.2 * (1.0 - t) * (1.18 - 0.5 * layer) + 0.012;
    hit = max(hit, smoothstep(0.03, -0.03, x - half_));
  }
  return hit;
}

void main() {
  vec2 p = vec2(vWorld.x, vWorld.y + 0.8);
  // 가운데는 트리가 돋보이도록 낮춘다
  float open = mix(0.5, 1.0, smoothstep(3.0, 15.0, abs(p.x)));
  float back = conifers(p, 0.75, 3.6 * open, 3.0);
  float front = conifers(p + vec2(4.3, 0.0), 1.15, 3.0 * open, 11.0);
  vec3 color = mix(uFar, uNear, front);
  color = mix(color, uHorizon, smoothstep(1.5, 0.0, p.y) * 0.75); // 발치의 안개
  gl_FragColor = vec4(color, max(back * 0.85, front));
}`;

export const groundFragment = /* glsl */ `
uniform float uOn;
uniform vec3 uHorizon;
varying vec3 vWorld;
${noise}

void main() {
  vec2 p = vWorld.xz;
  float d = length(p);
  // 바람결을 따라 가로로 누운 완만한 둔덕
  vec2 q = vec2(p.x * 0.13 + p.y * 0.05, p.y * 0.34);
  float drift = vnoise(q + 3.0) * 0.7 + vnoise(q * 2.3 + 8.0) * 0.3;
  float relief = vnoise(q + vec2(3.02, 3.14)) * 0.7 + vnoise(q * 2.3 + vec2(8.04, 8.3)) * 0.3 - drift; // 눈 둔덕의 밝은 면과 어두운 면
  vec3 snow = vec3(0.050, 0.078, 0.150) * (0.85 + drift * 0.4 + relief * 1.6);
  vec3 warm = vec3(0.74, 0.37, 0.095) * exp(-d * d * 0.043) * uOn;
  warm *= 0.85 + drift * 0.3 + relief * 1.8;
  float shade = mix(0.32, 1.0, smoothstep(0.4, 3.6, d)); // 트리 아래 그늘
  vec3 color = (snow + warm) * shade;

  float sparkle = step(0.9972, hash(floor(p * 34.0))) * smoothstep(10.0, 2.5, d);
  color += sparkle * vec3(0.75, 0.68, 0.55) * (0.15 + 0.55 * uOn);
  color = mix(color, uHorizon, smoothstep(8.0, 26.0, d));
  gl_FragColor = vec4(color, 1.0);
}`;

export const shadowFragment = /* glsl */ `
varying vec2 vPos;
void main() {
  gl_FragColor = vec4(0.004, 0.006, 0.014, 0.75 * smoothstep(1.0, 0.25, length(vPos)));
}`;

/** 상자 곁에 쌓인 눈. 가장자리는 눈밭으로 스며든다. */
export const moundVertex = /* glsl */ `
varying vec3 vNormalW;
varying float vHeight;
void main() {
  vHeight = position.y;
  vNormalW = normalize(mat3(modelMatrix) * (normal / vec3(1.0, 0.35, 1.0)));
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

export const moundFragment = /* glsl */ `
uniform float uOn;
varying vec3 vNormalW;
varying float vHeight;
void main() {
  float toTree = clamp(dot(vNormalW, normalize(vec3(0.0, 0.9, 0.35))), 0.0, 1.0);
  vec3 color = vec3(0.075, 0.110, 0.200) + vec3(0.72, 0.47, 0.22) * pow(toTree, 1.6) * uOn;
  gl_FragColor = vec4(color, smoothstep(0.05, 0.75, vHeight) * 0.95 * uOn);
}`;

/** 선물에서 나온 유령. 치마 끝이 물결친다. */
export const ghostVertex = /* glsl */ `
uniform float uTime;
varying vec3 vNormalV;
varying vec3 vView;
varying float vLow;
void main() {
  vLow = smoothstep(0.1, -0.85, position.y);
  float a = atan(position.z, position.x);
  vec3 p = position;
  p.xz *= 1.0 + vLow * 0.13 * sin(a * 6.0 + uTime * 5.0);
  p.y += vLow * 0.09 * sin(a * 6.0 - uTime * 4.0);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vNormalV = normalize(normalMatrix * normal);
  vView = normalize(-mv.xyz);
  gl_Position = projectionMatrix * mv;
}`;

export const ghostFragment = /* glsl */ `
uniform float uAlpha;
varying vec3 vNormalV;
varying vec3 vView;
varying float vLow;
void main() {
  float rim = pow(1.0 - abs(dot(normalize(vNormalV), normalize(vView))), 1.8);
  vec3 color = mix(vec3(0.62, 0.74, 0.92), vec3(0.95, 1.05, 1.25), rim);
  gl_FragColor = vec4(color, uAlpha * mix(0.78 + rim * 0.2, 0.25, vLow));
}`;

/** 글자가 터지는 불꽃놀이. */
export const fireworkVertex = /* glsl */ `
uniform float uTime;
uniform vec3 uFrom;
attribute vec3 aDirection, aTarget, aColor;
attribute vec4 aCell;
attribute vec4 aShape;  // 너비, 높이, 발사 시각, 시드
varying vec2 vUv;
varying vec3 vColor;
void main() {
  float t = uTime - aShape.z;
  float rise = clamp(t / 0.75, 0.0, 1.0);
  float after = max(t - 0.75, 0.0);
  vec3 center = mix(uFrom, aTarget, 1.0 - pow(1.0 - rise, 2.0));
  center += aDirection * (1.0 - exp(-2.6 * after)) * 2.7;
  center.y -= after * after * 0.42;
  float size = t < 0.0 ? 0.0 : mix(0.35, 1.0, smoothstep(0.0, 0.15, after));
  size *= 1.0 - smoothstep(1.7, 2.7, after);
  float turn = (aShape.w - 0.5) * after * 2.4;
  vec2 corner = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * (position.xy * aShape.xy * size);
  vec4 mv = modelViewMatrix * vec4(center, 1.0);
  mv.xy += corner;
  gl_Position = projectionMatrix * mv;
  vUv = vec2(aCell.x + uv.x * aCell.z, aCell.y + (1.0 - uv.y) * aCell.w);
  vColor = aColor * (1.0 + 2.2 * exp(-after * 2.0));
}`;

export const fireworkFragment = /* glsl */ `
uniform sampler2D uAtlas;
varying vec2 vUv;
varying vec3 vColor;
void main() {
  if (texture2D(uAtlas, vUv).a < 0.45) discard;
  gl_FragColor = vec4(vColor, 1.0);
}`;
