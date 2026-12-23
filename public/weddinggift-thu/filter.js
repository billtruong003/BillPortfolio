// Filter: bóp mặt -> da -> trang điểm -> (ghép chibi) -> màu ảnh và khung.
// Mọi pass đọc và ghi màu sRGB đã mã hóa, không pass nào chuyển sang linear.
import * as T from 'three';
import { COLORS, rgb } from './tune.js';

const VERT = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const COMMON = `
precision highp float;
varying vec2 vUv;
const vec3 LUMA = vec3(0.2126, 0.7152, 0.0722);
vec3 toYcc(vec3 c){ float y = dot(c, vec3(0.299, 0.587, 0.114)); return vec3(y, (c.b - y) * 0.564, (c.r - y) * 0.713); }
vec3 toRgb(vec3 v){ return vec3(v.x + 1.403 * v.z, v.x - 0.344 * v.y - 0.714 * v.z, v.x + 1.773 * v.y); }
`;

const COPY = COMMON + `uniform sampler2D uTex; void main(){ gl_FragColor = vec4(texture2D(uTex, vUv).rgb, 1.0); }`;

const BLUR = COMMON + `
uniform sampler2D uTex; uniform vec2 uStep;
void main(){
  vec4 c = texture2D(uTex, vUv) * 0.2270270270;
  c += (texture2D(uTex, vUv + uStep * 1.3846153846) + texture2D(uTex, vUv - uStep * 1.3846153846)) * 0.3162162162;
  c += (texture2D(uTex, vUv + uStep * 3.2307692308) + texture2D(uTex, vUv - uStep * 3.2307692308)) * 0.0702702703;
  gl_FragColor = c;
}`;

const SQ = COMMON + `uniform sampler2D uTex; void main(){ vec3 c = texture2D(uTex, vUv).rgb; float y = dot(c, vec3(0.299, 0.587, 0.114)); gl_FragColor = vec4(c, y * y); }`;

const BEAUTY = COMMON + `
uniform sampler2D uSrc, uFine, uWide, uBroad, uMask, uPaint, uZone, uDisp;
uniform float uOn, uWarp, uAspect;
uniform float uSplit;      // > 0 là xem mặt gốc
uniform vec3 uGain;        // cân đèn vàng, áp cho cả hình nên mặt và cổ luôn cùng màu
uniform vec4 uFace[2];     // tâm (uv có nhân aspect), bán kính, độ gồ ghề của da
uniform vec3 uMed[2];      // màu da trung vị của chính người đó (YCbCr)
uniform vec4 uSk[2];       // mịn, mụn, quầng mắt, bóng dầu
uniform vec4 uTo[2];       // đều màu, sáng da, mắt răng, tạo khối
uniform vec4 uLipC[2], uBlC[2], uShC[2]; uniform vec2 uHair[2];   // màu + độ đậm; mày, mi
uniform vec4 uKiss[2];     // tâm, bán kính, lực lún
uniform vec2 uKissDir[2];
uniform vec4 uAxis[2];     // hướng xuống cằm (đơn vị), nửa bề ngang, nửa bề cao
const vec3 Y3 = vec3(0.299, 0.587, 0.114);

void main(){
  vec2 p = vec2(vUv.x * uAspect, vUv.y);
  if (uSplit > 0.0) { gl_FragColor = vec4(texture2D(uSrc, vUv).rgb, 1.0); return; }
  for (int i = 0; i < 2; i++) {
    if (uKiss[i].w <= 0.001) continue;
    float t = clamp(distance(p, uKiss[i].xy) / uKiss[i].z, 0.0, 1.0);
    p -= uKissDir[i] * uKiss[i].z * uKiss[i].w * (1.0 - t * t * (3.0 - 2.0 * t));
  }
  vec2 uv = vec2(p.x / uAspect, p.y);
  if (uWarp > 0.5) { uv += texture2D(uDisp, uv).rg; p = vec2(uv.x * uAspect, uv.y); }
  vec3 src = texture2D(uSrc, uv).rgb, col = src;

  if (uOn > 0.5) {
    // mỗi điểm ảnh thuộc về mặt gần nhất
    float d0 = distance(p, uFace[0].xy) / max(uFace[0].z, 1e-3), d1 = distance(p, uFace[1].xy) / max(uFace[1].z, 1e-3), dist = min(d0, d1);
    bool A = d0 <= d1; vec3 med = A ? uMed[0] : uMed[1]; vec4 sk = A ? uSk[0] : uSk[1], to = A ? uTo[0] : uTo[1];
    float rough = A ? uFace[0].w : uFace[1].w; vec2 hair = A ? uHair[0] : uHair[1];
    if (dist < 2.6) {
      vec3 fine = texture2D(uFine, uv).rgb; vec4 wd = texture2D(uWide, uv); vec3 wide = wd.rgb, broad = texture2D(uBroad, uv).rgb;
      vec4 mk = texture2D(uMask, uv), pa = texture2D(uPaint, uv), zo = texture2D(uZone, uv);
      vec3 vf = toYcc(fine), vw = toYcc(wide), vs = toYcc(src); float by = dot(broad, Y3);
      // giống da của chính người này tới đâu: dùng chung cho mặt, tai, cổ
      vec2 dc = (vw.yz - med.yz) / vec2(0.050, 0.044); float like = exp(-dot(dc, dc)) * smoothstep(0.06, 0.16, vw.x) * (1.0 - smoothstep(1.18, 1.42, vw.x / max(med.x, 0.05)));
      // ngoài mặt chỉ tính tai và cổ: tường, màn cửa màu giống da thì để yên
      vec4 ax = A ? uAxis[0] : uAxis[1]; vec2 r_ = p - (A ? uFace[0].xy : uFace[1].xy); float dn = dot(r_, ax.xy) / ax.w, sd = abs(dot(r_, vec2(-ax.y, ax.x))) / ax.z;
      float neck = smoothstep(0.55, 0.95, dn) * (1.0 - smoothstep(1.7, 2.3, dn)) * (1.0 - smoothstep(0.62, 0.92, sd)), ear = (1.0 - smoothstep(1.10, 1.28, sd)) * smoothstep(-0.55, -0.35, dn) * (1.0 - smoothstep(0.25, 0.5, dn));
      float brow_ = smoothstep(-1.0, -0.70, dn);      // sát chân tóc thì nhạt dần, trán khỏi có đường ranh
      float reach = max(neck, ear * 0.8), feat = max(max(mk.g, mk.b), max(mk.a, zo.r));
      float face = mk.r * mix(0.15, 1.0, brow_) * (1.0 - clamp(feat, 0.0, 1.0)), skin = face * mix(0.45, 1.0, like), body = max(skin, mix(like, sqrt(like), neck) * reach * (1.0 - clamp(feat, 0.0, 1.0)));

      // 1. mịn: vùng phẳng thì làm mịn, gần mép (mi, cánh mũi, nếp cười) thì giữ. Lỗ chân lông trả lại một phần
      vec3 dF = src - fine, dM = fine - wide; float s1 = sk.x * mix(0.72, 1.0, rough) * body;
      float var = max(0.0, wd.a - vw.x * vw.x), keep = var / (var + 0.0016 * s1 + 1e-5);
      keep = max(keep, smoothstep(0.05, 0.13, abs(dot(dM, Y3))));
      float eF = smoothstep(0.05, 0.14, abs(dot(dF, Y3)));
      col = wide + dM * mix(1.0, keep, clamp(s1 * 1.5, 0.0, 1.0)) + dF * mix(1.0, mix(0.52, 1.0, eF), s1);

      // 2. mụn: đốm nhỏ đỏ hơn hoặc sạm hơn xung quanh. Nốt ruồi (rất tối, không đỏ) thì giữ
      float red = max(0.0, vf.z - vw.z), dark = max(0.0, vw.x - vf.x), mole = smoothstep(0.13, 0.20, max(dark, vw.x - vs.x)) * (1.0 - smoothstep(0.016, 0.034, red));
      float sp = smoothstep(0.0030, 0.0105, red + max(dark, (vw.x - vs.x) * 0.6) * 0.26) * (1.0 - mole) * zo.b * skin * sk.y;
      vec3 clean = wide + vec3(max(0.0, dark * 0.35)) + max(dF * 0.40, vec3(-0.012)); col = mix(col, clean, sp);

      vec3 y = toYcc(col);
      // 3. bóng dầu: nén phần sáng vượt lên, trả lại màu da, chừa một chút cho có khối
      float over_ = max(0.0, y.x - clamp(by, med.x * 0.90, med.x * mix(1.14, 1.09, sk.w)) - 0.016), sh = face * sk.w * smoothstep(0.0, 0.05, over_);      // vệt bóng bạc màu nên không còn 'giống da', phải tính theo cả mặt
      y.x -= over_ * min(1.0, 1.4 * sk.w) * mix(skin, face, smoothstep(0.02, 0.10, over_)) * 0.90; y.yz = mix(y.yz, med.yz * (0.82 + 0.18 * (1.0 - sh)), sh * 0.75);
      // 4. quầng mắt: nâng nền về gần màu má, nếp mi vẫn còn vì chỉ cộng vào lớp nền
      float bag = pa.a * mk.r * (1.0 - clamp(mk.b * 1.5, 0.0, 1.0)) * sk.z, lack = clamp(med.x * 0.97 - vw.x, 0.0, 0.16);
      y.x += lack * 0.62 * bag; y.yz = mix(y.yz, med.yz + (y.yz - vw.yz), 0.6 * bag * smoothstep(0.0, 0.05, lack));
      // 5. đều màu, tới tận tai và cổ
      vec2 off = clamp(med.yz - vw.yz, vec2(-0.04), vec2(0.04)); y.yz += off * 0.70 * to.x * body;
      y.x += clamp(by - vw.x, -0.03, 0.03) * 0.35 * to.x * skin;
      // 6. sáng da
      y.x += to.y * body * 0.42 * y.x * (1.0 - y.x); y.y += to.y * body * 0.006;
      // 7. mắt và răng
      float whites = max(mk.b, mk.a) * smoothstep(0.32, 0.60, y.x); y.x += to.z * whites * 0.075; y.yz *= 1.0 - to.z * whites * 0.45;
      y.x += to.z * mk.b * dot(dF + dM * 0.5, Y3) * 0.9;
      col = clamp(toRgb(y), 0.0, 1.0);

      // 8. trang điểm: nhân vào da thật nên giữ sáng tối và vân da
      float lit = clamp(med.x / 0.66, 0.40, 1.12), mkA = mk.r * mix(0.35, 1.0, like);
      vec4 bl = A ? uBlC[0] : uBlC[1], lc = A ? uLipC[0] : uLipC[1], es = A ? uShC[0] : uShC[1];
      col = mix(col, col * (bl.rgb / max(max(bl.r, bl.g), bl.b)) * vec3(1.02), pa.r * bl.a * mkA * 0.40);
      col *= 1.0 - pa.g * to.w * mkA * vec3(0.17, 0.23, 0.26); col += pa.b * to.w * mkA * (1.0 - col) * vec3(0.20, 0.18, 0.15);
      col = mix(col, col * mix(vec3(1.0), es.rgb * 1.18, 0.85), zo.a * es.a * (1.0 - mk.b) * mk.r * 0.55);
      float ly = dot(col, Y3), lr = dot(wide, Y3), lk = clamp(mk.g, 0.0, 1.0) * lc.a;
      vec3 lipc = lc.rgb * lit * clamp(0.62 + 0.38 * lr / max(med.x * 0.72, 0.08), 0.6, 1.15) * pow(clamp(ly / max(lr, 0.05), 0.35, 1.9), 1.15);
      lipc /= mix(vec3(1.0), uGain, 0.75); lipc += max(0.0, ly - lr - 0.035) * 0.75; col = mix(col, lipc, lk * 0.80);
      col *= 1.0 - zo.r * hair.x * vec3(0.44, 0.50, 0.54) * mix(0.55, 1.0, smoothstep(0.0, 0.10, by - ly + 0.03));
      col = mix(col, vec3(0.085, 0.055, 0.055) * (0.6 + lit * 0.5), clamp(zo.g, 0.0, 1.0) * hair.y * 0.88);
    }
  }
  gl_FragColor = vec4(clamp(col * uGain, 0.0, 1.0), 1.0);
}`;

// Đặt hình camera vào vùng vẽ (vùng này rộng hơn ô ảnh để nhân vật thò ra viền). Ngoài ô ảnh thì trong suốt.
// Lấy mẫu Catmull-Rom rồi làm nét nhẹ: phóng hay thu hình camera đều không bị nhòe. Hạt nhiễu ở vùng phẳng thì không đụng.
const CAMERA = `uniform sampler2D uTex; uniform vec4 uReg, uHole; uniform vec2 uCam; uniform float uSharp;
vec3 crisp(vec2 q){
  vec2 px = 1.0 / uCam, sp = q * uCam, c = floor(sp - 0.5) + 0.5, f = sp - c;
  vec2 w0 = f * (-0.5 + f * (1.0 - 0.5 * f)), w1 = 1.0 + f * f * (-2.5 + 1.5 * f), w2 = f * (0.5 + f * (2.0 - 1.5 * f)), w3 = f * f * (-0.5 + 0.5 * f), w12 = w1 + w2, p0 = (c - 1.0) * px, p3 = (c + 2.0) * px, p12 = (c + w2 / w12) * px;
  vec3 mid = texture2D(uTex, p12).rgb, n = texture2D(uTex, vec2(p12.x, p0.y)).rgb, s = texture2D(uTex, vec2(p12.x, p3.y)).rgb, l = texture2D(uTex, vec2(p0.x, p12.y)).rgb, r = texture2D(uTex, vec2(p3.x, p12.y)).rgb;
  float a = w12.x * w12.y, b = w12.x * w0.y, d = w12.x * w3.y, e = w0.x * w12.y, g = w3.x * w12.y; vec3 o = (mid * a + n * b + s * d + l * e + r * g) / (a + b + d + e + g);
  float k = dot(o - (n + s + l + r) * 0.25, LUMA); k = clamp(k, -0.07, 0.07) * smoothstep(0.003, 0.016, abs(k)) * (1.0 - 0.7 * smoothstep(0.70, 0.90, dot(o, LUMA)));
  return clamp(o + k * uSharp, 0.0, 1.0);
}
bool inside(vec2 v){ return all(greaterThanEqual(v, uHole.xy)) && all(lessThanEqual(v, uHole.zw)); }
`;
const PLACE = COMMON + CAMERA + `void main(){
  vec2 q = uReg.xy + vUv * uReg.zw; bool in_ = inside(vUv);
  gl_FragColor = in_ && all(greaterThanEqual(q, vec2(0.0))) && all(lessThanEqual(q, vec2(1.0))) ? vec4(crisp(q), 0.0) : vec4(in_ ? vec3(0.165, 0.051, 0.086) : vec3(0.0), 0.0); }`;
// Vẽ lại người đè lên những con đứng phía sau, theo mặt nạ tách người. Độ sâu đặt giữa hai nhóm nên con đứng trước không bị đụng.
const COVER = COMMON + CAMERA + `uniform sampler2D uPerson; uniform vec2 uShift; void main(){
  vec2 q = uReg.xy + vUv * uReg.zw; if (!inside(vUv)) { gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0); return; } if (any(lessThan(q, vec2(0.0))) || any(greaterThan(q, vec2(1.0)))) { gl_FragColor = vec4(0.165, 0.051, 0.086, 1.0); return; }
  float m = smoothstep(0.32, 0.68, texture2D(uPerson, vec2(q.x, 1.0 - q.y) + uShift).r); if (m <= 0.0) { gl_FragColor = vec4(0.0); return; } gl_FragColor = vec4(crisp(q) * m, m); }`;

const GRADE = COMMON + `
uniform sampler2D uTex, uGlow, uMat, uAo, uPerson; uniform vec4 uReg; uniform vec2 uShift, uLit; uniform float uHasP, uShade;      // uAo: bóng sát, uLit: hướng tới đèn
uniform sampler2D uText; uniform float uHas; uniform vec4 uHole; uniform float uPop;      // ô ảnh trong khung; nhân vật được nằm trên khung từ cao độ nào trở lên
uniform vec3 uTint;
uniform float uMix, uAe, uExp, uCon, uSat, uLift, uGlowK, uTeal, uWarmHi, uFade, uSplit, uMirror, uFrame;
vec3 look(vec3 raw, vec3 glow, vec2 q){
  vec3 c = 1.0 - pow(1.0 - clamp(raw, 0.0, 1.0), vec3(uAe));   // kéo sáng, vùng sáng không cháy
  vec3 v0 = toYcc(raw); float skin = smoothstep(-0.20, -0.12, v0.y) * (1.0 - smoothstep(-0.03, 0.01, v0.y)) * smoothstep(0.015, 0.05, v0.z) * (1.0 - smoothstep(0.15, 0.21, v0.z));
  vec3 hi = glow * smoothstep(0.35, 0.95, dot(glow, LUMA)); c = 1.0 - (1.0 - c) * (1.0 - hi * uGlowK);
  float l = dot(c, LUMA); vec3 g = c + uExp * 2.0 * c * (1.0 - c);
  g = (g - 0.5) * mix(uCon, 1.0 + (uCon - 1.0) * 0.5, skin) + 0.5;                                    // da giữ độ chuyển mềm hơn nền
  float gl = dot(g, LUMA), cool = clamp(smoothstep(0.0, 0.10, v0.y) + smoothstep(0.0, 0.10, -v0.z), 0.0, 1.0);
  g = mix(vec3(gl), g, mix(uSat, 1.0, skin * 0.75) * mix(1.0, 0.88, cool * uTeal)); g += vec3(-0.02, 0.018, 0.012) * uTeal * cool;
  g += vec3(-0.030, 0.002, 0.026) * uFade * (1.0 - smoothstep(0.0, 0.55, l)) * (1.0 - skin);          // bóng tối ngả lạnh, da thì không
  g += vec3(0.024, 0.002, -0.010) * uWarmHi * smoothstep(0.35, 0.9, l) * (1.0 - skin * 0.6);
  g = g * (1.0 - uLift) + uTint * uLift; g *= 1.0 - 0.13 * smoothstep(0.25, 0.75, dot(q, q) * 2.0);
  return mix(raw, g, uMix);
}
void main(){
  vec2 w = vec2(uMirror > 0.5 ? 1.0 - vUv.x : vUv.x, vUv.y); vec4 t = texture2D(uTex, w); vec3 glow = texture2D(uGlow, w).rgb;
  bool in_ = all(greaterThanEqual(w, uHole.xy)) && all(lessThanEqual(w, uHole.zw)); vec2 q = (w - uHole.xy) / (uHole.zw - uHole.xy) - 0.5;
  float a = clamp(t.a, 0.0, 1.0); q *= 1.0 - a; vec3 o;
  if (in_ && uShade > 0.0 && a < 0.99) {      // bóng tiếp xúc: chỗ nhân vật áp vào người thì sậm sát mép, rồi loang theo hướng đèn. Tường phía sau ở xa nên gần như không có
    vec2 cq = uReg.xy + w * uReg.zw; float pm = uHasP > 0.5 ? smoothstep(0.30, 0.75, texture2D(uPerson, vec2(cq.x, 1.0 - cq.y) + uShift).r) : 0.7;
    float near_ = smoothstep(0.02, 0.80, texture2D(uAo, w + uLit * 0.18).a), far_ = smoothstep(0.03, 0.85, texture2D(uGlow, w + uLit).a);
    float k = (near_ * 0.50 + far_ * 0.42) * mix(0.10, 1.0, pm) * (1.0 - a) * uShade; t.rgb *= mix(vec3(1.0), vec3(0.34, 0.21, 0.20), clamp(k, 0.0, 0.85));
  }
  if (uFrame < 0.5) { gl_FragColor = vec4(clamp(uSplit > 0.0 ? t.rgb : look(t.rgb, glow, q), 0.0, 1.0), 1.0); return; }
  vec4 m = texture2D(uMat, vUv); a *= in_ ? smoothstep(uPop - 0.001, uPop + 0.05, vUv.y) : step(uPop, vUv.y);
  vec2 dr = vec2(uMirror > 0.5 ? 0.008 : -0.008, 0.010); m.rgb *= 1.0 - 0.34 * smoothstep(0.05, 0.9, texture2D(uGlow, w + dr).a) * smoothstep(uPop - 0.001, uPop + 0.02, vUv.y);      // nhân vật thò ra thì đổ bóng lên khung
  if (in_) o = (uSplit > 0.0 ? t.rgb : look(t.rgb, glow, q)) * (1.0 - m.a * (1.0 - a)) + m.rgb * (1.0 - a);
  else o = look(t.rgb / max(t.a, 0.02), glow, vec2(0.0)) * a + m.rgb * (1.0 - a);
  o = mix(o, mix(o, 0.80 + 0.13 * (1.0 - exp(-(o - 0.80) / 0.13)), step(0.80, o)), a);      // len trắng giữ vân, không cháy
  if (uHas > 0.5) { vec4 x = texture2D(uText, vUv); o = o * (1.0 - x.a) + x.rgb; }
  gl_FragColor = vec4(clamp(o, 0.0, 1.0), 1.0);
}`;

export const LOOKS = {
  goc:  { name: 'Gốc',       exp: 0,    con: 1,    sat: 1,    lift: 0,     tint: [0, 0, 0],          glow: 0,    teal: 0,   warm: 0,   fade: 0,   ae: 0 },
  dao:  { name: 'Kem Đào',   exp: 0.10, con: 1.05, sat: 1.08, lift: 0.014, tint: [1.00, 0.83, 0.78], glow: 0.07, teal: 0.2, warm: 2.4, fade: 0.0, ae: 0.45 },
  han:  { name: 'Hàn Trong', exp: 0.18, con: 0.98, sat: 0.90, lift: 0.024, tint: [0.88, 0.96, 1.00], glow: 0.06, teal: 1.8, warm: -0.6, fade: 0.9, ae: 0.6 },
  tiec: { name: 'Tiệc Tối',  exp: 0.05, con: 1.16, sat: 1.14, lift: 0.018, tint: [0.86, 0.66, 0.78], glow: 0.20, teal: 0.0, warm: 2.8, fade: 2.2, ae: 0.8 },
};

// 3 mảng da để đo màu trung vị và độ gồ ghề: má trái, má phải, trán
const PATCH = [[50, 205, 117], [280, 425, 346], [151, 108, 337]];

const median = a => { a.sort((x, y) => x - y); return a[a.length >> 1] || 0; };

const V4 = () => [new T.Vector4(), new T.Vector4()], V3 = () => [new T.Vector3(), new T.Vector3()], V2 = () => [new T.Vector2(), new T.Vector2()];

export class Filter {
  constructor(renderer) {
    this.r = renderer; this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quad = new T.Mesh(new T.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.scene = new T.Scene(); this.scene.add(this.quad);
    const mat = (fragmentShader, u) => new T.ShaderMaterial({ vertexShader: VERT, fragmentShader, uniforms: Object.fromEntries(Object.entries(u).map(([k, value]) => [k, { value }])), depthTest: false, depthWrite: false, toneMapped: false });
    this.mCopy = mat(COPY, { uTex: null }); this.mSq = mat(SQ, { uTex: null }); this.mBlur = mat(BLUR, { uTex: null, uStep: new T.Vector2() });
    // hai tấm phủ kín hình, nằm chung cảnh với nhân vật để cả khung chỉ vẽ một lượt
    const sheet = (frag, o, u) => { const U = this.camU ||= { uTex: { value: null }, uReg: { value: new T.Vector4(0, 0, 1, 1) }, uHole: { value: new T.Vector4(0, 0, 1, 1) }, uCam: { value: new T.Vector2(1, 1) }, uSharp: { value: 0 } };
      const m = new T.Mesh(this.quad.geometry, new T.ShaderMaterial({ vertexShader: 'varying vec2 vUv; uniform float uZ; void main(){ vUv = uv; vec4 c = projectionMatrix * vec4(0.0, 0.0, uZ, 1.0); gl_Position = vec4(position.xy, c.z / c.w, 1.0); }', fragmentShader: frag, uniforms: { ...U, uZ: { value: -300 }, ...u }, depthWrite: false, toneMapped: false, ...o })); m.frustumCulled = false; return m; };
    this.personU = { value: null }; this.shiftU = { value: new T.Vector2() };
    this.back = sheet(PLACE, { depthTest: false, blending: T.NoBlending }, {}); this.back.renderOrder = -100;
    this.cover = sheet(COVER, { transparent: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.ZeroFactor }, { uPerson: this.personU, uShift: this.shiftU }); this.cover.renderOrder = -50; this.cover.visible = false;
    this.mBeauty = mat(BEAUTY, { uSrc: null, uFine: null, uWide: null, uBroad: null, uMask: null, uPaint: null, uZone: null, uDisp: null, uOn: 0, uWarp: 0, uAspect: 1, uSplit: -1, uGain: new T.Vector3(1, 1, 1), uFace: V4(), uMed: V3(), uSk: V4(), uTo: V4(), uLipC: V4(), uBlC: V4(), uShC: V4(), uHair: V2(), uKiss: V4(), uKissDir: V2(), uAxis: V4() });
    this.mGrade = mat(GRADE, { uTex: null, uGlow: null, uMat: null, uHole: new T.Vector4(0, 0, 1, 1), uPop: 0, uText: null, uHas: 0, uTint: new T.Vector3(), uMix: 1, uAe: 1, uExp: 0, uCon: 1, uSat: 1, uLift: 0, uGlowK: 0, uTeal: 0, uWarmHi: 0, uFade: 0, uSplit: -1, uMirror: 0, uFrame: 0, uAo: null, uPerson: null, uReg: new T.Vector4(0, 0, 1, 1), uShift: new T.Vector2(), uLit: new T.Vector2(), uHasP: 0, uShade: 1 }); this.lit = [0, 1];
    const gl = renderer.getContext(); this.half = !!(gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'));
    this.probe = document.createElement('canvas'); this.probe.width = 96; this.probe.height = 32; this.pctx = this.probe.getContext('2d', { willReadFrequently: true });
    this.stats = [0, 1].map(() => ({ med: [0.6, -0.08, 0.09], rough: 0.7, raw: 0, side: 0, ready: false }));
    this.ambient = { rgb: [0.5, 0.5, 0.5], luma: 0.5 }; this.gain = [1, 1, 1];
    this.look = 'dao'; this.split = -1; this.adaptive = true; this.mirror = false; this.kisses = [{ k: 0 }, { k: 0 }];
    this.region = [0, 0, 1, 1]; this.hole = [0, 0, 1, 1]; this.pop = 0; this.frameTex = null; this.sharp = 0.75; this.shade = 1;
  }

  // w, h: cỡ hình camera; W, H: cỡ vùng vẽ (cả khung)
  resize(w, h, W, H, samples) {
    const id = [w, h, W, H, samples].join(); if (this.id === id) return; this.id = id; Object.assign(this, { w, h, W, H, samples });
    const rt = (a, b, o = {}) => new T.WebGLRenderTarget(Math.max(2, Math.round(a)), Math.max(2, Math.round(b)), { depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter, ...o }), hf = this.half ? { type: T.HalfFloatType } : {};
    for (const k of ['cam_', 'f1', 'f2', 'w1', 'w2', 'b1', 'b2', 'm1', 'm2', 'pt', 'zn', 'dp', 'g1', 'g2', 'a1', 'a2', 'main']) this[k]?.dispose();
    this.cam_ = rt(w, h); this.f1 = rt(w / 2, h / 2); this.f2 = rt(w / 2, h / 2); this.w1 = rt(w / 4, h / 4, hf); this.w2 = rt(w / 4, h / 4, hf); this.b1 = rt(w / 12, h / 12); this.b2 = rt(w / 12, h / 12);
    this.m1 = rt(w / 2, h / 2); this.m2 = rt(w / 2, h / 2); this.pt = rt(w / 6, h / 6); this.zn = rt(w, h); const d = 360 / Math.max(w, h); this.dp = rt(w * d, h * d, hf);
    this.g1 = rt(W / 8, H / 8); this.g2 = rt(W / 8, H / 8); this.a1 = rt(W / 4, H / 4); this.a2 = rt(W / 4, H / 4); this.main = rt(W, H, { depthBuffer: true, samples });
  }

  pass(material, target) { this.quad.material = material; this.r.setRenderTarget(target); this.r.render(this.scene, this.cam); }
  blur(tex, a, b, step) {
    const u = this.mBlur.uniforms; u.uTex.value = tex; u.uStep.value.set(step / a.width, 0); this.pass(this.mBlur, a);
    u.uTex.value = a.texture; u.uStep.value.set(0, step / b.height); this.pass(this.mBlur, b);
  }

  // Đo da từng mặt: màu trung vị và độ gồ ghề. Da đã makeup thì phẳng nên được làm mịn ít hơn.
  measure(source, sw, sh, faces, tex) {
    if (tex) return this.measureLater(tex, sw, sh, faces.slice(0, 2).map(f => f.lm.slice())); const x = this.pctx;
    faces.slice(0, 2).forEach((f, i) => {
      const l = f.lm; if (!l) return; const X = k => l[k * 2] * sw, Yy = k => l[k * 2 + 1] * sh;
      const u = Math.hypot(X(454) - X(234), Yy(454) - Yy(234)), size = u * 0.17;
      PATCH.forEach((ids, k) => { const cx = ids.reduce((a, j) => a + X(j), 0) / 3, cy = ids.reduce((a, j) => a + Yy(j), 0) / 3; x.drawImage(source, cx - size / 2, cy - size / 2, size, size, k * 32, 0, 32, 32); });
      this.readSkin(i, x.getImageData(0, 0, 96, 32).data);
    });
    x.drawImage(source, 0, 0, sw, sh, 0, 0, 16, 16); this.readScene(x.getImageData(0, 0, 16, 16).data, faces.filter(f => f.lm).length);
  }
  readSkin(i, d) {
      const Y = [], B = [], Rr = [], hf = [], L = new Float32Array(96 * 32);
      for (let n = 0; n < L.length; n++) { const r = d[n * 4] / 255, g = d[n * 4 + 1] / 255, b = d[n * 4 + 2] / 255, y = 0.299 * r + 0.587 * g + 0.114 * b; L[n] = y; Y.push(y); B.push((b - y) * 0.564); Rr.push((r - y) * 0.713); }
      for (let yy = 2; yy < 30; yy += 1) for (let xx = 0; xx < 96; xx++) { const m = xx % 32; if (m < 2 || m > 29) continue; let s = 0; for (let a = -2; a <= 2; a++) for (let b2 = -2; b2 <= 2; b2++) s += L[(yy + a) * 96 + xx + b2]; hf.push(Math.abs(L[yy * 96 + xx] - s / 25)); }
      const st = this.stats[i], med = [median(Y), median(B), median(Rr)], raw = median(hf) / Math.max(0.15, med[0]), rough = Math.min(1, Math.max(0.3, 0.3 + (raw - 0.004) / 0.012 * 0.7));
      const a = st.ready ? 0.25 : 1, mean = k => { let t = 0; for (let yy = 0; yy < 32; yy++) for (let xx = 0; xx < 32; xx++) t += L[yy * 96 + k * 32 + xx]; return t / 1024; };
      const l0 = mean(0), l1 = mean(1); st.side += ((l1 - l0) / Math.max(0.1, l0 + l1) - st.side) * a;   // má nào sáng hơn
      st.med = st.med.map((v, k) => v + (med[k] - v) * a); st.raw += (raw - st.raw) * a; st.rough += (rough - st.rough) * a; st.ready = true;
  }
  readScene(d, n_) {
    const s = [0, 0, 0];
    for (let n = 0; n < d.length; n += 4) for (let k = 0; k < 3; k++) s[k] += d[n + k] / 255 / 256;
    const q = this.seen ? 0.3 : 1; this.seen = true; this.scene_ = (this.scene_ || s).map((v, k) => v + (s[k] - v) * q);
    // đèn vàng: nhìn cả màu da lẫn màu cảnh. Da người dưới đèn trắng có đỏ/lam khoảng 1,3 tới 1,7
    const w = Math.max(...[0, 1].map(i => { const [y, cb, cr] = this.stats[i].med; return i < n_ ? (y + 1.403 * cr) / Math.max(0.05, y + 1.773 * cb) : 0; }), 0), rs = this.scene_[0] / Math.max(0.03, this.scene_[2]);
    this.warm = Math.min(1, Math.max(0, (w ? (w - 1.62) / 1.1 * 0.65 : 0) + (rs - 1.18) / 0.9 * 0.35));
  }
  // Một lượt vẽ gom 3 mảng da của từng mặt và cả cảnh thu nhỏ vào tấm 112x64, rồi đọc về không đồng bộ
  async measureLater(tex, sw, sh, lms) {
    if (this.reading) return; this.reading = true;
    try {
      const m = this.mProbe ||= new T.ShaderMaterial({ vertexShader: VERT, fragmentShader: COMMON + 'uniform sampler2D uTex; uniform vec4 uP[6]; void main(){ vec2 g = vUv * vec2(3.5, 2.0); int c = int(g.x), r = int(g.y); vec4 p = c > 2 ? vec4(0.0, 0.0, 1.0, 1.0) : vec4(0.0); if (c < 3) for (int i = 0; i < 6; i++) if (i == r * 3 + c) p = uP[i]; vec2 f = c > 2 ? vec2((g.x - 3.0) * 2.0, fract(g.y * 2.0)) : fract(g); gl_FragColor = vec4(texture2D(uTex, p.xy + f * p.zw).rgb, 1.0); }', uniforms: { uTex: { value: null }, uP: { value: Array.from({ length: 6 }, () => new T.Vector4()) } }, depthTest: false, depthWrite: false, toneMapped: false });
      this.probeRt ||= new T.WebGLRenderTarget(112, 64, { depthBuffer: false }); m.uniforms.uTex.value = tex;
      lms.forEach((l, i) => PATCH.forEach((ids, k) => { const u = Math.hypot((l[908] - l[468]) * sw, (l[909] - l[469]) * sh) * 0.17, cx = ids.reduce((a, j) => a + l[j * 2], 0) / 3, cy = 1 - ids.reduce((a, j) => a + l[j * 2 + 1], 0) / 3; m.uniforms.uP.value[i * 3 + k].set(cx - u / sw / 2, cy - u / sh / 2, u / sw, u / sh); }));
      this.pass(m, this.probeRt); const b = this.probeBuf ||= new Uint8Array(112 * 64 * 4); await this.r.readRenderTargetPixelsAsync(this.probeRt, 0, 0, 112, 64, b);
      const cut = (x, y, w, h) => { const o = new Uint8Array(w * h * 4); for (let k = 0; k < h; k++) o.set(b.subarray(((y + k) * 112 + x) * 4, ((y + k) * 112 + x + w) * 4), k * w * 4); return o; };
      lms.forEach((_, i) => this.readSkin(i, cut(0, i * 32, 96, 32))); this.readScene(cut(96, 0, 16, 16), lms.length);
    } catch (e) { console.warn(e); } finally { this.reading = false; }
  }
  setGain(v) {                       // v: thanh cân đèn vàng 0..1
    const w = (this.warm || 0) * v, g = [1 - 0.13 * w, 1 - 0.005 * w, 1 + 0.52 * w]; this.gain = g; const s = this.scene_ || [0.5, 0.5, 0.5];
    this.ambient.rgb = s.map((x, k) => Math.min(1, x * g[k])); this.ambient.luma = this.ambient.rgb[0] * 0.3 + this.ambient.rgb[1] * 0.59 + this.ambient.rgb[2] * 0.11;
  }

  // faces: tối đa 2 mặt có lm; tunes: bộ chỉnh của từng mặt; fm: lưới mặt đã cập nhật
  beauty(srcTex, faces, fm, tunes, fresh = true) {
    const asp = this.w / this.h, U = this.mBeauty.uniforms, q = v => (v || 0) / 100; let on = false, warp = false, px = 0;
    for (let i = 0; i < 2; i++) {
      const f = faces[i], F = fm.faces[i]; if (!f?.lm) { U.uFace.value[i].set(-90, -90, 0.001, 0); continue; }
      const l = f.lm, t = tunes[i], P = k => [l[k * 2] * asp, 1 - l[k * 2 + 1]], a = P(10), c = P(152), hei = Math.hypot(a[0] - c[0], a[1] - c[1]); px = Math.max(px, F.wide * this.h); on = true; warp ||= !F.flat;
      U.uFace.value[i].set((a[0] + c[0]) / 2, (a[1] + c[1]) / 2, Math.max(F.w, hei) * 0.62, this.adaptive ? this.stats[i].rough : 0.8); U.uMed.value[i].fromArray(this.stats[i].med); U.uAxis.value[i].set((c[0] - a[0]) / hei, (c[1] - a[1]) / hei, Math.max(F.w, hei * 0.7) / 2, hei / 2);
      U.uSk.value[i].set(q(t.smooth), q(t.spot), q(t.bag), q(t.shine)); U.uTo.value[i].set(q(t.even), q(t.bright), q(t.clear), q(t.mShape)); U.uHair.value[i].set(q(t.mBrow), q(t.mLash));
      for (const [u, k] of [['uLipC', 'mLip'], ['uBlC', 'mBlush'], ['uShC', 'mShadow']]) U[u].value[i].set(...rgb(COLORS[k][t[k + 'C']][1]), q(t[k]));
    }
    on &&= this.split <= 0; warp &&= this.half && on;
    if (on && fresh) {
      this.mCopy.uniforms.uTex.value = srcTex; this.pass(this.mCopy, this.f1); this.blur(this.f1.texture, this.m1, this.f2, Math.max(0.5, px * 0.0062 / 2));
      this.mSq.uniforms.uTex.value = this.f2.texture; this.pass(this.mSq, this.w2); this.blur(this.w2.texture, this.w1, this.w2, Math.max(0.8, px * 0.022 / 4)); this.blur(this.w2.texture, this.w1, this.w2, Math.max(0.6, px * 0.016 / 4));
      this.mCopy.uniforms.uTex.value = this.w2.texture; this.pass(this.mCopy, this.b2); for (const k of [0.045, 0.06]) this.blur(this.b2.texture, this.b1, this.b2, Math.max(0.7, px * k / 12));
      fm.drawMask(this.r, this.f1); this.blur(this.f1.texture, this.m1, this.m2, Math.max(0.55, px * 0.0032 / 2)); fm.drawPaint(this.r, this.pt); fm.drawZone(this.r, this.zn); if (warp) fm.drawDisp(this.r, this.dp);
    }
    U.uSrc.value = srcTex; U.uFine.value = this.f2.texture; U.uWide.value = this.w2.texture; U.uBroad.value = this.b2.texture; U.uMask.value = this.m2.texture; U.uPaint.value = this.pt.texture; U.uZone.value = this.zn.texture; U.uDisp.value = this.dp.texture;
    U.uAspect.value = asp; U.uOn.value = +on; U.uWarp.value = +warp; U.uSplit.value = this.split; U.uGain.value.fromArray(this.gain);
    this.kisses.forEach((k, i) => { U.uKiss.value[i].set(k.x || 0, k.y || 0, k.r || 1, k.k); U.uKissDir.value[i].set(k.dx || 0, k.dy || 0); });
    this.pass(this.mBeauty, this.cam_);
  }
  // mask: mặt nạ người từ tracker; shift: mặt đã đi bao xa từ lúc đo mặt nạ
  setPerson(mask, shift) {
    if (mask && (this.personU.value?.image.width !== mask.w || this.personU.value.image.height !== mask.h)) { this.personU.value?.dispose(); const t = this.personU.value = new T.DataTexture(mask.data, mask.w, mask.h, T.RedFormat, T.UnsignedByteType); t.minFilter = t.magFilter = T.LinearFilter; t.unpackAlignment = 1; this.pver = -1; }
    if (mask && this.pver !== mask.ver) { this.pver = mask.ver; this.personU.value.image.data = mask.data; this.personU.value.needsUpdate = true; } this.hasPerson = !!mask; if (shift) this.shiftU.value.fromArray(shift);
  }
  place() { const u = this.camU; u.uTex.value = this.cam_.texture; u.uReg.value.fromArray(this.region); u.uHole.value.fromArray(this.hole); u.uCam.value.set(this.w, this.h); const zoom = this.H / Math.max(1, this.h * this.region[3]); u.uSharp.value = this.sharp * Math.min(1, Math.max(0.25, this.ambient.luma / 0.32)) / Math.max(1, zoom * zoom);      // hình phải phóng to thì bớt làm nét, khỏi gắt như tranh vẽ
    this.r.setRenderTarget(this.main); this.r.setClearColor(0, 0); this.r.clear(true, true, false); }

  grade(target, strength = 1) {
    const L = LOOKS[this.look], u = this.mGrade.uniforms, set = o => { for (const k in o) u[k].value = o[k]; };
    this.blur(this.main.texture, this.g1, this.g2, 1.6); if (this.shade > 0) this.blur(this.main.texture, this.a1, this.a2, 1.3); const l = Math.hypot(...this.lit) || 1; u.uAo.value = this.a2.texture; u.uPerson.value = this.personU.value; u.uHasP.value = +!!this.hasPerson; u.uReg.value.fromArray(this.region); u.uShift.value.copy(this.shiftU.value); u.uShade.value = this.shade; u.uLit.value.set(this.lit[0] / l * 0.030, this.lit[1] / l * 0.030 * this.W / this.H);
    u.uTint.value.fromArray(L.tint); u.uHole.value.fromArray(this.hole); u.uPop.value = this.pop; u.uText.value = this.frameTex?.text || null; u.uHas.value = +!!this.frameTex?.text;
    set({ uTex: this.main.texture, uGlow: this.g2.texture, uMat: this.frameTex, uFrame: +!!this.frameTex, uMirror: +this.mirror, uMix: this.look === 'goc' ? 0 : strength, uExp: L.exp * (this.ambient.luma > 0.55 ? 0.55 : 1),
      uAe: (d => 1 + d * L.ae * (1 + 0.35 * Math.max(0, d - 0.5)))(Math.min(3, Math.max(1, 0.34 / Math.max(0.05, this.ambient.luma))) - 1),      // theo độ tối của cả cảnh, không theo màu da
      uCon: L.con, uSat: L.sat, uLift: L.lift, uGlowK: L.glow, uTeal: L.teal, uWarmHi: L.warm, uFade: L.fade, uSplit: this.split });
    this.pass(this.mGrade, target);
  }
}
