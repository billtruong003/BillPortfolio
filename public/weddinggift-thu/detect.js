// Phần gọi MediaPipe, chỉ nhận hình và trả số, không dính tới three hay trang.
// Chạy được ở cả luồng riêng (worker.js) lẫn luồng chính khi máy không hỗ trợ luồng riêng.

// File nặng thì cất vào kho của trình duyệt: lần mở sau khỏi tải lại. Đổi file thì đổi số ở KHO.
const KHO = 'pv-nhan-dien-1';
async function fetchBytes(url, onBytes) {
  let kho = null; try { kho = await caches.open(KHO); const c = await kho.match(url); if (c) { const b = new Uint8Array(await c.arrayBuffer()); if (b.length) { onBytes?.(b.length); return b; } } } catch { }
  const b = await download(url, onBytes); kho?.put(url, new Response(b)).catch(() => { }); return b;
}
async function download(url, onBytes) {
  const r = await fetch(url); if (!r.ok) throw new Error(`Không tải được ${url} (${r.status})`);
  if (!r.body) { const b = new Uint8Array(await r.arrayBuffer()); onBytes?.(b.length); return b; }
  const rd = r.body.getReader(), parts = []; let n = 0;
  for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; onBytes?.(value.length); }
  const out = new Uint8Array(n); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; } return out;
}
const sheet = (w, h) => typeof document === 'undefined' ? new OffscreenCanvas(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h });

export class Engine {
  constructor(base) { this.base = base; this.ts = 0; this.ms = 0; this.poseMs = 0; this.backend = ''; }

  async prep(onBytes) {
    // Giữ bản 0.10.32: các bản 1.x gửi số liệu sử dụng về Google, phải xin phép người dùng
    this.lib ||= await import('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.32/vision_bundle.mjs');
    const wasm = this.base + 'mp/vision_wasm_internal.wasm';
    if (!this.files) {
      const bytes = await fetchBytes(wasm, onBytes);
      // Đưa lại phần wasm đã tải (có đếm tiến độ) cho MediaPipe, khỏi tải lần hai
      const orig = self.fetch.bind(self); self.fetch = (u, o) => /vision_wasm_internal\.wasm/.test(String(u?.url || u)) ? Promise.resolve(new Response(bytes, { headers: { 'Content-Type': 'application/wasm' } })) : orig(u, o);
    }
    this.files = { wasmLoaderPath: this.base + 'mp/vision_wasm_internal.js', wasmBinaryPath: wasm };
  }

  async load(onBytes, forceCpu) {
    [, this.model] = await Promise.all([this.prep(onBytes), this.model || fetchBytes(this.base + 'mp/face.bin', onBytes)]);
    const make = (d, n = 2) => this.lib.FaceLandmarker.createFromOptions(this.files, {
      baseOptions: { modelAssetBuffer: this.model.slice(), delegate: d }, runningMode: 'VIDEO', numFaces: n, outputFacialTransformationMatrixes: true,
      minFaceDetectionConfidence: 0.5, minTrackingConfidence: 0.5,
    });
    this.face?.close(); this.face = null; this.solo?.close(); this.solo = null; this.make = make;
    if (!forceCpu) try { this.face = await make('GPU'); this.backend = 'GPU'; } catch (e) { console.warn('GPU không chạy, chuyển CPU', e); }
    if (!this.face) { this.face = await make('CPU'); this.backend = 'CPU'; }
    this.warm(() => this.face.detectForVideo(this.blank(), ++this.ts)); return this.backend;
  }

  // Bộ chỉ tìm một mặt: đi chụp một mình thì nhẹ hơn, vì bộ tìm hai mặt cứ phải dò lại cả hình để kiếm người thứ hai
  async loadSolo() { if (this.solo || !this.make) return; const s = await this.make(this.backend, 1); this.warm(() => s.detectForVideo(this.blank(), ++this.ts)); this.solo = s; this.lone = 0; }
  look(src, slow) {      // slow: máy đang chậm mới dùng, vì bộ một mặt tự làm mượt nên bám trễ hơn chút xíu
    const both = () => this.face.detectForVideo(src, this.ts), one = () => this.solo.detectForVideo(src, this.ts);
    if (!slow || !this.solo || this.lone < 20) { const r = both(); this.lone = r.faceLandmarks?.length === 1 ? (this.lone || 0) + 1 : 0; if (slow && this.solo && this.lone >= 20) this.solo.detectForVideo(src, this.ts); return r; }
    if (++this.lone % 24 < 2) { const r = both(); if (r.faceLandmarks?.length > 1) { this.lone = 0; return r; } }      // lâu lâu ngó xem có ai chui vào không. Hai khung liền: khung đầu nó còn nhớ chỗ cũ, khung sau mới đúng
    const r = one(); if (!r.faceLandmarks?.length) { this.lone = 0; this.ts++; return both(); } return r;
  }

  async loadPose(delegate = this.backend) {               // vai và mặt nạ tách người
    const [model] = await Promise.all([fetchBytes(this.base + 'mp/pose.bin'), this.files || this.prep()]); this.pose?.close();
    this.pose = await this.lib.PoseLandmarker.createFromOptions(this.files, { baseOptions: { modelAssetBuffer: model, delegate }, runningMode: 'VIDEO', numPoses: 2, outputSegmentationMasks: true });
    this.warm(() => this.pose.detectForVideo(this.blank(), ++this.ts).close?.());
  }

  // Chạy thử trên ảnh trống để máy dịch xong phần tính toán, bật camera lên là nhận mặt liền
  blank() { const c = sheet(144, 192); c.getContext('2d').fillRect(0, 0, 144, 192); return c; }
  warm(fn) { try { fn(); } catch (e) { console.warn(e); } }

  // Trả về số thô: điểm mặt (x, y 0..1), ma trận mặt; nếu withPose thì thêm vai và mặt nạ
  run(src, ts, withPose, slow) {
    this.ts = Math.max(this.ts + 1, Math.round(ts)); const t0 = performance.now(), r = this.look(src, slow); this.ms += (performance.now() - t0 - this.ms) * 0.2;
    const faces = (r.faceLandmarks || []).map((lm, i) => { const p = new Float32Array(lm.length * 2); lm.forEach((l, n) => { p[n * 2] = l.x; p[n * 2 + 1] = l.y; }); return { lm: p, m: Array.from(r.facialTransformationMatrixes[i].data) }; });
    return { faces, pose: withPose && this.pose ? this.runPose(src) : null, ms: this.ms, poseMs: this.poseMs };
  }

  // Đưa hình nhỏ vào vì mặt nạ trả ra đúng cỡ hình đưa vào, đọc về cho nhẹ. Cạnh phải là bội của 16: chạy CPU mà lẻ là MediaPipe sập
  runPose(src, ts) {
    if (ts) this.ts = Math.max(this.ts + 1, Math.round(ts)); const t0 = performance.now(), sw = src.videoWidth || src.displayWidth || src.width, sh = src.videoHeight || src.displayHeight || src.height, k = 288 / Math.max(sw, sh), w = Math.round(sw * k / 16) * 16, h = Math.round(sh * k / 16) * 16, c = this.small ||= sheet(w, h); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    (this.sx ||= c.getContext('2d')).drawImage(src, 0, 0, w, h); const r = this.pose.detectForVideo(c, this.ts), ms = r.segmentationMasks; let mask = null;
    // chạy CPU thì mặt nạ là số thực, đòi kiểu khác là MediaPipe sập
    if (ms?.length) { const data = new Uint8Array(ms[0].width * ms[0].height); for (const q of ms) { const soft = q.hasFloat32Array(), a = soft ? q.getAsFloat32Array() : q.getAsUint8Array(), k = soft ? 255 : 1; for (let n = 0; n < a.length; n++) { const v = a[n] * k; if (v > data[n]) data[n] = v; } } mask = { w: ms[0].width, h: ms[0].height, data }; }
    const people = (r.landmarks || []).map(l => [0, 12, 11].map(i => [l[i].x, l[i].y, l[i].visibility ?? 1])); r.close?.();
    this.poseMs += (performance.now() - t0 - this.poseMs) * 0.3; return { people, mask };
  }
}
