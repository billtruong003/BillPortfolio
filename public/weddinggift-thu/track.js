// Tracking mặt và vai bằng MediaPipe. Ma trận mặt trả về theo cm trong hệ camera có góc nhìn dọc 63 độ.
import * as T from 'three';

export const FOV = 63;
const here = p => new URL(p, document.baseURI).href;

class Euro {                       // lọc rung: đứng yên thì lì, quay nhanh thì bám kịp
  constructor(minCut, beta) { this.m = minCut; this.b = beta; }
  run(v, dt) {
    if (!this.x || dt > 0.4) { this.x = v.slice(); this.d = v.map(() => 0); return this.x.slice(); }
    const al = c => { const r = 2 * Math.PI * c * dt; return r / (r + 1); };
    for (let i = 0; i < v.length; i++) {
      const dv = (v[i] - this.x[i]) / dt; this.d[i] += (dv - this.d[i]) * al(1);
      this.x[i] += (v[i] - this.x[i]) * al(this.m + this.b * Math.abs(this.d[i]));
    }
    return this.x.slice();
  }
}

// Lọc 478 điểm: tốc độ tính theo bề ngang mặt nên mặt xa hay gần đều lọc như nhau. Lấy tốc độ chung của cả mặt cộng tốc độ riêng từng điểm (môi, mi).
class Points {
  run(lm, dt, aspect) {
    const n = lm.length / 2, x = this.x; if (!x || dt > 0.4) { this.x = new Float32Array(n * 2); this.v = new Float32Array(n * 2); this.x.set(lm); return this.x; }
    const W = Math.max(0.02, Math.hypot((lm[908] - lm[468]) * aspect, lm[909] - lm[469])), al = c => { const r = 6.2832 * c * dt; return r / (r + 1); }, a1 = al(4), v = this.v; let gx = 0, gy = 0;
    for (const i of [1, 10, 152, 234, 454, 33, 263, 61, 291]) { gx += lm[i * 2] - x[i * 2]; gy += lm[i * 2 + 1] - x[i * 2 + 1]; } gx /= 9; gy /= 9; const g = Math.hypot(gx * aspect, gy) / dt / W;
    this.g = (this.g || 0) + (g - (this.g || 0)) * al(6);
    for (let i = 0; i < n; i++) {
      const j = i * 2, ex = lm[j] - x[j], ey = lm[j + 1] - x[j + 1]; v[j] += (ex / dt - v[j]) * a1; v[j + 1] += (ey / dt - v[j + 1]) * a1;
      const a = al(1.8 + 42 * Math.max(this.g, Math.hypot(v[j] * aspect, v[j + 1]) / W)); x[j] += ex * a; x[j + 1] += ey * a;
    }
    return x;
  }
}

// Bản nhỏ của hình để gửi đi: nhận diện chỉ cần cỡ này, mà nhẹ hơn hẳn
async function shrink(src, max) {
  const w = src.videoWidth || src.width, h = src.videoHeight || src.height, k = max / Math.max(w, h); if (k >= 1) return createImageBitmap(src);
  try { return await createImageBitmap(src, { resizeWidth: Math.round(w * k), resizeHeight: Math.round(h * k), resizeQuality: 'medium' }); } catch { return createImageBitmap(src); }
}
// Nối tới luồng riêng. Mỗi lệnh một lời hứa
class Remote {
  constructor(onBytes) { this.n = 0; this.wait = new Map(); this.w = new Worker(here('worker.js')); const fail = e => { this.dead = true; for (const p of this.wait.values()) p[1](new Error(e.message || 'luồng riêng hỏng')); this.wait.clear(); };
    this.w.onerror = fail; this.w.onmessage = ({ data: d }) => { if (d.bytes) return onBytes(d.bytes); const p = this.wait.get(d.id); this.wait.delete(d.id); if (p) d.err ? p[1](new Error(d.err)) : p[0](d.r); }; }
  ask(o, move = []) { return this.dead ? Promise.reject(new Error('luồng riêng hỏng')) : new Promise((ok, no) => { const id = ++this.n; this.wait.set(id, [ok, no]); this.w.postMessage({ ...o, id }, move); }); }
  stop() { this.w.terminate(); this.dead = true; }
}

export class Tracker {
  constructor() { this.slots = []; this.ms = 0; this.poseMs = 0; this.backend = ''; this.n = 0; this.every = 4; this.way = 0; this.trips = [[], []]; this.trip = 0; this.alone = !/[?&]motluong/.test(location.search) && typeof Worker !== 'undefined' && typeof OffscreenCanvas !== 'undefined' && typeof createImageBitmap !== 'undefined'; }

  // Gọi được nhiều lần: lần đầu chạy ngầm lúc còn ở màn chào, lần sau chờ cùng một việc
  ready(onBytes) { this.onBytes = onBytes; onBytes?.(this.got || 0); return this.job ||= this.load().catch(e => { this.job = null; this.got = 0; throw e; }); }
  async load(forceCpu) {
    const count = n => { this.got = (this.got || 0) + n; this.onBytes?.(n); }, base = here('./'); this.face = false;
    if (this.alone) try {
      this.remote ||= new Remote(count); this.backend = await Promise.race([this.remote.ask({ do: 'load', base, cpu: !!forceCpu }), new Promise((_, no) => setTimeout(no, 60000, new Error('chờ lâu quá')))]); this.face = true; return;
    } catch (e) { console.warn('Không dùng được luồng riêng, chạy chung luồng chính:', e.message); this.leaveAlone(); }
    this.engine ||= new (await import('./detect.js')).Engine(base); this.backend = await this.engine.load(count, forceCpu); this.face = true;
  }
  leaveAlone() { this.remote?.stop(); this.side?.stop(); this.remote = this.side = null; this.looking = false; this.alone = false; this.face = this.pose = false; this.busy = false; }
  loadSolo() { return this.remote && !this.solo ? this.remote.ask({ do: 'solo' }).then(() => this.solo = true).catch(e => console.warn(e.message)) : Promise.resolve(); }
  loadPose() { return this.pose ? Promise.resolve() : this.poseJob ||= (async () => { if (this.remote) { this.side ||= new Remote(() => { }); await this.side.ask({ do: 'pose', base: here('./') }); } else await this.engine.loadPose(); this.pose = true; })().finally(() => this.poseJob = null); }

  reset() { this.slots = []; this.mask = this.seen = this.raw = null; this.path = []; this.turn = (this.turn || 0) + 1; this.came = null; this.way = 0; this.good = 0; this.trips = [[], []]; }

  // Luồng riêng: đưa một khung hình đi. Xong thì kết quả nằm ở came, app lấy ra bằng take()
  async send(src, ts, exact) {      // exact: sắp chụp, dùng bộ đo bám sát nhất
    this.busy = true; const turn = this.turn; if (this.side && !this.looking && this.wantPose()) this.look(src, ts);
    const t0 = performance.now(), quick = this.quick(src);
    try { const img = quick ? new VideoFrame(src) : await shrink(src, 960); let r = await this.remote.ask({ do: 'run', img, ts, slow: !exact && (this.slow = this.trip > (this.slow ? 20 : 28)) }, [img]); if (turn === this.turn) { if (quick) r = this.trust(r); this.clock(performance.now() - t0, quick); this.came = { r, ts }; } }
    catch (e) { if (this.remote) { this.fails = (this.fails || 0) + 1; console.warn(e.message); if (this.fails > 3 || this.remote.dead) { this.leaveAlone(); this.job = null; this.lost = true; } } if (turn === this.turn) this.came = { r: null, ts }; }
    this.busy = false;
  }
  async look(src, ts) {            // vai và mặt nạ: tới trễ hơn mặt một chút cũng được, vì đã nhớ lúc đo mặt nằm ở đâu
    this.looking = true; const turn = this.turn;
    try { const img = this.way > 0 ? new VideoFrame(src) : await shrink(src, 288), r = await this.side.ask({ do: 'look', img, ts }, [img]); this.poseMs = r.ms; if (turn === this.turn) this.seen = { r, ts }; this.sideFails = 0; } catch (e) { console.warn(e.message); this.sideFails = (this.sideFails || 0) + 1; if (this.side && (this.side.dead || this.sideFails > 2)) { this.side.stop(); this.side = null; this.mask = null; } }
    this.looking = false;
  }
  // Đưa thẳng khung hình gốc sang luồng kia thì luồng chính khỏi thu nhỏ. Có máy trả hình xoay sai chiều, nên thử vài khung, khớp với cách cũ mới tin.
  // way: 0 chưa biết, 1 dùng được, -1 máy này không dùng được
  quick(src) { if (this.way < 0 || typeof VideoFrame === 'undefined' || !src.videoWidth) return false; if (this.way > 0) return true; return this.raw?.faces.length > 0 && this.trips[0].length >= 8; }
  trust(r) {
    if (this.way > 0) return r; const dir = l => { const x = l[304] - l[20], y = l[305] - l[21], n = Math.hypot(x, y) || 1; return [x / n, y / n]; }, a = this.raw.faces[0].lm, u = dir(a);
    const same = r.faces.some(({ lm }) => { const v = dir(lm); return Math.hypot(lm[2] - a[2], lm[3] - a[3]) < 0.12 && u[0] * v[0] + u[1] * v[1] > 0.8; });
    if (!same) { this.bad = (this.bad || 0) + 1; if (this.bad > 2) this.way = -1; return null; } this.bad = 0; if (++this.good >= 3) this.way = 1; return r;
  }
  // Một vòng nhận diện mất bao lâu, tính từ lúc gửi hình tới lúc có số. app nhìn số này để nhẹ tay hay nặng tay
  clock(ms, quick) {
    this.trip = this.trip ? this.trip + (Math.min(ms, 250) - this.trip) * 0.12 : ms; const a = this.trips[+quick]; if (a.length < 24) a.push(ms);
    if (this.way > 0 && this.trips[1].length === 24) { const m = b => [...b].sort((x, y) => x - y)[b.length >> 1]; if (m(this.trips[1]) > m(this.trips[0]) * 1.2) this.way = -1; this.trips[1].push(0); }
  }
  wantPose() { return !!this.pose && this.n++ % this.every === 0; }
  take(aspect) { const c = this.came; this.came = null; if (!c?.r) return this.known(); const f = this.use(c.r, c.ts, aspect), l = this.seen; if (l && l.ts <= c.ts) { this.seen = null; this.shoulders(l.r, aspect, this.path.find(p => p[0] === l.ts)?.[1]); } return f; }

  // Luồng chính: đo ngay tại chỗ. still: ảnh chụp, lấy đúng số vừa đo, không lọc
  detect(src, ts, aspect, still) { return this.use(this.engine.run(src, ts, still ? still === 'cuoi' : this.wantPose()), ts, aspect, still); }
  // Ảnh chụp ở chế độ luồng riêng: hình đang hiện đã có sẵn số đo của chính nó
  still(aspect) { return this.raw ? this.use({ ...this.raw, pose: null }, this.last, aspect, true) : this.known(); }

  use(res, ts, aspect, still) {
    this.raw = res; this.ms = res.ms; if (this.engine) this.poseMs = res.poseMs; const dt = Math.min(1, Math.max(0.001, (ts - (this.last || ts - 33)) / 1000)); this.last = ts;
    const seen = res.faces.map(({ lm, m: a }) => {
      const m = new T.Matrix4().fromArray(a), p = new T.Vector3(), q = new T.Quaternion(), s = new T.Vector3(); m.decompose(p, q, s); return { lm, p, q, s: s.x };
    }).sort((a, b) => a.p.x - b.p.x);
    // giữ đúng thứ tự người giữa các khung hình
    const free = new Set(this.slots), next = [];
    for (const f of seen) {
      let best = null, bd = 14; for (const s of free) { const d = Math.hypot(s.p.x - f.p.x, s.p.y - f.p.y); if (d < bd) { bd = d; best = s; } }
      const s = best || { pts: new Points(), fp: new Euro(1.6, 0.05), fq: new Euro(1.6, 0.9), side: 0, hold: 0, born: ts, hits: { '-1': 0, 1: 0 } }; free.delete(s);
      if (s.qr && s.qr.dot(f.q) < 0) f.q.set(-f.q.x, -f.q.y, -f.q.z, -f.q.w);
      s.qr = f.q.clone();
      if (still) { s.fp.x = s.fq.x = s.pts.x = null; }
      s.p = new T.Vector3(...s.fp.run(f.p.toArray(), dt)); s.q = new T.Quaternion(...s.fq.run(f.q.toArray(), dt)).normalize(); s.s = f.s; s.lm = s.pts.run(f.lm, dt, aspect);
      s.miss = 0; next.push(s);
    }
    for (const s of free) if ((s.miss = (s.miss || 0) + 1) < 8) next.push(s);     // mất mặt chớp nhoáng thì giữ chỗ
    this.slots = next.slice(0, 2);
    if (this.slots.length) { (this.path ||= []).push([ts, this.mid()]); if (this.path.length > 40) this.path.shift(); }
    if (res.pose) this.shoulders(res.pose, aspect);
    return this.known();
  }
  known() { const k = this.slots.filter(s => this.last - s.born > 220); return k.length ? k : this.slots; }      // mặt mới hiện phải ổn định 0,2 giây mới tính là người thứ hai

  shoulders({ people, mask }, aspect, at = this.mid()) {      // at: lúc đo thì mặt đang ở đâu
    const dx = this.slots.length ? this.mid()[0] - at[0] : 0, dy = this.slots.length ? this.mid()[1] - at[1] : 0;
    for (const f of this.slots) {
      let best = null, bd = 0.12; for (const l of people) { const d = Math.hypot(l[0][0] + dx - f.lm[2], l[0][1] + dy - f.lm[3]); if (d < bd) { bd = d; best = l; } }
      f.sh = best ? [1, 2].map(i => {            // [vai phải (-x), vai trái (+x)] của người trong hình
        const x = best[i][0] + dx, y = best[i][1] + dy, v = best[i][2], z = f.p.z - 3, hh = Math.tan(FOV * Math.PI / 360) * -z; return { p: new T.Vector3((x * 2 - 1) * hh * aspect, (1 - y * 2) * hh, z), v };
      }) : null;
    }
    if (!mask || !this.slots.length) { if (this.last - (this.seenAt || 0) > 1500) this.mask = null; return; }      // hụt một hai lần đo thì dùng tiếp cái cũ
    this.seenAt = this.last; this.mask = {  ...mask, ver: (this.ver = (this.ver || 0) + 1), at };      // để dời mặt nạ theo người giữa hai lần đo
  }
  mid() { const s = this.slots; let x = 0, y = 0; for (const f of s) { x += f.lm[336]; y += f.lm[337]; } return [x / s.length, y / s.length]; }
  // u, v: 0..1, gốc trên trái của hình camera. Trả về 0..1: điểm đó có phải là người không
  person(u, v) { const m = this.mask; if (!m) return -1; const x = Math.floor(u * m.w), y = Math.floor(v * m.h); return x < 0 || y < 0 || x >= m.w || y >= m.h ? 0 : m.data[y * m.w + x] / 255; }
}

// Góc quay mặt so với hướng nhìn thẳng vào camera (độ). Dương: mũi hướng sang phải khung hình gốc.
export function yawOf(f) {
  const n = new T.Vector3(0, 0, 1).applyQuaternion(f.q);
  return (Math.atan2(n.x, n.z) - Math.atan2(-f.p.x, -f.p.z)) * 180 / Math.PI;
}
