// Chạy: node --test   (dữ liệu giả định)
const test = require('node:test'), assert = require('node:assert');
const E = require('../js/engine.js'), F = require('../js/fields.js');
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) <= e, `${a} khác ${b}`);
const D = o => Object.assign({}, E.DEFAULTS, o);

test('IRR và NPV trên dòng tiền tính tay', () => {
  near(E.irr([-100, 110]), 0.1);
  near(E.irr([-100, 60, 60]), 0.1306623862918075);
  assert.strictEqual(E.irr([-100, -1]), null);
});
test('nợ trả hết, nguồn vốn bằng tổng vốn, NPV tại IRR bằng 0', () => {
  for (const o of [{}, { repay: 'annuity' }, { grace: 2, payFreq: 1 }, { debtPct: 0 }, { life: 12, ppaYears: 12 }]) {
    const r = E.run(D(o));
    near(r.debt + r.equity, r.total); near(r.rows.reduce((s, x) => s + x.principal, 0), r.debt, 1e-6);
    let v = 0; r.eq.forEach((c, i) => (v += c / Math.pow(1 + r.irrEq, i))); near(v, 0, 1e-4);
  }
});
test('không vay và không lãi thì IRR dự án bằng IRR vốn chủ', () => { const r = E.run(D({ debtPct: 0 })); near(r.irrProj, r.irrEq, 1e-9); assert.strictEqual(r.dscrMin, null); });
test('giá, vốn, lãi suất tác động đúng chiều', () => {
  const b = E.run(D()).irrEq;
  assert.ok(E.run(D({ price: E.DEFAULTS.price * 1.1 })).irrEq > b);
  assert.ok(E.run(D(), { cx: 1.1 }).irrEq < b);
  assert.ok(E.run(D({ rate: E.DEFAULTS.rate + 2 })).irrEq < b);
});
test('tìm ngược cho đúng mức yêu cầu', () => { const v = E.solve(D(), 'price', 'irrEq', 0.12); near(E.run(D({ price: v })).irrEq, 0.12, 1e-5); });
test('đọc số kiểu Việt Nam', () => {
  const p = (x, k) => F.parseNumber(x, F.BY[k]);
  assert.strictEqual(p('1.461,39', 'price'), 1461.39); assert.strictEqual(p('1.461', 'price'), 1461);
  assert.strictEqual(p('8.125', 'rate'), 8.125); assert.strictEqual(p('8,125', 'rate'), 8.125);
  assert.strictEqual(p('26.400', 'fx'), 26400); assert.strictEqual(p('abc', 'price'), null); assert.strictEqual(p('200', 'rate'), null);
});
test('danh mục ô nhập khớp với lõi tính, mặc định hợp lệ', () => {
  assert.deepStrictEqual(F.ALL.map(f => f.key).sort(), Object.keys(E.DEFAULTS).sort());
  assert.deepStrictEqual(F.sanitize(E.DEFAULTS, E.DEFAULTS).bad, []);
});
test('dựng vốn từ khối lượng và đơn giá: tính tay', () => {
  const p = D({ capexMode: 'build', bess: 'no', mwp: 10, mwac: 8, uPv: 3, uInv: 1, uMount: 2, uElec: 1, instPct: 10, uSub: 4.2, uCivil: 1, lineKm: 2, uLine: 5, landHa: 2, uLand: 0.5,
    pmPct: 1, tvPct: 2, carPct: 1, miscPct: 1, contVolPct: 10, contEscPct: 10, costBase: 2026, cod: 2029, conYears: 2, con1: 50, con2: 50 });
  const c = E.capex(p, 1); // thiết bị (30+8+20+10)*1,1+4,2 = 79; xây dựng 20; bồi thường 1; mềm 5% của 99
  near(c.equip, 79); near(c.civil, 20); near(c.land, 1); near(c.soft, 4.95);
  near(c.cont, 10.495 + 104.95 * 0.5 * 0.1 + 104.95 * 0.5 * 0.21);
});
test('sản lượng từ hệ số công suất, tiền thuê theo diện tích', () => {
  near(E.firstYearEnergy(D({ energyMode: 'cf', mwac: 50, cfPct: 20 })), 87.6);
  const p = D({ leaseMode: 'area', leaseHa: 100, leaseRate: 7.5, leaseCutPct: 50, leaseCutYears: 12 });
  near(E.leaseAt(p, 12), 0.375); near(E.leaseAt(p, 13), 0.75);
});
test('gốc tăng dần trả hết nợ, khấu hao tách nhóm bằng tổng vốn', () => {
  const r = E.run(D({ repay: 'step', stepPct: 60, grace: 1, depMode: 'group', invYear: 0, bessYear: 0 }));
  near(r.rows.reduce((s, x) => s + x.principal, 0), r.debt); near(r.rows.reduce((s, x) => s + x.dep, 0), r.total);
  near(r.rows[1].principal / (r.debt / 9), 0.6); near(r.rows[9].principal / (r.debt / 9), 1.4);
});
test('chiết khấu bình quân gia quyền', () => {
  const p = D({ discMode: 'wacc', debtPct: 0, discEq: 12 }); near(E.projectDiscount(p), 12);
  near(E.averageTaxRate(D({ life: 25 })), (9 * 0.05 + 2 * 0.1 + 10 * 0.2) / 25);
});
test('file lưu từ bản cũ vẫn nạp được, không báo thiếu ô mới', () => {
  const old = Object.assign({}, E.DEFAULTS); for (const f of F.ALL) if (/Mode$/.test(f.key) && !['energyMode', 'priceMode', 'capexMode', 'vatMode'].includes(f.key)) delete old[f.key];
  delete old.uPv; delete old.cfPct; delete old.stepPct;
  assert.deepStrictEqual(F.sanitize(old, E.DEFAULTS).missing, []);
});
test('sai số sản lượng: cộng bình phương, P90, bình quân nhiều năm', () => {
  const p = D({ uncWeather: 3, uncData: 4, uncModule: 0, uncInv: 0, uncSoil: 0, uncDegr: 0, uncShift: 0, uncYears: 1, degr: 0 });
  near(E.uncertainty(p).sigma, 0.05); near(E.energyFactor(p, 'p90'), 1 - 1.28155 * 0.05); assert.strictEqual(E.energyFactor(p, 'p50'), 1);
  near(E.uncertainty(D({ uncWeather: 6, uncData: 4, uncModule: 0, uncInv: 0, uncSoil: 0, uncDegr: 0, uncYears: 4 })).sigma, 0.05);
  near(E.energyFactor(D({ uncMode: 'ratio', p90Pct: 93 }), 'p90'), 0.93);
  const irr = k => E.run(D({ energyCase: k })).irrEq; assert.ok(irr('p50') > irr('p75') && irr('p75') > irr('p90') && irr('p90') > irr('p95') && irr('p95') > irr('p99'));
});
test('file bản cũ giữ tỷ lệ P90 đã lưu', () => {
  const old = Object.assign({}, E.DEFAULTS, { p90Pct: 91 }); for (const k in old) if (k.startsWith('unc')) delete old[k];
  const r = F.sanitize(old, E.DEFAULTS); assert.strictEqual(r.project.uncMode, 'ratio'); assert.strictEqual(r.project.p90Pct, 91); assert.deepStrictEqual(r.missing, []);
});
