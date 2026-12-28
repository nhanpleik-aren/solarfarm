/* Lõi tính hiệu quả đầu tư solar farm. Không phụ thuộc giao diện, chạy được trong trình duyệt và Node.
   Đơn vị tiền: tỷ đồng. Tỷ lệ phần trăm nhập dạng số phần trăm (8,5 nghĩa là 8,5%). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SolarEngine = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  // Giá tối đa của khung giá phát điện mặt trời năm 2026, đ/kWh, chưa gồm thuế GTGT (Quyết định 2946/QĐ-BCT ngày 05/11/2026).
  const CEILING = {
    floating: { bess: { north: 2120.31, central: 1703.21, south: 1461.39 }, none: { north: 1939.74, central: 1560.63, south: 1340.21 } },
    ground: { bess: { north: 1813.48, central: 1469.90, south: 1254.97 }, none: { north: 1591.02, central: 1293.17, south: 1104.32 } }
  };
  const ceilingPrice = p => CEILING[p.type][p.bess === 'yes' ? 'bess' : 'none'][p.region];

  const npv = (rate, flows) => flows.reduce((s, x, i) => s + x / Math.pow(1 + rate, i), 0);

  /* IRR: quét từ 0% ra hai phía để lấy nghiệm gần 0% nhất, tránh nghiệm giả khi cuối đời dự án có chi phí tháo dỡ. */
  function irr(flows) {
    if (!flows.some(x => x > 0) || !flows.some(x => x < 0)) return null;
    const f = r => npv(r, flows);
    const refine = (a, b) => {
      let fa = f(a);
      for (let i = 0; i < 80; i++) {
        const m = (a + b) / 2, fm = f(m);
        if ((fa > 0) === (fm > 0)) { a = m; fa = fm; } else b = m;
      }
      return (a + b) / 2;
    };
    const up = f(0) > 0, step = up ? 0.01 : -0.01, end = up ? 3 : -0.9;
    for (let r = 0; up ? r < end : r > end; r += step) {
      if ((f(r) > 0) !== (f(r + step) > 0)) return refine(r, r + step);
    }
    return null;
  }

  function payback(flows, firstOpIndex) {
    let cum = 0;
    for (let i = 0; i < flows.length; i++) {
      const next = cum + flows[i];
      if (cum < 0 && next >= 0 && i >= firstOpIndex) return i - firstOpIndex - cum / flows[i];
      cum = next;
    }
    return null;
  }

  function capex(p, cx) {
    let c;
    if (p.capexMode === 'unit') {
      const t = p.capexUnit * p.mwp;
      c = { land: 0, civil: t * 0.20, equip: t * 0.70, soft: t * 0.05, cont: t * 0.05 };
    } else c = { land: p.cLand, civil: p.cCivil, equip: p.cEquip, soft: p.cSoft, cont: p.cCont };
    for (const k in c) c[k] *= cx;
    c.base = c.land + c.civil + c.equip + c.soft + c.cont;
    return c;
  }

  function firstYearEnergy(p) {
    if (p.energyMode === 'direct') return p.energyNet;
    return p.yieldP50 * p.mwp / 1000 * (1 - p.lossPct / 100);
  }

  /* Thuế TNDN từng năm: chuyển lỗ cũ trước, lỗ hết hạn sau lossYears năm. Miễn, giảm tính từ năm đầu có
     thu nhập tính thuế, chậm nhất là năm thứ tư có doanh thu. */
  function taxer(p) {
    const losses = [];
    let start = null;
    return (y, pbt) => {
      let taxable = Math.max(pbt, 0);
      for (const l of losses) if (y - l.y <= p.lossYears && taxable > 0) { const u = Math.min(l.v, taxable); l.v -= u; taxable -= u; }
      if (pbt < 0) losses.push({ y, v: -pbt });
      if (start === null && (taxable > 0 || y >= 4)) start = y;
      const k = start === null ? -1 : y - start;
      const holiday = k < p.taxFree ? 0 : k < p.taxFree + p.taxHalf ? 0.5 : 1;
      const taxRate = (y <= p.taxPrefYears ? p.taxPref : p.taxStd) / 100 * holiday;
      return { taxable, taxRate, tax: taxable * taxRate };
    };
  }

  /* adj: hệ số nhân dùng cho độ nhạy. cx = vốn, ek = sản lượng, ox = chi phí vận hành. */
  function run(p, adj) {
    const a = Object.assign({ cx: 1, ek: 1, ox: 1 }, adj);
    const N = Math.round(p.life), nc = Math.round(p.conYears), g = p.debtPct / 100, r = p.rate / 100;
    const c = capex(p, a.cx);

    // Xây dựng: giải ngân, lãi vay nhập gốc
    let spend = [p.con1, p.con2, p.con3].slice(0, nc), sum = spend.reduce((s, x) => s + x, 0);
    spend = nc === 1 ? [1] : spend.map(x => sum > 0 ? x / sum : 1 / nc);
    let debt = 0, idc = 0;
    const proj = [], eq = [];
    for (const s of spend) {
      const cost = c.base * s;
      const interest = p.idcOn === 'yes' ? r * (debt + g * cost / 2) / (1 - r * g / 2) : 0;
      const need = cost + interest;
      idc += interest; debt += g * need;
      proj.push(-cost); eq.push(-(1 - g) * need);
    }
    const total = c.base + idc, debt0 = debt;
    const vat = p.vatPct / 100 * (c.civil + c.equip + c.soft);
    if (p.vatMode === 'fund') { proj[nc - 1] -= vat; eq[nc - 1] -= vat; }

    const e1 = firstYearEnergy(p);
    const eStart = e1 * a.ek * (1 - p.curtailPct / 100) * (p.energyCase === 'p90' ? p.p90Pct / 100 : 1);
    const omPrice = p.priceMode === 'split' ? Math.min(p.price, e1 > 0 ? p.priceOmPct / 100 * total / e1 * 1000 : 0) : 0;
    const f = Math.round(p.payFreq), grace = Math.min(p.grace, p.tenor - 1), nPay = (p.tenor - grace) * f, rp = r / f;
    const annuity = rp > 0 ? debt0 * rp / (1 - Math.pow(1 + rp, -nPay)) : debt0 / nPay;

    const rows = [], taxLevered = taxer(p), taxUnlevered = taxer(p);
    let bal = debt0, ar = 0, cumEq = eq.reduce((s, x) => s + x, 0);
    const invAt = y => p.invYear > 0 && y === p.invYear, bessAt = y => p.bess === 'yes' && p.bessYear > 0 && y === p.bessYear;
    const invCost = p.invYear > 0 && p.invYear <= N ? c.equip * p.invPct / 100 * Math.pow(1 + p.invEsc / 100, p.cod + p.invYear - 1 - p.costBase) : 0;
    const bessCost = p.bess === 'yes' && p.bessYear > 0 && p.bessYear <= N ? p.bessMwh * p.bessUnit : 0;
    const invLife = Math.min(15, N - p.invYear), bessLife = N - p.bessYear;

    for (let y = 1; y <= N; y++) {
      const energy = eStart * Math.pow(1 - p.degr / 100, y - 1);
      const priceAt = k => p.priceMode === 'split'
        ? p.price - omPrice + omPrice * Math.pow(1 + p.priceOmEsc / 100, k - 1)
        : p.price * Math.pow(1 + p.priceEsc / 100, k - 1);
      const price = y <= p.ppaYears ? priceAt(y) : priceAt(p.ppaYears) * p.postPct / 100;
      const revenue = energy * price / 1000;
      const om = a.ox * p.omPct / 100 * (c.civil + c.equip) * Math.pow(1 + p.omEsc / 100, p.cod + y - 1 - p.costBase) * (y === 1 ? p.omY1 / 100 : 1);
      const other = a.ox * (p.insPct / 100 * (c.civil + c.equip) + p.lease * Math.pow(1 + p.leaseEsc / 100, y - 1) + p.otherOpex);
      const decom = y === N ? p.decom : 0;

      let interest = 0, principal = 0;
      const opening = bal;
      if (y <= p.tenor) for (let k = 0; k < f; k++) {
        const i = bal * rp, pr = y <= grace ? 0 : p.repay === 'annuity' ? annuity - i : debt0 / nPay;
        interest += i; principal += pr; bal -= pr;
      }
      if (Math.abs(bal) < 1e-9) bal = 0;

      let dep = y <= p.depYears ? total / p.depYears : 0;
      if (invCost && invLife > 0 && y > p.invYear && y <= p.invYear + invLife) dep += invCost / invLife;
      if (bessCost && bessLife > 0 && y > p.bessYear) dep += bessCost / bessLife;

      const pbt = revenue - om - other - decom - interest - dep;
      const T = taxLevered(y, pbt), { taxable, taxRate, tax } = T;
      const taxProj = p.taxBasis === 'unlevered' ? taxUnlevered(y, pbt + interest).tax : tax;

      const newAr = y === N ? 0 : revenue * p.arDays / 365, dWc = newAr - ar; ar = newAr;
      const vatBack = p.vatMode === 'fund' && y === 1 ? vat : 0;
      const cfads = revenue - om - other - decom - tax - dWc;
      const replace = (invAt(y) ? invCost : 0) + (bessAt(y) ? bessCost : 0);
      const cfProj = revenue - om - other - decom - taxProj - dWc - replace + vatBack;
      const service = interest + principal;
      const cfEq = cfads - replace - service + vatBack;
      cumEq += cfEq;
      proj.push(cfProj); eq.push(cfEq);
      rows.push({ y, year: p.cod + y - 1, energy, price, revenue, om, other, decom, ebitda: revenue - om - other - decom, dep, interest, pbt, taxable, taxRate, tax, dWc, cfads, opening, principal, service, dscr: service > 1e-9 ? cfads / service : null, replace, cfProj, cfEq, cumEq });
    }

    const wp = p.discProj / 100, we = p.discEq / 100;
    const lag = nc - 1; // năm vận hành y nằm ở vị trí lag + y của dòng tiền
    const pv = (key) => rows.reduce((s, x) => s + key(x) / Math.pow(1 + wp, lag + x.y), 0);
    const pvCapex = spend.reduce((s, x, i) => s + c.base * x / Math.pow(1 + wp, i), 0);
    const ds = rows.filter(x => x.dscr !== null), d = ds.map(x => x.dscr);
    const pvDebt = ds.reduce((s, x) => s + x.cfads / Math.pow(1 + r, x.y), 0);
    const short = rows.filter(x => x.cfEq < 0);
    return {
      capex: c, idc, total, debt: debt0, equity: total - debt0, vat, e1, omPrice, invCost, bessCost, rows, proj, eq, spend,
      firstYear: p.cod - nc,
      irrProj: irr(proj), irrEq: irr(eq), npvProj: npv(wp, proj), npvEq: npv(we, eq),
      dscrMin: d.length ? Math.min(...d) : null, dscrAvg: d.length ? d.reduce((s, x) => s + x, 0) / d.length : null,
      llcr: debt0 > 0 ? pvDebt / debt0 : null,
      paybackEq: payback(eq, nc), paybackProj: payback(proj, nc),
      lcoe: (pvCapex + pv(x => x.om + x.other + x.decom + x.replace)) / pv(x => x.energy) * 1000,
      shortfall: short.reduce((s, x) => s - x.cfEq, 0), shortYears: short.map(x => x.year),
      totals: ['energy', 'revenue', 'om', 'other', 'tax', 'interest'].reduce((o, k) => (o[k] = rows.reduce((s, x) => s + x[k], 0), o), {})
    };
  }

  /* Tìm giá trị đầu vào để chỉ tiêu đạt mức mong muốn. variable: 'price' | 'capex' | 'debtPct'. */
  function solve(p, variable, metric, target) {
    const at = v => {
      const r = variable === 'capex' ? run(p, { cx: v }) : run(Object.assign({}, p, { [variable]: v }));
      const m = r[metric];
      return m === null ? -1e9 : m;
    };
    let [lo, hi] = { price: [100, 6000], capex: [0.2, 3], debtPct: [1, 95] }[variable];
    const n = 60; let prev = at(lo) - target, a = lo, found = null;
    const now = variable === 'price' ? p.price : variable === 'capex' ? 1 : p.debtPct;
    for (let i = 1; i <= n; i++) {
      const b = lo + (hi - lo) * i / n, cur = at(b) - target;
      if ((prev > 0) !== (cur > 0) && prev > -1e8 && cur > -1e8) {
        let x = a, z = b, fx = prev;
        for (let j = 0; j < 60; j++) { const m = (x + z) / 2, fm = at(m) - target; if ((fx > 0) === (fm > 0)) { x = m; fx = fm; } else z = m; }
        const root = (x + z) / 2;
        if (found === null || Math.abs(root - now) < Math.abs(found - now)) found = root;
      }
      prev = cur; a = b;
    }
    return found;
  }

  const DEFAULTS = {
    name: 'Dự án mẫu 50 MW', type: 'floating', region: 'south', mwac: 50, mwp: 60, cod: 2029, life: 25,
    energyMode: 'yield', yieldP50: 1500, lossPct: 5, energyNet: 85.5, p90Pct: 93, energyCase: 'p50', curtailPct: 0, degr: 0.4,
    bess: 'yes', bessMw: 5, bessMwh: 10,
    price: 1461.39, priceMode: 'split', priceOmPct: 1.5, priceOmEsc: 2.5, priceEsc: 0, ppaYears: 25, postPct: 100,
    capexMode: 'unit', capexUnit: 14, cLand: 10, cCivil: 160, cEquip: 590, cSoft: 40, cCont: 40,
    conYears: 1, con1: 100, con2: 0, con3: 0, idcOn: 'yes', vatPct: 10, vatMode: 'none',
    debtPct: 70, rate: 8.5, tenor: 10, grace: 0, repay: 'equal', payFreq: 2,
    costBase: 2026, omPct: 2, omEsc: 2.5, omY1: 100, insPct: 0.12, lease: 0, leaseEsc: 0, otherOpex: 0,
    invYear: 10, invPct: 8, invEsc: 1, bessYear: 13, bessUnit: 3.9, decom: 0, arDays: 0,
    depYears: 25, taxPref: 10, taxPrefYears: 15, taxStd: 20, taxFree: 4, taxHalf: 9, lossYears: 5, taxBasis: 'levered',
    discProj: 9, discEq: 12, fx: 26400,
    legalPlan: 'na', legalSite: 'na', legalGrid: 'na', legalEnv: 'na', legalPpa: 'na'
  };

  return { CEILING, DEFAULTS, ceilingPrice, npv, irr, run, solve, firstYearEnergy, capex };
});
