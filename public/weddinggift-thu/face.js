// Khuôn mặt thật của từng người: 468 điểm vừa nhận diện + khuôn chuẩn (chỉ dùng để biết điểm nào ở đâu trên mặt).
// Từ một lưới này suy ra tất cả: bóp mặt, mask da, trang điểm, chỗ bám, che khuất, bóng.
import * as T from 'three';
import { FOV } from './track.js';

const TAN = Math.tan(FOV * Math.PI / 360);
const sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export const OVAL = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109];
const LIP_OUT = [61, 146, 91, 181, 84, 17, 314, 405, 321, 375, 291, 409, 270, 269, 267, 0, 37, 39, 40, 185];
const LIP_IN = [78, 95, 88, 178, 87, 14, 317, 402, 318, 324, 308, 415, 310, 311, 312, 13, 82, 81, 80, 191];
const EYES = [[33, 7, 163, 144, 145, 153, 154, 155, 133, 173, 157, 158, 159, 160, 161, 246], [263, 249, 390, 373, 374, 380, 381, 382, 362, 398, 384, 385, 386, 387, 388, 466]];
const BROWS = [[[70, 63, 105, 66, 107], [46, 53, 52, 65, 55]], [[300, 293, 334, 296, 336], [276, 283, 282, 295, 285]]];     // hàng trên, hàng dưới, từ đuôi vào đầu mày
const LIDS = [[33, 246, 161, 160, 159, 158, 157, 173, 133], [263, 466, 388, 387, 386, 385, 384, 398, 362]];                      // mi trên, từ đuôi mắt vào
const RING = [[0.06, 0.74, 0.12], [0.15, 0.32, 0], [0.30, 0, 0]];          // vành ngoài mặt: cách viền (theo bề ngang mặt), phần nắn còn lại, phần da còn lại

// Hướng dịch của từng thanh chỉnh, viết trên khuôn chuẩn (cm, x ngang, y lên). Nhân với giá trị thanh rồi mới chiếu theo góc quay mặt.
const MOVES = {
  slim: (x, y) => [-x * Math.abs(x) / 7.4 * sm(5.5, -3.2, y) * 0.062, 0],
  jaw: (x, y) => [-x * Math.abs(x) / 6.2 * Math.exp(-(((y + 6.2) / 3.1) ** 2)) * 0.050, 0],
  cheek: (x, y) => [-x * Math.abs(x) / 7.4 * Math.exp(-(((y + 0.2) / 2.7) ** 2)) * 0.036, 0],
  chin: (x, y) => [0, -0.55 * sm(-5.2, -9.2, y)],
  fore: (x, y) => [0, -0.55 * sm(3.8, 8.3, y)],
  eye: (x, y) => { const c = Math.sign(x || 1) * 3.15, dx = x - c, dy = y - 2.62, w = Math.exp(-((dx / 2.25) ** 2 + (dy / 1.75) ** 2) * 0.9) * 0.095; return [dx * w * 0.75, dy * w]; },
  nose: (x, y) => [-x * Math.exp(-(((y + 1.3) / 1.7) ** 2)) * Math.exp(-((x / 2.3) ** 4)) * 0.085, 0],
  lip: (x, y) => { const w = Math.exp(-((x / 2.7) ** 4) - (((y + 4.4) / 1.5) ** 4)) * 0.13; return [x * w * 0.15, (y + 4.4) * w]; },
  smile: (x, y) => { const s = Math.sign(x || 1), w = Math.exp(-(((x - s * 2.46) / 1.25) ** 2) - (((y + 4.35) / 1.1) ** 2)) * 0.30; return [s * w * 0.45, w]; },
};
export const SHAPE = Object.keys(MOVES);

const PASS = `varying vec2 vC; varying float vA; varying vec2 vD; attribute vec2 src, can; attribute float alpha;`;
const mat = (vs, fs, o = {}) => new T.ShaderMaterial({ vertexShader: vs, fragmentShader: 'precision highp float;' + fs, depthTest: false, depthWrite: false, toneMapped: false, side: T.FrontSide, ...o });
const over = { transparent: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneMinusSrcAlphaFactor };
const plus = { transparent: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor, blendSrcAlpha: T.OneFactor, blendDstAlpha: T.OneFactor };

// Mặt da dùng toạ độ chuẩn vC (cm): cùng một công thức cho mọi khuôn mặt
const G2 = `float g2(vec2 c, vec2 o, vec2 r){ vec2 d = (c - o) / r; return exp(-dot(d, d)); }`;

export class FaceMesh {
  constructor(mesh) {
    this.can = mesh.v; this.n = mesh.v.length; const C = this.can, N = this.n, all = N + OVAL.length * 3;
    this.basis = Object.fromEntries(SHAPE.map(k => { const b = new Float32Array(N * 2); C.forEach((c, i) => { const d = MOVES[k](c[0], c[1]); b[i * 2] = d[0]; b[i * 2 + 1] = d[1]; }); return [k, b]; }));
    let area = 0; for (const [a, b, c] of mesh.f) area += (C[b][0] - C[a][0]) * (C[c][1] - C[a][1]) - (C[c][0] - C[a][0]) * (C[b][1] - C[a][1]);
    this.tri = (area > 0 ? mesh.f : mesh.f.map(([a, b, c]) => [a, c, b])).flat();
    const strip = (a, b, closed) => { const o = [], n = a.length; for (let i = 0; i < (closed ? n : n - 1); i++) { const j = (i + 1) % n; o.push(a[i], b[i], a[j], a[j], b[i], b[j]); } return o; }, fan = l => { const o = []; for (let i = 1; i < l.length - 1; i++) o.push(l[0], l[i], l[i + 1]); return o; };
    const rows = [OVAL, ...RING.map((_, r) => OVAL.map((_, i) => N + r * OVAL.length + i))];
    this.idx = { ring: [0, 1, 2].flatMap(r => strip(rows[r + 1], rows[r], true)), face: this.tri, lips: strip(LIP_OUT, LIP_IN, true), mouth: fan(LIP_IN), eyes: EYES.flatMap(fan) };
    const canA = new Float32Array(all * 2), alphaA = new Float32Array(all).fill(1), skinA = new Float32Array(all).fill(1);
    C.forEach((c, i) => { canA[i * 2] = c[0]; canA[i * 2 + 1] = c[1]; });
    RING.forEach(([d, a, s], r) => OVAL.forEach((o, i) => { const j = N + r * OVAL.length + i, [x, y] = C[o], l = Math.hypot(x, y); canA[j * 2] = x + x / l * d * 15.3; canA[j * 2 + 1] = y + y / l * d * 15.3; alphaA[j] = a; skinA[j] = s; }));
    this.canA = new T.BufferAttribute(canA, 2); this.alphaA = new T.BufferAttribute(alphaA, 1); this.skinA = new T.BufferAttribute(skinA, 1);
    // tam giác gần nhất trên khuôn chuẩn, nhớ lại vì chỗ bám không đổi
    this.near = new Map();
    this.faces = [0, 1].map(() => this.makeFace(all));
    this.scene = new T.Scene(); this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const vWarp = PASS + `void main(){ vA = alpha; vD = (src - (position.xy * 0.5 + 0.5)); gl_Position = vec4(position.xy, 0.0, 1.0); }`;
    const vSrc = PASS + `void main(){ vA = alpha; vC = can; gl_Position = vec4(src * 2.0 - 1.0, 0.0, 1.0); }`;
    const flat = (r, g, b, a) => mat(vSrc, `void main(){ gl_FragColor = vec4(${[r, g, b, a].map(v => v.toFixed(2)).join()}); }`, { side: T.DoubleSide });
    this.m = {
      disp: mat(vWarp, `varying vec2 vD; varying float vA; void main(){ gl_FragColor = vec4(vD, 0.0, vA); }`, over),      // vD ở vành ngoài đã nhân sẵn độ tan
      skin: mat(vSrc, `varying float vA; void main(){ gl_FragColor = vec4(vA, 0.0, 0.0, 0.0); }`, { transparent: true, blending: T.CustomBlending, blendEquation: T.MaxEquation, blendSrc: T.OneFactor, blendDst: T.OneFactor }),
      lips: flat(0, 1, 0, 0), eyes: flat(0, 0, 1, 0), mouth: flat(0, 0, 0, 1),
      // R má hồng, G khối tối, B khối sáng, A quầng mắt
      paint: mat(vSrc, G2 + `varying vec2 vC; varying float vA; void main(){ vec2 c = vec2(abs(vC.x), vC.y);
        float blush = g2(c, vec2(4.55, -0.55), vec2(2.15, 1.55)) + 0.35 * g2(c, vec2(5.9, 0.7), vec2(1.5, 1.2));
        vec2 k = c - vec2(5.6, -2.5); k = mat2(0.80, -0.60, 0.60, 0.80) * k; float shade = 0.85 * exp(-dot(k / vec2(2.4, 0.85), k / vec2(2.4, 0.85)));
        shade += 0.75 * g2(c, vec2(5.4, -7.1), vec2(1.9, 1.5)) + 0.45 * g2(c, vec2(6.6, 6.2), vec2(1.7, 2.0)) + 0.40 * g2(c, vec2(1.25, 0.6), vec2(0.42, 1.9));
        float light = g2(c, vec2(0.0, 0.8), vec2(0.42, 2.2)) + 0.8 * g2(c, vec2(3.9, 0.75), vec2(1.7, 0.65)) + 0.55 * g2(c, vec2(0.0, 6.2), vec2(1.9, 1.5)) + 0.5 * g2(c, vec2(0.0, -8.0), vec2(0.9, 0.7)) + 0.4 * g2(c, vec2(0.0, -3.0), vec2(0.3, 0.4));
        float bag = g2(c, vec2(2.75, 1.05), vec2(1.55, 0.72)) + 0.7 * g2(c, vec2(1.75, 1.55), vec2(0.7, 0.75));
        gl_FragColor = clamp(vec4(blush, shade, light, bag), 0.0, 1.0) * vA; }`),
      // R mày, G kẻ mắt và mi, B vùng được xoá mụn, A phấn mắt
      zone: mat(vSrc, G2 + `varying vec2 vC; varying float vA; void main(){ vec2 c = vec2(abs(vC.x), vC.y);
        float eye = g2(c, vec2(3.1, 2.5), vec2(2.1, 1.25)), nose = exp(-pow(length((c - vec2(1.0, -1.7)) / vec2(1.35, 1.15)), 4.0)), mouth = exp(-pow(length((c - vec2(0.0, -4.4)) / vec2(3.1, 1.5)), 4.0));
        float brow = exp(-pow(length((c - vec2(3.4, 4.55)) / vec2(2.9, 0.85)), 4.0));
        float spot = clamp(1.0 - max(max(smoothstep(0.35, 0.8, eye), nose), max(mouth, brow)), 0.0, 1.0);
        float shadow = g2(c, vec2(3.45, 3.32), vec2(1.55, 0.62));
        gl_FragColor = vec4(0.0, 0.0, spot, shadow) * vA; }`),
      brow: mat(`varying vec2 vC; attribute vec2 can; void main(){ vC = can; gl_Position = vec4(position.xy, 0.0, 1.0); }`, `varying vec2 vC; void main(){ float v = 1.0 - smoothstep(0.35, 1.0, abs(vC.y)); gl_FragColor = vec4(v * smoothstep(0.0, 0.18, vC.x) * (1.0 - 0.45 * smoothstep(0.78, 1.0, vC.x)), 0.0, 0.0, 0.0); }`, { ...plus, side: T.DoubleSide }),
      lash: mat(`varying vec2 vC; attribute vec2 can; void main(){ vC = can; gl_Position = vec4(position.xy, 0.0, 1.0); }`, `varying vec2 vC; void main(){ float u = vC.x, v = vC.y, out_ = 1.0 - u;
        float line = (1.0 - smoothstep(0.06 + 0.10 * out_, 0.20 + 0.16 * out_, abs(v - 0.02))) * smoothstep(1.0, 0.86, u);
        float n = 21.0, bend = (out_ - 0.35) * 0.9 * v * v, x = (u + bend * 0.10) * n, id = floor(x), h = fract(sin(id * 91.7) * 437.5), len = (0.55 + 0.45 * out_) * (0.72 + 0.28 * h) * smoothstep(1.0, 0.82, u);
        float w = 0.30 * (1.0 - v / max(len, 0.01)), s = (1.0 - smoothstep(w * 0.5, w + 0.10, abs(fract(x) - 0.5))) * step(0.0, v) * (1.0 - smoothstep(len * 0.75, len, v));
        gl_FragColor = vec4(0.0, clamp(max(line, s * 0.8), 0.0, 1.0), 0.0, 0.0); }`, { ...plus, side: T.DoubleSide }),
    };
  }

  makeFace(all) {
    const pos = new T.BufferAttribute(new Float32Array(all * 3), 3), src = new T.BufferAttribute(new Float32Array(all * 2), 2); pos.usage = src.usage = T.DynamicDrawUsage;
    const g = {}; for (const k in this.idx) { const q = g[k] = new T.BufferGeometry(); q.setAttribute('position', pos); q.setAttribute('src', src); q.setAttribute('can', this.canA); q.setAttribute('alpha', this.alphaA); q.setIndex(this.idx[k]); }
    for (const k of ['ringS', 'faceS']) { const q = g[k] = new T.BufferGeometry(); q.setAttribute('position', pos); q.setAttribute('src', src); q.setAttribute('can', this.canA); q.setAttribute('alpha', this.skinA); q.setIndex(this.idx[k.slice(0, 4)]); }
    const ribbon = (cols, n) => { const q = new T.BufferGeometry(), p = new Float32Array(n * 2 * 3), c = new Float32Array(n * 2 * 2), ix = []; q.setAttribute('position', new T.BufferAttribute(p, 3)); q.setAttribute('can', new T.BufferAttribute(c, 2)); for (let i = 0; i < n - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 2, i * 2 + 1, i * 2 + 3); q.setIndex(ix); return q; };
    g.brow = [0, 1].map(() => ribbon(0, 5)); g.lash = [0, 1].map(() => ribbon(0, 33));
    const w = new T.BufferGeometry(); w.setAttribute('position', new T.BufferAttribute(new Float32Array(this.n * 3), 3)); w.setIndex(this.tri); w.boundingSphere = new T.Sphere(new T.Vector3(), 1e4);
    const f = new Float32Array(this.n).fill(1), C = this.can; C.forEach((c, i) => f[i] = 1 - sm(0.80, 0.99, Math.hypot(c[0] / 7.7, (c[1] + 0.6) / 9.0))); w.setAttribute('fade', new T.BufferAttribute(f, 1)); w.setAttribute('can3', new T.BufferAttribute(new Float32Array(this.can.flat()), 3));
    return { pos, src, g, world: w, on: false, flat: true };
  }

  // f: khuôn mặt từ tracker (có lm) hoặc người mẫu (không lm). tune: giá trị các thanh 0..1
  update(i, f, aspect, tune) {
    const F = this.faces[i], N = this.n, C = this.can, wp = F.world.attributes.position, W = wp.array; F.on = !!f; if (!f) return;
    const e = new T.Matrix4().makeRotationFromQuaternion(f.q).elements, P = f.p, lm = f.lm, S = F.src.array, D = F.pos.array;
    let use = false; const dx = this.dx ||= new Float32Array(N), dy = this.dy ||= new Float32Array(N); dx.fill(0); dy.fill(0);
    if (tune && lm) for (const k of SHAPE) { const v = tune[k]; if (!v) continue; use = true; const b = this.basis[k]; for (let j = 0; j < N; j++) { dx[j] += b[j * 2] * v; dy[j] += b[j * 2 + 1] * v; } }
    F.flat = !use; F.lm = !!lm;
    for (let j = 0; j < N; j++) {
      const c = C[j], x = e[0] * c[0] + e[4] * c[1] + e[8] * c[2] + P.x, y = e[1] * c[0] + e[5] * c[1] + e[9] * c[2] + P.y, z = e[2] * c[0] + e[6] * c[1] + e[10] * c[2] + P.z;
      if (!lm) { W[j * 3] = x; W[j * 3 + 1] = y; W[j * 3 + 2] = z; continue; }
      const u = lm[j * 2], v = 1 - lm[j * 2 + 1]; let nx = u * 2 - 1, ny = v * 2 - 1; S[j * 2] = u; S[j * 2 + 1] = v;
      if (use) {
        const ax = dx[j], ay = dy[j], x2 = x + e[0] * ax + e[4] * ay, y2 = y + e[1] * ax + e[5] * ay, z2 = z + e[2] * ax + e[6] * ay;
        nx += (x2 / -z2 - x / -z) / (TAN * aspect); ny += (y2 / -z2 - y / -z) / TAN;
      }
      D[j * 3] = nx; D[j * 3 + 1] = ny;
      W[j * 3] = nx * TAN * aspect * -z; W[j * 3 + 1] = ny * TAN * -z; W[j * 3 + 2] = z;        // khớp đúng điểm ảnh thật, độ sâu mượn của khuôn chuẩn
    }
    wp.needsUpdate = true; F.nOld = true;
    if (!lm) return;
    // vành ngoài: lực nắn tan nhanh ngay ngoài đường hàm để nền không cong
    const at = k => [S[k * 2] * aspect, S[k * 2 + 1]], a = at(234), b = at(454); F.w = Math.hypot(a[0] - b[0], a[1] - b[1]); const t = at(10), q = at(152), cx = (a[0] + b[0] + t[0] + q[0]) / 4, cy = (a[1] + b[1] + t[1] + q[1]) / 4; F.wide = Math.max(F.w, Math.hypot(t[0] - q[0], t[1] - q[1]) * 0.8);
    RING.forEach(([d, fade], r) => OVAL.forEach((o, m) => {
      const j = N + r * OVAL.length + m, p = at(o); let ox = p[0] - cx, oy = p[1] - cy; const l = Math.hypot(ox, oy) || 1, sx = (p[0] + ox / l * d * F.wide) / aspect, sy = p[1] + oy / l * d * F.wide;
      S[j * 2] = sx; S[j * 2 + 1] = sy; D[j * 3] = sx * 2 - 1 + (D[o * 3] - (S[o * 2] * 2 - 1)) * fade; D[j * 3 + 1] = sy * 2 - 1 + (D[o * 3 + 1] - (S[o * 2 + 1] * 2 - 1)) * fade;
    }));
    F.pos.needsUpdate = F.src.needsUpdate = true;
    BROWS.forEach(([up, lo], s) => { const g = F.g.brow[s], p = g.attributes.position.array, c = g.attributes.can.array; up.forEach((k, m) => { const A = at(k), B = at(lo[m]), ex = (A[0] - B[0]) * 0.16, ey = (A[1] - B[1]) * 0.16; for (const [n, X, Y, v] of [[0, A[0] + ex, A[1] + ey, 1], [1, B[0] - ex, B[1] - ey, -1]]) { const j = m * 2 + n; p[j * 3] = X / aspect * 2 - 1; p[j * 3 + 1] = Y * 2 - 1; c[j * 2] = m / 4; c[j * 2 + 1] = v; } }); g.attributes.position.needsUpdate = g.attributes.can.needsUpdate = true; });
    LIDS.forEach((ids, s) => {        // dải mi trên: nội suy mượt 9 điểm thành 33 cột
      const g = F.g.lash[s], p = g.attributes.position.array, c = g.attributes.can.array, pt = ids.map(at), n = 33, ux = (t[0] - q[0]), uy = (t[1] - q[1]), ul = Math.hypot(ux, uy), open = Math.min(1, Math.hypot(...[0, 1].map(k => at(s ? 386 : 159)[k] - at(s ? 374 : 145)[k])) / (F.w * 0.035));
      const cr = (k, m) => { const i1 = Math.min(7, Math.floor(m)), f1 = m - i1, g0 = pt[Math.max(0, i1 - 1)][k], g1 = pt[i1][k], g2 = pt[i1 + 1][k], g3 = pt[Math.min(8, i1 + 2)][k]; return 0.5 * (2 * g1 + (g2 - g0) * f1 + (2 * g0 - 5 * g1 + 4 * g2 - g3) * f1 * f1 + (3 * g1 - g0 - 3 * g2 + g3) * f1 ** 3); };
      const ox = pt[0][0] - pt[8][0], oy = pt[0][1] - pt[8][1], ol = Math.hypot(ox, oy) || 1, H = F.w * 0.040 * (0.55 + 0.45 * open);
      for (let k = 0; k < n; k++) {
        const u = k / (n - 1), X = cr(0, u * 8), Y = cr(1, u * 8), o = 1 - u, vx = ux / ul + ox / ol * (o - 0.35) * 0.9, vy = uy / ul + oy / ol * (o - 0.35) * 0.9;
        for (const [m, v] of [[0, 1], [1, -0.35]]) { const j = k * 2 + m; p[j * 3] = (X + vx * H * v) / aspect * 2 - 1; p[j * 3 + 1] = (Y + vy * H * v) * 2 - 1; c[j * 2] = u; c[j * 2 + 1] = v; }
      }
      g.attributes.position.needsUpdate = g.attributes.can.needsUpdate = true;
    });
  }

  // Pháp tuyến chỉ tính khi có người hỏi
  normals(i) { const F = this.faces[i]; if (F.nOld) { F.world.computeVertexNormals(); F.nOld = false; } return F.world.attributes.normal; }

  // Chỗ bám: (x, y, z) trên khuôn chuẩn -> đúng chỗ đó trên mặt người này, sau khi nắn
  spot(i, x, y, z, out) {
    const key = x.toFixed(2) + y.toFixed(2) + z.toFixed(2); let h = this.near.get(key);
    if (!h) {
      const p = new T.Vector3(x, y, z), tr = new T.Triangle(), q = new T.Vector3(), b = new T.Vector3(); let best = 1e9; const v = k => new T.Vector3(...this.can[k]);
      for (let t = 0; t < this.tri.length; t += 3) { tr.set(v(this.tri[t]), v(this.tri[t + 1]), v(this.tri[t + 2])); tr.closestPointToPoint(p, q); const d = q.distanceToSquared(p); if (d < best) { best = d; tr.getBarycoord(q, b); h = { k: [this.tri[t], this.tri[t + 1], this.tri[t + 2]], b: b.clone(), o: p.clone().sub(q) }; } }
      this.near.set(key, h);
    }
    const W = this.faces[i].world.attributes.position.array, [a, b, c] = h.k, B = h.b;
    out.set(W[a * 3] * B.x + W[b * 3] * B.y + W[c * 3] * B.z, W[a * 3 + 1] * B.x + W[b * 3 + 1] * B.y + W[c * 3 + 1] * B.z, W[a * 3 + 2] * B.x + W[b * 3 + 2] * B.y + W[c * 3 + 2] * B.z);
    return h;
  }

  // Bắn một tia vào mặt: trả về điểm chạm và pháp tuyến hướng ra ngoài. Không trúng thì lấy điểm gần nhất.
  touch(i, from, dir, out, nrm) {
    const F = this.faces[i], W = F.world.attributes.position.array, t = this.tri, ox = from.x, oy = from.y, oz = from.z, dx = dir.x, dy = dir.y, dz = dir.z; let best = 1e9, bi = -1;
    for (let k = 0; k < t.length; k += 3) {
      const a = t[k] * 3, b = t[k + 1] * 3, c = t[k + 2] * 3, e1x = W[b] - W[a], e1y = W[b + 1] - W[a + 1], e1z = W[b + 2] - W[a + 2], e2x = W[c] - W[a], e2y = W[c + 1] - W[a + 1], e2z = W[c + 2] - W[a + 2];
      const px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x, det = e1x * px + e1y * py + e1z * pz; if (det < 1e-6) continue;
      const sx = ox - W[a], sy = oy - W[a + 1], sz = oz - W[a + 2], u = (sx * px + sy * py + sz * pz) / det; if (u < 0 || u > 1) continue;
      const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x, v = (dx * qx + dy * qy + dz * qz) / det; if (v < 0 || u + v > 1) continue;
      const d = (e2x * qx + e2y * qy + e2z * qz) / det; if (d > -9 && d < best) { best = d; bi = k; }
    }
    if (bi < 0) { let bd = 1e9, bj = 0; for (let j = 0; j < this.n; j++) { const d = (W[j * 3] - ox) ** 2 + (W[j * 3 + 1] - oy) ** 2 + (W[j * 3 + 2] - oz) ** 2; if (d < bd) { bd = d; bj = j; } } out.set(W[bj * 3], W[bj * 3 + 1], W[bj * 3 + 2]); const n = this.normals(i).array; nrm.set(n[bj * 3], n[bj * 3 + 1], n[bj * 3 + 2]).normalize(); return false; }
    out.copy(from).addScaledVector(dir, best); const a = t[bi] * 3, b = t[bi + 1] * 3, c = t[bi + 2] * 3;
    nrm.set((W[b + 1] - W[a + 1]) * (W[c + 2] - W[a + 2]) - (W[b + 2] - W[a + 2]) * (W[c + 1] - W[a + 1]), (W[b + 2] - W[a + 2]) * (W[c] - W[a]) - (W[b] - W[a]) * (W[c + 2] - W[a + 2]), (W[b] - W[a]) * (W[c + 1] - W[a + 1]) - (W[b + 1] - W[a + 1]) * (W[c] - W[a])).normalize(); return true;
  }

  draw(r, target, jobs) {            // jobs: [[tên lưới, chất liệu]...] vẽ lần lượt cho từng mặt
    r.setRenderTarget(target); r.setClearColor(0, 0); r.clear(true, false, false);
    const m = this.mesh ||= Object.assign(new T.Mesh(), { frustumCulled: false }); if (!m.parent) this.scene.add(m);
    for (const F of this.faces) if (F.on && F.lm) for (const [k, q] of jobs) for (const g of [F.g[k]].flat()) { m.geometry = g; m.material = this.m[q]; if (q !== 'brow' && q !== 'lash') m.material.side = k.startsWith('ring') || k === 'lips' || k === 'mouth' || k === 'eyes' ? T.DoubleSide : T.FrontSide; r.render(this.scene, this.cam); }
  }
  drawDisp(r, t) { this.draw(r, t, [['ring', 'disp'], ['face', 'disp']]); }
  drawMask(r, t) { this.draw(r, t, [['ringS', 'skin'], ['faceS', 'skin'], ['lips', 'lips'], ['mouth', 'mouth'], ['eyes', 'eyes']]); }
  drawPaint(r, t) { this.draw(r, t, [['ringS', 'paint'], ['faceS', 'paint']]); }
  drawZone(r, t) { this.draw(r, t, [['ringS', 'zone'], ['faceS', 'zone'], ['brow', 'brow'], ['lash', 'lash']]); }
}
