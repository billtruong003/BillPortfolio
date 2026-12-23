// Khung ảnh. Mỗi mẫu vẽ trong hệ rộng 1080 rồi phóng theo cỡ cần, phần trong suốt là chỗ của ảnh.
// Cùng một hàm paint() dùng cho lúc ngắm và lúc xuất, nên thấy sao ra vậy.
const WINE = '#6b1d32', DEEP = '#4a1122', CREAM = '#fff6ec', CORAL = '#f2857c', GOLD = '#c98a2b';
const SERIF = '"Cormorant Garamond", Georgia, serif', SANS = '"Be Vietnam Pro", system-ui, sans-serif', HAND = '"Dancing Script", cursive';
export const FONTS = ['600 80px "Cormorant Garamond"', 'italic 500 60px "Cormorant Garamond"', '500 30px "Be Vietnam Pro"', '600 30px "Be Vietnam Pro"', '700 80px "Dancing Script"'];

const hole = (x, fn) => { x.save(); x.globalCompositeOperation = 'destination-out'; x.fillStyle = '#000'; x.beginPath(); fn(x); x.fill(); x.restore(); };
const fill = (x, c, w, h) => { x.fillStyle = c; x.fillRect(0, 0, w, h); };
function text(x, s, px, py, { font = SANS, size = 30, weight = 500, style = '', color = WINE, align = 'center', max = 960, gap = 0 } = {}) {
  if (!s) return; x.textAlign = align; x.fillStyle = color; x.letterSpacing = gap + 'px';
  const set = z => x.font = `${style} ${weight} ${z}px ${font}`; set(size); const w = x.measureText(s).width; if (w > max) set(size * max / w);
  x.fillText(s, px, py); x.letterSpacing = '0px';
}
export function heart(x, cx, cy, s, color, line) {
  x.save(); x.translate(cx, cy); x.beginPath(); x.moveTo(0, s * 0.9); x.bezierCurveTo(-s * 1.5, -s * 0.1, -s * 0.85, -s * 1.1, 0, -s * 0.38); x.bezierCurveTo(s * 0.85, -s * 1.1, s * 1.5, -s * 0.1, 0, s * 0.9);
  if (line) { x.strokeStyle = color; x.lineWidth = line; x.stroke(); } else { x.fillStyle = color; x.fill(); } x.restore();
}
const dmy = s => (s.match(/\d+/g) || []).map(Number);
const THANG = ['', 'Một', 'Hai', 'Ba', 'Tư', 'Năm', 'Sáu', 'Bảy', 'Tám', 'Chín', 'Mười', 'Mười Một', 'Mười Hai'];
const caption = (o) => (x, I) => { const c = o.c || CREAM, m = I.date ? 0 : (o.s || 84) * 0.2; text(x, I.names, 540, o.y + m, { font: o.f || HAND, size: o.s || 84, weight: o.f ? 600 : 700, color: c, max: o.m || 640 }); text(x, I.date, 540, o.y + (o.d || 52), { size: 27, color: c, gap: 3, max: o.m || 640 }); };

// Khung có chất liệu: ảnh nền đã khoét lỗ trong assets/khung, chữ do code viết
const stuff = (id, name, h, r, cap) => ({ id, name, h, r, img: `assets/khung/${id}.webp`, draw(x, I, im) { const k = x.getTransform().a; x.save(); x.shadowColor = 'rgba(38,8,18,.42)'; x.shadowBlur = 20 * k; x.shadowOffsetY = 7 * k; x.drawImage(im, 0, 0, 1080, h); x.restore(); caption(cap)(x, I); } });

export const FRAMES = [
  stuff('len', 'Len', 1350, [81, 92, 915, 995], { y: 1232 }),
  { id: 'moc', name: 'Mộc', h: 1350, r: [43, 43, 994, 1134], draw(x, I) {
    fill(x, CREAM, 1080, 1350); hole(x, q => q.roundRect(44, 44, 992, 1132, 4));
    text(x, I.names, 44, 1278, { font: SERIF, size: 76, weight: 600, align: 'left', max: 640 }); text(x, I.date, 1036, 1274, { size: 27, align: 'right', color: '#8a4a52', gap: 2 });
  } },
  stuff('hoa', 'Hoa len', 1920, [79, 86, 919, 1511], { y: 1748, c: WINE }),
  { id: 'bia', name: 'Tạp chí', h: 1440, r: [0, 0, 1080, 1440], draw(x, I) {
    const g = x.createLinearGradient(0, 0, 0, 420); g.addColorStop(0, 'rgba(42,13,22,.72)'); g.addColorStop(1, 'rgba(42,13,22,0)'); x.fillStyle = g; x.fillRect(0, 0, 1080, 420);
    const b = x.createLinearGradient(0, 1130, 0, 1440); b.addColorStop(0, 'rgba(42,13,22,0)'); b.addColorStop(1, 'rgba(42,13,22,.7)'); x.fillStyle = b; x.fillRect(0, 1130, 1080, 310);
    text(x, I.names.toUpperCase(), 540, 214, { font: SERIF, size: 230, weight: 600, color: CREAM, max: 984 });
    const [d, m, y] = dmy(I.date); text(x, 'Số đặc biệt', 48, 1386, { size: 27, color: CREAM, align: 'left' }); if (y) text(x, `${String(d).padStart(2, '0')}.${String(m).padStart(2, '0')}`, 1032, 1386, { size: 88, weight: 600, color: CREAM, align: 'right' });
    text(x, 'Ngày chung đôi', 48, 1340, { font: SERIF, size: 58, style: 'italic', color: CREAM, align: 'left' });
  } },
  { id: 'dai', name: 'Dải 4 ảnh', h: 810, r: [29, 29, 1022, 752], strip: true, draw(x) { fill(x, CREAM, 1080, 810); hole(x, q => q.roundRect(30, 30, 1020, 750, 6)); } },
  stuff('hy', 'Cắt giấy', 1350, [92, 111, 894, 963], { y: 1236, f: SERIF, s: 80 }),
  { id: 'lich', name: 'Tờ lịch', h: 1440, r: [0, 0, 1080, 881], draw(x, I) {
    fill(x, CREAM, 1080, 1440); hole(x, q => q.rect(0, 0, 1080, 880));
    const [d, m, y] = dmy(I.date); if (!y) { text(x, I.names, 540, 1190, { font: SERIF, size: 120, weight: 600 }); return; }
    text(x, 'Tháng ' + (THANG[m] || m), 64, 992, { font: SERIF, size: 92, weight: 600, align: 'left' }); text(x, I.names, 1016, 988, { font: SERIF, size: 54, weight: 500, style: 'italic', align: 'right', max: 480 });
    const first = (new Date(y, m - 1, 1).getDay() + 6) % 7, days = new Date(y, m, 0).getDate(), rows = Math.ceil((first + days) / 7), cw = 952 / 7, rh = 318 / rows;
    ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].forEach((t, i) => text(x, t, 64 + cw * (i + 0.5), 1056, { size: 23, color: '#a4707a' }));
    for (let n = 1; n <= days; n++) { const k = first + n - 1, cx = 64 + cw * (k % 7 + 0.5), cy = 1112 + rh * Math.floor(k / 7); if (n === d) heart(x, cx, cy - 7, 37, CORAL); text(x, String(n), cx, cy + 4, { size: 31, weight: n === d ? 600 : 500, color: n === d ? DEEP : WINE }); }
  } },
  { id: 'tem', name: 'Con tem', h: 1350, r: [99, 99, 882, 1012], draw(x, I) {
    fill(x, WINE, 1080, 1350); x.save(); x.shadowColor = 'rgba(30,6,14,.45)'; x.shadowBlur = 26; x.shadowOffsetY = 10; x.fillStyle = CREAM; x.beginPath(); x.rect(54, 54, 972, 1242); x.fill(); x.restore();
    x.fillStyle = WINE; for (let i = 0; i <= 27; i++) for (const py of [54, 1296]) { x.beginPath(); x.arc(54 + i * 36, py, 11.5, 0, 7); x.fill(); } for (let i = 0; i <= 34; i++) for (const px of [54, 1026]) { x.beginPath(); x.arc(px, 54 + i * 1242 / 34, 11.5, 0, 7); x.fill(); }
    hole(x, q => q.rect(100, 100, 880, 1010)); text(x, I.names, 100, 1212, { font: SERIF, size: 78, weight: 600, align: 'left', max: 520 });
    x.save(); x.translate(884, 1204); x.rotate(-0.16); x.strokeStyle = x.fillStyle = 'rgba(107,29,50,.86)'; x.lineWidth = 4; for (const r of [76, 60]) { x.beginPath(); x.arc(0, 0, r, 0, 7); x.stroke(); }
    x.lineWidth = 3.500; for (let k = -2; k <= 2; k++) { x.beginPath(); for (let u = 0; u <= 170; u += 6) x[u ? 'lineTo' : 'moveTo'](-88 - u, k * 20 + Math.sin(u / 15) * 6); x.stroke(); }
    const [d, m, y] = dmy(I.date), o = { weight: 600, color: DEEP };
    if (y) { text(x, `${d}.${m}`, 0, 8, { ...o, size: 44 }); text(x, String(y), 0, 36, { ...o, size: 22 }); } else heart(x, 0, 0, 30, WINE); x.restore();
  } },
  stuff('san-khau', 'Sân khấu', 1350, [40, 86, 1000, 1010], { y: 1262, c: WINE, s: 76, d: 48 }),
  stuff('picnic', 'Dã ngoại', 1350, [86, 83, 904, 1028], { y: 1240, c: WINE, s: 66, d: 42, m: 400 }),
  stuff('theu', 'Khung thêu', 1080, [112, 68, 842, 859], { y: 990, c: WINE, s: 60, d: 42 }),
  { id: 'story', name: 'Story', h: 1920, r: [0, 0, 1080, 1920], draw(x, I) {          // chữ nằm trong vùng không bị nút của Instagram che
    const g = x.createLinearGradient(0, 1240, 0, 1920); g.addColorStop(0, 'rgba(42,13,22,0)'); g.addColorStop(0.5, 'rgba(42,13,22,.62)'); g.addColorStop(1, 'rgba(42,13,22,.8)'); x.fillStyle = g; x.fillRect(0, 1240, 1080, 680);
    text(x, I.names, 540, 1510, { font: SERIF, size: 140, weight: 600, color: CREAM, max: 900 }); text(x, I.date, 540, 1572, { size: 34, color: CREAM, gap: 6 });
  } },
  { id: 'phim', name: 'Phim ngang', h: 720, r: [21, 57, 1038, 572], draw(x, I) {
    fill(x, '#2a0d16', 1080, 720); x.fillStyle = '#f7dccb'; for (let i = 0; i < 20; i++) for (const y of [16, 678]) { x.beginPath(); x.roundRect(17 + i * 54, y, 26, 26, 6); x.fill(); }
    hole(x, q => q.roundRect(22, 58, 1036, 570, 8)); text(x, I.names, 30, 662, { size: 22, weight: 600, color: '#f0a93f', align: 'left' }); text(x, I.date, 1050, 662, { size: 22, weight: 600, color: '#f0a93f', align: 'right', gap: 2 });
  } },
  { id: 'khong', name: 'Không khung', h: 0, draw() { } },
];

const imgs = {};
export const load = f => f.img ? imgs[f.id] ||= new Promise((ok, no) => { const i = new Image(); i.onload = () => { f.im = i; ok(i); }; i.onerror = () => { delete imgs[f.id]; no(new Error('Không tải được khung ' + f.name)); }; i.src = new URL(f.img, document.baseURI); }) : Promise.resolve();
export function paint(f, W, info) {
  const k = W / 1080, c = document.createElement('canvas'); c.width = Math.max(2, Math.round(W)); c.height = Math.max(2, Math.round(f.h * k)); if (!f.h || (f.img && !f.im)) return c;
  const x = c.getContext('2d'); x.scale(k, k); x.imageSmoothingQuality = 'high'; f.draw(x, info, f.im); return c;
}
// Dải photobooth 2x6 inch, 600 dpi: in hai dải trên một tờ 4x6 rồi cắt đôi
export function strip(shots, info) {
  const c = document.createElement('canvas'); c.width = 1200; c.height = 3600; const x = c.getContext('2d'); fill(x, CREAM, 1200, 3600); x.imageSmoothingQuality = 'high';
  shots.forEach((s, i) => { x.save(); x.beginPath(); x.roundRect(60, 60 + i * 806, 1080, 780, 8); x.clip(); const k = Math.max(1080 / s.width, 780 / s.height), w = 1080 / k, h = 780 / k; x.drawImage(s, (s.width - w) / 2, (s.height - h) / 2, w, h, 60, 60 + i * 806, 1080, 780); x.restore(); });
  text(x, info.names, 600, 3432, { font: SERIF, size: 126, weight: 600, max: 1000 }); text(x, info.date, 600, 3508, { size: 34, color: '#8a4a52', gap: 5 }); return c;
}
// Ghép ảnh vào khung; ảnh nét bao nhiêu thì khung xuất to bấy nhiêu, tối đa 2160
export function compose(photo, f, info) {
  if (!f.h) return photo; const [rx, ry, rw, rh] = f.r, k = Math.min(2, Math.max(1, photo.width / rw)), c = document.createElement('canvas'); c.width = Math.round(1080 * k); c.height = Math.round(f.h * k);
  const x = c.getContext('2d'), s = Math.max(rw * k / photo.width, rh * k / photo.height), w = rw * k / s, h = rh * k / s; x.imageSmoothingQuality = 'high'; x.drawImage(photo, (photo.width - w) / 2, (photo.height - h) / 2, w, h, rx * k, ry * k, rw * k, rh * k);
  x.drawImage(paint(f, c.width, info), 0, 0); return c;
}
