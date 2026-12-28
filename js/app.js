(function () {
  'use strict';
  const E = window.SolarEngine, F = window.SolarFields, C = window.SolarCharts;
  const $ = id => document.getElementById(id);
  const h = (tag, props, ...kids) => {
    const e = document.createElement(tag);
    for (const k in props || {}) {
      if (k === 'class') e.className = props[k];
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), props[k]);
      else if (k.startsWith('aria-') && props[k] !== undefined) e.setAttribute(k, props[k]);
      else if (props[k] !== undefined && props[k] !== false) e.setAttribute(k, props[k] === true ? '' : props[k]);
    }
    kids.flat().forEach(x => x !== null && x !== undefined && e.append(x));
    return e;
  };
  const nf = {}, num = (v, d) => (nf[d] = nf[d] || new Intl.NumberFormat('vi-VN', { minimumFractionDigits: d, maximumFractionDigits: d })).format(Math.abs(v) < 0.5 * Math.pow(10, -d) ? 0 : v);
  const inputText = v => new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 6 }).format(v);
  const yearText = v => String(v);
  const pct = (v, d = 2) => v === null ? 'Không có' : num(v * 100, d) + '%';
  const x2 = v => v === null ? 'Không có' : num(v, 2);
  const usd = (v, p) => '≈ ' + num(v * 1000 / p.fx, 1) + ' triệu USD';
  const isYear = f => f.key === 'cod' || f.key === 'costBase';

  // ---- Danh mục chỉ tiêu, dùng chung cho bảng so sánh và file Excel ----
  window.SolarMetrics = [
    { label: 'Công suất DC', unit: 'MWp', xunit: 'MWp', fmt: '#,##0.00', get: (r, p) => p.mwp, d: 2 },
    { label: 'Tổng vốn đầu tư, gồm lãi vay xây dựng', unit: 'tỷ đồng', xunit: 'tỷ đồng', fmt: '#,##0.0', get: r => r.total, d: 1 },
    { label: 'Tổng vốn đầu tư', unit: 'triệu USD', xunit: 'triệu USD', fmt: '#,##0.0', get: (r, p) => r.total * 1000 / p.fx, d: 1 },
    { label: 'Suất đầu tư', unit: 'triệu USD/MWp', xunit: 'triệu USD/MWp', fmt: '0.000', get: (r, p) => r.total * 1000 / p.fx / p.mwp, d: 3 },
    { label: 'Giá PPA năm đầu', unit: 'đ/kWh', xunit: 'đ/kWh', fmt: '#,##0.00', get: (r, p) => p.price, d: 2 },
    { label: 'Sản lượng năm đầu', unit: 'GWh', xunit: 'GWh', fmt: '#,##0.00', get: r => r.rows[0].energy, d: 2 },
    { label: 'Doanh thu năm đầu', unit: 'tỷ đồng', xunit: 'tỷ đồng', fmt: '#,##0.0', get: r => r.rows[0].revenue, d: 1 },
    { label: 'IRR dự án sau thuế', unit: '%', xunit: '', fmt: '0.00%', get: r => r.irrProj, pct: true, key: true },
    { label: 'IRR vốn chủ sau thuế', unit: '%', xunit: '', fmt: '0.00%', get: r => r.irrEq, pct: true, key: true },
    { label: 'NPV dự án', unit: 'tỷ đồng', xunit: 'tỷ đồng', fmt: '#,##0.0;-#,##0.0', get: r => r.npvProj, d: 1 },
    { label: 'NPV vốn chủ', unit: 'tỷ đồng', xunit: 'tỷ đồng', fmt: '#,##0.0;-#,##0.0', get: r => r.npvEq, d: 1 },
    { label: 'DSCR thấp nhất', unit: 'lần', xunit: 'lần', fmt: '0.00', get: r => r.dscrMin, d: 2, key: true },
    { label: 'DSCR bình quân', unit: 'lần', xunit: 'lần', fmt: '0.00', get: r => r.dscrAvg, d: 2 },
    { label: 'LLCR', unit: 'lần', xunit: 'lần', fmt: '0.00', get: r => r.llcr, d: 2 },
    { label: 'Hoàn vốn chủ', unit: 'năm vận hành', xunit: 'năm vận hành', fmt: '0.0', get: r => r.paybackEq, d: 1 },
    { label: 'Hoàn vốn dự án', unit: 'năm vận hành', xunit: 'năm vận hành', fmt: '0.0', get: r => r.paybackProj, d: 1 },
    { label: 'Giá thành điện (LCOE), chưa thuế', unit: 'đ/kWh', xunit: 'đ/kWh', fmt: '#,##0', get: r => r.lcoe, d: 0 },
    { label: 'Vốn chủ phải bù khi vận hành', unit: 'tỷ đồng', xunit: 'tỷ đồng', fmt: '#,##0.0', get: r => r.shortfall, d: 1 }
  ];
  // ---- Bảng dòng tiền ----
  window.SolarTable = r => {
    const nc = r.spend.length, pre = v => Array(nc).fill(v), row = k => pre(null).concat(r.rows.map(x => x[k]));
    let c = 0; const cum = r.eq.map(v => (c += v));
    return { years: r.eq.map((_, i) => r.firstYear + i), lines: [
      { label: 'Sản lượng (GWh)', values: row('energy'), plain: true }, { label: 'Giá bán (đ/kWh)', values: row('price'), plain: true },
      { label: 'Doanh thu', values: row('revenue'), strong: true }, { label: 'O&M', values: row('om') }, { label: 'Bảo hiểm, thuê đất, khác', values: row('other') },
      { label: 'Tháo dỡ', values: row('decom') }, { label: 'EBITDA', values: row('ebitda'), strong: true }, { label: 'Khấu hao', values: row('dep') },
      { label: 'Lãi vay', values: row('interest') }, { label: 'Lợi nhuận trước thuế', values: row('pbt') }, { label: 'Thu nhập tính thuế', values: row('taxable') },
      { label: 'Thuế suất thực tế', values: row('taxRate'), pct: true, xfmt: '0.0%' }, { label: 'Thuế TNDN', values: row('tax') },
      { label: 'Tăng vốn lưu động', values: row('dWc') }, { label: 'Tiền sẵn trả nợ (CFADS)', values: row('cfads'), strong: true }, { label: 'Dư nợ đầu năm', values: row('opening') },
      { label: 'Trả gốc', values: row('principal') }, { label: 'DSCR (lần)', values: row('dscr'), plain: true, d: 2, xfmt: '0.00' }, { label: 'Thay thiết bị', values: row('replace') },
      { label: 'Dòng tiền dự án', values: r.proj, strong: true }, { label: 'Dòng tiền vốn chủ', values: r.eq, strong: true }, { label: 'Vốn chủ lũy kế', values: cum }
    ] };
  };

  // ---- Trạng thái ----
  const KEY = 'solar-farm-v1', fresh = () => Object.assign({}, E.DEFAULTS);
  let S = { projects: [fresh()], cur: 0, level: 'quick', view: 'overview', step: 10, money: 'vnd', seek: { variable: 'price', metric: 'irrEq', target: '12' } }, undo = null, canSave = true;
  try {
    const d = JSON.parse(localStorage.getItem(KEY));
    if (d && Array.isArray(d.projects) && d.projects.length) { S.projects = d.projects.slice(0, 50).map(p => F.sanitize(p, E.DEFAULTS).project); S.cur = Math.max(0, Math.min(d.cur | 0, S.projects.length - 1)); S.level = d.level === 'full' ? 'full' : 'quick'; }
  } catch (e) { /* trình duyệt chặn lưu trữ: vẫn chạy với dự án mẫu */ }
  const P = () => S.projects[S.cur];
  function persist() { try { localStorage.setItem(KEY, JSON.stringify({ projects: S.projects, cur: S.cur, level: S.level })); } catch (e) { if (canSave) { canSave = false; toast('Trình duyệt không cho lưu tự động. Bấm “Lưu dự án” để giữ số liệu.'); } } }
  let timer;
  function toast(msg, action) {
    clearTimeout(timer); const t = $('toast');
    t.replaceChildren(h('span', {}, msg), action ? h('button', { type: 'button', onclick: () => { t.className = ''; action.run(); } }, action.label) : '');
    t.className = 'on'; timer = setTimeout(() => { t.className = ''; }, action ? 9000 : 6000);
  }

  // ---- Ô nhập ----
  const openGroups = new Set(['project', 'energy', 'unc', 'price', 'capex', 'debt', 'opex']);
  function hintFor(f, p) { return f.ceiling ? `Giá trần 2026 cho loại này: ${num(E.ceilingPrice(p), 2)} đ/kWh.` : f.hint; }
  function renderForm() {
    const p = P(), form = $('form'); form.replaceChildren();
    for (const g of F.GROUPS) {
      const fs = g.fields.filter(f => (S.level === 'full' || f.quick) && (!f.show || f.show(p)));
      if (!fs.length) continue;
      form.append(h('details', { open: openGroups.has(g.id), 'data-g': g.id, ontoggle: ev => ev.target.open ? openGroups.add(g.id) : openGroups.delete(g.id) }, h('summary', {}, g.title), h('div', { class: 'fields' }, fs.map(f => field(f, p)))));
    }
    document.querySelectorAll('[data-level]').forEach(b => b.setAttribute('aria-pressed', b.dataset.level === S.level));
  }
  function field(f, p) {
    const id = 'f-' + f.key, hid = 'h-' + f.key, hint = hintFor(f, p);
    let c;
    if (f.options) c = h('select', { id, 'aria-describedby': hint && hid, onchange: ev => { p[f.key] = f.options[ev.target.selectedIndex][0]; changed(f, true); } }, f.options.map(o => h('option', { selected: o[0] === p[f.key] }, o[1])));
    else if (f.text) c = h('input', { id, type: 'text', maxlength: 80, value: p[f.key], oninput: ev => { p[f.key] = ev.target.value.trim() || 'Chưa đặt tên'; changed(f); } });
    else {
      const show = v => isYear(f) ? yearText(v) : inputText(v);
      c = h('input', { id, type: 'text', inputmode: f.min < 0 ? 'text' : 'decimal', value: show(p[f.key]), 'aria-describedby': hid,
        oninput: ev => { const v = F.parseNumber(ev.target.value, f); mark(ev.target, f, v === null); if (v !== null) { p[f.key] = v; changed(f); } },
        onblur: ev => { ev.target.value = show(p[f.key]); mark(ev.target, f, false); },
        onchange: () => { if (f.key === 'conYears') changed(f, true); } });
    }
    return h('div', { class: 'field' + (f.text ? ' wide' : '') }, h('label', { for: id }, f.label), h('div', { class: 'ctl' }, c, f.unit ? h('span', { class: 'unit' }, f.unit) : null), f.text ? null : h('p', { class: 'hint', id: hid }, hint || ''));
  }
  function mark(input, f, bad) {
    input.setAttribute('aria-invalid', bad); const e = $('h-' + f.key);
    e.textContent = bad ? `Cần số ${f.int ? 'nguyên ' : ''}từ ${isYear(f) ? f.min : inputText(f.min)} đến ${isYear(f) ? f.max : inputText(f.max)}. App đang giữ giá trị cũ.` : hintFor(f, P()) || '';
    e.classList.toggle('err', bad);
  }
  let raf;
  function changed(f, rebuild) {
    if (rebuild) { const a = document.activeElement && document.activeElement.id; renderForm(); if (a && $(a)) $(a).focus(); }
    if (f.key === 'name') renderTabs();
    persist(); cancelAnimationFrame(raf); raf = requestAnimationFrame(renderResults);
  }

  // ---- Kết quả ----
  function notes(p, r) {
    const out = [], add = t => out.push(t), top = E.ceilingPrice(p);
    if (p.price > top + 0.005) add(`Giá PPA đang cao hơn giá trần 2026 (${num(top, 2)} đ/kWh) là ${num(p.price - top, 2)} đ/kWh.`);
    if (r.shortfall > 0.005) { const y = r.shortYears; add(`Vốn chủ phải bù thêm ${num(r.shortfall, 1)} tỷ đồng trong ${y.length > 4 ? y.length + ' năm vận hành' : 'năm ' + y.join(', ')}, vì tiền thu về không đủ trả nợ và thay thiết bị.`); }
    if (p.bess === 'yes' && (p.bessMw < 0.1 * p.mwac - 1e-9 || p.bessMwh < 2 * p.bessMw - 1e-9)) add('Pin lưu trữ nhỏ hơn mức dùng để lập khung giá có pin (tối thiểu 10% công suất, 2 giờ).');
    if (p.life > p.ppaYears) add(`Dự án chạy lâu hơn PPA ${p.life - p.ppaYears} năm. Doanh thu các năm này tính bằng ${inputText(p.postPct)}% giá cuối PPA.`);
    if (p.ppaYears > 20) add('Thông tư 12/2025 tính giá điện mặt trời theo đời kinh tế 20 năm. PPA dài hơn cần được bên mua chấp thuận.');
    const zero = []; if (!E.leaseAt(p, p.life)) zero.push(p.type === 'floating' ? 'thuê mặt nước' : 'thuê đất'); if (!p.decom) zero.push('tháo dỡ'); if (p.bess === 'yes' && (!p.bessYear || !p.bessUnit)) zero.push('thay pin lưu trữ');
    if (zero.length) add('Đang để bằng 0: ' + zero.join(', ') + '.');
    if (p.conYears > 1) { const s = p.con1 + p.con2 + (p.conYears > 2 ? p.con3 : 0); if (Math.abs(s - 100) > 0.01) add(`Tổng tỷ lệ giải ngân đang là ${inputText(s)}%. App tự quy về 100%.`); }
    if (p.energyCase !== 'p50') add(`Đang tính theo sản lượng ${p.energyCase.toUpperCase()}, bằng ${num(E.energyFactor(p, p.energyCase) / E.energyFactor(p, 'p50') * 100, 1)}% P50.`);
    return out;
  }
  function kpi(label, value, sub, big) { return h('div', { class: 'kpi' + (big ? ' big' : '') }, h('span', { class: 'kl' }, label), h('strong', {}, value), h('span', { class: 'ks' }, sub || '')); }
  function renderResults() {
    const p = P(), r = E.run(p);
    $('pname').textContent = p.name;
    $('kpis').replaceChildren(
      kpi('IRR vốn chủ', pct(r.irrEq), 'sau thuế', true), kpi('IRR dự án', pct(r.irrProj), 'sau thuế', true),
      kpi('DSCR thấp nhất', x2(r.dscrMin), r.dscrAvg === null ? 'không vay' : 'bình quân ' + x2(r.dscrAvg), true),
      kpi('Hoàn vốn chủ', r.paybackEq === null ? 'Chưa hoàn' : num(r.paybackEq, 1) + ' năm', 'tính từ khi vận hành', true),
      kpi('NPV vốn chủ', num(r.npvEq, 1) + ' tỷ đồng', usd(r.npvEq, p) + `, chiết khấu ${inputText(p.discEq)}%`), kpi('NPV dự án', num(r.npvProj, 1) + ' tỷ đồng', usd(r.npvProj, p) + `, chiết khấu ${num(r.discProj, 2)}%`),
      kpi('Tổng vốn đầu tư', num(r.total, 1) + ' tỷ đồng', usd(r.total, p)), kpi('Giá thành điện (LCOE)', num(r.lcoe, 0) + ' đ/kWh', '≈ ' + num(r.lcoe / p.fx * 100, 2) + ' US cent, chưa thuế'));
    const ns = notes(p, r);
    $('notes').replaceChildren(ns.length ? h('details', { open: true }, h('summary', {}, 'Điểm cần xem'), h('ul', {}, ns.map(t => h('li', {}, t)))) : '');
    renderView(p, r);
  }
  const VIEWS = [['overview', 'Tổng quan'], ['basis', 'Đầu vào tính ra'], ['prob', 'P50 – P90'], ['cash', 'Dòng tiền'], ['sens', 'Độ nhạy'], ['seek', 'Tìm ngược'], ['compare', 'So sánh dự án'], ['method', 'Cách tính']];
  function renderView(p, r) {
    $('views').replaceChildren(...VIEWS.map(v => h('button', { type: 'button', 'aria-pressed': S.view === v[0], onclick: () => { S.view = v[0]; renderResults(); } }, v[1])));
    $('view').replaceChildren(...({ overview, basis, prob, cash, sens, seek, compare, method })[S.view](p, r).filter(Boolean));
  }
  const width = () => Math.max(300, Math.min(900, $('view').clientWidth - 34));
  const card = (title, sub, ...kids) => h('section', { class: 'card' }, h('h3', {}, title), sub ? h('p', { class: 'sub' }, sub) : null, ...kids);
  const table = (heads, rows, cls) => h('div', { class: 'scroll', tabindex: 0, role: 'region', 'aria-label': 'Bảng số liệu, cuộn ngang được' }, h('table', { class: cls || '' }, h('thead', {}, h('tr', {}, heads.map(x => h('th', { scope: 'col' }, x)))), h('tbody', {}, rows)));
  const tr = (label, cells, strong) => h('tr', { class: strong ? 'strong' : '' }, h('th', { scope: 'row' }, label), cells.map(c => h('td', {}, c)));

  function overview(p, r) {
    const nc = r.spend.length, years = r.eq.map((_, i) => r.firstYear + i); let c = 0; const cum = r.eq.map(v => (c += v)), t = v => num(v, 1) + ' tỷ đồng';
    const ds = r.rows.filter(x => x.dscr !== null), k = r.capex, m = v => [num(v, 1), num(v * 1000 / p.fx, 2), num(v / r.total * 100, 1) + '%'];
    return [
      card('Dòng tiền vốn chủ theo năm', 'Tỷ đồng. Cột đỏ là năm chủ đầu tư phải bỏ tiền ra.', C.bars({ width: width(), label: 'Biểu đồ dòng tiền vốn chủ theo năm', values: r.eq, years, fmt: v => num(v, 0), tips: i => ['Năm ' + years[i], (i < nc ? 'Góp vốn: ' : 'Dòng tiền: ') + t(r.eq[i]), 'Lũy kế: ' + t(cum[i])] })),
      ds.length ? card('Khả năng trả nợ (DSCR)', 'Vạch 1,0 là mức tiền thu về vừa đủ trả nợ.', C.line({ width: width(), label: 'Biểu đồ DSCR theo năm', values: ds.map(x => x.dscr), years: ds.map(x => x.year), fmt: v => num(v, 1), tips: i => ['Năm ' + ds[i].year, 'DSCR: ' + x2(ds[i].dscr), 'Tiền sẵn trả nợ: ' + t(ds[i].cfads), 'Phải trả: ' + t(ds[i].service)] })) : null,
      card('Vốn đầu tư và nguồn vốn', null, table(['Khoản mục', 'Tỷ đồng', 'Triệu USD', 'Tỷ trọng'], [
        k.land ? tr('Bồi thường, hỗ trợ', m(k.land)) : null, tr('Xây dựng', m(k.civil)), tr('Thiết bị', m(k.equip)), tr('Quản lý, tư vấn, khác', m(k.soft)), tr('Dự phòng', m(k.cont)), tr('Lãi vay trong xây dựng', m(r.idc)),
        tr('Tổng vốn đầu tư', m(r.total), true), tr('Vốn vay', m(r.debt)), tr('Vốn chủ sở hữu', m(r.equity))]),
      h('p', { class: 'sub' }, `Chưa gồm khoảng ${num(r.vat, 1)} tỷ đồng thuế GTGT đầu vào phải ứng trước khi được hoàn.`)),
      card('Cả đời dự án', null, table(['Khoản mục', 'Tỷ đồng', 'Triệu USD'], [['Doanh thu', 'revenue'], ['O&M', 'om'], ['Bảo hiểm, thuê đất, khác', 'other'], ['Lãi vay khi vận hành', 'interest'], ['Thuế TNDN', 'tax']].map(x => tr(x[0], m(r.totals[x[1]]).slice(0, 2)))))
    ];
  }
  function prob(p) {
    const u = E.uncertainty(p), LV = ['p50', 'p75', 'p90', 'p95', 'p99'], out = [];
    const rs = LV.map(k => ({ k, name: k.toUpperCase(), r: E.run(Object.assign({}, p, { energyCase: k })) })), mean = rs[0].r.rows[0].energy;
    out.push(card('Hiệu quả theo từng mức sản lượng', `Sai số tổng ${num(u.sigma * 100, 2)}%, tương đương ${num(u.sigma * mean, 2)} GWh. Dòng in đậm là mức đang dùng để tính.`,
      table(['Mức', 'Sản lượng năm đầu (GWh)', 'IRR vốn chủ', 'IRR dự án', 'DSCR thấp nhất', 'NPV vốn chủ (tỷ đồng)'], rs.map(x => tr(x.name, [num(x.r.rows[0].energy, 2), pct(x.r.irrEq), pct(x.r.irrProj), x2(x.r.dscrMin), num(x.r.npvEq, 1)], x.k === p.energyCase)))));
    if (u.sigma > 0) out.push(card('Phân bố sản lượng năm đầu', 'Đường cong phân phối chuẩn. Càng rộng thì sản lượng càng khó đoán.', C.bell({ width: width(), label: 'Phân bố xác suất sản lượng năm đầu', mean, sd: u.sigma * mean, fmt: v => num(v, 0),
      points: ['p50', 'p90', 'p95'].concat(['p75', 'p99'].includes(p.energyCase) ? [p.energyCase] : []).map(k => { const x = rs.find(q => q.k === k), e = x.r.rows[0].energy; return { x: e, name: x.name, on: k === p.energyCase, tips: [x.name + ': ' + num(e, 2) + ' GWh', 'IRR vốn chủ: ' + pct(x.r.irrEq), 'DSCR thấp nhất: ' + x2(x.r.dscrMin)] }; }) })));
    if (u.parts) {
      const sum = Object.values(u.parts).reduce((s, x) => s + x * x, 0);
      out.push(card('Nguồn sai số nào lớn nhất', 'Sai số tổng bằng căn bậc hai của tổng bình phương.' + (p.uncYears > 1 ? ` Biến động thời tiết đã chia cho căn bậc hai của ${p.uncYears} năm.` : ''),
        table(['Nguồn', 'Sai số', 'Tỷ trọng trong sai số tổng'], Object.keys(u.parts).sort((a, b) => u.parts[b] - u.parts[a]).map(k => tr(F.BY[k].label, [num(u.parts[k], 2) + '%', sum ? num(u.parts[k] ** 2 / sum * 100, 1) + '%' : '0%'])).concat(tr('Tổng', [num(u.sigma * 100, 2) + '%', '100%'], true)))));
    }
    return out;
  }
  // Các số app tự tính từ ô nhập, kèm cách tính, để người dùng đối chiếu với dự toán
  function basis(p, r) {
    const i = inputText, t = v => num(v, 1), line = (name, how, v, strong) => h('tr', { class: strong ? 'strong' : '' }, h('th', { scope: 'row' }, name), h('td', { class: 'how' }, how), h('td', {}, v));
    const heads = ['Khoản mục', 'Cách tính', 'Kết quả'], out = [], c = r.capex;
    if (p.capexMode === 'build') {
      const b = E.buildUp(p), sh = r.spend.map((x, k) => `${r.firstYear + k}: ${num(x * 100, 0)}%`).join(', '), xt = 'XD+TB';
      out.push(card('Vốn đầu tư từ khối lượng và đơn giá', 'Tỷ đồng, chưa thuế GTGT.', table(heads, [
        line('Tấm pin', `${i(p.mwp)} MWp × ${i(p.uPv)}`, t(b.pv)), line('Inverter, trạm hợp bộ', `${i(p.mwac)} MWac × ${i(p.uInv)}`, t(b.inv)),
        line('Khung đỡ hoặc phao, neo', `${i(p.mwp)} MWp × ${i(p.uMount)}`, t(b.mount)), line('Cáp, điện, điều khiển, PCCC', `${i(p.mwp)} MWp × ${i(p.uElec)}`, t(b.elec)),
        p.bess === 'yes' ? line('Pin lưu trữ', `${i(p.bessMwh)} MWh × ${i(p.uBess)}`, t(b.bess)) : null, line('Vận chuyển, lắp đặt, thí nghiệm', `${i(p.instPct)}% các khoản trên`, t(b.install)), line('Trạm biến áp, ngăn lộ', 'nhập trực tiếp', t(b.sub)),
        line('Cộng thiết bị (TB)', '', t(c.equip), true),
        line('Móng, đường, nhà điều hành', `${i(p.mwp)} MWp × ${i(p.uCivil)}`, t(b.works)), line('Đường dây đấu nối', `${i(p.lineKm)} km × ${i(p.uLine)}`, t(b.line)), line('Cộng xây dựng (XD)', '', t(c.civil), true),
        line('Bồi thường, hỗ trợ', `${i(p.landHa)} ha × ${i(p.uLand)}`, t(c.land)), line('Quản lý dự án', `${i(p.pmPct)}% ${xt}`, t(b.pm)), line('Tư vấn, khảo sát', `${i(p.tvPct)}% ${xt}`, t(b.advice)),
        line('Bảo hiểm khi xây dựng', `${i(p.carPct)}% ${xt}`, t(b.car)), line('Chi phí khác', `${i(p.miscPct)}% ${xt}`, t(b.misc)),
        line('Dự phòng khối lượng', `${i(p.contVolPct)}% tổng các khoản trên`, t(b.contVol)), line('Dự phòng trượt giá', `${i(p.contEscPct)}%/năm từ ${p.costBase}, giải ngân ${sh}`, t(b.contEsc)),
        line('Lãi vay trong xây dựng', p.idcOn === 'yes' ? `${i(p.rate)}%/năm trên dư nợ bình quân` : 'không tính', t(r.idc)), line('Tổng vốn đầu tư', `bằng ${num(r.total / p.mwp, 2)} tỷ đồng/MWp`, t(r.total), true)], 'basis')));
    }
    const lease = E.leaseAt(p, 1), tax = E.averageTaxRate(p), first = r.rows[0], paid = r.rows.filter(x => x.principal > 0);
    out.push(card('Các đầu vào khác', null, table(heads, [
      line('Sản lượng thương phẩm năm đầu, P50', { yield: `${i(p.mwp)} MWp × ${i(p.yieldP50)} kWh/kWp × (1 − ${i(p.lossPct)}%)`, cf: `8.760 giờ × ${i(p.mwac)} MWac × ${i(p.cfPct)}%`, direct: 'nhập trực tiếp' }[p.energyMode], num(r.e1, 2) + ' GWh'),
      line('Hệ số công suất tương ứng', 'sản lượng ÷ (8.760 giờ × MWac)', num(r.e1 / (8.76 * p.mwac) * 100, 1) + '%'),
      p.priceMode === 'split' ? line('Phần O&M trong giá', `${i(p.priceOmPct)}% tổng vốn ÷ sản lượng năm đầu`, num(r.omPrice, 1) + ' đ/kWh') : null, p.priceMode === 'split' ? line('Phần giá cố định', 'giá PPA trừ phần O&M', num(p.price - r.omPrice, 1) + ' đ/kWh') : null,
      line('O&M năm đầu', `${i(p.omPct)}% × XD+TB, trượt ${i(p.omEsc)}%/năm từ ${p.costBase}`, t(first.om) + ' tỷ đồng'),
      line('Thuê đất, mặt nước năm đầu', p.leaseMode === 'area' ? `${i(p.leaseHa)} ha × ${i(p.leaseRate)} triệu đồng${p.leaseCutYears ? `, giảm ${i(p.leaseCutPct)}% trong ${p.leaseCutYears} năm` : ''}` : 'nhập trực tiếp', num(lease, 2) + ' tỷ đồng'),
      line('Bảo hiểm tài sản năm đầu', `${i(p.insPct)}% ${p.insMode === 'net' ? 'giá trị còn lại, giảm dần' : 'XD+TB'}`, num(p.insPct / 100 * (p.insMode === 'net' ? r.total : c.civil + c.equip), 2) + ' tỷ đồng'),
      line('Khấu hao năm đầu', p.depMode === 'group' ? `thiết bị ${p.depEquip} năm, xây dựng ${p.depCivil} năm, bồi thường ${p.depLand} năm` : `tổng vốn ÷ ${p.depYears} năm`, t(first.dep) + ' tỷ đồng'),
      paid.length ? line('Trả gốc năm đầu và năm cuối', { equal: 'gốc đều', annuity: 'gốc và lãi đều', step: `tăng dần, năm đầu ${i(p.stepPct)}% mức bình quân` }[p.repay], `${t(paid[0].principal)} và ${t(paid[paid.length - 1].principal)} tỷ đồng`) : null,
      line('Thuế suất bình quân', 'theo lịch ưu đãi, chia cho số năm vận hành', num(tax * 100, 2) + '%'),
      line('Chiết khấu dự án', p.discMode === 'wacc' ? `${i(100 - p.debtPct)}% × ${i(p.discEq)}% + ${i(p.debtPct)}% × ${i(p.rate)}% × (1 − ${num(tax * 100, 2)}%)` : 'nhập trực tiếp', num(r.discProj, 2) + '%')], 'basis')));
    return out;
  }
  function cash(p, r) {
    const T = window.SolarTable(r), isUsd = S.money === 'usd';
    const f = (l, v) => v === null || v === undefined ? '' : l.pct ? num(v * 100, 1) + '%' : l.plain ? num(v, l.d || 1) : num(isUsd ? v * 1000 / p.fx : v, isUsd ? 2 : 1);
    return [card('Dòng tiền từng năm', null, h('div', { class: 'seg' }, [['vnd', 'Tỷ đồng'], ['usd', 'Triệu USD']].map(x => h('button', { type: 'button', 'aria-pressed': S.money === x[0], onclick: () => { S.money = x[0]; renderResults(); } }, x[1]))),
      table(['Khoản mục', ...T.years.map(yearText)], T.lines.map(l => tr(l.label, l.values.map(v => f(l, v)), l.strong)), 'wide'))];
  }
  function sens(p, r) {
    const s = S.step / 100, one = o => [E.run(o(1 - s).p, o(1 - s).a), E.run(o(1 + s).p, o(1 + s).a)], q = (patch, a) => ({ p: Object.assign({}, p, patch), a });
    const vars = [['Giá PPA', k => q({ price: p.price * k })], ['Sản lượng', k => q({}, { ek: k })], ['Vốn đầu tư', k => q({}, { cx: k })], ['Lãi suất', k => q({ rate: p.rate * k })], ['Chi phí vận hành', k => q({}, { ox: k })]].map(([label, o]) => { const [a, b] = one(o); return { label, a, b, lo: a.irrEq, hi: b.irrEq }; });
    const rows = vars.slice().sort((x, y) => Math.abs((y.hi || 0) - (y.lo || 0)) - Math.abs((x.hi || 0) - (x.lo || 0)));
    const ks = [-2, -1, 0, 1, 2].map(i => 1 + i * s);
    const delta = k => k === 1 ? 'Hiện tại' : (k > 1 ? '+' : '−') + num(Math.abs(k - 1) * 100, 0) + '%';
    return [h('div', { class: 'seg' }, h('span', {}, 'Mức thay đổi'), [5, 10, 20].map(v => h('button', { type: 'button', 'aria-pressed': S.step === v, onclick: () => { S.step = v; renderResults(); } }, '±' + v + '%'))),
      card('Yếu tố nào ảnh hưởng nhiều nhất đến IRR vốn chủ', 'Lãi suất thay đổi tương đối, ví dụ ' + inputText(p.rate) + '% tăng ' + S.step + '% thành ' + num(p.rate * (1 + s), 2) + '%.',
        r.irrEq === null ? h('p', {}, 'Phương án hiện tại không có IRR vốn chủ.') : h('div', {}, h('div', { class: 'legend' }, h('span', { class: 'k dn' }, 'Yếu tố giảm ' + S.step + '%'), h('span', { class: 'k up' }, 'Yếu tố tăng ' + S.step + '%')),
          C.tornado({ width: width(), label: 'Biểu đồ độ nhạy IRR vốn chủ', base: r.irrEq, rows, fmt: v => num(v * 100, 1) + '%', tips: x => [x.label, `Giảm ${S.step}%: ${pct(x.lo)}`, `Tăng ${S.step}%: ${pct(x.hi)}`] })),
        table(['Yếu tố', 'IRR vốn chủ khi giảm', 'IRR vốn chủ khi tăng', 'DSCR thấp nhất khi giảm', 'DSCR thấp nhất khi tăng'], rows.map(x => tr(x.label, [pct(x.lo), pct(x.hi), x2(x.a.dscrMin), x2(x.b.dscrMin)])))),
      card('IRR vốn chủ theo giá PPA và vốn đầu tư', 'Hàng là giá PPA, cột là vốn đầu tư.', table(['Giá PPA (đ/kWh)', ...ks.map(k => 'Vốn ' + (k === 1 ? 'hiện tại' : delta(k)))], ks.slice().reverse().map(a => tr(num(p.price * a, 0) + (a === 1 ? ' (hiện tại)' : ''), ks.map(b => pct(E.run(Object.assign({}, p, { price: p.price * a }), { cx: b }).irrEq, 1)), a === 1))))];
  }
  function seek(p) {
    const V = { price: ['Giá PPA năm đầu', v => num(v, 0) + ' đ/kWh'], capex: ['Tổng vốn đầu tư', v => num(E.run(p, { cx: v }).total, 1) + ' tỷ đồng (' + (v >= 1 ? 'tăng ' : 'giảm ') + num(Math.abs(v - 1) * 100, 1) + '%)'], debtPct: ['Tỷ lệ vốn vay', v => num(v, 1) + '%'] };
    const M = { irrEq: ['IRR vốn chủ', '%', 100, -50, 100], irrProj: ['IRR dự án', '%', 100, -50, 100], dscrMin: ['DSCR thấp nhất', 'lần', 1, 0, 20], npvEq: ['NPV vốn chủ', 'tỷ đồng', 1, -1e6, 1e6] };
    const out = h('p', { class: 'answer', role: 'status' });
    const calc = () => {
      const m = M[S.seek.metric], t = F.parseNumber(S.seek.target, { min: m[3], max: m[4] });
      if (t === null) { out.textContent = 'Nhập một con số ở ô “đạt mức”.'; return; }
      const v = E.solve(p, S.seek.variable, S.seek.metric, t / m[2]);
      out.textContent = v === null ? 'Không có mức nào trong phạm vi hợp lý đạt được yêu cầu này.' : `${V[S.seek.variable][0]} cần khoảng ${V[S.seek.variable][1](v)}.` + (S.seek.variable === 'price' && v > E.ceilingPrice(p) ? ` Mức này cao hơn giá trần 2026 (${num(E.ceilingPrice(p), 2)} đ/kWh).` : '');
    };
    const sel = (id, label, o, k) => h('div', { class: 'field' }, h('label', { for: id }, label), h('select', { id, onchange: e => { S.seek[k] = e.target.value; if (k === 'metric') S.seek.target = { irrEq: '12', irrProj: '10', dscrMin: '1,2', npvEq: '0' }[e.target.value]; renderResults(); $(id).focus(); } }, Object.keys(o).map(x => h('option', { value: x, selected: S.seek[k] === x }, o[x][0]))));
    calc();
    return [card('Muốn đạt một mức hiệu quả thì cần gì', 'Các số liệu khác giữ nguyên như đang nhập.', h('div', { class: 'fields' }, sel('sv', 'Tìm', V, 'variable'), sel('sm', 'Để chỉ tiêu', M, 'metric'),
      h('div', { class: 'field' }, h('label', { for: 'st' }, 'Đạt mức'), h('div', { class: 'ctl' }, h('input', { id: 'st', type: 'text', inputmode: 'text', value: S.seek.target, oninput: e => { S.seek.target = e.target.value; calc(); } }), h('span', { class: 'unit' }, M[S.seek.metric][1])))), out)];
  }
  function compare() {
    const rs = S.projects.map(p => E.run(p));
    return [card('So sánh các dự án đang mở', S.projects.length === 1 ? 'Mới có một dự án. Bấm “Thêm mới”, “Nhân bản” hoặc “Nạp file” để so sánh.' : null, table(['Chỉ tiêu', ...S.projects.map(p => p.name)],
      window.SolarMetrics.map(m => tr(m.label + (m.pct || !m.unit ? '' : ` (${m.unit})`), rs.map((r, i) => { const v = m.get(r, S.projects[i]); return m.pct ? pct(v) : v === null ? 'Không có' : num(v, m.d); }), m.key)), 'wide'))];
  }
  function method() {
    const li = a => h('ul', {}, a.map(t => h('li', {}, t)));
    return [card('Cách tính', null, h('h4', {}, 'Doanh thu'), li(['Doanh thu bằng sản lượng thương phẩm nhân giá PPA. Sản lượng giảm dần theo tỷ lệ suy giảm.', 'Khi chọn “Chỉ trượt phần O&M”, phần O&M trong giá bằng tỷ lệ phần trăm tổng vốn chia cho sản lượng năm đầu. Phần còn lại của giá giữ nguyên suốt PPA.']),
      h('h4', {}, 'Sai số sản lượng'), li(['Các nguồn sai số coi như độc lập, cộng bình phương rồi lấy căn, theo phân phối chuẩn. P90 bằng P50 trừ 1,28 lần sai số tổng.', 'Mức Pxx áp dụng cho mọi năm vận hành. Khi để 1 năm bình quân, IRR ở P90 là trường hợp thận trọng, vì ít khi năm nào cũng kém.', 'Phần giá O&M trong PPA vẫn tính theo sản lượng P50 của hợp đồng.']),
      h('h4', {}, 'Vốn và nợ vay'), li(['Lãi vay xây dựng tính trên dư nợ bình quân từng năm và nhập vào vốn. Vốn vay và vốn chủ giải ngân cùng tỷ lệ.', 'Khi chọn “Khối lượng và đơn giá”, dự phòng gồm phần khối lượng phát sinh và phần trượt giá theo từng năm giải ngân. Xem chi tiết ở phần “Đầu vào tính ra”.', 'Khi khấu hao tách nhóm, chi phí chung, dự phòng và lãi vay xây dựng chia theo giá trị thiết bị và xây dựng.', 'DSCR bằng tiền sẵn trả nợ sau thuế chia cho gốc và lãi phải trả trong năm. Chi phí thay thiết bị không nằm trong DSCR nhưng có trong dòng tiền.']),
      h('h4', {}, 'Thuế'), li(['Mặc định theo Luật Thuế thu nhập doanh nghiệp 67/2025/QH15: 10% trong 15 năm, miễn 4 năm, giảm 50% trong 9 năm tiếp theo, sau đó 20%. Dự án cần đủ điều kiện hưởng ưu đãi.', 'Miễn, giảm tính từ năm đầu có thu nhập chịu thuế, chậm nhất từ năm thứ tư có doanh thu. Lỗ được chuyển tối đa 5 năm.']),
      h('h4', {}, 'Chỉ tiêu'), li(['NPV quy về năm xây dựng đầu tiên. IRR tính trên dòng tiền năm, sau thuế.', 'LCOE là giá trị hiện tại của vốn và chi phí chia cho giá trị hiện tại của sản lượng, dùng chiết khấu dự án, chưa gồm thuế.', 'USD chỉ là số quy đổi theo tỷ giá đã nhập. App chưa tính rủi ro tỷ giá của khoản vay ngoại tệ.']),
      h('h4', {}, 'Căn cứ và ngày cập nhật'), li(['Giá trần: Quyết định 2946/QĐ-BCT ngày 05/11/2026, chưa gồm thuế GTGT.', 'Cơ cấu giá PPA: Thông tư 12/2025/TT-BCT, đã sửa đổi bởi Thông tư 54/2025/TT-BCT.', 'Quy định cập nhật đến ngày 28/12/2026. Khi có văn bản mới, cần sửa lại ô tương ứng.', 'Dự án mẫu dùng số giả định, không phải dự án thật.']))];
  }

  // ---- Danh sách dự án ----
  function renderTabs() { $('tabs').replaceChildren(...S.projects.map((p, i) => h('button', { type: 'button', 'aria-pressed': i === S.cur, onclick: () => { S.cur = i; all(); } }, p.name))); }
  function all() { persist(); renderTabs(); renderForm(); renderResults(); }
  const unique = n => { let x = n, i = 2; while (S.projects.some(p => p.name === x)) x = `${n} (${i++})`; return x; };
  const push = p => { S.projects.push(p); S.cur = S.projects.length - 1; all(); };
  $('add').onclick = () => push(Object.assign(fresh(), { name: unique('Dự án mới') }));
  $('copy').onclick = () => push(Object.assign({}, P(), { name: unique(P().name) }));
  $('del').onclick = () => {
    undo = { projects: S.projects.slice(), cur: S.cur }; const n = P().name;
    S.projects.splice(S.cur, 1); if (!S.projects.length) S.projects.push(fresh()); S.cur = Math.min(S.cur, S.projects.length - 1); all();
    toast(`Đã xóa “${n}”.`, { label: 'Hoàn tác', run: () => { S.projects = undo.projects; S.cur = undo.cur; all(); } });
  };
  $('open').onclick = () => $('file').click();
  async function load(file) {
    try {
      const got = await window.SolarIO.open(file), only = S.projects.length === 1 && JSON.stringify(S.projects[0]) === JSON.stringify(E.DEFAULTS);
      if (only) S.projects = [];
      const first = S.projects.length; got.forEach(g => { g.project.name = unique(g.project.name); S.projects.push(g.project); }); S.cur = first; if (got.length > 1) S.view = 'compare'; all();
      const bad = [...new Set(got.flatMap(g => g.bad))], miss = [...new Set(got.flatMap(g => g.missing))];
      toast(`Đã nạp ${got.length} dự án.` + (bad.length ? ` Ô không hợp lệ, đang dùng mặc định: ${bad.slice(0, 5).join('; ')}${bad.length > 5 ? '…' : ''}.` : '') + (miss.length ? ` Có ${miss.length} ô trống, đang dùng mặc định: ${miss.slice(0, 3).join('; ')}${miss.length > 3 ? '…' : ''}.` : ''));
    } catch (e) { toast(e.message || 'Không nạp được file.'); }
  }
  $('file').onchange = ev => { const f = ev.target.files[0]; ev.target.value = ''; if (f) load(f); };
  $('xlsx').onclick = async ev => { const b = ev.currentTarget; b.disabled = true; try { await window.SolarIO.saveExcel(S.projects); toast('Đã xuất Excel. Sửa sheet Đầu vào rồi nạp lại để tính.'); } catch (e) { toast(e.message || 'Không xuất được Excel.'); } b.disabled = false; };
  $('json').onclick = () => { window.SolarIO.saveJson(S.projects); toast('Đã lưu tất cả dự án vào một file trên máy.'); };
  $('print').onclick = () => window.print();
  document.querySelectorAll('[data-level]').forEach(b => { b.onclick = () => { S.level = b.dataset.level; persist(); renderForm(); }; });
  document.querySelectorAll('[data-pane]').forEach(b => { b.onclick = () => { document.body.dataset.pane = b.dataset.pane; document.querySelectorAll('[data-pane]').forEach(x => x.tagName === 'BUTTON' && x.setAttribute('aria-pressed', x === b)); renderResults(); window.scrollTo(0, 0); }; });
  document.addEventListener('dragover', e => e.preventDefault());
  document.addEventListener('drop', e => { e.preventDefault(); if (e.dataTransfer.files[0]) load(e.dataTransfer.files[0]); });
  $('form').onsubmit = e => e.preventDefault();
  let last = innerWidth, rt; addEventListener('resize', () => { if (innerWidth === last) return; last = innerWidth; clearTimeout(rt); rt = setTimeout(renderResults, 120); });
  document.body.dataset.pane = 'in';
  all();
})();
