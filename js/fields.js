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
      s('energyMode', 'Cách nhập', [['yield', 'Từ sản lượng riêng'], ['cf', 'Từ hệ số công suất'], ['direct', 'Nhập GWh năm đầu']], { quick: true }),
      n('yieldP50', 'Sản lượng riêng P50', 'kWh/kWp', 500, 2500, { quick: true, show: is('energyMode', 'yield'), hint: 'Lấy từ báo cáo PVsyst.' }),
      n('lossPct', 'Tổn thất lưới và sạc xả pin', '%', 0, 50, { show: is('energyMode', 'yield') }),
      n('cfPct', 'Hệ số công suất, đã trừ tổn thất', '% MWac', 1, 60, { quick: true, show: is('energyMode', 'cf') }),
      n('energyNet', 'Sản lượng thương phẩm năm đầu', 'GWh', 0.01, 20000, { quick: true, show: is('energyMode', 'direct') }),
      n('curtailPct', 'Cắt giảm công suất', '%', 0, 90),
      n('degr', 'Suy giảm hằng năm', '%/năm', 0, 5)
    ] },
    { id: 'unc', title: 'Sai số sản lượng (uncertainty)', fields: [
      s('energyCase', 'Mức sản lượng để tính', [['p50', 'P50'], ['p75', 'P75'], ['p90', 'P90'], ['p95', 'P95'], ['p99', 'P99']], { quick: true, hint: 'P90 là mức có 90% khả năng đạt hoặc vượt.' }),
      s('uncMode', 'Cách nhập sai số', [['sources', 'Từng nguồn sai số'], ['ratio', 'Tỷ lệ P90 so với P50']], { quick: true }),
      n('p90Pct', 'P90 so với P50', '%', 50, 100, { quick: true, show: is('uncMode', 'ratio') }),
      n('uncWeather', 'Biến động thời tiết theo năm', '%', 0, 30, { quick: true, show: is('uncMode', 'sources') }),
      n('uncData', 'Dữ liệu bức xạ', '%', 0, 30, { quick: true, show: is('uncMode', 'sources'), hint: 'Để 0 nếu báo cáo không nêu.' }),
      n('uncModule', 'Mô hình tấm pin', '%', 0, 30, { quick: true, show: is('uncMode', 'sources') }),
      n('uncInv', 'Hiệu suất inverter', '%', 0, 30, { quick: true, show: is('uncMode', 'sources') }),
      n('uncSoil', 'Bụi bẩn và mismatch', '%', 0, 30, { quick: true, show: is('uncMode', 'sources') }),
      n('uncDegr', 'Suy giảm tấm pin', '%', 0, 30, { quick: true, show: is('uncMode', 'sources') }),
      n('uncShift', 'Điều chỉnh P50 do khí hậu', '%', -30, 30, { show: is('uncMode', 'sources'), hint: 'Số âm làm giảm sản lượng.' }),
      n('uncYears', 'Số năm lấy bình quân', 'năm', 1, 40, { int: true, show: is('uncMode', 'sources'), hint: '1 là xét từng năm, giống PVsyst. Nhiều năm thì biến động thời tiết bù trừ nhau.' })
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
      s('capexMode', 'Cách nhập', [['unit', 'Suất đầu tư'], ['detail', 'Từng khoản'], ['build', 'Khối lượng và đơn giá']], { quick: true }),
      n('capexUnit', 'Suất đầu tư, chưa lãi vay xây dựng', 'tỷ đồng/MWp', 1, 100, { quick: true, show: is('capexMode', 'unit'), hint: 'App tạm chia: xây dựng 20%, thiết bị 70%, quản lý 5%, dự phòng 5%.' }),
      n('cLand', 'Bồi thường, hỗ trợ', 'tỷ đồng', 0, 100000, { quick: true, show: is('capexMode', 'detail') }),
      n('cCivil', 'Xây dựng', 'tỷ đồng', 0, 100000, { quick: true, show: is('capexMode', 'detail') }),
      n('cEquip', 'Thiết bị', 'tỷ đồng', 0, 100000, { quick: true, show: is('capexMode', 'detail') }),
      n('cSoft', 'Quản lý, tư vấn, khác', 'tỷ đồng', 0, 100000, { quick: true, show: is('capexMode', 'detail') }),
      n('cCont', 'Dự phòng', 'tỷ đồng', 0, 100000, { quick: true, show: is('capexMode', 'detail') }),
      n('uPv', 'Tấm pin', 'tỷ đồng/MWp', 0, 50, { quick: true, show: is('capexMode', 'build'), hint: 'Đơn giá có sẵn là số giả định. Thay bằng báo giá.' }),
      n('uInv', 'Inverter, trạm hợp bộ', 'tỷ đồng/MWac', 0, 50, { quick: true, show: is('capexMode', 'build') }),
      n('uMount', 'Khung đỡ hoặc phao, neo', 'tỷ đồng/MWp', 0, 50, { quick: true, show: is('capexMode', 'build') }),
      n('uElec', 'Cáp, điện, điều khiển, PCCC', 'tỷ đồng/MWp', 0, 50, { quick: true, show: is('capexMode', 'build') }),
      n('uBess', 'Pin lưu trữ', 'tỷ đồng/MWh', 0, 50, { quick: true, show: p => p.capexMode === 'build' && p.bess === 'yes' }),
      n('instPct', 'Vận chuyển, lắp đặt, thí nghiệm', '% thiết bị', 0, 100, { quick: true, show: is('capexMode', 'build') }),
      n('uSub', 'Trạm biến áp, ngăn lộ', 'tỷ đồng', 0, 10000, { quick: true, show: is('capexMode', 'build') }),
      n('lineKm', 'Đường dây đấu nối', 'km', 0, 500, { quick: true, show: is('capexMode', 'build') }),
      n('uLine', 'Đơn giá đường dây', 'tỷ đồng/km', 0, 500, { quick: true, show: is('capexMode', 'build') }),
      n('uCivil', 'Móng, đường, nhà điều hành', 'tỷ đồng/MWp', 0, 50, { quick: true, show: is('capexMode', 'build') }),
      n('landHa', 'Diện tích bồi thường', 'ha', 0, 10000, { quick: true, show: is('capexMode', 'build') }),
      n('uLand', 'Đơn giá bồi thường', 'tỷ đồng/ha', 0, 500, { quick: true, show: is('capexMode', 'build') }),
      n('pmPct', 'Quản lý dự án', '% XD+TB', 0, 20, { show: is('capexMode', 'build') }),
      n('tvPct', 'Tư vấn, khảo sát', '% XD+TB', 0, 20, { show: is('capexMode', 'build') }),
      n('carPct', 'Bảo hiểm khi xây dựng', '% XD+TB', 0, 10, { show: is('capexMode', 'build') }),
      n('miscPct', 'Chi phí khác', '% XD+TB', 0, 20, { show: is('capexMode', 'build') }),
      n('contVolPct', 'Dự phòng khối lượng', '% chi phí', 0, 50, { show: is('capexMode', 'build') }),
      n('contEscPct', 'Dự phòng trượt giá', '%/năm', 0, 20, { show: is('capexMode', 'build'), hint: 'Tính từ năm gốc của đơn giá đến năm giải ngân.' }),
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
      s('repay', 'Cách trả', [['equal', 'Gốc đều'], ['annuity', 'Gốc và lãi đều'], ['step', 'Gốc tăng dần']]),
      n('stepPct', 'Gốc năm đầu so với bình quân', '%', 10, 100, { show: is('repay', 'step'), hint: 'Gốc tăng đều mỗi năm, nhẹ hơn cho các năm đầu.' }),
      s('payFreq', 'Số kỳ trả mỗi năm', [[1, '1'], [2, '2'], [4, '4']])
    ] },
    { id: 'opex', title: 'Chi phí vận hành', fields: [
      n('omPct', 'Chi phí O&M', '% XD+TB/năm', 0, 20, { quick: true, hint: 'XD+TB là giá trị xây dựng và thiết bị.' }),
      n('omEsc', 'Trượt chi phí O&M', '%/năm', 0, 15),
      n('omY1', 'O&M năm đầu so với bình thường', '%', 0, 100, { hint: 'Dưới 100% nếu năm đầu còn bảo hành.' }),
      n('costBase', 'Năm gốc của đơn giá', 'năm', 2015, 2060, { int: true }),
      s('insMode', 'Cơ sở tính bảo hiểm tài sản', [['fixed', 'Giá trị XD+TB'], ['net', 'Giá trị còn lại']]),
      n('insPct', 'Bảo hiểm tài sản', '%/năm', 0, 5),
      s('leaseMode', 'Cách nhập tiền thuê đất, mặt nước', [['total', 'Tổng tiền mỗi năm'], ['area', 'Diện tích và đơn giá']], { quick: true }),
      n('lease', 'Thuê đất hoặc mặt nước', 'tỷ đồng/năm', 0, 10000, { quick: true, show: is('leaseMode', 'total') }),
      n('leaseHa', 'Diện tích thuê', 'ha', 0, 20000, { quick: true, show: is('leaseMode', 'area') }),
      n('leaseRate', 'Đơn giá thuê', 'triệu đồng/ha/năm', 0, 10000, { quick: true, show: is('leaseMode', 'area'), hint: 'Thay bằng đơn giá của địa phương.' }),
      n('leaseCutPct', 'Giảm tiền thuê những năm đầu', '%', 0, 100, { show: is('leaseMode', 'area') }),
      n('leaseCutYears', 'Số năm được giảm', 'năm', 0, 40, { int: true, show: is('leaseMode', 'area') }),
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
      s('depMode', 'Cách khấu hao', [['single', 'Một thời hạn'], ['group', 'Tách nhóm tài sản']]),
      n('depYears', 'Khấu hao', 'năm', 1, 40, { int: true, show: is('depMode', 'single') }),
      n('depEquip', 'Khấu hao thiết bị', 'năm', 1, 40, { int: true, show: is('depMode', 'group') }),
      n('depCivil', 'Khấu hao xây dựng', 'năm', 1, 50, { int: true, show: is('depMode', 'group') }),
      n('depLand', 'Phân bổ bồi thường', 'năm', 1, 50, { int: true, show: is('depMode', 'group') }),
      n('taxPref', 'Thuế suất ưu đãi', '%', 0, 50),
      n('taxPrefYears', 'Số năm ưu đãi', 'năm', 0, 40, { int: true }),
      n('taxStd', 'Thuế suất phổ thông', '%', 0, 50),
      n('taxFree', 'Miễn thuế', 'năm', 0, 20, { int: true }),
      n('taxHalf', 'Giảm 50% tiếp theo', 'năm', 0, 20, { int: true }),
      n('lossYears', 'Được chuyển lỗ', 'năm', 0, 10, { int: true }),
      s('taxBasis', 'Thuế trong IRR dự án', [['levered', 'Đã trừ lãi vay'], ['unlevered', 'Chưa trừ lãi vay']], { hint: 'Chọn “Chưa trừ lãi vay” nếu muốn IRR dự án không phụ thuộc cách vay.' })
    ] },
    { id: 'other', title: 'Chiết khấu và tỷ giá', fields: [
      s('discMode', 'Chiết khấu dự án', [['manual', 'Nhập tay'], ['wacc', 'Tính từ cơ cấu vốn (WACC)']]),
      n('discProj', 'Mức chiết khấu dự án', '%', 0, 50, { show: is('discMode', 'manual') }),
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
      if (v === undefined || v === null || v === '') { if (f.key !== 'name') missing.push(f); continue; }
      if (f.text) p[f.key] = String(v).slice(0, 80);
      else if (f.options) {
        const o = f.options.find(x => String(x[0]) === String(v) || x[1].toLowerCase() === String(v).trim().toLowerCase());
        if (o) p[f.key] = o[0]; else bad.push(f.label);
      } else { const x = parseNumber(v, f); if (x === null) bad.push(f.label); else p[f.key] = x; }
    }
    // Bản cũ chỉ có tỷ lệ P90: giữ đúng tỷ lệ đó
    if (src && src.uncMode === undefined && src.p90Pct !== undefined) p.uncMode = 'ratio';
    // File lưu từ bản cũ chưa có ô chọn cách tính: giữ cách cũ, không báo thiếu
    const isMode = f => /Mode$/.test(f.key);
    return { project: p, bad, missing: missing.filter(f => !isMode(f) && (!f.show || f.show(p))).map(f => f.label) };
  }
  return { GROUPS, ALL, BY, parseNumber, sanitize };
});
