// Các thanh chỉnh: mỗi mục một số 0..100 (cằm từ -50 đến 50). Ở đây chỉ có dữ liệu, không vẽ gì.
import { SHAPE } from './face.js';

export const TABS = [
  ['mat', 'Mặt', [['slim', 'Thon mặt'], ['jaw', 'Hàm'], ['cheek', 'Gò má'], ['chin', 'Cằm', -50], ['fore', 'Trán'], ['eye', 'Mắt'], ['nose', 'Mũi'], ['lip', 'Môi'], ['smile', 'Khóe cười']]],
  ['da', 'Da', [['smooth', 'Mịn'], ['spot', 'Mụn'], ['bag', 'Quầng mắt'], ['shine', 'Bóng dầu'], ['even', 'Đều màu'], ['bright', 'Sáng da'], ['clear', 'Mắt, răng']]],
  ['trang', 'Trang điểm', [['mLip', 'Son'], ['mBlush', 'Má hồng'], ['mBrow', 'Mày'], ['mLash', 'Mi, viền mắt'], ['mShadow', 'Phấn mắt'], ['mShape', 'Tạo khối']]],
  ['mau', 'Màu', [['look', 'Độ đậm'], ['wb', 'Cân đèn vàng']]],
];
export const COLORS = {
  mLip: [['Hồng đất', '#b4545a'], ['Cam đào', '#d2604f'], ['Đỏ', '#b01f33'], ['Vang', '#7e2632'], ['Hồng', '#cf6783']],
  mBlush: [['Đào', '#ee8b74'], ['Hồng', '#e8788c'], ['Đất', '#c97760']],
  mShadow: [['Nâu', '#8a5a48'], ['Đào', '#d08a70'], ['Vang', '#7a3448']],
};
const zero = Object.fromEntries(TABS.flatMap(t => t[2].map(i => [i[0], 0])));
const make = (o, c = {}) => ({ ...zero, amt: 100, look: 100, wb: 60, mLipC: 0, mBlushC: 0, mShadowC: 0, ...o, ...c });
export const PRESETS = [
  ['goc', 'Gốc', make({ look: 100, wb: 0 })],
  ['tu-nhien', 'Tự nhiên', make({ slim: 35, jaw: 35, cheek: 15, eye: 50, nose: 25, smile: 10, smooth: 50, spot: 75, bag: 55, shine: 55, even: 55, bright: 15, clear: 30 })],
  ['co-dau', 'Cô dâu', make({ slim: 40, jaw: 40, cheek: 20, eye: 60, nose: 35, lip: 15, smile: 15, smooth: 60, spot: 85, bag: 65, shine: 60, even: 65, bright: 25, clear: 40, mLip: 60, mBlush: 50, mBrow: 30, mLash: 60, mShadow: 35, mShape: 30 }, { mShadowC: 1 })],
  ['chu-re', 'Chú rể', make({ slim: 25, jaw: 15, eye: 28, nose: 15, smile: 10, smooth: 35, spot: 75, bag: 60, shine: 70, even: 55, bright: 8, clear: 25, mBrow: 30, mShape: 20 })],
  ['tiec', 'Tiệc tối', make({ slim: 40, jaw: 45, cheek: 25, eye: 60, nose: 35, lip: 15, smile: 10, smooth: 60, spot: 85, bag: 65, shine: 65, even: 65, bright: 18, clear: 45, mLip: 75, mBlush: 40, mBrow: 40, mLash: 80, mShadow: 60, mShape: 50 }, { mLipC: 3, mBlushC: 1, mShadowC: 0 })],
];
export const preset = id => ({ ...PRESETS.find(p => p[0] === id)[2] });
export const minOf = k => k === 'chin' ? -50 : 0;
export const maxOf = k => k === 'chin' ? 50 : 100;
// Thon mặt, hàm, gò má cộng dồn vào cùng một viền: qua 0,7 thì chậm dần, kịch trần hàm hẹp 5 %
export function shapeOf(t) {
  const o = Object.fromEntries(SHAPE.map(k => [k, (t[k] || 0) / 100])), sum = o.slim + o.jaw * 0.96 + o.cheek * 0.35;
  if (sum > 0.7) { const k = (0.7 + 0.30 * (1 - Math.exp(-(sum - 0.7) / 0.30))) / sum; o.slim *= k; o.jaw *= k; o.cheek *= k; } return o;
}
export const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
// đọc lại bộ đã lưu, bỏ những số lạ
export function parse(s) { const base = preset('tu-nhien'); try { const o = JSON.parse(s); for (const k in base) if (Number.isFinite(o[k])) base[k] = Math.min(k.endsWith('C') ? 4 : maxOf(k), Math.max(minOf(k), Math.round(o[k]))); } catch { } for (const k in COLORS) if (!COLORS[k][base[k + 'C']]) base[k + 'C'] = 0; return base; }
