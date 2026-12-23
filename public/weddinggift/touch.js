// Phản hồi chạm: chạm xuống là nút lún và kêu ngay, không đợi nhấc tay.
// Hình và tiếng là chính. Rung: Android dùng vibrate, iPhone dùng công tắc ẩn (chỉ ăn khi ngón tay bấm thật, vuốt thì không rung).
let ac, on = true, last = 0;
const canBuzz = 'vibrate' in navigator, ios = !canBuzz && navigator.maxTouchPoints > 1;
export const sound = { get on() { return on; }, set on(v) { on = v; } };
export const buzz = p => { if (canBuzz && navigator.userActivation?.hasBeenActive) navigator.vibrate(p); };

function ctx() { if (!ac) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; ac = new C({ latencyHint: 'interactive' }); } if (ac.state === 'suspended') ac.resume(); return ac; }
function tone(f0, f1, dur, vol, type = 'sine', at = 0) {
  const a = on && ctx(); if (!a) return; const t = a.currentTime + at, o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, vol, freq, at = 0) {
  const a = on && ctx(); if (!a) return; const n = Math.ceil(a.sampleRate * dur), b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3;
  const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); s.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; g.gain.value = vol; s.connect(f).connect(g).connect(a.destination); s.start(a.currentTime + at);
}
export const play = {
  down() { tone(420, 260, 0.045, 0.10); }, tick() { const t = performance.now(); if (t - last < 24) return; last = t; tone(1500, 1100, 0.018, 0.05); buzz(6); },
  on() { tone(520, 780, 0.08, 0.09); }, off() { tone(620, 380, 0.08, 0.08); }, count(n) { tone(n === 1 ? 880 : 587, n === 1 ? 870 : 580, 0.13, 0.12, 'triangle'); buzz(10); },
  shutter() { noise(0.05, 0.6, 2600); noise(0.07, 0.5, 1500, 0.075); buzz([12, 50, 18]); }, kiss() { tone(700, 1500, 0.07, 0.09); noise(0.04, 0.16, 3400, 0.05); buzz(8); },
  squeak() { tone(640, 1250, 0.07, 0.10, 'triangle'); tone(1250, 760, 0.10, 0.09, 'triangle', 0.075); buzz(8); }, drop() { tone(180, 90, 0.12, 0.22); buzz(14); }, save() { [523, 659, 784].forEach((f, i) => tone(f, f, 0.16, 0.08, 'triangle', i * 0.07)); buzz([10, 60, 16]); },
};

export function ring(x, y, big) { const r = document.createElement('i'); r.className = 'ring' + (big ? ' big' : ''); r.style.left = x + 'px'; r.style.top = y + 'px'; document.body.append(r); r.addEventListener('animationend', () => r.remove()); setTimeout(() => r.remove(), 900); }

export function install(sel = 'button,label.btn') {
  const held = new Map(), free = e => { const b = held.get(e.pointerId); if (b) { held.delete(e.pointerId); b.classList.remove('dn'); } };
  addEventListener('pointerdown', e => { const b = e.target.closest?.(sel); if (!b || b.disabled) return; b.classList.add('dn'); held.set(e.pointerId, b); if (!('quiet' in b.dataset)) { play.down(); buzz(8); } }, { capture: true, passive: true });
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, free, { capture: true, passive: true });
  addEventListener('pointermove', e => { const b = held.get(e.pointerId); if (!b) return; const r = b.getBoundingClientRect(), m = 24; b.classList.toggle('dn', e.clientX > r.left - m && e.clientX < r.right + m && e.clientY > r.top - m && e.clientY < r.bottom + m); }, { capture: true, passive: true });
  document.addEventListener('touchstart', () => { }, { passive: true });
  if (ios) document.querySelectorAll('button').forEach(tap);
}
export function tap(b) {             // công tắc ẩn phủ lên nút, iPhone rung khi bấm trúng
  if (!ios || b.querySelector('.hx')) return; const l = document.createElement('label'), i = document.createElement('input'); l.className = 'hx'; i.type = 'checkbox'; i.setAttribute('switch', ''); i.tabIndex = -1; l.setAttribute('aria-hidden', 'true'); i.addEventListener('click', e => e.stopPropagation()); l.append(i); b.append(l);
}
