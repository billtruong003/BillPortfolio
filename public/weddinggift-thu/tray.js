// Khay làm đẹp: một hàng món, một thanh kéo, một hàng nhóm. Kéo tới đâu mặt đổi tới đó.
import { TABS, COLORS, PRESETS, preset, minOf, maxOf } from './tune.js';
import { LOOKS } from './filter.js';
import { play } from './touch.js';

const $ = id => document.getElementById(id), el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
const GROUPS = [['bo', 'Có sẵn'], ...TABS.map(t => [t[0], t[1]])], DOT = { goc: '#fff', dao: '#f2b8a8', han: '#b9d6dc', tiec: '#d98a3d' };

export class Tray {
  constructor(o) { Object.assign(this, o); this.open = false; this.tab = 'bo'; this.item = 'amt'; this.who = null; this.pid = o.store.get('preset', 'tu-nhien'); if (!PRESETS.some(p => p[0] === this.pid)) this.pid = ''; }

  get tune() { return this.who?.tune || this.S.tune; }
  write(k, v) { if (this.who) this.who.tune ||= { ...this.S.tune }; const t = this.tune; if (t[k] === v) return; t[k] = v; this.S.ver++; if (!this.who) this.store.set('tune', JSON.stringify(t)); }
  base(k) { if (k === 'amt') return 100; if (k === 'look') return 100; return preset(this.pid || 'tu-nhien')[k] ?? 0; }

  bind() {
    const tabs = $('tabs'); GROUPS.forEach(([id, n]) => { const b = el('button', '', n); b.dataset.tab = id; b.dataset.quiet = ''; b.onclick = () => { play.tick(); this.go(id); }; tabs.append(b); });
    $('retouch').onclick = () => this.open ? this.close() : this.show(); $('trayx').onclick = () => this.close();
    $('who').onclick = () => { play.tick(); this.who = null; this.draw(); };
    const s = $('dial'), at = e => { const r = s.getBoundingClientRect(), lo = minOf(this.item), hi = maxOf(this.item), b = this.base(this.item); let v = Math.round(lo + (hi - lo) * Math.min(1, Math.max(0, (e.clientX - r.left - 14) / (r.width - 28)))); if (Math.abs(v - b) <= 2) v = b; if (lo < 0 && Math.abs(v) <= 2) v = 0; const old = this.val(); if (v === old) return; if ((v === b) !== (old === b) && v === b || v === lo || v === hi) play.tick(); this.write(this.item, v); this.paintDial(); };
    let on = false, last = 0;
    s.addEventListener('pointerdown', e => { const n = performance.now(); if (n - last < 320) { last = 0; play.off(); this.write(this.item, this.base(this.item)); return this.paintDial(); } last = n; on = true; s.setPointerCapture(e.pointerId); s.classList.add('on'); at(e); });      // chạm hai lần: về mức gốc
    s.addEventListener('pointermove', e => { if (on) { at(e); last = 0; } }); for (const n of ['pointerup', 'pointercancel']) s.addEventListener(n, () => { on = false; s.classList.remove('on'); });
    s.addEventListener('keydown', e => { const d = { ArrowLeft: -2, ArrowRight: 2, ArrowDown: -2, ArrowUp: 2 }[e.key]; if (!d) return; e.preventDefault(); e.stopPropagation(); this.write(this.item, Math.min(maxOf(this.item), Math.max(minOf(this.item), this.val() + d))); this.paintDial(); });
  }
  val() { return this.tune[this.item] ?? this.base(this.item); }
  show() { this.open = true; document.body.classList.add('tuning'); $('tray').hidden = false; play.on(); this.go(this.tab); if (this.faces().length > 1) this.toast('Chạm vào mặt ai để chỉnh riêng người đó'); }
  close() { if (!this.open) return; this.open = false; document.body.classList.remove('tuning'); $('tray').hidden = true; play.off(); }
  pick(f) { this.who = this.who === f ? null : f; this.draw(); }
  go(id) { this.tab = id; const t = TABS.find(x => x[0] === id); this.item = id === 'bo' ? 'amt' : id === 'mau' ? 'look' : t[2][0][0]; this.draw(); $('items').scrollLeft = 0; }

  draw() {
    if (!this.open) return; if (this.who && !this.faces().includes(this.who)) this.who = null;
    $('who').hidden = !this.who; for (const b of $('tabs').children) b.setAttribute('aria-pressed', b.dataset.tab === this.tab);
    const list = $('items'), add = (label, on, fn, dot) => { const b = el('button'); b.dataset.quiet = ''; if (dot) { const i = el('i'); i.style.background = dot; b.append(i); } b.append(el('span', '', label)); b.setAttribute('aria-pressed', on); b.onclick = () => { play.tick(); fn(); }; list.append(b); return b; }, x = list.scrollLeft;
    list.replaceChildren();
    if (this.tab === 'bo') PRESETS.forEach(([id, n]) => add(n, id === this.pid, () => { this.pid = id; const keep = { look: this.S.tune.look, wb: this.S.tune.wb }, t = { ...preset(id), ...keep, amt: 100 }; if (this.who) this.who.tune = t; else { this.S.tune = t; for (const f of this.faces()) delete f.tune; this.store.set('tune', JSON.stringify(t)); this.store.set('preset', id); } this.S.ver++; this.draw(); }));
    else if (this.tab === 'mau') { this.who = null; for (const k in DOT) add(LOOKS[k].name, this.item === 'look' && this.filter.look === k, () => { this.item = 'look'; this.setLook(k); }, DOT[k]); add('Cân đèn vàng', this.item === 'wb', () => { this.item = 'wb'; this.draw(); }); }
    else TABS.find(t => t[0] === this.tab)[2].forEach(([k, n]) => { const b = add(n, this.item === k, () => { this.item = k; this.draw(); }); b.dataset.k = k; });
    list.scrollLeft = x; const cur = list.querySelector('[aria-pressed=true]'); if (cur) { const a = cur.offsetLeft - 16, b = cur.offsetLeft + cur.offsetWidth + 16 - list.clientWidth; if (list.scrollLeft > a) list.scrollLeft = a; else if (list.scrollLeft < b) list.scrollLeft = b; }
    const c = $('colors'), set = COLORS[this.item]; c.replaceChildren(); c.hidden = !set; set?.forEach(([n, h], i) => { const b = el('button'); b.dataset.quiet = ''; b.style.setProperty('--c', h); b.setAttribute('aria-label', n); b.setAttribute('aria-pressed', (this.tune[this.item + 'C'] || 0) === i); b.onclick = () => { play.tick(); this.write(this.item + 'C', i); if (!this.val()) this.write(this.item, 60); this.draw(); }; c.append(b); });
    this.paintDial();
  }
  paintDial() {
    const lo = minOf(this.item), hi = maxOf(this.item), p = v => (v - lo) / (hi - lo) * 100, v = this.val(), s = $('dial'), z = p(Math.max(lo, 0)), o = this.item === 'amt' && this.pid === 'goc' || this.item === 'look' && this.filter.look === 'goc';
    s.style.setProperty('--v', p(v)); s.style.setProperty('--a', Math.min(z, p(v))); s.style.setProperty('--w', Math.abs(p(v) - z)); s.style.setProperty('--n', p(this.base(this.item))); s.classList.toggle('off', o); $('dialv').textContent = Math.round(v);
    for (const [k, x] of [['valuemin', lo], ['valuemax', hi], ['valuenow', v]]) s.setAttribute('aria-' + k, x);
    for (const b of $('items').children) if (b.dataset.k) b.classList.toggle('has', !!this.tune[b.dataset.k]);
  }
}
