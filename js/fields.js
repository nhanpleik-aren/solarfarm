/* Danh mục ô nhập: dùng chung cho giao diện, file Excel mẫu và kiểm tra dữ liệu. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SolarFields = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const YN = [['yes', 'Có'], ['no', 'Không']];
  const LEGAL = [['na', 'Chưa rõ'], ['none', 'Chưa có'], ['doing', 'Đang làm'], ['done', 'Đã có']];
  const n = (key, label, unit, min, max, o) => Object.assign({ key, label, unit, min, max }, o);
  const s = (key, label, options, o) => Object.assign({ key, label, options }, o);
  const is = (k, v) => p => p[k] === v;

  const GROUPS = [
    { id: 'project', title: 'Dự án', fields: [
      { key: 'name', label: 'Tên dự án', text: true, quick: true },
      s('type', 'Loại hình', [['ground', 'Mặt đất'], ['floating', 'Nổi trên mặt nước']], { quick: true }),
      s('region', 'Khu vực', [['north', 'Miền Bắc'], ['central', 'Miền Trung'], ['south', 'Miền Nam']], { quick: true, hint: 'Theo danh sách tỉnh trong Quyết định 2946/QĐ-BCT.' }),
      n('mwac', 'Công suất AC', 'MWac', 0.1, 5000, { quick: true }),
      n('mwp', 'Công suất DC', 'MWp', 0.1, 6000, { quick: true }),
      s('bess', 'Có pin lưu trữ (BESS)', YN, { quick: true }),
      n('bessMw', 'Công suất pin lưu trữ', 'MW', 0, 5000, { show: is('bess', 'yes') }),
      n('bessMwh', 'Dung lượng pin lưu trữ', 'MWh', 0, 20000, { show: is('bess', 'yes') }),
      n('cod', 'Năm bắt đầu vận hành', 'năm', 2020, 2060, { quick: true, int: true }),
      n('life', 'Thời gian vận hành', 'năm', 5, 40, { quick: true, int: true })
    ] },
    { id: 'energy', title: 'Sản lượng', fields: [
      s('energyMode', 'Cách nhập', [['yield', 'Từ sản lượng riêng'], ['direct', 'Nhập GWh năm đầu']], { quick: true }),
      n('yieldP50', 'Sản lượng riêng P50', 'kWh/kWp', 500, 2500, { quick: true, show: is('energyMode', 'yield'), hint: 'Lấy từ báo cáo PVsyst.' }),
      n('lossPct', 'Tổn thất lưới và sạc xả pin', '%', 0, 50, { show: is('energyMode', 'yield') }),
      n('energyNet', 'Sản lượng thương phẩm năm đầu', 'GWh', 0.01, 20000, { quick: true, show: is('energyMode', 'direct') }),
      s('energyCase', 'Mức sản lượng để tính', [['p50', 'P50'], ['p90', 'P90']]),
      n('p90Pct', 'P90 so với P50', '%', 50, 100),
      n('curtailPct', 'Cắt giảm công suất', '%', 0, 90),
      n('degr', 'Suy giảm hằng năm', '%/năm', 0, 5)
    ] },
    { id: 'price', title: 'Giá bán điện (PPA)', fields: [
      n('price', 'Giá PPA năm đầu, chưa VAT', 'đ/kWh', 100, 6000, { quick: true, ceiling: true }),
      s('priceMode', 'Cách trượt giá', [['split', 'Chỉ trượt phần O&M'], ['esc', 'Trượt cả giá']], { hint: 'Theo Thông tư 12/2025/TT-BCT, phần giá cố định không trượt.' }),
      n('priceOmPct', 'Phần O&M trong giá', '% vốn/năm', 0, 10, { show: is('priceMode', 'split'), hint: 'Phụ lục Thông tư 12/2025: nổi 1,5%, mặt đất 1,8%.' }),
      n('priceOmEsc', 'Trượt phần O&M', '%/năm', 0, 15, { show: is('priceMode', 'split') }),
      n('priceEsc', 'Trượt giá', '%/năm', -10, 15, { show: is('priceMode', 'esc') }),
      n('ppaYears', 'Thời hạn PPA', 'năm', 1, 40, { int: true }),
      n('postPct', 'Giá sau khi hết PPA', '% giá cuối', 0, 200)
    ] },
    { id: 'capex', title: 'Vốn đầu tư (chưa VAT)', fields: [
      s('capexMode', 'Cách nhập', [['unit', 'Suất đầu tư'], ['detail', 'Từng khoản']], { quick: true }),
      n('capexUnit', 'Suất đầu tư, chưa lãi vay xây dựng', 'tỷ đồng/MWp', 1, 100, { quick: true, show: is('capexMode', 'unit'), hint: 'App tạm chia: xây dựng 20%, thiết bị 70%, quản lý 5%, dự phòng 5%.' }),
      n('cLand', 'Bồi thường, hỗ trợ', 'tỷ đồng', 0, 100000, { quick: true, show: is('capexMode', 'detail') }),
      n('cCivil', 'Xây dựng', 'tỷ đồng', 0, 100000, { quick: true, show: is('capexMode', 'detail') }),
      n('cEquip', 'Thiết bị', 'tỷ đồng', 0, 100000, { quick: true, show: is('capexMode', 'detail') }),
      n('cSoft', 'Quản lý, tư vấn, khác', 'tỷ đồng', 0, 100000, { quick: true, show: is('capexMode', 'detail') }),
      n('cCont', 'Dự phòng', 'tỷ đồng', 0, 100000, { quick: true, show: is('capexMode', 'detail') }),
      n('conYears', 'Số năm xây dựng', 'năm', 1, 3, { int: true }),
      n('con1', 'Giải ngân năm thứ 1', '%', 0, 100, { show: p => p.conYears > 1 }),
      n('con2', 'Giải ngân năm thứ 2', '%', 0, 100, { show: p => p.conYears > 1 }),
      n('con3', 'Giải ngân năm thứ 3', '%', 0, 100, { show: p => p.conYears > 2 }),
      s('idcOn', 'Tính lãi vay trong xây dựng', YN),
      n('vatPct', 'Thuế GTGT đầu vào', '%', 0, 20),
      s('vatMode', 'Thuế GTGT trong dòng tiền', [['none', 'Không đưa vào'], ['fund', 'Vốn chủ ứng, hoàn sau 1 năm']])
    ] },
    { id: 'debt', title: 'Vốn vay', fields: [
      n('debtPct', 'Tỷ lệ vốn vay', '%', 0, 95, { quick: true }),
      n('rate', 'Lãi suất', '%/năm', 0, 30, { quick: true }),
      n('tenor', 'Thời gian trả nợ sau vận hành', 'năm', 1, 30, { quick: true, int: true }),
      n('grace', 'Trong đó ân hạn gốc', 'năm', 0, 10, { int: true }),
      s('repay', 'Cách trả', [['equal', 'Gốc đều'], ['annuity', 'Gốc và lãi đều']]),
      s('payFreq', 'Số kỳ trả mỗi năm', [[1, '1'], [2, '2'], [4, '4']])
    ] },
    { id: 'opex', title: 'Chi phí vận hành', fields: [
      n('omPct', 'Chi phí O&M', '% XD+TB/năm', 0, 20, { quick: true, hint: 'XD+TB là giá trị xây dựng và thiết bị.' }),
      n('omEsc', 'Trượt chi phí O&M', '%/năm', 0, 15),
      n('omY1', 'O&M năm đầu so với bình thường', '%', 0, 100, { hint: 'Dưới 100% nếu năm đầu còn bảo hành.' }),
      n('costBase', 'Năm gốc của đơn giá', 'năm', 2015, 2060, { int: true }),
      n('insPct', 'Bảo hiểm tài sản', '% XD+TB/năm', 0, 5),
      n('lease', 'Thuê đất hoặc mặt nước', 'tỷ đồng/năm', 0, 10000, { quick: true }),
      n('leaseEsc', 'Trượt tiền thuê', '%/năm', 0, 15),
      n('otherOpex', 'Chi phí khác', 'tỷ đồng/năm', 0, 10000),
      n('invYear', 'Năm vận hành thay inverter', 'năm thứ', 0, 40, { int: true, hint: 'Nhập 0 nếu không thay.' }),
      n('invPct', 'Chi phí thay inverter', '% thiết bị', 0, 50),
      n('invEsc', 'Trượt giá inverter', '%/năm', -10, 15),
      n('bessYear', 'Năm vận hành thay pin lưu trữ', 'năm thứ', 0, 40, { int: true, show: is('bess', 'yes'), hint: 'Nhập 0 nếu không thay.' }),
      n('bessUnit', 'Giá thay pin lưu trữ', 'tỷ đồng/MWh', 0, 50, { show: is('bess', 'yes') }),
      n('decom', 'Tháo dỡ cuối đời dự án', 'tỷ đồng', 0, 100000),
      n('arDays', 'Số ngày chậm thu tiền điện', 'ngày', 0, 365)
    ] },
    { id: 'tax', title: 'Thuế và khấu hao', fields: [
      n('depYears', 'Khấu hao', 'năm', 1, 40, { int: true }),
      n('taxPref', 'Thuế suất ưu đãi', '%', 0, 50),
      n('taxPrefYears', 'Số năm ưu đãi', 'năm', 0, 40, { int: true }),
      n('taxStd', 'Thuế suất phổ thông', '%', 0, 50),
      n('taxFree', 'Miễn thuế', 'năm', 0, 20, { int: true }),
      n('taxHalf', 'Giảm 50% tiếp theo', 'năm', 0, 20, { int: true }),
      n('lossYears', 'Được chuyển lỗ', 'năm', 0, 10, { int: true }),
      s('taxBasis', 'Thuế trong IRR dự án', [['levered', 'Đã trừ lãi vay'], ['unlevered', 'Chưa trừ lãi vay']], { hint: 'Chọn “Chưa trừ lãi vay” nếu muốn IRR dự án không phụ thuộc cách vay.' })
    ] },
    { id: 'other', title: 'Chiết khấu và tỷ giá', fields: [
      n('discProj', 'Chiết khấu dự án', '%', 0, 50),
      n('discEq', 'Chiết khấu vốn chủ', '%', 0, 50),
      n('fx', 'Tỷ giá', 'đ/USD', 10000, 100000, { quick: true })
    ] },
    { id: 'legal', title: 'Pháp lý (ghi nhận, không tính vào IRR)', fields: [
      s('legalPlan', 'Quy hoạch', LEGAL), s('legalSite', 'Đất hoặc mặt nước', LEGAL), s('legalGrid', 'Thỏa thuận đấu nối', LEGAL),
      s('legalEnv', 'Môi trường', LEGAL), s('legalPpa', 'Hợp đồng PPA', LEGAL)
    ] }
  ];
  const ALL = GROUPS.flatMap(g => g.fields);
  const BY = Object.fromEntries(ALL.map(f => [f.key, f]));

  /* Đọc số gõ kiểu Việt Nam (1.461,39) hoặc kiểu Anh (1461.39). Trường hợp mơ hồ như 8.125 thì chọn
     cách đọc nằm trong giới hạn của ô. Trả về null nếu không đọc được. */
  function parseNumber(raw, f) {
    if (typeof raw === 'number') return inRange(raw, f) ? raw : null;
    const t = String(raw == null ? '' : raw).replace(/[\s\u00a0%]/g, '');
    if (!/^-?[\d.,]+$/.test(t)) return null;
    const c = [], num = x => { if (/^-?(\d+\.?\d*|\.\d+)$/.test(x)) c.push(Number(x)); };
    const grouped = sep => new RegExp('^-?[1-9]\\d{0,2}(\\' + sep + '\\d{3})+$');
    if (t.includes('.') && t.includes(',')) {
      const dec = t.lastIndexOf(',') > t.lastIndexOf('.') ? ',' : '.', tho = dec === ',' ? '.' : ',';
      const [a, b, x] = t.split(dec);
      if (x === undefined && grouped(tho).test(a)) num(a.split(tho).join('') + '.' + b);
    } else if (t.includes('.')) { if (grouped('.').test(t)) num(t.split('.').join('')); num(t); }
    else if (t.includes(',')) { num(t.replace(',', '.')); if (grouped(',').test(t)) num(t.split(',').join('')); }
    else num(t);
    const ok = c.find(v => inRange(v, f));
    return ok === undefined ? null : ok;
  }
  const inRange = (v, f) => Number.isFinite(v) && v >= f.min && v <= f.max && (!f.int || Number.isInteger(v));

  /* Làm sạch một dự án nạp từ file: ô thiếu lấy mặc định, ô sai báo lại. */
  function sanitize(src, defaults) {
    const p = Object.assign({}, defaults), bad = [], missing = [];
    for (const f of ALL) {
      const v = src ? src[f.key] : undefined;
      if (v === undefined || v === null || v === '') { if (f.key !== 'name') missing.push(f.label); continue; }
      if (f.text) p[f.key] = String(v).slice(0, 80);
      else if (f.options) {
        const o = f.options.find(x => String(x[0]) === String(v) || x[1].toLowerCase() === String(v).trim().toLowerCase());
        if (o) p[f.key] = o[0]; else bad.push(f.label);
      } else { const x = parseNumber(v, f); if (x === null) bad.push(f.label); else p[f.key] = x; }
    }
    return { project: p, bad, missing };
  }
  return { GROUPS, ALL, BY, parseNumber, sanitize };
});
