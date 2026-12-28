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
