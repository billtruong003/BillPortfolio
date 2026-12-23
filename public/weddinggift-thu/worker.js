// Luồng riêng cho phần nhận diện. app mở hai cái: một cho mặt (card đồ họa), một cho vai và mặt nạ tách người (CPU), chạy song song. Không phải module: bộ nạp wasm của MediaPipe cần importScripts.
let E = null;
onmessage = async ({ data: d }) => {
  try {
    let r = null; const move = [];
    if (d.do === 'load') { E ||= new (await import('./detect.js')).Engine(d.base); r = await E.load(n => postMessage({ bytes: n }), d.cpu); }
    else if (d.do === 'pose') { E ||= new (await import('./detect.js')).Engine(d.base); await E.loadPose('CPU'); }
    else if (d.do === 'look') { r = E.runPose(d.img, d.ts); r.ms = E.poseMs; d.img.close(); if (r.mask) move.push(r.mask.data.buffer); }
    else if (d.do === 'run') { r = E.run(d.img, d.ts, false); d.img.close(); r.faces.forEach(f => move.push(f.lm.buffer)); }
    postMessage({ id: d.id, r }, move);
  } catch (e) { d.img?.close?.(); postMessage({ id: d.id, err: String(e?.message || e) }); }
};
