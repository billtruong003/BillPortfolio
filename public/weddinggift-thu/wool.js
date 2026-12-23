// Chất liệu thú bông đan len: texture đã bake mỗi mũi một màu (alpha = độ cao sợi),
// toon ramp + matcap tính ở vertex + lớp lông tơ (fur shell) vẽ bằng instancing, một draw call mỗi con.
// Tính thẳng trong không gian sRGB vì render target của app lưu sRGB.
import * as T from 'three';

// Con đứng sau người thì sậm dần ở chỗ sát người. app nối các ô này với mặt nạ của filter
export const BEHIND = { uPerson: { value: null }, uReg: { value: new T.Vector4(0, 0, 1, 1) }, uMk: { value: new T.Vector4() } };
export const LIGHT = { value: new T.Color(1, 1, 1) };      // màu và độ sáng theo cảnh, app cập nhật mỗi khung

const matcap = (() => {              // quả bóng len: sáng ấm góc trên trái, tối tím phía dưới, viền hắt nhẹ
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
  x.fillStyle = '#7d7580'; x.fillRect(0, 0, 128, 128);
  const g = (cx, cy, r, a, b) => { const q = x.createRadialGradient(cx, cy, 0, cx, cy, r); q.addColorStop(0, a); q.addColorStop(1, b); x.fillStyle = q; x.fillRect(0, 0, 128, 128); };
  g(64, 60, 74, 'rgba(150,144,140,1)', 'rgba(150,144,140,0)'); g(46, 34, 58, 'rgba(255,240,220,.95)', 'rgba(255,240,220,0)');
  g(70, 132, 56, 'rgba(70,52,84,.75)', 'rgba(70,52,84,0)'); g(118, 92, 34, 'rgba(255,196,176,.45)', 'rgba(255,196,176,0)');
  const t = new T.CanvasTexture(c); t.generateMipmaps = false; t.minFilter = T.LinearFilter; return t;
})();

const VERT = `
#include <common>
#include <skinning_pars_vertex>
#include <shadowmap_pars_vertex>
varying vec2 vUv2; varying vec3 vN; varying vec3 vP; varying vec2 vMc;
#ifdef FUR
  uniform float uShells, uLen; uniform vec3 uDroop; varying float vH;
#endif
void main() {
  vUv2 = uv;
  #include <beginnormal_vertex>
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <defaultnormal_vertex>
  #include <begin_vertex>
  #ifdef FUR
    vH = (float(gl_InstanceID) + 0.7) / uShells;
    transformed += normal * uLen * vH + uDroop * uLen * vH * vH;
  #endif
  #include <skinning_vertex>
  #include <project_vertex>
  #include <worldpos_vertex>
  #include <shadowmap_vertex>
  vN = normalize(transformedNormal); vP = mvPosition.xyz;
  vec3 e = normalize(vP), mx = normalize(vec3(-e.z, 0.0, e.x)), my = cross(mx, e);     // matcap ngay tại vertex
  vMc = vec2(dot(mx, vN), dot(my, vN)) * 0.49 + 0.5;
}`;

const FRAG = `
#include <common>
#include <packing>
#include <bsdfs>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
varying vec2 vUv2; varying vec3 vN; varying vec3 vP; varying vec2 vMc;
uniform sampler2D uMap, uMat, uLids, uAo; uniform vec3 uLight; uniform float uLid, uBump, uDens;
uniform sampler2D uPerson; uniform vec4 uReg, uMk, uSeat; uniform float uBack;      // uSeat: điểm ngồi/ôm và tầm tối quanh đó
#ifdef FUR
  uniform float uShells; varying float vH;
#endif
float yarn(vec4 t) { return clamp((t.a - 0.30) / 0.70, 0.0, 1.0); }

vec3 toon(vec3 c, vec3 n, float knit, float h, float ao) {
  float wl = smoothstep(0.72, 0.94, dot(c, vec3(0.3, 0.59, 0.11)));     // len trắng: chừa chỗ cho vùng sáng, khỏi cháy khi qua filter
  c *= 1.0 - 0.035 * wl;
  vec3 L = vec3(0.0, 1.0, 0.0); float sh = 1.0;
  #if NUM_DIR_LIGHTS > 0
    L = directionalLights[0].direction; sh = getShadowMask();
  #endif
  vec3 sd = vP - uSeat.xyz; ao *= 1.0 - 0.42 * exp(-dot(sd, sd) / max(uSeat.w * uSeat.w, 1e-3)) * step(0.01, uSeat.w);
  if (uBack > 0.5) {
    vec2 q = uReg.xy + gl_FragCoord.xy * uMk.zw * uReg.zw; q = vec2(q.x, 1.0 - q.y) + uMk.xy; float b = (texture2D(uPerson, q + vec2(0.035, 0.0)).r + texture2D(uPerson, q - vec2(0.035, 0.0)).r + texture2D(uPerson, q + vec2(0.0, 0.03)).r + texture2D(uPerson, q + vec2(0.0, 0.07)).r) * 0.25;
    ao *= 1.0 - 0.60 * b; sh *= 1.0 - 0.45 * b; c *= 0.93;
  }
  float s = (dot(n, L) * 0.5 + 0.5) * mix(0.42, 1.0, sh);
  s += (h - 0.5) * 0.10 * knit;                                   // sợi nhô lên bắt sáng trước, mép dải sáng gãy theo mũi đan
  s -= (1.0 - ao) * 0.50;                                          // chỗ khuất rơi vào dải tối sớm hơn, thành mảng bóng rõ nét
  float mid = smoothstep(0.40, 0.46, s), hi = smoothstep(0.76, 0.84, s);
vec3 dark = c * mix(vec3(0.66, 0.55, 0.64), vec3(0.79, 0.735, 0.765), wl);
  vec3 o = mix(dark, c, mid); o = mix(o, c * mix(1.07, 1.06, wl) + 0.025 * (1.0 - wl), hi);
  o *= mix(mix(vec3(0.50, 0.37, 0.43), vec3(0.52, 0.43, 0.48), wl), vec3(1.0), smoothstep(-0.05, 0.86, ao));                 // AO ngả mận ấm, không xám
  vec3 mc = texture2D(uMat, vMc).rgb; o *= mix(0.62 + 0.76 * mc, 0.78 + 0.36 * mc, wl);
  float rim = 1.0 - clamp(dot(n, normalize(-vP)), 0.0, 1.0);
  o += smoothstep(0.62, 0.78, rim) * (0.10 + 0.10 * n.y) * (c * 0.6 + 0.4) * ao * (1.0 - 0.6 * wl);
  // vùng nỉ (kính, mắt): một đốm bóng kiểu hoạt hình
  vec3 H = normalize(L + normalize(-vP)); o += (1.0 - knit) * smoothstep(0.955, 0.965, dot(n, H)) * 0.55 * sh;
  o = mix(o, 0.82 + 0.15 * (1.0 - exp(-(o - 0.82) / 0.15)), step(0.82, o));
  return o * mix(uLight, vec3(dot(uLight, vec3(0.3, 0.59, 0.11))) * vec3(1.01, 1.0, 0.985), wl * 0.75);
}
#ifdef FUR
  float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
#endif
void main() {
  vec4 t = texture2D(uMap, vUv2); float ao = texture2D(uAo, vUv2).r;
  vec3 n = normalize(vN); float facing = gl_FrontFacing ? 1.0 : -1.0; n *= facing;
  float knit = smoothstep(0.10, 0.26, t.a), h = yarn(t);
  #ifdef FUR
    if (knit < 0.6 || !gl_FrontFacing) discard;
    vec2 g = vUv2 * uDens, id = floor(g); float r = hash(id), len = 0.35 + 0.65 * hash(id + 17.0);
    if (vH > len) discard;
    vec2 off = (vec2(hash(id + 3.0), hash(id + 9.0)) - 0.5) * 0.45; float d = length(fract(g) - 0.5 - off);
    float rad = 0.46 * (1.0 - vH / len) + 0.10, a = 1.0 - smoothstep(rad - 0.16, rad, d);
    vec2 fw = fwidth(g); a = mix(a, 0.42 * (1.0 - vH), smoothstep(0.45, 1.1, max(fw.x, fw.y)));    // xa quá thì gộp thành màng lông, khỏi nhiễu hạt
    float edge = 1.0 - clamp(dot(n, normalize(-vP)), 0.0, 1.0);
    a *= mix(0.30, 0.95, smoothstep(0.15, 0.85, edge)) * (1.0 - 0.55 * vH);                          // rìa xù, giữa thưa cho thấy mũi đan
    vec3 c = toon(t.rgb * (0.94 + 0.20 * vH + 0.08 * (r - 0.5)), n, 1.0, 0.75, ao);
    gl_FragColor = vec4(c, a);
  #else
    // gờ sợi: nghiêng pháp tuyến theo độ cao mũi đan
    vec2 dx = dFdx(vUv2), dy = dFdy(vUv2); float h0 = h * uBump * knit, hx = yarn(texture2D(uMap, vUv2 + dx)) * uBump * knit - h0, hy = yarn(texture2D(uMap, vUv2 + dy)) * uBump * knit - h0;
    vec3 sx = dFdx(vP), sy = dFdy(vP), r1 = cross(sy, n), r2 = cross(n, sx); float det = dot(sx, r1) * facing;
    vec3 nb = normalize(abs(det) * n - sign(det) * (hx * r1 + hy * r2));
    vec3 c = t.rgb; vec4 lid = texture2D(uLids, vUv2); c = mix(c, lid.rgb, lid.a * uLid);
    float gap = smoothstep(0.0, 0.55, h); c = mix(c, mix(pow(c, vec3(1.7)) * vec3(0.86, 0.76, 0.80), c * 1.03, gap), knit);   // khe giữa mũi đậm màu len hơn chứ không xám bẩn
    gl_FragColor = vec4(toon(c, nb, knit, h, ao), 1.0);
  #endif
}`;

export function woolMaterials(map, lids, ao, dens, shells) {
  const lid = { value: 0 }, bump = { value: 0.1 }, droop = { value: new T.Vector3(0, -0.5, 0) }, seat = { value: new T.Vector4() }, back = { value: 0 };
  const make = fur => {
    const m = new T.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, lights: true, uniforms: T.UniformsUtils.merge([T.UniformsLib.lights, { uDens: { value: dens }, uShells: { value: shells }, uLen: { value: 0.0145 } }]), defines: fur ? { FUR: 1 } : {}, side: fur ? T.FrontSide : T.DoubleSide, transparent: fur, depthWrite: !fur, toneMapped: false });
    Object.assign(m.uniforms, { uMap: { value: map }, uMat: { value: matcap }, uLids: { value: lids }, uAo: { value: ao }, uLight: LIGHT, uLid: lid, uBump: bump, uDroop: droop, uSeat: seat, uBack: back, ...BEHIND });
    return m;
  };
  return { base: make(false), fur: make(true), lid, bump, droop, seat, back };
}

// Lưới lông: dùng chung thuộc tính với lưới thường, số lớp = số instance
export function furGeometry(g, shells) {
  const f = new T.InstancedBufferGeometry(); f.index = g.index; for (const k in g.attributes) f.setAttribute(k, g.attributes[k]); f.instanceCount = shells; f.boundingSphere = new T.Sphere(new T.Vector3(), 1e4); return f;
}
