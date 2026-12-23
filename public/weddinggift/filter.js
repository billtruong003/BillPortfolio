// Filter: mask da -> mịn da -> đều màu -> nâng tone -> (ghép chibi) -> chỉnh màu cả ảnh.
// Mọi pass đọc và ghi màu sRGB đã mã hóa, không pass nào chuyển sang linear.
import * as T from 'three';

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

const BEAUTY = COMMON + `
uniform sampler2D uSrc, uFine, uWide, uMask;
uniform float uLevel;      // 0..1, nút Làm đẹp
uniform float uAspect;
uniform float uSplit;      // so trước/sau, < 0 là tắt
uniform vec4 uFace[2];     // tâm (uv có nhân aspect), bán kính, độ mạnh mịn da riêng từng mặt
uniform vec3 uMed[2];      // màu da trung vị của chính người đó (YCbCr)
uniform vec4 uKiss[2];     // tâm, bán kính, lực lún
uniform vec2 uKissDir[2];

float skinTone(vec3 c){
  vec3 v = toYcc(c);
  float w = smoothstep(-0.22, -0.15, v.y) * (1.0 - smoothstep(-0.02, 0.04, v.y));
  w *= smoothstep(0.008, 0.045, v.z) * (1.0 - smoothstep(0.16, 0.22, v.z));
  return w * smoothstep(0.04, 0.14, v.x);
}

void main(){
  vec2 p = vec2(vUv.x * uAspect, vUv.y);
  for (int i = 0; i < 2; i++) {
    if (uKiss[i].w <= 0.001) continue;
    float t = clamp(distance(p, uKiss[i].xy) / uKiss[i].z, 0.0, 1.0);
    p -= uKissDir[i] * uKiss[i].z * uKiss[i].w * (1.0 - t * t * (3.0 - 2.0 * t));
  }
  vec2 uv = vec2(p.x / uAspect, p.y);
  vec3 src = texture2D(uSrc, uv).rgb;
  vec3 col = src;

  if (uLevel > 0.001) {
    vec3 fine = texture2D(uFine, uv).rgb;
    vec3 wide = texture2D(uWide, uv).rgb;
    vec4 mk = texture2D(uMask, uv);
    float tone = skinTone(fine);

    // mỗi điểm ảnh thuộc về mặt gần nhất
    float d0 = distance(p, uFace[0].xy) / max(uFace[0].z, 1e-3);
    float d1 = distance(p, uFace[1].xy) / max(uFace[1].z, 1e-3);
    bool first = d0 <= d1;
    float dist = first ? d0 : d1;
    float rough = first ? uFace[0].w : uFace[1].w;
    vec3 med = first ? uMed[0] : uMed[1];

    float skin = mk.r * mix(0.35, 1.0, tone);
    float smoothK = uLevel * rough * skin;

    // 1. mịn da: tách nền và chi tiết, chi tiết lớn (mi, cánh mũi, nếp cười) giữ nguyên
    vec3 dFine = src - fine;
    vec3 dMid = fine - wide;
    float eFine = smoothstep(0.035, 0.12, abs(dot(dFine, LUMA)));
    float eMid = smoothstep(0.045, 0.13, abs(dot(dMid, LUMA)));
    col = wide + dMid * mix(1.0 - 0.55 * smoothK, 1.0, eMid) + dFine * mix(1.0 - 0.62 * smoothK, 1.0, eFine);

    // 2. đều màu về màu da trung vị của chính người đó, không đụng độ sáng
    vec3 y = toYcc(col);
    vec2 off = clamp(med.yz - toYcc(wide).yz, vec2(-0.035), vec2(0.035));
    y.yz += off * 0.55 * smoothK;

    // 3. nâng tone cả mặt, tan dần xuống cổ và vai để không lệch màu
    float reach = 1.0 - smoothstep(0.85, 2.3, dist);
    float body = max(mk.g, tone * reach);
    float lift = uLevel * body;
    y.x += lift * 0.30 * y.x * (1.0 - y.x);
    y.y += lift * 0.013;                       // bớt vàng
    y.z += lift * 0.004;                       // thêm chút hồng
    y.x += uLevel * (reach * 0.018 - (1.0 - reach) * 0.012);  // rọi nhẹ vào mặt, hạ nền

    // 4. mắt và răng, rất nhẹ
    float whites = mk.b * smoothstep(0.30, 0.62, y.x);
    y.x += uLevel * whites * 0.05;
    y.yz *= 1.0 - uLevel * whites * 0.35;
    col = toRgb(y);
  }
  if (uSplit >= 0.0 && vUv.x < uSplit) col = src;
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;

const GRADE = COMMON + `
uniform sampler2D uTex, uGlow;
uniform vec3 uWb, uTint;
uniform float uMix, uAe, uExp, uCon, uSat, uLift, uGlowK, uTeal, uWarmHi, uSplit;
void main(){
  vec3 raw = texture2D(uTex, vUv).rgb;
  vec3 c = 1.0 - pow(1.0 - clamp(raw * mix(vec3(1.0), uWb, uMix), 0.0, 1.0), vec3(uAe));   // kéo sáng, vùng sáng không cháy
  vec3 glow = texture2D(uGlow, vUv).rgb;
  vec3 hi = glow * smoothstep(0.35, 0.95, dot(glow, LUMA));
  c = 1.0 - (1.0 - c) * (1.0 - hi * uGlowK * uMix);
  float l = dot(c, LUMA);
  vec3 g = c + uExp * 4.0 * c * (1.0 - c) * 0.5;
  g = (g - 0.5) * uCon + 0.5;
  float gl = dot(g, LUMA);
  // da giữ độ rực, chỉ nền xanh mới bị kéo về mint
  vec3 v = toYcc(g);
  float cool = smoothstep(0.0, 0.10, v.y) + smoothstep(0.0, 0.10, -v.z);
  g = mix(vec3(gl), g, uSat * mix(1.0, 0.9, clamp(cool, 0.0, 1.0) * uTeal));
  g += vec3(-0.02, 0.018, 0.012) * uTeal * clamp(cool, 0.0, 1.0);
  g += vec3(0.024, -0.003, -0.002) * uWarmHi * smoothstep(0.35, 0.9, l);
  g = g * (1.0 - uLift) + uTint * uLift;
  vec2 q = vUv - 0.5;
  g *= 1.0 - uMix * 0.16 * smoothstep(0.25, 0.75, dot(q, q) * 2.0);
  vec3 outc = mix(raw, g, uMix);
  if (uSplit >= 0.0 && vUv.x < uSplit) outc = raw;
  gl_FragColor = vec4(clamp(outc, 0.0, 1.0), 1.0);
}`;

// wb: phần cân bằng trắng tự động được áp (0..1)
export const LOOKS = {
  goc:  { name: 'Gốc',       exp: 0,    con: 1,    sat: 1,    lift: 0,     tint: [0, 0, 0],          glow: 0,    teal: 0,   warm: 0,   wb: 0, ae: 0 },
  dao:  { name: 'Kem Đào',   exp: 0.06, con: 0.95, sat: 1.05, lift: 0.055, tint: [1.00, 0.84, 0.82], glow: 0.15, teal: 0.2, warm: 1.0, wb: 0.3, ae: 0.4 },
  han:  { name: 'Hàn Trong', exp: 0.12, con: 0.91, sat: 0.95, lift: 0.060, tint: [0.90, 0.95, 0.97], glow: 0.12, teal: 1.0, warm: 0.5, wb: 0.5, ae: 0.5 },
  tiec: { name: 'Tiệc Tối',  exp: 0.17, con: 0.98, sat: 1.02, lift: 0.040, tint: [0.96, 0.84, 0.82], glow: 0.24, teal: 0.1, warm: 0.5, wb: 1.0, ae: 1 },
};

const LOOPS = {
  oval: [10,338,297,332,284,251,389,356,454,323,361,288,397,365,379,378,400,377,152,148,176,149,150,136,172,58,132,93,234,127,162,21,54,103,67,109],
  lips: [61,146,91,181,84,17,314,405,321,375,291,409,270,269,267,0,37,39,40,185],
  mouth: [78,95,88,178,87,14,317,402,318,324,308,415,310,311,312,13,82,81,80,191],
  eyes: [[33,7,163,144,145,153,154,155,133,173,157,158,159,160,161,246], [263,249,390,373,374,380,381,382,362,398,384,385,386,387,388,466]],
  brows: [[46,53,52,65,55,107,66,105,63,70], [276,283,282,295,285,336,296,334,293,300]],
};
// 3 mảng da để đo màu trung vị và độ gồ ghề: má trái, má phải, trán
const PATCH = [[50, 205, 117], [280, 425, 346], [151, 108, 337]];

const median = a => { a.sort((x, y) => x - y); return a[a.length >> 1] || 0; };

export class Filter {
  constructor(renderer) {
    this.r = renderer;
    this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.quad = new T.Mesh(new T.PlaneGeometry(2, 2));
    this.quad.frustumCulled = false;
    this.scene = new T.Scene(); this.scene.add(this.quad);
    const mat = (fragmentShader, uniforms) => new T.ShaderMaterial({ vertexShader: VERT, fragmentShader, uniforms, depthTest: false, depthWrite: false, toneMapped: false });
    const v4 = () => [new T.Vector4(), new T.Vector4()];
    this.mCopy = mat(COPY, { uTex: { value: null } });
    this.mBlur = mat(BLUR, { uTex: { value: null }, uStep: { value: new T.Vector2() } });
    this.mBeauty = mat(BEAUTY, {
      uSrc: { value: null }, uFine: { value: null }, uWide: { value: null }, uMask: { value: null },
      uLevel: { value: 0 }, uAspect: { value: 1 }, uSplit: { value: -1 },
      uFace: { value: v4() }, uMed: { value: [new T.Vector3(), new T.Vector3()] },
      uKiss: { value: v4() }, uKissDir: { value: [new T.Vector2(), new T.Vector2()] },
    });
    this.mGrade = mat(GRADE, {
      uTex: { value: null }, uGlow: { value: null }, uWb: { value: new T.Vector3(1, 1, 1) }, uTint: { value: new T.Vector3() },
      uMix: { value: 1 }, uAe: { value: 1 }, uExp: { value: 0 }, uCon: { value: 1 }, uSat: { value: 1 }, uLift: { value: 0 }, uGlowK: { value: 0 },
      uTeal: { value: 0 }, uWarmHi: { value: 0 }, uSplit: { value: -1 },
    });
    this.maskCv = document.createElement('canvas'); this.maskCtx = this.maskCv.getContext('2d');
    this.maskTex = new T.CanvasTexture(this.maskCv); this.maskTex.generateMipmaps = false; this.maskTex.minFilter = T.LinearFilter;
    this.probe = document.createElement('canvas'); this.probe.width = 96; this.probe.height = 32;
    this.pctx = this.probe.getContext('2d', { willReadFrequently: true });
    this.stats = [0, 1].map(() => ({ med: [0.6, -0.08, 0.09], rough: 0.7, raw: 0, side: 0, ready: false }));
    this.ambient = { rgb: [0.5, 0.5, 0.5], luma: 0.5 };
    this.faceW = 0.3; this.look = 'dao'; this.level = 0.66; this.split = -1; this.adaptive = true;
    this.kisses = [{ k: 0 }, { k: 0 }];
  }

  resize(w, h, samples) {
    if (this.w === w && this.h === h && this.samples === samples) return;
    this.w = w; this.h = h; this.samples = samples;
    const rt = (a, b, o = {}) => new T.WebGLRenderTarget(Math.max(2, Math.round(a)), Math.max(2, Math.round(b)), { depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter, ...o });
    for (const k of ['cam_', 'f1', 'f2', 'w1', 'w2', 'm1', 'm2', 'g1', 'g2', 'main']) this[k]?.dispose();
    this.cam_ = rt(w, h);
    this.f1 = rt(w / 2, h / 2); this.f2 = rt(w / 2, h / 2);
    this.w1 = rt(w / 4, h / 4); this.w2 = rt(w / 4, h / 4);
    const s = 256 / Math.max(w, h);
    this.maskCv.width = Math.round(w * s); this.maskCv.height = Math.round(h * s);
    this.maskTex.dispose();
    this.m1 = rt(w * s, h * s); this.m2 = rt(w * s, h * s);
    this.g1 = rt(w / 8, h / 8); this.g2 = rt(w / 8, h / 8);
    this.main = rt(w, h, { depthBuffer: true, samples });
  }

  pass(material, target) {
    this.quad.material = material;
    this.r.setRenderTarget(target);
    this.r.render(this.scene, this.cam);
  }
  blur(tex, a, b, step) {
    this.mBlur.uniforms.uTex.value = tex; this.mBlur.uniforms.uStep.value.set(step / a.width, 0); this.pass(this.mBlur, a);
    this.mBlur.uniforms.uTex.value = a.texture; this.mBlur.uniforms.uStep.value.set(0, step / b.height); this.pass(this.mBlur, b);
  }

  // faces: [{lm:[{x,y}], ...}], tọa độ 0..1, gốc trên trái
  drawMask(faces) {
    const c = this.maskCtx, W = this.maskCv.width, H = this.maskCv.height;
    c.globalCompositeOperation = 'source-over'; c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
    const poly = (lm, ids, style, grow = 0) => {
      c.beginPath(); ids.forEach((i, k) => c[k ? 'lineTo' : 'moveTo'](lm[i].x * W, lm[i].y * H)); c.closePath();
      c.fillStyle = style; c.fill();
      if (grow) { c.strokeStyle = style; c.lineWidth = grow; c.lineJoin = 'round'; c.stroke(); }
    };
    for (const f of faces) {
      if (!f.lm) continue;
      const u = Math.hypot((f.lm[454].x - f.lm[234].x) * W, (f.lm[454].y - f.lm[234].y) * H);
      c.globalCompositeOperation = 'lighter'; poly(f.lm, LOOPS.oval, 'rgb(255,255,0)');
      // mắt, mày, môi: bỏ khỏi kênh mịn da
      c.globalCompositeOperation = 'multiply';
      for (const e of LOOPS.eyes) poly(f.lm, e, 'rgb(0,150,0)', u * 0.05);
      for (const b of LOOPS.brows) poly(f.lm, b, 'rgb(0,150,0)', u * 0.03);
      poly(f.lm, LOOPS.lips, 'rgb(0,90,0)', u * 0.02);
      c.globalCompositeOperation = 'lighter';
      for (const e of LOOPS.eyes) poly(f.lm, e, 'rgb(0,0,220)');
      poly(f.lm, LOOPS.mouth, 'rgb(0,0,200)');
    }
    this.maskTex.needsUpdate = true;
  }

  // Đo da từng mặt: màu trung vị và độ gồ ghề. Da đã makeup thì phẳng nên được làm mịn ít hơn.
  measure(source, sw, sh, faces) {
    const x = this.pctx;
    faces.slice(0, 2).forEach((f, i) => {
      if (!f.lm) return;
      const u = Math.hypot((f.lm[454].x - f.lm[234].x) * sw, (f.lm[454].y - f.lm[234].y) * sh);
      const size = u * 0.17, Y = [], B = [], R = [], hf = [];
      PATCH.forEach((ids, k) => {
        const cx = ids.reduce((a, j) => a + f.lm[j].x, 0) / 3 * sw, cy = ids.reduce((a, j) => a + f.lm[j].y, 0) / 3 * sh;
        x.drawImage(source, cx - size / 2, cy - size / 2, size, size, k * 32, 0, 32, 32);
      });
      const d = x.getImageData(0, 0, 96, 32).data, L = new Float32Array(96 * 32);
      for (let n = 0; n < L.length; n++) {
        const r = d[n * 4] / 255, g = d[n * 4 + 1] / 255, b = d[n * 4 + 2] / 255, y = 0.299 * r + 0.587 * g + 0.114 * b;
        L[n] = y; Y.push(y); B.push((b - y) * 0.564); R.push((r - y) * 0.713);
      }
      for (let yy = 2; yy < 30; yy += 1) for (let xx = 0; xx < 96; xx++) {
        const m = xx % 32; if (m < 2 || m > 29) continue;
        let s = 0; for (let a = -2; a <= 2; a++) for (let b2 = -2; b2 <= 2; b2++) s += L[(yy + a) * 96 + xx + b2];
        hf.push(Math.abs(L[yy * 96 + xx] - s / 25));
      }
      const st = this.stats[i], med = [median(Y), median(B), median(R)], raw = median(hf) / Math.max(0.15, med[0]);
      const rough = Math.min(1, Math.max(0.3, 0.3 + (raw - 0.004) / 0.012 * 0.7));
      const a = st.ready ? 0.25 : 1, mean = k => { let t = 0; for (let yy = 0; yy < 32; yy++) for (let xx = 0; xx < 32; xx++) t += L[yy * 96 + k * 32 + xx]; return t / 1024; };
      const l0 = mean(0), l1 = mean(1); st.side += ((l1 - l0) / Math.max(0.1, l0 + l1) - st.side) * a;   // má nào sáng hơn
      st.med = st.med.map((v, k) => v + (med[k] - v) * a); st.raw += (raw - st.raw) * a; st.rough += (rough - st.rough) * a; st.ready = true;
    });
    // ánh sáng chung: để chibi sáng tối theo cảnh và cân bằng trắng
    x.drawImage(source, 0, 0, sw, sh, 0, 0, 16, 16);
    const d = x.getImageData(0, 0, 16, 16).data, s = [0, 0, 0];
    for (let n = 0; n < d.length; n += 4) for (let k = 0; k < 3; k++) s[k] += d[n + k] / 255 / 256;
    this.ambient.rgb = this.ambient.rgb.map((v, k) => v + (s[k] - v) * 0.3);
    this.ambient.luma = this.ambient.rgb[0] * 0.3 + this.ambient.rgb[1] * 0.59 + this.ambient.rgb[2] * 0.11;
  }

  beauty(srcTex, faces) {
    const asp = this.w / this.h, u = this.mBeauty.uniforms;
    faces.slice(0, 2).forEach((f, i) => {
      if (!f.lm) return;
      const a = f.lm[234], b = f.lm[454], t = f.lm[10], c = f.lm[152];
      const wid = Math.hypot((b.x - a.x) * asp, b.y - a.y), hei = Math.hypot((t.x - c.x) * asp, t.y - c.y);
      if (!i) this.faceW = wid;
      u.uFace.value[i].set((t.x + c.x) / 2 * asp, 1 - (t.y + c.y) / 2, Math.max(wid, hei) * 0.62, this.adaptive ? this.stats[i].rough : 0.8);
      u.uMed.value[i].fromArray(this.stats[i].med);
    });
    for (let i = 0; i < 2; i++) if (!faces[i]?.lm) u.uFace.value[i].set(-9, -9, 0.001, 0);
    const on = this.level > 0.001 && faces.some(f => f.lm);
    if (on) {
      const px = this.faceW * this.h;
      this.mCopy.uniforms.uTex.value = srcTex; this.pass(this.mCopy, this.f1);
      this.blur(srcTex, this.f1, this.f2, Math.max(0.6, px * 0.0075 / 2));
      this.blur(this.f2.texture, this.w1, this.w2, Math.max(1, px * 0.026 / 4));
      this.blur(this.maskTex, this.m1, this.m2, 1.1);
    }
    u.uSrc.value = srcTex; u.uFine.value = this.f2.texture; u.uWide.value = this.w2.texture; u.uMask.value = this.m2.texture;
    u.uAspect.value = asp; u.uLevel.value = on ? this.level : 0; u.uSplit.value = this.split;
    this.kisses.forEach((k, i) => { u.uKiss.value[i].set(k.x || 0, k.y || 0, k.r || 1, k.k); u.uKissDir.value[i].set(k.dx || 0, k.dy || 0); });
    this.pass(this.mBeauty, this.cam_);
    return this.cam_.texture;
  }

  grade(target = null) {
    const L = LOOKS[this.look], u = this.mGrade.uniforms, [r, g, b] = this.ambient.rgb;
    // chỉ gỡ ánh đèn vàng khi vàng thật sự (đỏ vượt xanh lam hơn 1,35 lần), không đụng kênh lục để da khỏi ngả xanh
    const w = Math.min(1, Math.max(0, (r / Math.max(0.03, b) - 1.35) / 1.3)) * L.wb;
    this.blur(this.main.texture, this.g1, this.g2, 1.6);
    u.uTex.value = this.main.texture; u.uGlow.value = this.g2.texture;
    u.uWb.value.set(1 - 0.17 * w, 1 - 0.02 * w, 1 + 0.42 * w); u.uTint.value.fromArray(L.tint);
    u.uMix.value = this.look === 'goc' ? 0 : 1;
    u.uExp.value = L.exp * (this.ambient.luma > 0.55 ? 0.55 : 1);
    u.uAe.value = 1 + (Math.min(2.1, Math.max(1, 0.34 / Math.max(0.05, this.ambient.luma))) - 1) * L.ae;   // theo độ tối của cả cảnh, không theo màu da
    u.uCon.value = L.con; u.uSat.value = L.sat; u.uLift.value = L.lift; u.uGlowK.value = L.glow; u.uTeal.value = L.teal; u.uWarmHi.value = L.warm;
    u.uSplit.value = this.split;
    this.pass(this.mGrade, target);
  }
}
