/* Đọc và ghi file. Mọi thao tác diễn ra trong trình duyệt, không gửi dữ liệu đi đâu. */
(function (root) {
  'use strict';
  const F = root.SolarFields, E = root.SolarEngine;
  let loading = null;
  function excel() {
    if (root.ExcelJS) return Promise.resolve(root.ExcelJS);
    if (!loading) loading = new Promise((ok, no) => {
      const s = document.createElement('script');
      s.src = 'vendor/exceljs.min.js';
      s.onload = () => ok(root.ExcelJS);
      s.onerror = () => { loading = null; no(new Error('Không tải được bộ đọc Excel. Kiểm tra mạng rồi thử lại.')); };
      document.head.appendChild(s);
    });
    return loading;
  }
  function save(blob, name) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  }
  const slug = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50) || 'du-an';

  function saveJson(projects) {
    save(new Blob([JSON.stringify({ app: 'solar-farm', version: 1, projects }, null, 1)], { type: 'application/json' }),
      (projects.length === 1 ? slug(projects[0].name) : 'cac-du-an') + '.json');
  }

  const HEAD = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1757AC' } };
  const head = row => row.eachCell(c => { c.font = { bold: true, color: { argb: 'FFFFFFFF' } }; c.fill = HEAD; c.alignment = { wrapText: true, vertical: 'middle' }; });
  // Chặn tên dự án bị Excel hiểu thành tên sheet không hợp lệ hoặc trùng nhau
  function sheetName(book, name) {
    const base = name.replace(/[\\/?*[\]:']/g, ' ').trim().slice(0, 26) || 'Dự án';
    let x = base, i = 2;
    while (book.worksheets.some(w => w.name.toLowerCase() === x.toLowerCase())) x = base + ' ' + i++;
    return x;
  }

  async function saveExcel(projects) {
    const X = await excel(), book = new X.Workbook();
    const inp = book.addWorksheet('Đầu vào', { views: [{ state: 'frozen', xSplit: 3, ySplit: 1 }] });
    head(inp.addRow(['Mã ô', 'Khoản mục', 'Đơn vị', ...projects.map((_, i) => 'Dự án ' + (i + 1))]));
    for (const g of F.GROUPS) {
      inp.addRow([null, g.title]).font = { bold: true };
      for (const f of g.fields) {
        const r = inp.addRow([f.key, f.label, f.unit || '', ...projects.map(p => f.options ? f.options.find(o => o[0] === p[f.key])[1] : p[f.key])]);
        projects.forEach((_, i) => {
          const c = r.getCell(4 + i);
          c.font = { color: { argb: 'FF0000FF' } }; c.alignment = { horizontal: 'right' };
          if (!f.options && !f.text) c.numFmt = f.int ? '0' : '#,##0.###';
          if (f.options) c.dataValidation = { type: 'list', allowBlank: false, formulae: ['"' + f.options.map(o => o[1]).join(',').slice(0, 250) + '"'], showErrorMessage: true };
        });
      }
    }
    // Lựa chọn có dấu phẩy sẽ làm hỏng danh sách thả xuống của Excel
    inp.eachRow(r => { const f = F.BY[r.getCell(1).value]; if (f && f.options && f.options.some(o => o[1].includes(','))) projects.forEach((_, i) => { r.getCell(4 + i).dataValidation = undefined; }); });
    inp.getColumn(1).width = 13; inp.getColumn(2).width = 40; inp.getColumn(3).width = 16;
    projects.forEach((_, i) => { inp.getColumn(4 + i).width = 24; });

    const res = projects.map(p => E.run(p)), sum = book.addWorksheet('Kết quả');
    head(sum.addRow(['Chỉ tiêu', 'Đơn vị', ...projects.map(p => p.name)]));
    for (const m of root.SolarMetrics) {
      const r = sum.addRow([m.label, m.xunit, ...res.map((x, i) => { const v = m.get(x, projects[i]); return v === null ? 'Không có' : v; })]);
      projects.forEach((_, i) => { r.getCell(3 + i).numFmt = m.fmt; r.getCell(3 + i).alignment = { horizontal: 'right' }; });
    }
    sum.addRow([]); sum.addRow(['Sheet Kết quả và các sheet dòng tiền là số đã tính sẵn. Muốn tính lại, sửa sheet Đầu vào rồi nạp file này vào app.']).font = { italic: true };
    sum.getColumn(1).width = 44; sum.getColumn(2).width = 14; projects.forEach((_, i) => { sum.getColumn(3 + i).width = 20; });

    projects.forEach((p, i) => {
      const w = book.addWorksheet(sheetName(book, p.name), { views: [{ state: 'frozen', xSplit: 1, ySplit: 1 }] }), t = root.SolarTable(res[i]);
      head(w.addRow(['Tỷ đồng, trừ khi ghi khác', ...t.years]));
      for (const l of t.lines) {
        const r = w.addRow([l.label, ...l.values]);
        r.eachCell((c, k) => { if (k > 1) c.numFmt = l.xfmt || '#,##0.00;[Red]-#,##0.00'; });
        if (l.strong) r.font = { bold: true };
      }
      w.getColumn(1).width = 34;
    });
    const buf = await book.xlsx.writeBuffer();
    save(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
      (projects.length === 1 ? slug(projects[0].name) : 'hieu-qua-cac-du-an') + '.xlsx');
  }

  const cellValue = v => v && typeof v === 'object' ? ('result' in v ? v.result : v.richText ? v.richText.map(t => t.text).join('') : v.text) : v;

  async function open(file) {
    if (file.size > 20e6) throw new Error('File lớn hơn 20 MB, không phải file của app này.');
    let raw;
    if (/\.json$/i.test(file.name)) {
      let d; try { d = JSON.parse(await file.text()); } catch (e) { throw new Error('File JSON bị hỏng, không đọc được.'); }
      raw = Array.isArray(d.projects) ? d.projects : null;
    } else if (/\.xlsx$/i.test(file.name)) {
      const X = await excel(), book = new X.Workbook();
      try { await book.xlsx.load(await file.arrayBuffer()); } catch (e) { throw new Error('Không mở được file Excel này.'); }
      const w = book.getWorksheet('Đầu vào');
      if (w) {
        const cols = {};
        w.eachRow((r, i) => {
          const key = cellValue(r.getCell(1).value);
          if (i === 1 || !F.BY[key]) return;
          for (let c = 4; c <= Math.min(w.columnCount, 53); c++) { const v = cellValue(r.getCell(c).value); if (v !== null && v !== undefined && v !== '') (cols[c] = cols[c] || {})[key] = v; }
        });
        raw = Object.keys(cols).sort((a, b) => a - b).map(c => cols[c]);
      }
    } else throw new Error('App chỉ nhận file .xlsx hoặc .json.');
    if (!raw || !raw.length) throw new Error('File không đúng mẫu của app. Bấm “Xuất Excel” để lấy file mẫu.');
    return raw.slice(0, 50).map((x, i) => {
      const r = F.sanitize(x, E.DEFAULTS);
      if (!x || !x.name) r.project.name = 'Dự án ' + (i + 1);
      return r;
    });
  }
  root.SolarIO = { saveJson, saveExcel, open };
})(window);
