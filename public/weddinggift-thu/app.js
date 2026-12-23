// Điều phối: nguồn hình -> tracking -> chỗ bám -> đạo diễn chibi -> filter -> chụp.
import * as T from 'three';
import { Filter, LOOKS } from './filter.js';
import { loadCouple, Actor, clamp, damp } from './actors.js';
import { Tracker, yawOf, FOV } from './track.js';
import { Bust } from './bust.js';
import { Swarm, BACK } from './swarm.js';
import { LIGHT, BEHIND } from './wool.js';
import { FRAMES, FONTS, load as loadFrame, paint, strip } from './frames.js';
import { FaceMesh } from './face.js';
import { parse, shapeOf } from './tune.js';
import { Tray } from './tray.js';
import { play, ring, install, sound } from './touch.js';

const $ = id => document.getElementById(id);
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const TAN = Math.tan(FOV * Math.PI / 360);
const store = { get(k, d) { try { return localStorage.getItem('pv7-' + k) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('pv7-' + k, v); } catch { } } };

const S = {                         // mọi số chỉnh được trong bảng Thử nghiệm
  mode: 'home', pose: 'vai', crowd: false, mirror: false, size: 21, enter: 20, exit: 12, hold: 0.3, max: 10,
  pose3d: true, busy: false, tier: 0, counting: false, finale: false,
};
let frame = FRAMES[0];
// Máy yếu thì bớt lông len, bóng và số con trước. Độ nét của hình camera giữ tới cùng: hình mờ là thấy ngay, lông thưa thì không
// Các mức này chỉ cho lúc xem trực tiếp. Lúc chụp luôn vẽ ở mức 0.
const TIERS = [{ px: 2000, aa: 4, sh: 1024, fur: 8, small: 3 }, { px: 2000, aa: 4, sh: 1024, fur: 6, small: 3 }, { px: 1600, aa: 4, sh: 512, fur: 4, small: 2 }];      // không thêm mức thấp hơn: chủ dự án thấy ngay là xấu (Redmi K80, 23.12)
const PHONE = matchMedia('(pointer: coarse)').matches || /[?&]dt\b/.test(location.search), now_ = () => TIERS[S.snap ? 0 : S.tier];
S.tier = S.base = PHONE ? 1 : 0; S.over = S.easy = 0;

const canvas = $('gl');
const R = new T.WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: 'high-performance' });
R.autoClear = false; R.outputColorSpace = T.SRGBColorSpace;
const filter = new Filter(R), tracker = new Tracker();
const scene = new T.Scene().add(filter.back, filter.cover), cam = new T.PerspectiveCamera(FOV, 1, 1, 600);
const key = new T.DirectionalLight(0xfff1e2, 1.6);
R.shadowMap.enabled = true; key.castShadow = true; key.shadow.normalBias = 0.25; key.shadow.bias = -0.0006; key.shadow.radius = 8; key.shadow.intensity = 0.8;
Object.assign(key.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 5, far: 170 }); key.shadow.mapSize.set(1024, 1024);
scene.add(key, key.target);

let lib, mesh, fm, bust, actors = [], mains = [], faces = [], srcEl = null, srcTex = null, srcW = 0, srcH = 0, newFrame = false;
let last = performance.now(), fps = 60, measured = 0, stream = null, kissFx = [], time = 0;

// ---------- vật thể phụ: khối che khuất, tim, dấu son, bóng
// Những thứ nằm trên da vẽ trước nhân vật và không ghi alpha: alpha chỉ dành cho nhân vật, để biết chỗ nào được thò ra khung.
const ON_SKIN = { transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.SrcAlphaFactor, blendDst: T.OneMinusSrcAlphaFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor };
const occluders = [0, 1].map(() => ({ skull: null, face: null, fall: null }));
const hideMat = new T.MeshBasicMaterial({ colorWrite: false, side: T.DoubleSide });
const touchAt = [0, 1].map(() => ({ value: [new T.Vector4(0, 0, 0, 0), new T.Vector4(0, 0, 0, 0)] }));      // chỗ nhân vật áp vào mặt: tâm (cm), độ đậm
function buildOccluders() {
  occluders.forEach((o, i) => {
    const g = fm.faces[i].world, fall = catcher.clone(); fall.onBeforeCompile = s => {
      s.uniforms.uTouch = touchAt[i]; s.vertexShader = s.vertexShader.replace('void main() {', 'attribute float fade; varying float vFade; varying vec3 vAt;\nvoid main() { vFade = fade; vAt = position;');
      s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform vec4 uTouch[2]; varying float vFade; varying vec3 vAt;\nvoid main() {').replace('#include <fog_fragment>', 'float near_ = 0.0; for (int i = 0; i < 2; i++) { vec3 d = vAt - uTouch[i].xyz; near_ += uTouch[i].w * exp(-dot(d, d) / 9.0); } gl_FragColor.a = (gl_FragColor.a * (1.0 - 0.45 * near_) + near_ * 0.30) * vFade;');
    };
    o.face = new T.Mesh(g, hideMat); o.skull = new T.Mesh(new T.SphereGeometry(1, 28, 20), hideMat); o.fall = new T.Mesh(g, fall); o.fall.receiveShadow = true;
    o.face.renderOrder = o.skull.renderOrder = -5; o.fall.renderOrder = -4; for (const m of [o.face, o.skull, o.fall]) { m.frustumCulled = false; m.visible = false; scene.add(m); }
  });
  for (const b of bodies) { b.receiveShadow = true; b.frustumCulled = false; b.renderOrder = -4; b.visible = false; scene.add(b); }
}
// Tấm hứng bóng: chỉ hiện chỗ có bóng của chibi, phần còn lại trong suốt nên không cần khớp khít người
const catcher = new T.ShadowMaterial({ color: 0x2b0f0c, opacity: 0.27, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8, ...ON_SKIN });
const bodies = [0, 1].map(() => {   // vai và ngực: vòng từ sau vai, qua mặt vai, xuôi xuống ngực
  const g = new T.PlaneGeometry(2, 1, 28, 22), p = g.attributes.position, fade = new Float32Array(p.count), st = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i), v = 0.5 - p.getY(i), n = Math.abs(u), arc = Math.min(1, v / 0.35) * Math.PI * 0.75 - Math.PI * 0.25, down = Math.max(0, v - 0.35) / 0.65, r = 5.2 * (1 - 0.35 * n ** 4);
    fade[i] = st(0.12 + 0.34 * (1 - n), 0.30 + 0.34 * (1 - n), v) * (1 - st(0.86, 1, n)) * (1 - st(0.8, 1, v));   // tan dần ở cổ và mép, khỏi thấy đường cắt
    p.setXYZ(i, u * 1.18, -2.6 * n ** 3 - 3.2 + Math.cos(arc) * r - down * 34, Math.sin(arc) * r + (1 - n * n) * 3.2 * Math.min(1, v * 3));
  }
  g.setAttribute('fade', new T.BufferAttribute(fade, 1)); g.computeVertexNormals();
  const m = Object.assign(catcher.clone(), { side: T.DoubleSide });
  m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('void main() {', 'attribute float fade; varying float vFade;\nvoid main() { vFade = fade;'); s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying float vFade;\nvoid main() {').replace('#include <fog_fragment>', 'gl_FragColor.a *= vFade;'); };
  return new T.Mesh(g, m);
});
function drawTex(w, h, fn) { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d')); const t = new T.CanvasTexture(c); return t; }
const heartPath = (x, s) => { x.beginPath(); x.moveTo(0, s * 0.9); x.bezierCurveTo(-s * 1.5, -s * 0.1, -s * 0.85, -s * 1.1, 0, -s * 0.38); x.bezierCurveTo(s * 0.85, -s * 1.1, s * 1.5, -s * 0.1, 0, s * 0.9); };
const heartTex = ['#f0566a', '#ff8f86', '#ffd0c4'].map(c => drawTex(96, 96, x => { x.translate(48, 50); heartPath(x, 36); x.fillStyle = c; x.fill(); x.lineWidth = 4; x.strokeStyle = 'rgba(255,255,255,.9)'; x.stroke(); x.fillStyle = 'rgba(255,255,255,.55)'; x.beginPath(); x.ellipse(-15, -14, 7, 10, 0.7, 0, 7); x.fill(); }));
const lipTex = drawTex(128, 96, x => {
  x.translate(64, 48); x.fillStyle = 'rgba(206,32,62,.82)';
  x.beginPath(); x.moveTo(-50, -2); x.quadraticCurveTo(-26, -30, -8, -24); x.quadraticCurveTo(0, -16, 8, -24); x.quadraticCurveTo(26, -30, 50, -2); x.quadraticCurveTo(24, -8, 0, -6); x.quadraticCurveTo(-24, -8, -50, -2); x.fill();
  x.beginPath(); x.moveTo(-47, 4); x.quadraticCurveTo(0, 4, 47, 4); x.quadraticCurveTo(26, 36, 0, 35); x.quadraticCurveTo(-26, 36, -47, 4); x.fill();
  x.globalCompositeOperation = 'destination-out'; x.strokeStyle = 'rgba(0,0,0,.5)'; x.lineWidth = 1.6; for (let i = -9; i <= 9; i++) { x.beginPath(); x.moveTo(i * 4.8, -30); x.lineTo(i * 5.6, 34); x.stroke(); }
});
const hearts = Array.from({ length: 46 }, (_, i) => { const s = new T.Sprite(new T.SpriteMaterial({ map: heartTex[i % 3], transparent: true, depthWrite: false, depthTest: false })); s.visible = false; s.renderOrder = 9; scene.add(s); return s; });
function puff(p, n = 6, spread = 3, size = 2.4) {
  for (const h of hearts) { if (h.visible) continue; if (n-- <= 0) break; h.visible = true; h.position.copy(p).add(V((Math.random() - .5) * spread, (Math.random() - .5) * spread, 1)); h.v = V((Math.random() - .5) * 5 + clamp((p.x - (faces[0]?.p.x || 0)) * 1.3, -9, 9), 8 + Math.random() * 8, 2); /* dạt ra ngoài mặt */ h.life = 0; h.max = 1.1 + Math.random() * 0.8; h.sz = size * (0.55 + Math.random() * 0.8); }
}
// Dấu son in thẳng lên lưới mặt thật: cong theo má, đi theo mặt khi nói cười, luôn nằm dưới nhân vật
const marks = [];
function lipstick(f, side) {
  const i = faces.indexOf(f); if (i < 0) return; const n = V(side * 0.66, -0.06, 0.75).normalize(), c = V(side * (4.75 + Math.random() * 0.5), -1.7 + (Math.random() - .5) * 2.6, 3.65), a = (Math.random() - .5) * 0.9, ux = V().crossVectors(V(0, 1, 0), n).normalize(), uy = V().crossVectors(n, ux);
  for (const g of marks) if (g.f === f && g.side === side) g.life = Math.max(g.life, 13.4);      // mỗi má một dấu, dấu cũ tan đi
  const mat = new T.ShaderMaterial({ ...ON_SKIN, blendSrc: T.DstColorFactor, blendDst: T.ZeroFactor, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8, toneMapped: false, uniforms: { map: { value: lipTex }, uC: { value: c }, uX: { value: ux.clone().multiplyScalar(Math.cos(a)).addScaledVector(uy, Math.sin(a)) }, uY: { value: uy.clone().multiplyScalar(Math.cos(a)).addScaledVector(ux, -Math.sin(a)) }, uO: { value: 0 }, uS: { value: 1 } },
    vertexShader: 'attribute vec3 can3; uniform vec3 uC, uX, uY; uniform float uS; varying vec3 vM; void main(){ vec3 d = can3 - uC; vM = vec3(dot(d, uX) / (3.1 * uS) + 0.5, dot(d, uY) / (2.35 * uS) + 0.5, dot(d, cross(uX, uY))); gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform sampler2D map; uniform float uO; varying vec3 vM; void main(){ if (vM.x < 0.0 || vM.x > 1.0 || vM.y < 0.0 || vM.y > 1.0 || abs(vM.z) > 3.0) discard; vec4 t = texture2D(map, vM.xy); float h = fract(sin(dot(floor(vM.xy * 46.0), vec2(12.9, 78.2))) * 43758.5); gl_FragColor = vec4(mix(vec3(1.0), min(t.rgb * 1.12 + 0.10, 1.0), t.a * uO * (0.70 + 0.16 * h)), 1.0); }' });
  const m = new T.Mesh(fm.faces[i].world, mat); m.frustumCulled = false; m.renderOrder = -6; Object.assign(m, { f, side, life: 0 }); scene.add(m); marks.push(m); if (marks.length > 8) dropMark(0);
}
function dropMark(i) { const [m] = marks.splice(i, 1); scene.remove(m); m.material.dispose(); }

// ---------- chỗ bám
const crop = { x: 1, y: 1 };
function view(z) { const h = TAN * -z; return { w: h * cam.aspect * crop.x, h: h * crop.y }; }      // nửa bề ngang, bề cao của phần ảnh
function edge(z) { const h = TAN * -z, w = h * cam.aspect, [x, y, a, b] = S.contain ? [0, 0, 1, 1] : filter.region; return { l: (x * 2 - 1) * w, r: ((x + a) * 2 - 1) * w, b: (y * 2 - 1) * h, t: ((y + b) * 2 - 1) * h }; }      // mép của cả tấm khung
const lowest = z => { const e = edge(z); return e.b + (S.mode === 'home' ? 0 : filter.pop) * (e.t - e.b); };      // dưới mức này là phần chữ của khung
const camUv = p => [0.5 + p.x / (-p.z * TAN * cam.aspect) / 2, 0.5 + p.y / (-p.z * TAN) / 2];
function basis(out, f, u) { const z = f.normalize(), x = V().crossVectors(u, z).normalize(), y = V().crossVectors(z, x); out.makeBasis(x, y, z); return out; }
const M = new T.Matrix4();
const face = (q, fwd, up) => q.setFromRotationMatrix(basis(M, fwd, up));
function torso(f) { const e = new T.Euler().setFromQuaternion(f.q, 'YXZ'); return new T.Quaternion().setFromEuler(new T.Euler(0, e.y * 0.18, e.z * 0.3, 'YXZ')); }

const anchors = {
  perch: (f, side, a) => o => {
    const q = torso(f); let d = V(side * 13.6, -18.6, 0).applyQuaternion(q);
    const s = S.pose3d && f.sh?.[side > 0 ? 1 : 0];
    if (s && s.v > 0.4) {            // có vai thật: lùi từ khớp vai vào phía cổ, ngồi đúng mặt trên của vai
      const k = f.p.z / s.p.z, g = V(s.p.x * k - f.p.x, s.p.y * k - f.p.y, 0); g.x *= 0.86; g.y += 0.9;
      f['sm' + side] = f['sm' + side] ? f['sm' + side].lerp(g, 0.25) : g;
    }
    if (f['sm' + side] && s) d = f['sm' + side].clone();
    d.x = side * Math.max(d.x * side, 11.5);         // vai bị đầu che thì dạt ra ngoài, đừng chui sau đầu
    const p = d.add(f.p); p.z += 2; const v = view(p.z), e = edge(p.z), m = a.size * (a.kind === 'bride' ? 0.46 : 0.34);      // váy xòe rộng hơn
   
    const x0 = p.x; p.x = clamp(p.x, Math.max(e.l + m, -v.w - a.size * 0.10), Math.min(e.r - m, v.w + a.size * 0.10)); if (faces.length > 1 && !s) p.y -= Math.min(9, 4 + Math.abs(p.x - x0));      // bị ép sát mặt thì ngồi thấp xuống
    let lim = Infinity; const low = lowest(p.z); for (const q of faces) if (Math.abs(p.x - q.p.x * p.z / q.p.z) < 6.6 + a.size * 0.2) lim = Math.min(lim, q.p.y * p.z / q.p.z - 7);      // đứng ngay dưới mặt ai thì đầu không được cao quá miệng người đó
    const g = lim < Infinity ? 1 - Math.min(0.16, 6.5 / -p.z) : 1, sz = a.size / g; p.y = Math.max(Math.min(p.y, lim - sz * 0.68), low - sz * 0.16); a.room = Math.max(7.5, (lim - low) / 0.52 * g);
    if (g < 1) p.multiplyScalar(g);      // ngồi dưới cằm thì nhích ra trước, khỏi bị cằm che mất đầu
     p.y = clamp(p.y, -v.h + a.size * 0.24, Math.min(e.t - a.size * 0.64, v.h - a.size * 0.40));
    o.pos.copy(p); face(o.quat, V(-side * 0.32, 0.02, 1), V(0, 1, 0).applyQuaternion(q));
  },
  cheek: (f, side, y = -1.6, inset = 0) => o => {
    const i = faces.indexOf(f); if (i >= 0) fm.spot(i, side * (5.3 - inset), y, 3.0 - Math.abs(y + 1.6) * 0.28, o.pos); else o.pos.set(side * (5.3 - inset), y, 3.0 - Math.abs(y + 1.6) * 0.28).applyQuaternion(f.q).add(f.p);
    const e = new T.Euler().setFromQuaternion(f.q, 'YXZ'), roll = new T.Quaternion().setFromAxisAngle(V(0, 0, 1), e.z * 0.8);
    face(o.quat, V(-side, 0.04, -0.34).applyQuaternion(roll), V(0, 1, 0).applyQuaternion(roll));
  },
  head: (f, x, y, z, fx, a) => o => { o.pos.set(x, y, z).applyQuaternion(f.q).add(f.p); const v = edge(o.pos.z); o.pos.y = Math.min(o.pos.y, v.t - a.size * 0.66); face(o.quat, V(fx, 0.05, 1).applyQuaternion(f.q), V(0, 1, 0).applyQuaternion(f.q)); },
  body: (f, x, y, z, fx, climb, a) => o => {
    const q = torso(f), k = climb ? Math.sin(a.t * 0.5 + a.seed) * 2.2 : 0; o.pos.set(x, y + k, z).applyQuaternion(q).add(f.p);
    if (f.sh && S.pose3d) { const s = f.sh[x > 0 ? 1 : 0], w = Math.abs(s.p.x - f.p.x); if (s.v > 0.4) o.pos.x = f.p.x + Math.sign(x) * Math.max(4, w * Math.abs(x) / 15.5); }
    const v = view(o.pos.z); o.pos.x = clamp(o.pos.x, -v.w + 3, v.w - 3); o.pos.y = Math.max(o.pos.y, -v.h + (climb ? 5 : 3)); face(o.quat, V(fx, 0, climb ? -1 : 1), V(0, 1, 0).applyQuaternion(q));
  },
  couple: (f, dir, a) => { let at = null, side = 0, sx = 0; const calm = (o, x, y, z) => { at = at ? at.lerp(V(x, y, z), 0.16) : V(x, y, z); o.pos.copy(at); face(o.quat, V(dir, 0, 0.34), V(0, 1, 0)); }; return o => {      // giữa ngực; hai người thì đứng ở giữa hai người
    const z = f.p.z + 7, v = view(z), floor = Math.max(-v.h, lowest(z)), all = faces.length ? faces : [f];
    const cy = Math.min(...all.map(q => { const c = V(0, -9.6, 4).applyQuaternion(q.q).add(q.p); return c.y * z / c.z; })), cx = all.reduce((t, q) => t + q.p.x * z / q.p.z, 0) / all.length;
    const room = cy - floor; side = all.length < 2 && room < (side ? 11.5 : 9);
    if (side) {   // cằm sát mép dưới: đứng sang bên còn trống, đừng che miệng
      if (!sx || cx * sx > 3) sx = cx > 0 ? -1 : 1; const far = v.w - sx * cx; a.size += (clamp((far - 7) / 0.62, 9, 15) - a.size) * 0.16; return calm(o, clamp(cx + sx * (8.2 + a.size * 0.36), -v.w + a.size * 0.42, v.w - a.size * 0.42), floor + a.size * 0.74, z);
    }
    sx = 0; a.size += (clamp(room / 0.92, 10, 19) - a.size) * 0.16; calm(o, clamp(cx, -v.w + 7, v.w - 7), Math.max(floor + a.size * 0.74, cy - a.size * 0.30), z);
  }; },
  ledge: (x, y, z, fx) => o => { o.pos.set(x, y, z); face(o.quat, V(fx, 0.04, 1), V(0, 1, 0)); },
};

// ---------- đạo diễn
// Nhịp hun: ngả ra lấy đà (-0.4), lao tới (1), giữ và day nhẹ, rồi nhả
const wave = (t, per) => { const p = (t % per) / per, e = x => x * x * (3 - 2 * x), q = (a, b) => e(clamp((p - a) / (b - a), 0, 1)); return p < 0.55 ? -0.4 * q(0.02, 0.17) + 1.4 * q(0.19, 0.29) - 0.05 * (1 - Math.cos(clamp((p - 0.31) / 0.24, 0, 1) * Math.PI * 4)) * 0.5 : 1 - q(0.56, 0.70); };
function setBeat(a, per, onHit) {
  let was = 0, t0 = a.t; a.beatFn = t => { const m = S.finale ? 1 : wave(t - t0, per); if (m > 0.95 && was <= 0.95) onHit?.(); was = m; return m; };
}
function hit(a, f, side, strong) { puff(a.pos.clone().add(V(side * 3, 3, 0)), strong ? 3 : 1, 3, strong ? 2.3 : 1.6); a.sqV = 2.5; if (strong) { lipstick(f, side); if (!a.heard) { a.heard = true; play.kiss(); } } }

function homeOf(i) {                 // chỗ ngồi: 1 mặt thì mỗi đứa một vai, 2 mặt thì mỗi đứa một người
  const n = faces.length; if (n < 2) return { f: faces[0], side: i ? 1 : -1 };
  return { f: faces[i], side: i ? 1 : -1 };
}
// Bên má này còn trống bao nhiêu cm, tới mép ảnh hoặc tới mặt người kế bên
function beside(f, side) {
  const p = V(side * 5.3, -1.6, 3).applyQuaternion(f.q).add(f.p), e = edge(p.z); let lim = side > 0 ? e.r : e.l;
  for (const q of faces) if (q !== f) { const x = q.p.x * p.z / q.p.z; if ((x - p.x) * side > 0) lim = side > 0 ? Math.min(lim, x - 6.5) : Math.max(lim, x + 6.5); } return (lim - p.x) * side;
}
// Má phía ngoài ra khỏi ảnh thì qua má phía trong (mỗi lần một đứa), không thì ngồi yên. Đang hun thì dễ tính hơn, khỏi nhảy tới nhảy lui
function kissable(a, f, side) {
  const ok = s => beside(f, s) > (a.where === 'ma' + s && a.f === f ? 5 : 7), other = mains.find(b => b !== a); if (ok(side)) return side;
  return faces.length > 1 && ok(-side) && !(other?.where?.startsWith('ma') && (other.f !== f ? Math.sign(f.p.x - other.f.p.x) === other.kissSide : other.kissSide === -side)) ? -side : 0;
}
// Mặt sát camera hay đứng gần mép thì hai đứa nhỏ lại cho vừa, váy khỏi bị mép ảnh cắt
function fit(a) {
  const base = S.size * (S.crowd ? 0.86 : 1), p = a.out?.pos; if (a.where === 'doi' || !p || !a.f) return; let want = Math.min(base, view(p.z).h * 0.92, a.room ?? 99);
  if (a.pose === 'kiss' || a.next === 'kiss') { want = Math.min(base * 0.95, Math.max(9, Math.min(beside(a.f, a.kissSide) / (a.kind === 'bride' ? 0.84 : 0.72), (p.y - lowest(p.z)) / 0.84))); }
  a.size += (want - a.size) * 0.12;
}
function sendHome(a, jump = true) { const h = homeOf(a.i); a.where = 'vai'; a.f = h.f; a.beatFn = null; a.size = S.size; a.goTo(anchors.perch(h.f, h.side, a), 'sit', { size: S.size, side: h.side, jump }); }
const grip = (a, f) => (from, dir, p, n) => { const i = faces.indexOf(f); if (i < 0 || !fm.touch(i, from, dir, p, n)) return false;
  const l = p.clone().sub(f.p).applyQuaternion(f.q.clone().invert()), s = a.kissSide || a.side || Math.sign(l.x) || 1; if (l.x * s < 4.7 && l.y < 0) { const o = V(); fm.spot(i, s * 4.7, l.y, l.z - (4.7 - l.x * s) * 0.45, o); p.copy(o); }      // chừa khóe miệng ra
  return true; };
function sendKiss(a, f, side) { a.touch = grip(a, f); a.heard = false; a.where = 'ma' + side; a.f = f; a.kissSide = side; a.goTo(anchors.cheek(f, side), 'kiss', { size: S.size * 0.95, side }); a.landed = () => setBeat(a, 2.1, () => hit(a, f, side, true)); }

function direct(dt) {
  if (!faces.length || S.mode === 'home') return;
  const key = faces.map(f => f.id ||= Math.random().toString(36).slice(2)).join() + S.pose;
  if (key !== S.castKey) { S.castKey = key; for (const f of faces) f.side = 0; mains.forEach(a => a.where = null); if (S.crowd) swarm.step(0, faces, mains, family(), true); }
  mains.forEach(fit);
  for (const f of faces) {           // check má: quá ngưỡng và giữ đủ lâu mới tính
    const y = f.yaw = yawOf(f), want = Math.abs(y) > S.enter ? -Math.sign(y) : Math.abs(y) < S.exit ? 0 : f.side;
    if (want !== f.side) { f.hold += dt; if (f.hold > (want ? S.hold : 0.25)) { f.side = want; f.hold = 0; if (want) { f.hits[want]++; } } } else f.hold = 0;
  }
  if (S.pose === 'doi') {
    mains.forEach(a => { if (a.where === 'doi') return; const g = a.kind === 'groom'; a.where = 'doi'; a.f = faces[0]; a.goTo(anchors.couple(faces[0], g ? 1 : -1, a), 'couple', { size: 16, side: 1 }); a.landed = () => setBeat(a, 3.8, () => g && [-1, 1].forEach(x => puff(a.pos.clone().add(V(x * 8, 0, 2)), 3, 3, 2.2))); });
    return;
  }
  const both = S.pose === 'ma' || S.finale;
  for (const a of mains) {
    const h = homeOf(a.i), f = h.f; let side = 0;
    if (both) side = faces.length < 2 ? h.side : (f.side || h.side);
    else if (f.side && (faces.length > 1 || f.side === h.side)) side = f.side;
    if (a.jumping && a.jumpT < 0.9) continue; if (side) side = kissable(a, f, side);
    if (side ? a.where !== 'ma' + side || a.f !== f : a.where !== 'vai' || a.f !== f) side ? sendKiss(a, f, side) : sendHome(a);
  }
}

// ---------- cả họ
const shift = () => { const m = tracker.mask; if (!m || !tracker.slots.length) return [0, 0]; const [x, y] = tracker.mid(); return [m.at[0] - x, m.at[1] - y]; };      // mặt nạ đo lúc trước, người đã đi một đoạn
const family = () => actors.filter(a => a.crowd && !a.gone);
const swarm = new Swarm({ S, tracker, title: () => frame.head || 0, cam, view, edge, shift, face, cheek: anchors.cheek, leave: a => a.leave(Math.random() * 0.3), make(c, a, n) {
  if (!a) { a = new Actor(lib, family().length % 4 % 3 ? 'groom' : 'bride', true); a.crowd = true; a.f = c.f; scene.add(a.root); actors.push(a); a.wait = family().length * 0.16; }
  Object.assign(a, { key: c.key, f: c.f, bad: 0, back: c.back, touch: c.pose === 'hug' ? grip(a, c.f) : null, kissSide: c.pose === 'hug' ? c.side : 0 }); a.skin.renderOrder = c.back ? -10 : 0; a.fur.renderOrder = c.back ? -60 : 2; a.mat.back.value = +c.back;
  a.goTo(c.at, c.pose, { size: c.size, side: c.side, turn: c.side, delay: a.wait || 0 }); a.wait = 0;
} });
function crowd(on) { if (on && faces.length) swarm.step(0, faces, mains, family(), true); else family().forEach(a => a.leave(Math.random() * 0.6)); }

function stepFx(dt) {
  for (const h of hearts) if (h.visible) { h.life += dt / h.max; if (h.life >= 1) { h.visible = false; continue; } h.v.y -= 3 * dt; h.position.addScaledVector(h.v, dt); h.position.x += Math.sin(h.life * 9 + h.v.x) * 2 * dt; const s = h.sz * Math.min(1, h.life * 7) * (1 - h.life * 0.3); h.scale.set(s, s, 1); h.material.opacity = 1 - Math.max(0, h.life - 0.6) / 0.4; }
  for (let i = marks.length - 1; i >= 0; i--) { const g = marks[i], j = faces.indexOf(g.f), u = g.material.uniforms; g.life += dt; if (g.life > 14 || j < 0) { dropMark(i); continue; } g.geometry = fm.faces[j].world; u.uO.value = clamp((14 - g.life) / 4, 0, 1) * clamp(g.life * 6, 0, 1); u.uS.value = 1 + Math.max(0, 0.18 - g.life) * 2; }
  // chỗ ngồi, chỗ ôm thì tối lại, để len và người dính vào nhau
  for (const a of actors) { const w = a.jumping || a.gone || S.mode === 'home' ? 0 : { sit: 0.24, hug: 0.20, kiss: 0.15 }[a.pose] || 0, q = a.mat.seat.value; q.set(a.pos.x, a.pos.y, a.pos.z, q.w + (w * a.scale - q.w) * damp(dt, 9)); }
  // má lún ở chỗ đang bị hun
  filter.kisses.forEach(k => k.k *= 1 - damp(dt, 14)); touchAt.forEach(t => t.value.forEach(v => v.w *= 1 - damp(dt, 14))); let n = 0;
  for (const a of mains) if (a.pose === 'kiss' && !a.jumping && n < 2) {
    const [cx, cy] = camUv(a.pos), k = filter.kisses[n], j = faces.indexOf(a.f), tv = j >= 0 && touchAt[j].value[n]; n++; if (tv) tv.set(a.pos.x, a.pos.y, a.pos.z, tv.w + (Math.max(0, a.beat) - tv.w) * damp(dt, 20)); k.x = cx * cam.aspect; k.y = cy; k.r = 5.2 * a.f.s / (TAN * -a.pos.z * 2); k.dx = -a.kissSide; k.dy = 0.12; k.k += (Math.max(0, a.beat) * 0.17 - k.k) * damp(dt, 20);
  }
}

// ---------- vẽ
let bustRT, bgTex, encMat;
function render(target = null) {
  const demo = S.mode === 'demo', home = S.mode === 'home';
  let tex = srcTex;
  if (demo) { bust.render(R, bustRT); encMat.uniforms.uTex.value = bustRT.texture; filter.pass(encMat, bustRT.enc); tex = bustRT.enc.texture; }
  if (home) tex = bgTex;
  const lk = filter.look, mat = filter.frameTex; if (home) { filter.look = 'goc'; filter.frameTex = null; }
  filter.setGain(demo || home ? 0 : S.tune.wb / 100); filter.mirror = S.mirror && !home;
  const dirt = [S.ver, filter.split, filter.w, filter.gain, S.mode, filter.adaptive].join();      // chưa có hình mới từ camera thì dùng lại hình đã làm đẹp, đỡ được nửa số lượt vẽ
  if (demo || home || S.fresh || S.dirt !== dirt || filter.kisses.some(k => k.k > 0.002) || S.kissed) { S.kissed = filter.kisses.some(k => k.k > 0.002); filter.beauty(tex, demo || home ? [] : faces, fm, faces.map(tuneOf), S.fresh || S.dirt !== dirt || demo || home); } S.dirt = dirt; S.fresh = false;
  filter.setPerson(demo || home ? null : tracker.mask, shift()); filter.shade = home ? 0 : S.ao === false ? 0 : 1;
  if (!filter.hasPerson) for (const a of actors) if (a.back) a.root.visible = false;      // chưa biết người ở đâu thì giấu con đứng sau
  const behind = !home && actors.some(a => a.back && a.root.visible); filter.cover.visible = behind && filter.hasPerson; if (behind) filter.cover.material.uniforms.uZ.value = Math.min(...faces.map(f => f.p.z)) - BACK * 0.52;
  BEHIND.uPerson.value = filter.personU.value; BEHIND.uReg.value.fromArray(filter.region); BEHIND.uMk.value.set(...filter.shiftU.value.toArray(), 1 / filter.W, 1 / filter.H);
  filter.place();
  occluders.forEach((o, i) => { const f = faces[i], b = bodies[i], on = !!f && !home; o.face.visible = o.skull.visible = on; b.visible = o.fall.visible = on && now_().sh > 0; if (!on) return;
    fm.normals(i); o.skull.position.set(0, 1.6, -3.8).applyQuaternion(f.q).add(f.p); o.skull.quaternion.copy(f.q); o.skull.scale.set(7.3, 9.6, 8.2); if (!b.visible) return;
    const q = torso(f), l = f.sh?.[0], r = f.sh?.[1], ok = S.pose3d && l && r && l.v > 0.4 && r.v > 0.4; let half = 15.5; b.position.copy(V(0, -18.6, -2).applyQuaternion(q).add(f.p));
    if (ok) { const k = f.p.z / l.p.z, a = l.p.clone().multiplyScalar(k), c = r.p.clone().multiplyScalar(k); half = Math.max(9, a.distanceTo(c) / 2); b.position.set((a.x + c.x) / 2, (a.y + c.y) / 2 + 0.9, f.p.z - 2); q.setFromEuler(new T.Euler(0, 0, Math.atan2(c.y - a.y, c.x - a.x))); }
    b.quaternion.copy(q); b.scale.set(half, 1, 1);
  });
  // hướng sáng chibi theo má sáng / má tối của người trong hình
  const f0 = faces[0], home_ = home || !f0, lx = home_ ? -0.55 : S.mode === 'demo' ? -0.6 : clamp(filter.stats[0].side * 3.2, -1, 1), c0 = home_ ? V(0, -8, -60) : V(f0.p.x, f0.p.y - 9, f0.p.z);
  S.lx = (S.lx ?? lx) + (lx - (S.lx ?? lx)) * 0.06; key.target.position.copy(c0); key.position.copy(c0).add(V(S.lx * 46, 48, 40)); filter.lit = [S.lx * 0.9, 1];
  const wantSh = now_().sh; key.castShadow = wantSh > 0; if (wantSh && key.shadow.mapSize.x !== wantSh) { key.shadow.mapSize.set(wantSh, wantSh); key.shadow.map?.dispose(); key.shadow.map = null; }
  // len ăn theo độ sáng và màu đèn của cảnh
  const e = home ? 1 : clamp(0.60 + filter.ambient.luma * 0.95, 0.64, 1.03), am = filter.ambient.rgb, mx = Math.max(...am, 0.05), tn = v => home ? 1 : 1 - (1 - v / mx) * 0.17;
  LIGHT.value.setRGB(tn(am[0]) * e, tn(am[1]) * e, tn(am[2]) * e, T.LinearSRGBColorSpace);
  const Q = now_(), light = Q !== TIERS[0]; for (const a of actors) a.detail(light, S.fur === false ? 0 : a.crowd ? Q.small : Q.fur, !(light && a.crowd));
  R.render(scene, cam);
  filter.grade(target, home ? 1 : S.tune.look / 100); filter.look = lk; filter.frameTex = mat;
}

function place() {                   // đặt khung vừa khoảng trống giữa hai hàng nút
  const s = $('stage').getBoundingClientRect(), c = $('card').style; let x = 0, y = 0, w = s.width, h = s.height;
  const framed = S.mode !== 'home' && frame.h; document.body.dataset.frame = framed ? frame.id : 'khong';
  if (framed) {
    const top = $('top').getBoundingClientRect().bottom + 6, dock = $('dock').getBoundingClientRect(), side = dock.top <= 1, aw = (side ? dock.left : s.width) - 20, ah = (side ? s.height - 10 : dock.top - 2) - top, k = Math.min(aw / 1080, ah / frame.h);
    w = 1080 * k; h = frame.h * k; x = 10 + (aw - w) / 2; y = top + (ah - h) / 2;
  }
  Object.assign(c, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' }); return S.card = { x, y, w, h };
}
const srcSize = () => S.mode === 'demo' ? [1080, 1440] : [srcW, srcH];
// Ngắm: tính phần hình camera nằm trong ô ảnh và phần nằm dưới cả tấm khung. bare: chỉ lấy ô ảnh, không khung
function sight(W, H, bare) {
  const framed = S.mode !== 'home' && frame.h && !bare, box = frame.h && S.mode !== 'home' ? frame.r[2] / frame.r[3] : W / H, [sw, sh] = S.mode === 'home' ? [W, H] : srcSize(), asp = sw / sh, cut = Math.min(box / asp, asp / box);
  S.contain = (S.mode === 'photo' || S.mode === 'video') && !frame.h && cut < 0.8;      // ảnh lệch khổ thì cho thấy hết, đừng cắt mất người
  let pw = Math.min(1, box / asp), ph = Math.min(1, asp / box); if (S.contain) { crop.x = crop.y = 1; pw = Math.max(1, box / asp); ph = Math.max(1, asp / box); } else { crop.x = pw; crop.y = ph; }
  let hole = framed ? [frame.r[0] / 1080, 1 - (frame.r[1] + frame.r[3]) / frame.h, (frame.r[0] + frame.r[2]) / 1080, 1 - frame.r[1] / frame.h].map(v => clamp(v, 0, 1)) : [0, 0, 1, 1];
  filter.pop = framed ? frame.over ? 0 : frame.pop ?? hole[1] : 0; if (S.mirror) hole = [1 - hole[2], hole[1], 1 - hole[0], hole[3]];
  const w = pw / (hole[2] - hole[0]), h = ph / (hole[3] - hole[1]), x = 0.5 - pw / 2 - hole[0] * w, y = 0.5 - ph / 2 - hole[1] * h; filter.hole = hole; filter.region = [x, y, w, h];
  cam.setViewOffset(asp * 1000, 1000, x * asp * 1000, (1 - y - h) * 1000, w * asp * 1000, h * 1000);
}
const framedBox = (W, H) => S.mode !== 'home' && frame.h ? [W * Math.min(1, frame.r[2] / 1080), H * Math.min(1, frame.r[3] / frame.h)] : [W, H];
function layout() {
  const st = $('stage').getBoundingClientRect(); if (!st.width) return; const c = place(), home = S.mode === 'home', t = TIERS[S.tier], d = Math.min(devicePixelRatio || 1, 3), k = Math.min(d, t.px / Math.max(c.w, c.h));
  const W = Math.round(c.w * k / 2) * 2, H = Math.round(c.h * k / 2) * 2; let [w, h] = home ? [W, H] : srcSize(); if (!w || !h) return;
  // hình camera vẽ đúng bằng số điểm ảnh sẽ hiện ra, không nhỏ hơn (mờ) và không lớn hơn (phí)
  const box = framedBox(W, H), q = Math.min(1, Math.max(box[0] / (w * Math.min(1, box[0] / box[1] * h / w)), 0.3) * 1.1); if (!home) { w = Math.round(w * q / 2) * 2; h = Math.round(h * q / 2) * 2; }
  R.setSize(W, H, false); filter.resize(w, h, W, H, t.aa); sight(W, H); S.fresh = true;      // khung vẽ mới còn trống, phải làm đẹp lại hình, không thì đen
  if (S.mode === 'demo' && bustRT?.width !== w) { bustRT?.enc.dispose(); bustRT?.dispose(); bustRT = new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, samples: 4 }); bustRT.enc = new T.WebGLRenderTarget(w, h, { depthBuffer: false }); }
  if (home) paintHome(W, H);
  drawMat();
}

// ---------- khung ảnh
const info = () => ({ names: $('names').value.trim() || 'Phúc & Vy', date: $('date').value.trim() });
function matTex(W) {                 // hai lớp: nền khung ở dưới nhân vật, dòng chữ ở trên
  const tex = part => { const t = new T.CanvasTexture(paint(frame, W, info(), part)); t.premultiplyAlpha = true; t.generateMipmaps = false; t.minFilter = T.LinearFilter; return t; }, m = tex(frame.over ? 'nen' : ''); m.text = frame.over ? tex('chu') : null; const d = m.dispose; m.dispose = () => { m.text?.dispose(); d.call(m); }; return m;
}
function drawMat() { filter.frameTex?.dispose(); filter.frameTex = S.mode === 'home' || !frame.h || (frame.img && !frame.im) ? null : matTex(filter.W); }
function setFrame(i, quiet) {
  const f = FRAMES[i], b = $('reel').children; if (!f) return; const was = frame; frame = f; for (const [j, e] of [...b].entries()) e.setAttribute('aria-current', j === i);
  $('fname').textContent = f.name; if (was === f && quiet !== true) return; store.set('frame', f.id); if (S.mode === 'home') return;
  layout(); if (f.img && !f.im) loadFrame(f).then(() => frame === f && drawMat()).catch(e => toast(e.message));
  if (!quiet) $('card').animate([{ scale: 0.965 }, { scale: 1 }], { duration: 420, easing: getComputedStyle(document.documentElement).getPropertyValue('--spring') });
}
let thumbT; function thumbs() { FRAMES.forEach((f, i) => { const old = $('reel').children[i].firstElementChild; if (!f.h) return; const k = Math.min(48 / 1080, 54 / f.h) * 2.5, c = paint(f, 1080 * k, info()); c.style.width = c.width / 2.5 + 'px'; c.style.background = '#c98d80'; old.replaceWith(c); }); spread(); }
const retitle = () => { clearTimeout(thumbT); layout(); thumbT = setTimeout(thumbs, 250); };
const STEP = 70; let aim = -1, aimT;
const at = () => clamp(Math.round($('reel').scrollLeft / STEP), 0, FRAMES.length - 1);
function spread() { const r = $('reel'), p = r.scrollLeft / STEP; [...r.children].forEach((b, i) => { const d = Math.min(1, Math.abs(i - p)); b.firstElementChild.style.setProperty('--k', (1 - d * 0.22).toFixed(3)); b.firstElementChild.style.setProperty('--o', (1 - d * 0.35).toFixed(3)); }); }
function go(i, how = 'smooth') { i = clamp(i, 0, FRAMES.length - 1); aim = i; clearTimeout(aimT); aimT = setTimeout(() => aim = -1, 700); setFrame(i, how === 'instant'); $('reel').scrollTo({ left: i * STEP, behavior: how }); }
function buildReel() {
  const r = $('reel');
  FRAMES.forEach((f, i) => { const b = document.createElement('button'); b.dataset.quiet = ''; b.setAttribute('aria-label', 'Khung ' + f.name); const t = document.createElement('i'); t.className = 'no'; b.append(t); b.onclick = () => { if (S.dragged) return; if (i === FRAMES.indexOf(frame)) shoot(); else { play.tick(); go(i); } }; r.append(b); });
  r.addEventListener('scroll', () => { spread(); const i = at(); if (aim >= 0) { if (Math.abs(r.scrollLeft - aim * STEP) < 2) aim = -1; return; } if (FRAMES[i] !== frame && !S.counting) { play.tick(); setFrame(i); } }, { passive: true });
  r.addEventListener('pointerdown', e => { if (e.target.closest('button') === r.children[FRAMES.indexOf(frame)]) $('shot').classList.add('dn'); }, { passive: true });
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => $('shot').classList.remove('dn'), { passive: true });
  let m = null; r.addEventListener('pointerdown', e => { S.dragged = false; if (e.pointerType === 'mouse') m = [e.clientX, r.scrollLeft]; });      // máy tính: kéo bằng chuột, lăn bánh xe
  addEventListener('pointermove', e => { if (!m) return; const d = e.clientX - m[0]; if (Math.abs(d) > 6) { S.dragged = true; r.style.scrollSnapType = 'none'; } if (S.dragged) r.scrollLeft = m[1] - d; });
  addEventListener('pointerup', () => { if (!m) return; m = null; if (S.dragged) { const i = at(); r.style.scrollSnapType = ''; go(i); } });
  r.addEventListener('wheel', e => { if (Math.abs(e.deltaY) < Math.abs(e.deltaX)) return; e.preventDefault(); const n = performance.now(); if (n - (S.wheelT || 0) < 90) return; S.wheelT = n; const i = FRAMES.indexOf(frame) + Math.sign(e.deltaY); if (FRAMES[i]) { play.tick(); go(i); } }, { passive: false });
}

function paintHome(w, h) {           // nền áp phích: rượu vang, mặt trời hồng, bệ kem
  bgTex?.dispose(); const seat = ledge().seat * h;
  bgTex = drawTex(w, h, x => {
    x.fillStyle = '#6b1d32'; x.fillRect(0, 0, w, h); const r = Math.min(w * 0.43, h * 0.34);
    x.fillStyle = '#f2857c'; x.beginPath(); x.arc(w / 2, seat - r * 0.42, r, 0, 7); x.fill();
    x.fillStyle = '#ffd9c7'; let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 46; i++) { const px = rnd() * w, py = rnd() * seat, z = (0.006 + rnd() * 0.012) * Math.max(w, h) * 0.7; if ((py < h * 0.17 && Math.abs(px - w / 2) < h * 0.24) || Math.hypot(px - w / 2, py - seat + r * 0.42) < r * 1.03) continue; x.save(); x.translate(px, py); x.rotate(rnd() * 6); x.fillStyle = ['#ffd9c7', '#f2857c', '#e0a53a'][i % 3]; if (i % 4 === 0) { heartPath(x, z); x.fill(); } else { x.beginPath(); x.ellipse(0, 0, z, z * 0.45, 0, 0, 7); x.fill(); } x.restore(); }
    x.fillStyle = '#fff6ec'; x.fillRect(0, seat, w, h - seat);
  });
}
// Bệ ngồi tính theo chỗ trống trên nút bấm, để chân đung đưa mà không đè nút. Trả về tỉ lệ 0..1 của khung.
function ledge() {
  const st = $('stage').getBoundingClientRect(), top = $('start').getBoundingClientRect().top - st.top, px = Math.min(st.width * 0.74, st.height * 0.42);
  return { size: px / st.height, seat: (top - px * 0.47) / st.height };
}

// ---------- vòng lặp
function tick(now) {
  requestAnimationFrame(tick);
  if (S.busy || now - last < 12) return;      // màn 120 Hz thì vẽ 60 là đủ, máy đỡ nóng
  if (tracker.remote && !tracker.came && LIVE()) {      // vẽ theo nhịp camera: có hình mới mới vẽ. Vẽ lại hình cũ chỉ giành card đồ họa của phần nhận diện
    if (!tracker.busy) feed(now); if (now - last < (S.gap ?? (PHONE || tracker.trip > 26 ? clamp(tracker.trip * 1.3, 40, 100) : 30))) return;
  }
  const dt = clamp((now - last) / 1000, 0.001, 0.1); last = now; time += dt; fps += (1 / dt - fps) * 0.05;
  step(dt, now);
}
const LIVE = () => S.mode === 'live' || S.mode === 'video';
function feed(now) {                 // đưa hình camera mới nhất đi nhận diện, và giữ lại đúng hình đó để hiện
  const vid = srcEl instanceof HTMLVideoElement; if (tracker.busy || tracker.came || !(vid ? srcEl.readyState >= 2 && srcEl.currentTime !== S.lastT && srcEl.videoWidth === srcW : S.photoRuns > 0)) return;
  S.lastT = srcEl.currentTime; if (!vid) S.photoRuns--; S.nextTex ||= makeTex(srcEl); S.nextTex.needsUpdate = true; R.initTexture(S.nextTex); tracker.send(srcEl, now, S.counting);
}
// Máy chậm thì hạ dần. Hạ mà không nhanh hơn là nghẽn ở chỗ khác (thiếu sáng, CPU bận), trả lại độ nét chứ đừng bắt hình mờ oan
function setTier(n) { S.tier = n; layout(); S.calm = 1.5; S.over = S.easy = 0; }
function govern(dt) {
  if (S.mode === 'home' || S.counting || S.auto === false || !S.ready) return; if ((S.calm = (S.calm ?? 3) - dt) > 0) return;
  const live = tracker.remote && LIVE(), cost = live ? tracker.trip : 1000 / fps; if (live && !faces.length) return;
  if (S.was) { const helped = cost < S.was * 0.94; S.was = 0; if (!helped) { S.stuck = 30; return setTier(S.tier - 1); } }
  S.stuck = Math.max(0, (S.stuck || 0) - dt); S.over = cost > (live ? 45 : 40) ? S.over + dt : 0; S.easy = cost < 24 ? S.easy + dt : 0;
  if (S.over > 1.2 && S.tier < TIERS.length - 1 && !S.stuck) { S.was = cost; setTier(S.tier + 1); }
  else if (S.easy > 8 && S.tier > S.base && (S.ups = (S.ups || 0) + 1) < 3) setTier(S.tier - 1);
}
const tuneOf = f => { const t = f.tune || S.tune, k = (t.amt ?? 100) / 100; if (f.tkey === t && f.tver === S.ver) return f.eff; f.tkey = t; f.tver = S.ver; const e = f.eff = { ...t }; if (k !== 1) for (const n in e) if (!/C$|^(look|wb|amt)$/.test(n)) e[n] *= k; e.shape = shapeOf(e); return e; };
const meshes = () => [0, 1].forEach(i => fm.update(i, S.mode === 'home' ? null : faces[i], cam.aspect, faces[i]?.lm && filter.half ? tuneOf(faces[i]).shape : null));
function step(dt, now) {
  if (S.mode === 'live' || S.mode === 'photo' || S.mode === 'video') {
    const vid = srcEl instanceof HTMLVideoElement;
    if (vid && srcEl.videoWidth && (srcEl.videoWidth !== srcW || srcEl.videoHeight !== srcH)) { srcW = srcEl.videoWidth; srcH = srcEl.videoHeight; tracker.reset(); layout(); }
    const fresh = vid ? srcEl.readyState >= 2 && srcEl.currentTime !== S.lastT : S.photoRuns > 0;
    tracker.every = S.crowd ? 3 : 5; let got = false;
    if (tracker.remote) {            // nhận diện ở luồng riêng: hình chỉ hiện ra khi đã có số đo của chính nó, nên nhân vật không lệch mặt
      if (tracker.came) { got = true; faces = tracker.take(srcW / srcH); [srcTex, S.nextTex] = [S.nextTex, srcTex]; }
      feed(now);
    } else if (fresh && tracker.face) {
      S.lastT = srcEl.currentTime; if (!vid) S.photoRuns--; srcTex.needsUpdate = got = true;
      try { faces = tracker.detect(srcEl, now, srcW / srcH); } catch (e) { console.warn(e); if (tracker.backend === 'GPU') switchCpu(); }
    }
    if (tracker.lost) { tracker.lost = false; S.busy = true; tracker.ready().then(() => tracker.loadPose()).catch(e => say('Phần nhận diện bị dừng: ' + e.message)).finally(() => S.busy = false); }
    if (got) { S.fresh = true; if (now - measured > 420 || !vid) { measured = now; const w = faces.filter(f => f.lm); filter.measure(srcEl, srcW, srcH, w, vid && w.length ? srcTex : null); } }
    $('hint').hidden = !!faces.length || S.counting || !S.ready;
  } else if (S.mode === 'demo') { faces = [bust.update(dt, cam.aspect)]; filter.scene_ = [0.55, 0.55, 0.52]; }
  if (S.mode === 'demo' || S.fresh || S.meshVer !== S.ver) { S.meshVer = S.ver; meshes(); }
  direct(dt); if (S.crowd && faces.length) swarm.step(dt, faces, mains, family());
  const hidden = S.mode !== 'home' && !faces.length;
  for (let i = actors.length - 1; i >= 0; i--) {
    const a = actors[i];
    if (hidden) { a.root.visible = false; continue; } else if (!a.jumping && !a.gone && a.anchor) a.root.visible = true;
    const f = a.f || faces[0]; a.update(dt, f ? f.p : V(0, 0, 0));
    if (a.dead) { scene.remove(a.root); actors.splice(i, 1); }
  }
  stepFx(dt);
  if (filter.w && !S.nodraw) render();
  // máy yếu thì tự hạ độ phân giải rồi tới số chibi
  govern(dt);
  if (!$('lab').hidden && (S.labT = (S.labT || 0) + dt) > 0.25) { S.labT = 0; stats(); }
}
async function switchCpu() { S.busy = true; toast('Đổi sang chạy CPU'); await tracker.load(true); S.busy = false; }

// ---------- nguồn hình
async function ensureTracker() {
  if (tracker.face) return;
  const total = 11453626 + 3758596; let got = 0; $('load').hidden = false; $('loadmsg').textContent = 'Đang tải phần nhận diện mặt';
  try {
    await tracker.ready(n => { got += n; $('bar').style.width = Math.min(97, got / total * 100) + '%'; $('loadnum').textContent = `${(got / 1e6).toFixed(1)} / ${(total / 1e6).toFixed(1)} MB`; });
  } finally { $('load').hidden = true; }
}
// Còn ở màn chào thì tải ngầm sẵn, bấm Bật camera là vào thẳng. Máy bật tiết kiệm dữ liệu thì thôi
async function early() {
  if (navigator.connection?.saveData) return; const idle = () => new Promise(r => (window.requestIdleCallback || setTimeout)(r, { timeout: 1200 }));
  try { await idle(); await tracker.ready(); await idle(); await tracker.loadPose(); await idle(); await tracker.loadSolo(); } catch (e) { console.warn(e); }
}
function stopStream() { stream?.getTracks().forEach(t => t.stop()); stream = null; if (srcEl instanceof HTMLVideoElement) { srcEl.pause(); srcEl.srcObject = null; } }
// VideoTexture hay tự nạp hình mới, phải chặn: ở đây chỉ nạp đúng khung hình đem đi nhận diện
const makeTex = el => { const vid = el instanceof HTMLVideoElement, t = vid ? new T.VideoTexture(el) : new T.Texture(el); if (vid) { el.cancelVideoFrameCallback?.(t._requestVideoFrameCallbackId); t.update = () => { }; } t.generateMipmaps = false; t.minFilter = T.LinearFilter; return t; };
function begin(mode, el, w, h, mirror) {
  srcEl = el; srcW = w; srcH = h; srcTex?.dispose(); S.nextTex?.dispose(); S.nextTex = null; srcTex = makeTex(el); srcTex.needsUpdate = true;
  tracker.reset(); faces = []; S.calm = 3; S.was = S.over = S.easy = S.stuck = 0; tracker.trip = 0; S.fresh = true; S.lastT = -1; S.photoRuns = 12; filter.stats.forEach(s => s.ready = false); enter(mode, mirror);
}
function enter(mode, mirror) {
  S.mode = mode; $('load').hidden = true; S.castKey = ''; S.ready = true; S.finale = false; document.body.dataset.mode = mode; S.mirror = mirror; tray.close();
  actors.filter(a => a.crowd).forEach(a => scene.remove(a.root)); actors = [...mains]; while (marks.length) dropMark(0);
  setCrowd(false); $('home').hidden = mode !== 'home'; $('hud').hidden = mode === 'home'; $('lab').hidden = true;
  if ((mode === 'photo' || mode === 'video') && srcW > srcH * 1.2 && frame.h > 1080) frame = FRAMES.find(f => f.id === 'phim');      // ảnh ngang thì mở sẵn khung ngang, khỏi cắt mất người
  layout(); if (mode !== 'home') { go(FRAMES.indexOf(frame), 'instant'); spread(); movePill(); }
  if (mode === 'home') { faces = []; mains.forEach((a, i) => { a.beatFn = null; a.f = null; }); homePlaces(); }
  else mains.forEach(a => { a.where = null; a.root.visible = false; a.prev = null; });
  if (mode === 'live' || mode === 'video' || mode === 'photo') tracker.loadPose().catch(e => { console.warn(e); toast('Không tải được phần tìm vai, đang đoán vai theo mặt'); }).then(() => { S.photoRuns = Math.max(S.photoRuns, 8); });
}
function homePlaces() {
const L = ledge(), z = -60, h = TAN * 60, y = h * (1 - L.seat * 2), sz = L.size * h * 2;
  mains.forEach((a, i) => { a.size = sz; a.goTo(anchors.ledge((i ? 1 : -1) * sz * 0.32, y, z, (i ? -1 : 1) * 0.22), 'sit', { size: sz, side: i ? 1 : -1, jump: !a.scale || a.scale < 1 }); a.scale = Math.max(a.scale, a.jumping ? 0.001 : sz); });
}
const openCam = facing => navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: facing, width: { ideal: 1920 }, height: { ideal: 1080 }, frameRate: { ideal: 30 }, advanced: [{ focusMode: 'continuous' }] } });
async function playCam(st) { stopStream(); stream = st; const v = document.createElement('video'); v.playsInline = true; v.muted = true; v.autoplay = true; v.srcObject = st; await v.play(); return v; }
async function flipCam() {           // camera sau: để người khác chụp giùm, không soi gương
  if (S.mode !== 'live' || S.flipping || S.counting) return; S.flipping = true; const to = S.facing === 'user' ? 'environment' : 'user';
  try { stream?.getTracks().forEach(t => t.stop()); const v = await playCam(await openCam({ ideal: to })), real = stream.getVideoTracks()[0].getSettings().facingMode; S.facing = to; begin('live', v, v.videoWidth, v.videoHeight, (real || to) === 'user'); }
  catch (e) { console.warn(e); toast('Không mở được camera kia'); try { const v = await playCam(await openCam(S.facing)); begin('live', v, v.videoWidth, v.videoHeight, S.facing === 'user'); } catch { enter('home', false); } }
  S.flipping = false;
}
async function startCamera() {
  if (!navigator.mediaDevices?.getUserMedia) return say('Trình duyệt này không cho dùng camera. Mở trang bằng Safari hoặc Chrome, hoặc chọn ảnh/video selfie.');
  $('load').hidden = false; $('loadmsg').textContent = 'Đang xin quyền camera'; $('bar').style.width = '3%'; $('loadnum').textContent = '';
  try {
    tracker.ready().catch(() => { }); const v = await playCam(await openCam('user')); await ensureTracker(); S.facing = 'user';
    begin('live', v, v.videoWidth, v.videoHeight, true);
  } catch (e) {
    $('load').hidden = true; console.warn(e);
    say(e.name === 'NotAllowedError' ? 'Chưa có quyền camera. Vừa bấm cho phép thì trang tự tải lại, bấm Bật camera thêm lần nữa. App Claude trên điện thoại không cấp camera: mở link này bằng Safari/Chrome, hoặc chọn ảnh/video selfie bên dưới.' : e.name === 'NotFoundError' ? 'Máy này không có camera. Chọn ảnh hoặc video selfie nhé.' : 'Không bật được: ' + (e.message || e.name));
  }
}
async function openFile(file) {
  if (!file) return; const url = URL.createObjectURL(file);
  try {
    if (file.type.startsWith('video')) {
      const v = document.createElement('video'); v.playsInline = true; v.muted = true; v.loop = true; v.src = url;
      await new Promise((ok, no) => { v.onloadeddata = ok; v.onerror = () => no(new Error('Trình duyệt không đọc được video này')); v.load(); });
      await ensureTracker(); stopStream(); await v.play(); begin('video', v, v.videoWidth, v.videoHeight, false);
    } else {
      const img = new Image(); img.src = url; await img.decode(); await ensureTracker(); stopStream();
      const k = Math.min(1, 2400 / Math.max(img.naturalWidth, img.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      begin('photo', c, c.width, c.height, false);
    }
  } catch (e) { $('load').hidden = true; say('Không mở được file: ' + (e.message || e)); }
}
function startDemo() { stopStream(); faces = []; enter('demo', true); }

// ---------- chụp
const wait = ms => new Promise(r => setTimeout(r, ms));
const now2 = f => { const c = $('count'); c.textContent = f; c.hidden = false; c.style.animation = 'none'; void c.offsetWidth; c.style.animation = ''; };
async function count(sec, kiss) {      // đếm ngược; chạm màn hình là dừng. Trả về false khi bị dừng
  const sh = $('shot'); sh.style.setProperty('--t', sec * 0.8 + 's'); sh.classList.remove('go'); void sh.getBoundingClientRect(); sh.classList.add('go');
  for (let n = sec; n > 0; n--) { now2(n); play.count(n); if (n === 1 && kiss) S.finale = true; for (let i = 0; i < 16; i++) { await wait(50); if (S.stop) return false; } }
  $('count').hidden = true; const t0 = performance.now(), busy = a => a.jumping || (kiss && ((S.pose !== 'doi' && a.pose !== 'kiss') || a.beat < 0.9));
  while (performance.now() - t0 < 6000 && mains.some(busy)) { await wait(50); if (S.stop) return false; }      // chờ hai đứa đáp xuống và chạm môi
  return true;
}
function snap(bare) {
  for (const a of actors) if (a.pose === 'kiss' || a.pose === 'hug') puff(a.pos.clone().add(V((a.kissSide || a.side) * 3, 3, 0)), a.crowd ? 1 : 2, 3, 2);
  play.shutter(); $('flash').className = ''; void $('flash').offsetWidth; $('flash').className = 'go'; return snapshot(bare);
}
const SHOTS = ['vai', 'ma', 'doi', 'ma'];       // dải 4 ảnh: ngồi vai, hun má, hun nhau, rồi cả họ ùa vào
async function shoot() {
  if (S.counting) return; if (!faces.length) { play.off(); return toast('Chưa thấy mặt ai'); }
  const was = [S.pose, S.crowd], f = frame; S.counting = true; S.stop = false; document.body.classList.add('busy');
  try {
    let out = null;
    if (f.strip) {
      const got = [], dots = $('dots'); dots.replaceChildren(...SHOTS.map(() => document.createElement('i'))); dots.hidden = false;
      for (const [i, p] of SHOTS.entries()) { S.pose = p; if (i === 3 && !S.crowd) { S.crowd = true; crowd(true); } S.finale = false; if (!await count(3, i > 0)) break; got.push(snap(true)); dots.children[i].className = 'v'; await wait(420); }
      if (got.length === 4) out = strip(got, info());
    } else if (await count(3, true)) out = snap();
    if (out) await show(out); else { play.off(); toast('Đã dừng'); }
  } catch (e) { console.error(e); toast('Chụp lỗi: ' + e.message); }
  if (f.strip) { S.pose = was[0]; if (S.crowd !== was[1]) { S.crowd = was[1]; crowd(was[1]); } }
  $('count').hidden = $('dots').hidden = true; $('shot').classList.remove('go'); document.body.classList.remove('busy'); S.finale = false; S.counting = false;
}
function snapshot(bare) {            // dừng đúng khung hình đó, đo lại mặt cho khít rồi vẽ ở độ nét gốc
  const keep = [filter.w, filter.h, filter.W, filter.H, filter.samples], [sw, sh] = srcSize(), live = S.mode === 'live' || S.mode === 'video', tex0 = srcTex, el0 = srcEl, split = filter.split, mat0 = filter.frameTex, full = frame.h && !bare;
  try {
    if (live && !tracker.remote) { const c = document.createElement('canvas'); c.width = sw; c.height = sh; c.getContext('2d').drawImage(srcEl, 0, 0, sw, sh); srcEl = c; srcTex = new T.CanvasTexture(c); srcTex.generateMipmaps = false; srcTex.minFilter = T.LinearFilter; }
    if (S.mode !== 'demo' && tracker.remote) faces = tracker.still(sw / sh); else if (S.mode !== 'demo') { for (let i = 0, n = performance.now(); i < 3; i++) { const g = tracker.detect(srcEl, n + i * 34, sw / sh, i > 1 ? 'cuoi' : true); if (g.length) faces = g; } filter.measure(srcEl, sw, sh, faces); S.lastT = -1; }
    let asp = sw / sh; if (frame.h) asp = full ? 1080 / frame.h : frame.r[2] / frame.r[3]; else if (!(S.contain)) asp = S.card.w / S.card.h;
    const inside = frame.h ? Math.min(sw, sh * frame.r[2] / frame.r[3]) / (full ? frame.r[2] / 1080 : 1) : Math.min(sw, sh * asp); let W = clamp(inside * 1.5, 1080, 2160); W *= Math.min(1, Math.sqrt(4.4e6 / (W * W / asp))); W = Math.round(W / 2) * 2; const H = Math.round(W / asp / 2) * 2;
    R.setSize(W, H, false); filter.resize(sw, sh, W, H, 4); sight(W, H, bare); filter.frameTex = full && !(frame.img && !frame.im) ? matTex(W) : null; filter.split = -1; S.fresh = true; S.snap = true;
    meshes(); for (const a of actors) if (a.root.visible) a.update(0.001, (a.f || faces[0])?.p || V()); render();
    const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').drawImage(R.domElement, 0, 0); return c;
  } finally {
    S.snap = false; if (filter.frameTex !== mat0) filter.frameTex?.dispose(); filter.frameTex = mat0; filter.split = split; if (srcTex !== tex0) { srcTex.dispose(); srcTex = tex0; srcEl = el0; srcTex.needsUpdate = true; } S.fresh = true;
    R.setSize(keep[2], keep[3], false); filter.resize(...keep); sight(keep[2], keep[3]);
  }
}
let result = null;
async function show(c) {
  result = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.93)); URL.revokeObjectURL($('out').src); $('out').src = URL.createObjectURL(result); await $('out').decode().catch(() => { });
  const p = $('print'); p.style.translate = p.style.rotate = ''; $('savemsg').textContent = ''; $('sheet').hidden = false; p.className = 'in'; S.kept = false;
}
async function save() {
  const name = 'phuc-vy-' + new Date().toTimeString().slice(0, 8).replace(/:/g, '') + '.jpg', msg = t => { $('savemsg').textContent = t; if (t.startsWith('Đã')) play.save(); };
  const dl = await Promise.race([window.claude?.use ? window.claude.use('downloads') : null, wait(2500).then(() => null)]);
  if (dl) { try { await dl.save({ filename: name, data: result }); msg('Đã lưu.'); } catch (e) { msg(e.code === 'declined' ? 'Chưa lưu.' : 'Chỗ này không lưu trực tiếp được. Nhấn giữ vào ảnh để lưu.'); } return; }
  const file = new File([result], name, { type: 'image/jpeg' });
  try { if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file] }); msg('Đã gửi.'); return; } } catch (e) { if (e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(result); a.download = name; a.click(); play.save(); msg('Nếu không thấy file tải về, nhấn giữ vào ảnh để lưu.');
}

// ---------- giao diện
let toastT; function toast(t) { $('toast').textContent = t; $('toast').hidden = false; $('toast').className = 'swap'; clearTimeout(toastT); toastT = setTimeout(() => $('toast').hidden = true, 1700); }
function say(t) { $('note').textContent = t; $('note').hidden = false; }
function press(group, val) { document.querySelectorAll(`[data-${group}]`).forEach(b => b.setAttribute('aria-pressed', b.dataset[group] === val)); }
function setCrowd(on) { S.crowd = on; $('crowd').setAttribute('aria-pressed', on); $('crowd').setAttribute('aria-label', on ? 'Giải tán cả họ' : 'Gọi cả họ'); }
S.tune = parse(store.get('tune', '')); S.ver = 0;
const tray = new Tray({ S, filter, store, toast, faces: () => faces, setLook });
const DOT = { dao: '#f2b8a8', han: '#b9d6dc', tiec: '#d98a3d', goc: '#ffffff' };
function setLook(k) { filter.look = k; const s = $('look').querySelector('span'), n = s.cloneNode(); n.textContent = LOOKS[k].name; n.className = 'swap'; s.replaceWith(n); $('look').style.setProperty('--dot', DOT[k]); $('look').setAttribute('aria-label', 'Màu ảnh: ' + LOOKS[k].name); store.set('look', k); tray.draw(); }
const POSE = ['vai', 'ma', 'doi'], movePill = () => $('pill').style.translate = POSE.indexOf(S.pose) * 100 + '%';
function setPose(p) { if (S.pose === p) return; S.pose = p; press('pose', p); movePill(); play.tick(); }
// Chạm vào hình: trúng chibi thì nó giật mình, trúng chỗ khác vẫn có vòng sáng
function poke(e) {
  const b = S.card; let best = null, near = 1;
  for (const a of actors) { if (!a.root.visible || a.gone) continue; const p = a.pos.clone(); p.y += a.scale * 0.42; const z = p.z; p.project(cam); const k = b.h / filter.region[3] / (2 * TAN * -z), px = b.x + ((S.mirror ? -p.x : p.x) * 0.5 + 0.5) * b.w, py = b.y + (0.5 - p.y * 0.5) * b.h, d = Math.hypot((e.clientX - px) / (a.scale * k * 0.36), (e.clientY - py) / (a.scale * k * 0.52)); if (d < near) { near = d; best = a; } }
  const who = !best && faceAt(e); ring(e.clientX, e.clientY, !!best); if (who && tray.open && faces.length > 1) { play.on(); return tray.pick(who); } if (!best) return play.tick();
  play.squeak(); best.sqV = -9; best.lagV.x += (Math.random() < 0.5 ? -1 : 1) * 260; puff(best.pos.clone().add(V(0, best.scale * 0.8, 2)), 3, best.scale * 0.3, best.scale * 0.12);
}
function faceAt(e) { const b = S.card, r = filter.region; let u = (e.clientX - b.x) / b.w; if (S.mirror) u = 1 - u; const x = (r[0] + u * r[2]) * cam.aspect, y = r[1] + (1 - (e.clientY - b.y) / b.h) * r[3]; return faces.find(f => { const [a, c] = camUv(f.p), k = 11 / (-f.p.z * TAN * 2); return Math.hypot(a * cam.aspect - x, c - y) < k; }); }
function stats() {
  const f = faces[0], p = [['Khung hình/giây', fps.toFixed(0)], ['Nhận diện mặt', S.mode === 'demo' ? 'người mẫu' : `${tracker.ms.toFixed(0)} ms (${tracker.backend})`], ['Tìm vai', S.mode === 'demo' ? 'người mẫu' : tracker.pose ? `${tracker.poseMs.toFixed(0)} ms` : 'đang tải'],
    ['Góc quay mặt', f ? `${(f.yaw || 0).toFixed(0)}°` : 'không có mặt'], ['Đã nhận má trái / phải', f ? `${f.hits[1]} / ${f.hits[-1]}` : '0 / 0'], ['Độ gồ ghề da', faces.filter(q => q.lm).map((q, i) => `${(filter.stats[i].raw * 1000).toFixed(1)} → mịn ${(filter.stats[i].rough * 100).toFixed(0)}%`).join(' · ') || 'chưa đo'],
    ['Một vòng nhận diện', `${tracker.trip.toFixed(0)} ms, ${tracker.way > 0 ? 'đưa thẳng' : tracker.way < 0 ? 'không đưa thẳng được' : 'thu nhỏ trước'}${tracker.remote ? '' : ', chung luồng'}`], ['Khung vẽ', `${filter.W}×${filter.H}, mức ${S.tier}`], ['Hình camera', `${srcW}×${srcH}, mặt ${filter.w}×${filter.h}`], ['Chibi', actors.filter(a => a.root.visible).length]];
  $('stats').replaceChildren(...p.flatMap(([a, b]) => { const t = document.createElement('dt'), d = document.createElement('dd'); t.textContent = a; d.textContent = b; return [t, d]; }));
}
function bind() {
  $('cam').onclick = startCamera; $('demo').onclick = startDemo; $('file').onchange = e => { openFile(e.target.files[0]); e.target.value = ''; }; $('file2').onchange = $('file').onchange;
  $('back').onclick = () => { S.stop = true; stopStream(); $('note').hidden = true; enter('home', false); };
  $('save').onclick = save; $('again').onclick = () => $('sheet').hidden = true;
  let d1 = null; const pr = $('print');      // vuốt xuống là chụp lại, vuốt lên là lưu
  pr.onpointerdown = e => { d1 = [e.clientX, e.clientY, 0]; pr.className = ''; pr.setPointerCapture(e.pointerId); play.down(); };
  pr.onpointermove = e => { if (!d1) return; const x = e.clientX - d1[0], y = d1[2] = e.clientY - d1[1]; pr.style.translate = `${x * 0.6}px ${y}px`; pr.style.rotate = x * 0.03 + 'deg'; };
  pr.onpointerup = pr.onpointercancel = e => { if (!d1) return; const y = d1[2]; d1 = null; if (e.type === 'pointerup' && y > 120) { play.off(); $('sheet').hidden = true; return; } pr.className = 'back'; pr.style.translate = pr.style.rotate = ''; if (e.type === 'pointerup' && y < -90) save(); };
  $('crowd').onclick = () => { if (!faces.length) return toast('Chưa thấy mặt ai'); setCrowd(!S.crowd); crowd(S.crowd); S.crowd ? play.on() : play.off(); toast(S.crowd ? 'Cả họ tới đây' : 'Giải tán'); };
  document.querySelectorAll('[data-pose]').forEach(b => b.onclick = () => setPose(b.dataset.pose));
  const seg = $('seg'), pick = e => { const r = seg.getBoundingClientRect(); setPose(POSE[clamp(Math.floor((e.clientX - r.left) / r.width * 3), 0, 2)]); }; let sd = false;      // chạm xuống là đổi, rê ngón qua lại cũng đổi
  seg.addEventListener('pointerdown', e => { sd = true; pick(e); }); seg.addEventListener('pointermove', e => sd && pick(e)); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => sd = false);
  $('look').onclick = () => { const k = Object.keys(DOT); setLook(k[(k.indexOf(filter.look) + 1) % k.length]); };
  tray.bind(); $('flip').onclick = flipCam;
  let holdT; const rel = () => { clearTimeout(holdT); if (filter.split > 0) filter.split = -1; }; for (const n of ['pointerup', 'pointercancel']) addEventListener(n, rel); canvas.oncontextmenu = e => e.preventDefault();      // giữ tay trên hình: xem mặt gốc
  $('gear').onclick = () => { $('lab').hidden = !$('lab').hidden; stats(); };
  $('closelab').onclick = () => $('lab').hidden = true;
  const sl = (id, k, unit, fn) => { const e = $(id), o = $(id + 'v'); e.value = S[k]; const up = () => { S[k] = +e.value; o.textContent = e.value.replace('.', ',') + unit; fn?.(); }; e.oninput = up; o.textContent = String(S[k]).replace('.', ',') + unit; };
  sl('enter', 'enter', '°', () => S.exit = S.enter * 0.6); sl('hold', 'hold', ' giây'); sl('size', 'size', ' cm', () => S.castKey = ''); sl('max', 'max', ' người', () => S.crowd && crowd(true));
  $('fur').onchange = e => S.fur = e.target.checked; $('adapt').onchange = e => filter.adaptive = e.target.checked; $('usepose').onchange = e => S.pose3d = e.target.checked; $('auto').onchange = e => { S.auto = e.target.checked; S.was = 0; if (!S.auto) setTier(S.base); };
  $('sound').checked = store.get('sound', '1') === '1'; sound.on = $('sound').checked; $('sound').onchange = e => { sound.on = e.target.checked; store.set('sound', sound.on ? '1' : '0'); play.on(); };
  $('cpu').onchange = async e => { if (!tracker.face) return; S.busy = true; await tracker.load(e.target.checked); if (tracker.pose) { tracker.pose = false; await tracker.loadPose(); } S.busy = false; };
  for (const k of ['names', 'date']) { $(k).value = store.get(k, $(k).value); $(k).oninput = () => { store.set(k, $(k).value); retitle(); }; }
  let d0 = null; const st = $('stage'); st.onpointerdown = e => {
    if (e.target.closest('button,label,input,#reel,#load,#tray')) return; if (S.counting) { S.stop = true; return; } if (!$('lab').hidden) { $('lab').hidden = true; return; }
    d0 = [e.clientX, bust?.yaw || 0, performance.now()]; st.setPointerCapture(e.pointerId); poke(e); if (S.mode !== 'home' && S.mode !== 'demo') { clearTimeout(holdT); holdT = setTimeout(() => { filter.split = 2; d0 = null; toast('Bản gốc, thả tay để xem bản đẹp'); }, 320); }
  };
  st.onpointermove = e => { if (d0 && Math.abs(e.clientX - d0[0]) > 12) clearTimeout(holdT); if (d0 && S.mode === 'demo') { bust.drag = clamp(d0[1] - (e.clientX - d0[0]) * 0.28, -48, 48); bust.idle = 0; } };
  st.onpointerup = e => { if (!d0) return; const dx = e.clientX - d0[0], fast = performance.now() - d0[2] < 450; d0 = null; if (S.mode !== 'home' && S.mode !== 'demo' && fast && Math.abs(dx) > 50) { const i = FRAMES.indexOf(frame) - Math.sign(dx); if (FRAMES[i]) { play.tick(); go(i); } } }; st.onpointercancel = () => d0 = null;
  addEventListener('keydown', e => { if (S.mode === 'home' || !$('sheet').hidden || !$('lab').hidden || e.target.closest?.('input')) return; const i = FRAMES.indexOf(frame); if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { play.tick(); go(i + (e.key === 'ArrowRight' ? 1 : -1)); } else if (e.key === ' ' && e.target === document.body) { e.preventDefault(); shoot(); } else if (e.key === 'Escape') S.stop = true; });
  new ResizeObserver(() => { layout(); if (S.mode === 'home' && mains.length) homePlaces(); }).observe($('stage'));
  document.addEventListener('visibilitychange', () => { if (!document.hidden && srcEl instanceof HTMLVideoElement) srcEl.play().catch(() => { }); last = performance.now(); });
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); say('Trình duyệt vừa ngắt phần đồ họa. Tải lại trang để chạy tiếp.'); });
}

(async () => {
  frame = FRAMES.find(f => f.id === store.get('frame', 'len')) || FRAMES[0]; buildReel(); install(); bind(); setLook(LOOKS[store.get('look', 'dao')] ? store.get('look', 'dao') : 'dao'); press('pose', 'vai');
  Promise.all([...FONTS.map(f => document.fonts.load(f, info().names + 'Số đặc biệt Ngày chung đôi Tháng 0123456789')), ...FRAMES.map(f => loadFrame(f).catch(e => console.warn(e.message)))]).catch(() => { }).then(() => { drawMat(); thumbs(); });
  encMat = new T.ShaderMaterial({ vertexShader: filter.mCopy.vertexShader, fragmentShader: 'varying vec2 vUv; uniform sampler2D uTex; void main(){ gl_FragColor = sRGBTransferOETF(vec4(clamp(texture2D(uTex, vUv).rgb, 0.0, 1.0), 1.0)); }', uniforms: { uTex: { value: null } }, depthTest: false, depthWrite: false });
  [lib, mesh] = await Promise.all([loadCouple(), fetch('assets/face-mesh.json').then(r => r.json())]);
  fm = new FaceMesh(mesh); buildOccluders(); bust = new Bust(mesh);
  mains = ['groom', 'bride'].map((k, i) => { const a = new Actor(lib, k, false); a.i = i; a.seed = i * 1.9; scene.add(a.root); return a; }); actors = [...mains];
  layout(); homePlaces(); $('boot').hidden = true; requestAnimationFrame(tick); setTimeout(early, 700);
  Object.assign(window, { __pv: { S, filter, tracker, get faces() { return faces; }, get actors() { return actors; }, step, render, begin, enter, crowd, setCrowd, openFile, startDemo, snapshot, show, shoot, go, FRAMES, paint, info, fm, tray, sight, meshes, crop, marks, get frame() { return frame; }, setLook, cam, R, layout, ensureTracker, bust, swarm, scene, TIERS } });
})().catch(e => { console.error(e); $('boot').textContent = 'Không khởi động được: ' + e.message; });
