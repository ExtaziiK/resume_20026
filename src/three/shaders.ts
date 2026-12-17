/* GLSL used by the scene. Colors passed as uniforms are linear (THREE.Color). */

// Simplex 3D noise — Ian McEwan, Ashima Arts (MIT License).
export const NOISE = /* glsl */ `
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0);
  const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy));
  vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz);
  vec3 l=1.0-g;
  vec3 i1=min(g.xyz,l.zxy);
  vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx;
  vec3 x2=x0-i2+C.yyy;
  vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=0.142857142857;
  vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.0*floor(p*ns.z*ns.z);
  vec4 x_=floor(j*ns.z);
  vec4 y_=floor(j-7.0*x_);
  vec4 x=x_*ns.x+ns.yyyy;
  vec4 y=y_*ns.x+ns.yyyy;
  vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy);
  vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.0+1.0;
  vec4 s1=floor(b1)*2.0+1.0;
  vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;
  vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x);
  vec3 p1=vec3(a0.zw,h.y);
  vec3 p2=vec3(a1.xy,h.z);
  vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
  vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0);
  m=m*m;
  return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}
float fbm(vec3 p){
  float f=0.0;float a=0.5;
  for(int i=0;i<5;i++){f+=a*snoise(p);p=p*2.03+vec3(1.7,9.2,3.1);a*=0.5;}
  return f;
}
`;

export const SKY_VERT = /* glsl */ `
varying vec3 vDir;
void main(){
  vDir = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const SKY_FRAG = /* glsl */ `
uniform vec3 uTop;
uniform vec3 uHorizon;
uniform vec3 uBottom;
uniform vec3 uBand;
uniform vec3 uPink;
uniform vec3 uTeal;
uniform vec3 uLav;
uniform vec3 uCoral;
uniform vec3 uBlue;
varying vec3 vDir;
${NOISE}
void main(){
  vec3 d = normalize(vDir);
  float h = d.y;
  vec3 col = mix(uHorizon, uTop, smoothstep(0.0, 0.9, h));
  col = mix(col, uBottom, smoothstep(0.0, 0.85, -h));

  // soft galactic band
  vec3 bn = normalize(vec3(0.32, 1.0, -0.4));
  float bd = dot(d, bn);
  float band = exp(-bd * bd / 0.06);
  float bandN = fbm(d * 3.0 + 4.0) * 0.5 + 0.5;
  col += uBand * band * (0.25 + 0.75 * bandN) * 0.5;

  // nebula clouds
  float n1 = fbm(d * 1.5 + vec3(1.7, 0.3, 2.9));
  float n2 = fbm(d * 2.1 + vec3(-4.1, 2.2, 0.7));
  float n3 = fbm(d * 2.8 + vec3(8.3, -1.4, 5.2));
  float n4 = fbm(d * 1.2 + vec3(-2.5, 6.1, -3.3));
  float m1 = smoothstep(0.02, 0.62, n1);
  float m2 = smoothstep(0.08, 0.66, n2);
  float m3 = smoothstep(0.10, 0.72, n3);
  float m4 = smoothstep(0.15, 0.7, n4);
  col += uPink * m1 * 0.42;
  col += uTeal * m2 * 0.30;
  col += uLav * m3 * (0.22 + band * 0.25);
  col += uBlue * m4 * 0.30;
  col += uCoral * pow(m1 * m2, 1.4) * 0.45;

  // tiny dust lanes
  float lanes = smoothstep(0.35, 0.75, fbm(d * 6.0 + 11.0));
  col *= 1.0 - lanes * 0.18 * band;

  gl_FragColor = vec4(col, 1.0);
}
`;

export const ATMO_VERT = /* glsl */ `
varying vec3 vN;
varying vec3 vV;
void main(){
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vN = normalize(mat3(modelMatrix) * normal);
  vV = normalize(cameraPosition - wp.xyz);
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`;

export const ATMO_FRAG = /* glsl */ `
uniform vec3 uColor;
uniform float uIntensity;
uniform float uPower;
varying vec3 vN;
varying vec3 vV;
void main(){
  float fr = 1.0 - clamp(dot(normalize(vN), normalize(vV)), 0.0, 1.0);
  float a = pow(fr, uPower) * uIntensity;
  gl_FragColor = vec4(uColor, a);
}
`;

export const STAR_VERT = /* glsl */ `
attribute float aSize;
attribute float aPhase;
attribute vec3 aColor;
uniform float uTime;
uniform float uPixelRatio;
uniform float uTwinkle;
varying vec3 vColor;
varying float vAlpha;
void main(){
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  float speed = 0.6 + fract(aPhase * 7.31) * 1.8;
  float tw = 1.0 - uTwinkle * (0.5 + 0.5 * sin(uTime * speed + aPhase * 6.2831)) * 0.55;
  vAlpha = tw;
  vColor = aColor;
  gl_PointSize = aSize * uPixelRatio * (0.8 + 0.2 * tw);
  gl_Position = projectionMatrix * mv;
}
`;

export const STAR_FRAG = /* glsl */ `
uniform float uFlare;
varying vec3 vColor;
varying float vAlpha;
void main(){
  vec2 uv = gl_PointCoord - 0.5;
  float d = length(uv);
  float core = 1.0 - smoothstep(0.0, 0.5, d);
  float glow = core * core;
  float spikes = uFlare * (exp(-abs(uv.x) * 40.0) + exp(-abs(uv.y) * 40.0)) * core;
  float a = (glow + spikes * 0.6) * vAlpha;
  gl_FragColor = vec4(vColor * a, a);
}
`;

export const FLAME_VERT = /* glsl */ `
varying vec2 vUv;
void main(){
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const FLAME_FRAG = /* glsl */ `
uniform vec3 uCore;
uniform vec3 uEdge;
uniform vec3 uTip;
uniform float uIntensity;
uniform float uTime;
varying vec2 vUv;
void main(){
  float v = clamp(vUv.y, 0.0, 1.0);
  float flick = 0.82 + 0.18 * sin(uTime * 46.0 + v * 14.0 + vUv.x * 6.2831);
  vec3 col = mix(uCore, uEdge, smoothstep(0.0, 0.4, v));
  col = mix(col, uTip, smoothstep(0.4, 1.0, v));
  float a = pow(max(1.0 - v, 0.0), 1.5) * uIntensity * flick;
  gl_FragColor = vec4(col * 1.6, a);
}
`;

export const CORONA_FRAG = /* glsl */ `
uniform vec3 uInner;
uniform vec3 uOuter;
uniform float uTime;
varying vec2 vUv;
void main(){
  vec2 p = vUv - 0.5;
  float r = length(p) * 2.0;
  float ang = atan(p.y, p.x);
  float rays = 0.5 + 0.5 * sin(ang * 9.0 + uTime * 0.25) * sin(ang * 5.0 - uTime * 0.18 + 1.3);
  float glow = exp(-r * 3.4) * 1.3 + exp(-r * 9.0) * 1.4;
  float ray = pow(clamp(rays, 0.0, 1.0), 3.0) * exp(-r * 2.6) * 0.55;
  float a = (glow + ray) * (1.0 - smoothstep(0.55, 1.0, r));
  vec3 col = mix(uOuter, uInner, exp(-r * 2.2));
  gl_FragColor = vec4(col, a);
}
`;

export const PARTICLE_VERT = /* glsl */ `
attribute float aLife;
attribute float aSize;
uniform float uPixelRatio;
varying float vLife;
void main(){
  vLife = aLife;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_PointSize = aSize * uPixelRatio * 260.0 / max(-mv.z, 0.1) * (0.35 + 0.65 * aLife);
  gl_Position = projectionMatrix * mv;
}
`;

export const PARTICLE_FRAG = /* glsl */ `
uniform vec3 uHot;
uniform vec3 uMid;
uniform vec3 uCool;
varying float vLife;
void main(){
  float d = length(gl_PointCoord - 0.5);
  if (d > 0.5 || vLife <= 0.0) discard;
  float a = (1.0 - smoothstep(0.0, 0.5, d)) * vLife;
  vec3 col = mix(uCool, uMid, smoothstep(0.0, 0.55, vLife));
  col = mix(col, uHot, smoothstep(0.65, 1.0, vLife));
  gl_FragColor = vec4(col * 1.5, a);
}
`;

export const DUST_VERT = /* glsl */ `
attribute float aTail;
uniform vec3 uCam;
uniform vec3 uStreak;
uniform float uBox;
varying float vA;
void main(){
  vec3 halfBox = vec3(uBox * 0.5);
  vec3 p = mod(position - uCam + halfBox, vec3(uBox)) - halfBox;
  vec3 wp = uCam + p - uStreak * aTail;
  float dist = length(p);
  vA = (1.0 - smoothstep(uBox * 0.2, uBox * 0.5, dist)) * smoothstep(1.5, 4.0, dist);
  gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
}
`;

export const DUST_FRAG = /* glsl */ `
uniform vec3 uColor;
uniform float uOpacity;
varying float vA;
void main(){
  gl_FragColor = vec4(uColor, vA * uOpacity);
}
`;

export const BASIC_UV_VERT = FLAME_VERT;
