/* Biểu đồ SVG tự vẽ, không dùng thư viện ngoài. */
(function (root) {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs, text) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (text !== undefined) e.textContent = text; return e; };
  const tip = () => document.getElementById('tip');
  function hover(target, lines) {
    const show = ev => {
      const t = tip(); t.replaceChildren(...lines.map((l, i) => { const d = document.createElement('div'); d.textContent = l; if (!i) d.className = 'th'; return d; }));
      t.style.display = 'block';
      const b = target.getBoundingClientRect(), x = ev.clientX || b.left + b.width / 2, y = ev.clientY || b.top;
      t.style.left = Math.max(6, Math.min(x + 12, innerWidth - t.offsetWidth - 8)) + 'px';
      t.style.top = Math.max(6, y - t.offsetHeight - 10) + 'px';
    };
    target.addEventListener('pointermove', show); target.addEventListener('pointerdown', show);
    target.addEventListener('pointerleave', () => { tip().style.display = 'none'; });
  }
  function ticks(lo, hi, n) {
    const raw = (hi - lo) / n || 1, mag = Math.pow(10, Math.floor(Math.log10(raw))), step = [1, 2, 2.5, 5, 10].map(k => k * mag).find(s => s >= raw);
    const out = []; for (let v = Math.ceil(lo / step - 1e-9) * step; v <= hi + step * 1e-6; v += step) out.push(Math.abs(v) < step * 1e-9 ? 0 : v);
    return out;
  }
  const base = (label, W, H) => el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': label });

  /* Cột theo năm: xanh khi dương, đỏ khi âm. */
  function bars(o) {
    const W = o.width, H = 250, L = 54, R = 8, T = 12, B = 26, svg = base(o.label, W, H);
    const lo = Math.min(0, ...o.values), hi = Math.max(0, ...o.values), tk = ticks(lo, hi, 5);
    const min = Math.min(lo, tk[0]), max = Math.max(hi, tk[tk.length - 1]), y = v => T + (max - v) / (max - min || 1) * (H - T - B);
    tk.forEach(v => { svg.append(el('line', { x1: L, x2: W - R, y1: y(v), y2: y(v), class: v === 0 ? 'axis' : 'grid' }), el('text', { x: L - 6, y: y(v) + 4, class: 'tick', 'text-anchor': 'end' }, o.fmt(v))); });
    const slot = (W - L - R) / o.values.length, bw = Math.min(24, Math.max(2, slot - 2)), every = Math.ceil(38 / slot);
    o.values.forEach((v, i) => {
      const x = L + slot * i + (slot - bw) / 2, h = Math.abs(y(v) - y(0)), r = Math.min(4, bw / 2, h), up = v >= 0, y0 = y(0), s = up ? -1 : 1;
      if (h > 0.2) svg.append(el('path', { class: up ? 'pos' : 'neg', d: `M${x},${y0} v${s * (h - r)} q0,${s * r} ${r},${s * r} h${bw - 2 * r} q${r},0 ${r},${-s * r} v${-s * (h - r)} z` }));
      if (i % every === 0) svg.append(el('text', { x: L + slot * (i + 0.5), y: H - 8, class: 'tick', 'text-anchor': 'middle' }, o.years[i]));
      const hit = el('rect', { x: L + slot * i, y: T, width: slot, height: H - T - B, fill: 'transparent' }); hover(hit, o.tips(i)); svg.append(hit);
    });
    return svg;
  }

  /* Đường DSCR kèm vạch 1,0 (vừa đủ trả nợ). */
  function line(o) {
    const W = o.width, H = 210, L = 54, R = 14, T = 14, B = 26, svg = base(o.label, W, H);
    const lo = Math.min(1, ...o.values), hi = Math.max(1, ...o.values), pad = (hi - lo) * 0.12 || 0.1, min = lo - pad, max = hi + pad;
    const n = o.values.length, x = i => n === 1 ? (L + W - R) / 2 : L + 10 + (W - L - R - 20) * i / (n - 1), y = v => T + (max - v) / (max - min) * (H - T - B);
    ticks(min, max, 4).forEach(v => { if (Math.abs(y(v) - y(1)) > 9) svg.append(el('line', { x1: L, x2: W - R, y1: y(v), y2: y(v), class: 'grid' }), el('text', { x: L - 6, y: y(v) + 4, class: 'tick', 'text-anchor': 'end' }, o.fmt(v))); });
    svg.append(el('line', { x1: L, x2: W - R, y1: y(1), y2: y(1), class: 'ref' }), el('text', { x: L - 6, y: y(1) + 4, class: 'tick strong', 'text-anchor': 'end' }, o.fmt(1)));
    svg.append(el('path', { class: 'ln', d: o.values.map((v, i) => (i ? 'L' : 'M') + x(i) + ',' + y(v)).join('') }));
    const slot = n > 1 ? x(1) - x(0) : 60, every = Math.ceil(38 / slot);
    o.values.forEach((v, i) => {
      svg.append(el('circle', { cx: x(i), cy: y(v), r: 4, class: 'dot' }));
      if (i % every === 0) svg.append(el('text', { x: x(i), y: H - 8, class: 'tick', 'text-anchor': 'middle' }, o.years[i]));
      const hit = el('rect', { x: x(i) - slot / 2, y: T, width: slot, height: H - T - B, fill: 'transparent' }); hover(hit, o.tips(i)); svg.append(hit);
    });
    return svg;
  }

  /* Thanh độ nhạy: mỗi biến có hai đầu ứng với giảm và tăng. */
  function tornado(o) {
    const W = o.width, RH = 34, L = Math.min(170, W * 0.36), R = 14, T = 8, H = T + RH * o.rows.length + 26, svg = base(o.label, W, H);
    const all = o.rows.flatMap(r => [r.lo, r.hi]).concat(o.base).filter(v => v !== null), a = Math.min(...all), b = Math.max(...all), pad = (b - a) * 0.16 || 0.01;
    const min = a - pad, max = b + pad, x = v => L + (v - min) / (max - min) * (W - L - R);
    ticks(min, max, W < 480 ? 3 : 6).forEach(v => svg.append(el('line', { x1: x(v), x2: x(v), y1: T, y2: H - 24, class: 'grid' }), el('text', { x: x(v), y: H - 8, class: 'tick', 'text-anchor': 'middle' }, o.fmt(v))));
    o.rows.forEach((r, i) => {
      const y = T + RH * i + 8;
      svg.append(el('text', { x: L - 8, y: y + 13, class: 'lab', 'text-anchor': 'end' }, r.label));
      [['lo', 'dn'], ['hi', 'up']].forEach(([k, c]) => {
        if (r[k] === null) return;
        const p = x(r[k]), q = x(o.base), w = Math.abs(p - q); if (w < 0.5) return;
        const rr = Math.min(4, w), s = p < q ? -1 : 1, g = q + s;
        svg.append(el('path', { class: c, d: `M${g},${y} h${s * (w - rr)} q${s * rr},0 ${s * rr},${rr} v${18 - 2 * rr} q0,${rr} ${-s * rr},${rr} h${-s * (w - rr)} z` }));
      });
      const hit = el('rect', { x: L, y: y - 6, width: W - L - R, height: RH, fill: 'transparent' }); hover(hit, o.tips(r)); svg.append(hit);
    });
    svg.append(el('line', { x1: x(o.base), x2: x(o.base), y1: T, y2: H - 24, class: 'ref' }));
    return svg;
  }
  /* Đường cong phân phối chuẩn, đánh dấu các mức Pxx. */
  function bell(o) {
    const W = o.width, H = 260, L = 16, R = 16, T = 48, B = 28, svg = base(o.label, W, H), min = o.mean - 3.2 * o.sd, max = o.mean + 3.2 * o.sd;
    const x = v => L + (v - min) / (max - min) * (W - L - R), g = v => Math.exp(-0.5 * ((v - o.mean) / o.sd) ** 2), y = v => T + (1 - g(v)) * (H - T - B);
    ticks(min, max, W < 480 ? 4 : 8).forEach(v => { if (v >= min && v <= max) svg.append(el('text', { x: x(v), y: H - 8, class: 'tick', 'text-anchor': 'middle' }, o.fmt(v))); });
    svg.append(el('line', { x1: L, x2: W - R, y1: H - B, y2: H - B, class: 'axis' }));
    let d = ''; for (let i = 0; i <= 120; i++) { const v = min + (max - min) * i / 120; d += (i ? 'L' : 'M') + x(v) + ',' + y(v); }
    svg.append(el('path', { class: 'ln', d }));
    o.points.forEach(p => {
      const mid = p.x === o.mean;
      svg.append(el('line', { x1: x(p.x), x2: x(p.x), y1: y(p.x), y2: H - B, class: p.on ? 'ref' : 'axis' }), el('circle', { cx: x(p.x), cy: y(p.x), r: p.on ? 6 : 4, class: 'dot' }),
        el('text', { x: x(p.x) - (mid ? 0 : 9), y: y(p.x) - (mid ? 12 : 4), class: p.on ? 'lab strong' : 'lab', 'text-anchor': mid ? 'middle' : 'end' }, p.name));
      const hit = el('circle', { cx: x(p.x), cy: y(p.x), r: 16, fill: 'transparent' }); hover(hit, p.tips); svg.append(hit);
    });
    return svg;
  }
  root.SolarCharts = { bars, line, tornado, bell };
})(window);
