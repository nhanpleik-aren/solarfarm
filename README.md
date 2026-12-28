# Hiệu quả đầu tư solar farm

Trang web tính sơ bộ hiệu quả đầu tư nhà máy điện mặt trời nối lưới (mặt đất hoặc nổi trên mặt nước), bán điện theo hợp đồng PPA.

- Kết quả: IRR, NPV, DSCR, LLCR, LCOE, thời gian hoàn vốn, dòng tiền từng năm, độ nhạy, tìm ngược giá PPA và so sánh nhiều dự án.
- Đầu vào có thể nhập thẳng hoặc để app tính: vốn từ khối lượng và đơn giá, dự phòng trượt giá, sản lượng từ hệ số công suất, tiền thuê theo diện tích, khấu hao theo nhóm tài sản, WACC. Phần "Đầu vào tính ra" ghi rõ cách tính từng số.
- Sai số sản lượng (uncertainty) là đầu vào chỉnh được. App tính P50, P75, P90, P95, P99 và hiệu quả ở từng mức.
- Tính bằng VND, hiển thị thêm USD theo tỷ giá nhập vào.
- Số liệu chỉ lưu trong trình duyệt và trong file người dùng tự tải về. Trang không gửi dữ liệu ra ngoài.
- Dự án mẫu dùng số giả định.

## Cách dùng

1. Mở trang, sửa các ô ở phần đầu vào. Kết quả đổi ngay.
2. Bấm "Xuất Excel" để lấy file mẫu. Sửa sheet "Đầu vào" rồi bấm "Nạp file".
3. Bấm "Lưu dự án" để giữ số liệu thành file `.json`.

Không đưa file số liệu dự án thật vào repository này vì repository công khai.

## Cấu trúc

| File | Nội dung |
|---|---|
| `js/engine.js` | Lõi tính toán, giá trần, giá trị mặc định |
| `js/fields.js` | Danh mục ô nhập, đơn vị, giới hạn |
| `js/app.js`, `js/charts.js` | Giao diện và biểu đồ |
| `js/io.js` | Đọc, ghi Excel và JSON |
| `test/` | Kiểm tra lõi tính, chạy bằng `node --test` |

Khi có khung giá hoặc quy định thuế mới, sửa `CEILING` và `DEFAULTS` trong `js/engine.js`.

Mỗi lần đăng bản mới, tăng số `?v=` trong `index.html` để trình duyệt không dùng file cũ.

Trang không cần bước build. GitHub Pages phát thẳng từ nhánh `main`. Phần đọc, ghi Excel dùng [ExcelJS](https://github.com/exceljs/exceljs) (giấy phép MIT, xem `vendor/exceljs.LICENSE`).
