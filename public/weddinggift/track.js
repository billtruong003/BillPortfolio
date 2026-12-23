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

async function fetchBytes(url, onBytes) {
  const r = await fetch(here(url)); if (!r.ok) throw new Error(`Không tải được ${url} (${r.status})`);
  if (!r.body) { const b = new Uint8Array(await r.arrayBuffer()); onBytes?.(b.length); return b; }
  const rd = r.body.getReader(), parts = []; let n = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; onBytes?.(value.length); }
  const out = new Uint8Array(n); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; } return out;
}

export class Tracker {
  constructor() { this.slots = []; this.ms = 0; this.poseMs = 0; this.backend = ''; this.n = 0; this.shoulders = []; }

  async load(onBytes, forceCpu) {
    // Giữ bản 0.10.32: các bản 1.x gửi số liệu sử dụng về Google, phải xin phép người dùng
    this.lib ||= await import('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.32/vision_bundle.mjs');
    if (!this.wasm) {
      [this.wasm, this.faceModel] = await Promise.all([fetchBytes('mp/vision_wasm_internal.wasm', onBytes), fetchBytes('mp/face.bin', onBytes)]);
      // Đưa lại phần wasm đã tải (có đếm tiến độ) cho MediaPipe, khỏi tải lần hai
      const orig = window.fetch.bind(window), bytes = this.wasm;
      window.fetch = (u, o) => /vision_wasm_internal\.wasm/.test(String(u?.url || u)) ? Promise.resolve(new Response(bytes, { headers: { 'Content-Type': 'application/wasm' } })) : orig(u, o);
    }
    this.files = { wasmLoaderPath: here('mp/vision_wasm_internal.js'), wasmBinaryPath: here('mp/vision_wasm_internal.wasm') };
    const make = d => this.lib.FaceLandmarker.createFromOptions(this.files, {
      baseOptions: { modelAssetBuffer: this.faceModel.slice(), delegate: d }, runningMode: 'VIDEO', numFaces: 2, outputFacialTransformationMatrixes: true,
      minFaceDetectionConfidence: 0.5, minTrackingConfidence: 0.5,
    });
    this.face?.close(); this.face = null;
    if (!forceCpu) try { this.face = await make('GPU'); this.backend = 'GPU'; } catch (e) { console.warn('GPU không chạy, chuyển CPU', e); }
    if (!this.face) { this.face = await make('CPU'); this.backend = 'CPU'; }
  }

  async loadPose() {               // phần vai, tải sau cho nhanh vào camera
    if (this.pose) return;
    const model = await fetchBytes('mp/pose.bin');
    this.pose = await this.lib.PoseLandmarker.createFromOptions(this.files, { baseOptions: { modelAssetBuffer: model, delegate: this.backend }, runningMode: 'VIDEO', numPoses: 2 });
  }

  reset() { this.slots = []; this.shoulders = []; }

  detect(src, ts, aspect) {
    ts = this.ts = Math.max((this.ts || 0) + 1, Math.round(ts));
    const t0 = performance.now(), res = this.face.detectForVideo(src, ts); this.ms += (performance.now() - t0 - this.ms) * 0.2;
    const dt = Math.min(1, (ts - (this.last || ts - 33)) / 1000); this.last = ts;
    const seen = (res.faceLandmarks || []).map((lm, i) => {
      const m = new T.Matrix4().fromArray(res.facialTransformationMatrixes[i].data), p = new T.Vector3(), q = new T.Quaternion(), s = new T.Vector3();
      m.decompose(p, q, s); return { lm, p, q, s: s.x };
    }).sort((a, b) => a.p.x - b.p.x);
    // giữ đúng thứ tự người giữa các khung hình
    const free = new Set(this.slots), next = [];
    for (const f of seen) {
      let best = null, bd = 14; for (const s of free) { const d = Math.hypot(s.p.x - f.p.x, s.p.y - f.p.y); if (d < bd) { bd = d; best = s; } }
      const s = best || { fp: new Euro(1.6, 0.05), fq: new Euro(1.6, 0.9), side: 0, hold: 0, born: ts, hits: { '-1': 0, 1: 0 } }; free.delete(s);
      if (s.qr && s.qr.dot(f.q) < 0) f.q.set(-f.q.x, -f.q.y, -f.q.z, -f.q.w);
      s.qr = f.q.clone();
      s.p = new T.Vector3(...s.fp.run(f.p.toArray(), dt)); s.q = new T.Quaternion(...s.fq.run(f.q.toArray(), dt)).normalize(); s.s = f.s;
      s.lm = s.lm && best ? f.lm.map((l, i) => ({ x: l.x * 0.65 + s.lm[i].x * 0.35, y: l.y * 0.65 + s.lm[i].y * 0.35 })) : f.lm;
      s.miss = 0; next.push(s);
    }
    for (const s of free) if ((s.miss = (s.miss || 0) + 1) < 8) next.push(s);     // mất mặt chớp nhoáng thì giữ chỗ
    this.slots = next.slice(0, 2);
    if (this.pose && this.n++ % 4 === 0) this.detectPose(src, ts, aspect);
    const known = this.slots.filter(s => ts - s.born > 220);      // mặt mới hiện phải ổn định 0,2 giây mới tính là người thứ hai
    return known.length ? known : this.slots;
  }

  detectPose(src, ts, aspect) {
    const t0 = performance.now(), r = this.pose.detectForVideo(src, ts); this.poseMs += (performance.now() - t0 - this.poseMs) * 0.3;
    for (const f of this.slots) {
      let best = null, bd = 0.12; const nose = f.lm[1];
      for (const lm of r.landmarks || []) { const d = Math.hypot(lm[0].x - nose.x, lm[0].y - nose.y); if (d < bd) { bd = d; best = lm; } }
      f.sh = best ? [12, 11].map((i, k) => {            // [vai phải (-x), vai trái (+x)] của người trong hình
        const l = best[i], z = f.p.z - 3, hh = Math.tan(FOV * Math.PI / 360) * -z;
        return { p: new T.Vector3((l.x * 2 - 1) * hh * aspect, (1 - l.y * 2) * hh, z), v: l.visibility ?? 1 };
      }) : null;
    }
    r.close?.();
  }
}

// Góc quay mặt so với hướng nhìn thẳng vào camera (độ). Dương: mũi hướng sang phải khung hình gốc.
export function yawOf(f) {
  const n = new T.Vector3(0, 0, 1).applyQuaternion(f.q);
  return (Math.atan2(n.x, n.z) - Math.atan2(-f.p.x, -f.p.z)) * 180 / Math.PI;
}
