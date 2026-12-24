export const treeVertex = /* glsl */ `
uniform float uProgress, uScale, uTime;
attribute vec3 aScatter;
attribute vec3 aColor;
attribute float aDelay;  // 0~1, 높이에 비례해 아래부터 조립된다
attribute float aGlyph;  // 0~15
attribute float aSize;
varying float vGlyph;
varying vec3 vColor;

void main() {
  float p = clamp(uProgress * 1.6 - aDelay * 0.6, 0.0, 1.0);
  p = 1.0 - pow(1.0 - p, 3.0);
  vec3 pos = mix(aScatter, position, p);
  float a = (1.0 - p) * 4.0;
  pos.xz = mat2(cos(a), sin(a), -sin(a), cos(a)) * pos.xz;
  pos.x += sin(uTime * 0.9 + pos.y * 1.3) * 0.015 * p;

  vec4 mv = modelViewMatrix * vec4(pos, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = max(aSize * uScale / -mv.z, 2.0);
  vGlyph = aGlyph;
  vColor = aColor * mix(0.55, 1.0, p);
}`;

export const treeFragment = /* glsl */ `
uniform sampler2D uAtlas;
varying float vGlyph;
varying vec3 vColor;

void main() {
  vec2 cell = vec2(mod(vGlyph + 0.5, 4.0) - 0.5, floor((vGlyph + 0.5) / 4.0));
  float alpha = texture2D(uAtlas, (gl_PointCoord + cell) / 4.0).a;
  if (alpha < 0.4) discard;
  gl_FragColor = vec4(vColor, 1.0);
}`;

export const lightsVertex = /* glsl */ `
uniform float uScale, uTime, uPulse, uOn, uTwinkle;
attribute float aSeed;
varying float vGlow;

void main() {
  // 바닥부터 꼭대기까지 차례로 켜진다
  float lit = smoothstep(0.0, 0.12, uOn * 1.12 - position.y / 8.0);
  float twinkle = 0.75 + 0.25 * sin(uTime * (1.0 + fract(aSeed * 7.3)) + aSeed * 40.0);
  vGlow = lit * mix(1.0, twinkle, uTwinkle) * (1.0 + uPulse * 0.7 * step(0.5, fract(aSeed * 3.7)));
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = max(0.085 * uScale / -mv.z, 2.0) * step(0.01, lit);
}`;

export const lightsFragment = /* glsl */ `
uniform vec3 uColor;
varying float vGlow;

void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  if (d > 1.0) discard;
  gl_FragColor = vec4(uColor * vGlow * mix(3.2, 1.6, d), 1.0);
}`;

export const snowVertex = /* glsl */ `
uniform float uTime, uHeight, uScale;
attribute float aSpeed, aSeed, aSize;
varying float vAlpha;

void main() {
  vec3 pos = position;
  pos.y = mod(position.y - uTime * aSpeed, uHeight) - 1.0;
  pos.x += sin(uTime * 0.5 + aSeed) * 0.4;
  pos.z += cos(uTime * 0.35 + aSeed * 1.7) * 0.3;
  vec4 mv = modelViewMatrix * vec4(pos, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = clamp(aSize * uScale / -mv.z, 1.0, 26.0);
  // 카메라에 붙은 눈과 바닥, 천장 근처의 눈은 서서히 사라진다
  vAlpha = smoothstep(1.5, 5.0, -mv.z) * smoothstep(-0.9, 0.0, pos.y) * smoothstep(uHeight - 1.0, uHeight - 3.0, pos.y);
}`;

export const snowFragment = /* glsl */ `
varying float vAlpha;

void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  float a = smoothstep(1.0, 0.25, d) * vAlpha * 0.8;
  if (a < 0.01) discard;
  gl_FragColor = vec4(0.82, 0.88, 0.97, a);
}`;

export const groundVertex = /* glsl */ `
varying vec2 vPos;
void main() {
  vPos = position.xy;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

export const groundFragment = /* glsl */ `
uniform float uOn;
varying vec2 vPos;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

void main() {
  float d = length(vPos);
  vec3 snow = vec3(0.030, 0.048, 0.085) * smoothstep(15.0, 2.0, d);
  vec3 warm = vec3(0.34, 0.17, 0.055) * exp(-d * d * 0.055) * uOn;
  float shade = mix(0.35, 1.0, smoothstep(0.6, 3.4, d)); // 트리 아래 그늘
  float sparkle = step(0.9965, hash(floor(vPos * 22.0))) * 0.35 * smoothstep(9.0, 3.0, d);
  float edge = smoothstep(16.0, 7.0, d);
  gl_FragColor = vec4((snow + warm) * shade + sparkle * vec3(0.7, 0.8, 1.0) * (0.3 + uOn), edge);
}`;
