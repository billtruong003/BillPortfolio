// Cả họ: mỗi con nhỏ có một danh sách chỗ đứng, chọn chỗ nào thật sự trống trên màn hình.
// Ai được ưu tiên: mặt người, rồi hai nhân vật chính, rồi tới những con đã có chỗ. Đè nhau quá mức thì nhảy sang chỗ khác hoặc rút lui.
// Con đứng sau (back) nằm xa hơn người, app vẽ người đè lên nó bằng mặt nạ tách người.
import * as T from 'three';
import { FOV } from './track.js';
import { clamp } from './actors.js';

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), TAN = Math.tan(FOV * Math.PI / 360);
export const BACK = 14;             // con đứng sau lùi bao nhiêu cm so với mặt
// Chỗ chiếm trên màn hình theo tư thế, tính bằng phần chiều cao, gốc ở điểm chạm: lệch ngang ra ngoài, nửa bề ngang, dưới, trên
const BOX = { sit: [0, 0.25, -0.30, 0.67], hug: [0.12, 0.20, -0.48, 0.48], kiss: [0.20, 0.24, -0.74, 0.28], couple: [0, 0.38, -0.74, 0.28], cheer: [0, 0.24, 0.40, 1.04] };

// hộp trên màn hình, đơn vị tan góc nhìn nên so được giữa vật gần và vật xa
export function boxOf(pos, size, pose, side, tilt = 0) {
  const [ox, w, b, t] = BOX[pose] || BOX.sit, k = -1 / pos.z, m = (b + t) / 2 * size, h = (t - b) / 2 * size, s = Math.sin(tilt), c = Math.cos(tilt), hw = (Math.abs(c) * w * size + Math.abs(s) * h), hh = (Math.abs(c) * h + Math.abs(s) * w * size);
  const x = (pos.x + side * ox * size + s * m) * k, y = (pos.y + c * m) * k; return { l: x - hw * k, r: x + hw * k, b: y - hh * k, t: y + hh * k };
}
const area = q => Math.max(0, q.r - q.l) * Math.max(0, q.t - q.b);
const over = (a, b) => area({ l: Math.max(a.l, b.l), r: Math.min(a.r, b.r), b: Math.max(a.b, b.b), t: Math.min(a.t, b.t) }) / Math.max(1e-6, Math.min(area(a), area(b)));
const around = (f, x0, x1, y0, y1) => { const k = -1 / f.p.z, s = f.s || 1; return { l: (f.p.x + x0 * s) * k, r: (f.p.x + x1 * s) * k, b: (f.p.y + y0 * s) * k, t: (f.p.y + y1 * s) * k }; };

export class Swarm {
  constructor(ctx) { this.c = ctx; this.t = 0; }

  // điểm trên màn hình (tan) có phải người không; -1 là chưa có mặt nạ
  person(X, Y) { const m = this.c.tracker.mask, s = this.c.shift(); return m ? this.c.tracker.person(0.5 + X / (TAN * this.c.cam.aspect) / 2 + s[0], 0.5 - Y / TAN / 2 + s[1]) : -1; }

  // dò mép tóc phía trên đầu, và mép trên của vai tại từng cột, theo mặt nạ. Làm mượt để không giật theo từng lần đo
  feel(f) {
    const m = this.c.tracker.mask, w = f.sw ||= { top: {}, col: {}, ver: -1 }; if (!m || w.ver === m.ver) return w; w.ver = m.ver;
    const mix = (o, k, v) => { o[k] = v == null ? null : o[k] == null ? v : Math.abs(v - o[k]) > 5 ? v : o[k] + (v - o[k]) * 0.18; };
    for (const x of [-5.4, 0, 5.4]) { let t = 5; for (; t < 20; t += 0.6) { const p = V(x, t, -1).applyQuaternion(f.q).add(f.p); if (this.person(-p.x / p.z, -p.y / p.z) < 0.5) break; } mix(w.top, x, clamp(t - 0.5, 8.5, 18)); }
    for (const x of COLS) { let y = 18; for (; y > -26; y -= 0.8) if (this.person(-(f.p.x + x) / f.p.z, -(f.p.y + y) / f.p.z) >= 0.5) break; mix(w.col, x, y > -26 ? y : null); }
    return w;
  }

  spots(faces) {
    const { cheek, face, view, S } = this.c, k = S.size / 21, out = [], zb = Math.min(...faces.map(f => f.p.z)) - BACK, has = !!this.c.tracker.mask;
    const add = (f, id, pose, size, side, back, tilt, at) => out.push({ key: faces.indexOf(f) + id, f, pose, size: size * k, side, back, tilt, at });
    const each = fn => faces.forEach(f => { this.feel(f); fn(f); });
    const head = (f, x, size) => add(f, 'dau' + x, 'sit', size, x < 0 ? -1 : 1, false, 0, o => { const y = f.sw?.top[x] ?? 12.4 - Math.abs(x) * 0.12; o.pos.set(x, y, 1.2).applyQuaternion(f.q).add(f.p); face(o.quat, V(x * -0.03, 0.04, 1), V(0, 1, 0).applyQuaternion(f.q)); });
    const hug = (f, s, size = 9.6) => add(f, 'om' + s + (size < 9 ? 'n' : ''), 'hug', size, s, false, 0, cheek(f, s, -3.6, 0.35));
    const behind = (f, x, size) => has && add(f, 'sau' + x, 'cheer', size, Math.sign(x), true, 0, o => { const y = f.sw?.col[x] ?? -16, r = zb / f.p.z; o.pos.set((f.p.x + x) * r, (f.p.y + y) * r - size * k * 0.46, zb); face(o.quat, V(-Math.sign(x) * 0.18, 0, 1), V(0, 1, 0)); });
    // ló ra từ mép ảnh, người nghiêng vào trong. Chân nằm ngoài ảnh nên không bị lơ lửng
    const edge = (s, y, size) => has && add(faces[s < 0 ? 0 : faces.length - 1], 'mep' + s + y + (size < 12 ? 'n' : ''), 'cheer', size, s, true, -s * 0.86, o => { const f = faces[s < 0 ? 0 : faces.length - 1] || faces[0], v = view(zb); o.pos.set(s * (v.w + size * k * (size < 12 ? 0.20 : 0.30)), f.p.y * zb / f.p.z + y - size * k * 0.42, zb); face(o.quat, V(-s * 0.1, 0, 1), V(-s * 0.76, 0.65, 0)); });
    each(f => { hug(f, 1); hug(f, -1); }); each(f => head(f, 0, 10.5)); edge(1, 11, 14); edge(-1, 11, 14); each(f => { head(f, -5.4, 9.5); head(f, 5.4, 9.5); });
    each(f => COLS.forEach(x => behind(f, x, 12.5))); edge(-1, 0, 14); edge(1, 0, 14);
    each(f => { hug(f, 1, 7.4); hug(f, -1, 7.4); }); for (const y of [9, 3, -4]) { edge(1, y, 9.5); edge(-1, y, 9.5); } return out;      // mặt sát máy, chỗ lớn không vừa thì tới lượt cỡ nhỏ
  }

  // chỗ này có dùng được không, khi những hộp trong taken đã có chủ. slack > 1: con đang đứng sẵn thì dễ tính hơn, khỏi nhảy qua nhảy lại
  fits(c, faces, taken, slack = 1) {
    const o = this.o ||= { pos: V(), quat: new T.Quaternion() }; c.at(o); const p = o.pos, q = c.box = boxOf(p, c.size, c.pose, c.side, c.tilt), E = { ...this.c.edge(p.z) }, W = this.c.view(p.z), z = -1 / p.z; E.t -= this.c.title() * (E.t - E.b);      // tên in ở đầu khung thì đừng che
    if (taken.some(b => over(q, b) > (c.pose === 'hug' ? 0.30 : 0.14) * slack)) return false;
    if (c.back) {                    // phải thấy được mặt nó, và phần dưới phải có người hoặc mép ảnh che
      const hx = (q.l + q.r) / 2, hy = q.b + (q.t - q.b) * 0.72, w = (q.r - q.l) * 0.28; if (c.tilt) { const s = c.side, ix = clamp(hx - s * w, -W.w * z, W.w * z); return Math.max(this.person(ix, hy), this.person(ix - s * w, hy), this.person(ix, hy - w)) < 0.45 && q.t < Math.min(W.h * 1.02, E.t) * z; }
      const hop = c.size * 0.18 * z;      // chừa chỗ cho nhịp nhảy
      return q.t + hop < Math.min(W.h, E.t) * z && q.l > -W.w * z * 1.03 && q.r < W.w * z * 1.03 && Math.max(this.person(hx, hy), this.person(hx - w, hy), this.person(hx + w, hy)) < 0.45 && this.person(hx, q.b - (q.t - q.b) * 0.12) > 0.5;
    }
    if (q.l < E.l * z || q.r > E.r * z || q.t > E.t * z || q.b < -W.h * z) return false;
    if (c.pose === 'hug' && Math.abs(c.f.yaw || 0) > 17 && Math.sign(c.f.yaw) === c.side) return false;      // má khuất
    return faces.every(f => over(q, around(f, -4.4, 4.4, -7.4, 5)) < (f === c.f && c.pose === 'hug' ? 0.4 : 0.05) && (f === c.f || over(q, around(f, -7.6, 7.6, -8.5, 10)) < 0.16 * slack));
  }

  step(dt, faces, mains, crowd, now) {
    this.t += dt; if (this.t < 0.25 && !now) return; this.t = 0;
    const { S, make, leave } = this.c, list = this.spots(faces), at = new Map(list.map((c, i) => [c.key, [c, i]])), taken = mains.map(a => boxOf(a.jumping || !a.root.visible ? (a.out?.pos || a.pos) : a.pos, a.size * a.k.size, a.jumping ? a.next : a.pose, a.side)).filter(b => Number.isFinite(b.l)), used = new Set(), loose = [];
    for (const a of crowd.sort((x, y) => (at.get(x.key)?.[1] ?? 99) - (at.get(y.key)?.[1] ?? 99))) {
      const c = at.get(a.key)?.[0], ok = c && c.f === a.f && this.fits(c, faces, taken, 1.9); a.bad = ok ? 0 : (a.bad || 0) + (now ? 1 : 0.25);
      if (a.bad > 0.45) loose.push(a); else { used.add(a.key); if (c?.box) taken.push(c.box); }
    }
    for (const c of list) {
      if (used.size >= S.max) break; if (used.has(c.key) || !this.fits(c, faces, taken)) continue;
      used.add(c.key); taken.push(c.box); make(c, loose.shift(), used.size);
    }
    loose.forEach(leave);
  }
}
const COLS = [-23, -17.5, -11.5, 11.5, 17.5, 23];
