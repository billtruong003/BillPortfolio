// Luồng riêng cho phần nhận diện. app mở hai cái: một cho mặt (card đồ họa), một cho vai và mặt nạ tách người (CPU), chạy song song. Không phải module: bộ nạp wasm của MediaPipe cần importScripts.
let E = null, big = null;
// Khung hình gốc của camera thì thu nhỏ ở đây rồi trả ngay, giữ lâu là camera hết chỗ chứa
function small(img, max) {
  if (typeof VideoFrame === 'undefined' || !(img instanceof VideoFrame)) return img;
  const k = Math.min(1, max / Math.max(img.displayWidth, img.displayHeight)), w = Math.round(img.displayWidth * k), h = Math.round(img.displayHeight * k); if (!big || big.width !== w || big.height !== h) big = new OffscreenCanvas(w, h);
  (big.x ||= big.getContext('2d', { alpha: false })).drawImage(img, 0, 0, w, h); img.close(); return big;
}
onmessage = async ({ data: d }) => {
  try {
    let r = null; const move = [];
    if (d.do === 'load') { E ||= new (await import('./detect.js')).Engine(d.base); r = await E.load(n => postMessage({ bytes: n }), d.cpu); }
    else if (d.do === 'solo') await E.loadSolo();
    else if (d.do === 'pose') { E ||= new (await import('./detect.js')).Engine(d.base); await E.loadPose('CPU'); }
    else if (d.do === 'look') { r = E.runPose(small(d.img, 288), d.ts); r.ms = E.poseMs; d.img.close(); if (r.mask) move.push(r.mask.data.buffer); }
    else if (d.do === 'run') { r = E.run(small(d.img, 960), d.ts, false, d.slow); d.img.close(); r.faces.forEach(f => move.push(f.lm.buffer)); }
    postMessage({ id: d.id, r }, move);
  } catch (e) { d.img?.close?.(); postMessage({ id: d.id, err: String(e?.message || e) }); }
};
