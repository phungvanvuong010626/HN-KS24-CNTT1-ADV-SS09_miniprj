# AGENTS.md: sổ chi tiêu cá nhân (expenses)

Chương trình dòng lệnh Node thuần ghi chi tiêu theo tháng và danh mục cho Minh. Hợp đồng 4 lệnh `add`, `list`, `total`, `delete` nằm trong `docs/contract.md`: câu in ra, câu lỗi, mã thoát phải đúng từng chữ.

## Lệnh

- `npm test`: chạy bộ test hợp đồng `test/contract.test.js` (18 ca).
- `node scripts/try.js list 2026-12`: chạy app trên bản sao của `data/`, hôm nay là 18/12/2026, in kết quả rồi dòng `mã thoát N`.
- `node scripts/try.js add 2026-12-18 35000 an-uong Cơm trưa + list`: nối nhiều lệnh bằng `+`, chạy lần lượt trên cùng một bản sao.
- Đổi hôm nay khi thử: đặt biến môi trường `TODAY=2026-12-23` trước `node scripts/try.js ...`.
- Luôn thử lệnh ghi dữ liệu (`add`, `delete`) bằng `node scripts/try.js`, không chạy thẳng `node src/app.js` lên `data/`.

## Cấu trúc thư mục

- `src/app.js`: điểm vào; hàm `run(params)` trả `{ code, lines, errors }`, khối cách dùng `USAGE`.
- `src/store.js`: `readData(name)`, `writeData(name, data)` đọc ghi `data/<name>.json` (theo `APP_DATA` nếu có).
- `src/dates.js`: `today()`, `isDate`, `addDays`, `daysBetween`, `formatDate`, `weekday`.
- `data/`: `categories.json` (5 danh mục, hạn mức tháng), `transactions.json` (GD001–GD016), sổ thật của Minh.
- `docs/contract.md`: hợp đồng cố định; `docs/specs/`: spec đã duyệt; `docs/plans/`: plan theo task.
- `scripts/try.js`: chạy thử trên bản sao dữ liệu; `test/contract.test.js`: test hợp đồng của người soạn.

## Quy ước code

- Node thuần, CommonJS (`require`, `module.exports`), không thêm thư viện ngoài.
- Đọc ghi dữ liệu chỉ qua `readData` và `writeData`; không dùng `fs` trực tiếp trong mã lệnh.
- Hôm nay chỉ lấy qua `today()`; phép tính ngày dùng hàm trong `src/dates.js` (giờ UTC).
- Mỗi lệnh là một hàm nhận mảng tham số, trả `{ code, lines }` khi thành công hoặc `{ code: 1, errors: [câu lỗi] }` khi lỗi.
- Lỗi do người dùng gõ: đúng một câu, mã thoát 1, không ghi dữ liệu; kiểm lỗi theo đúng thứ tự trong hợp đồng.
- Mã khoản chi và mã danh mục so không phân biệt hoa thường, bỏ khoảng trắng hai đầu; câu in ra dùng mã như trong dữ liệu.
- Tiền in có dấu chấm ngăn hàng nghìn và chữ ` đ` (`1.510.000 đ`); phần trăm làm tròn, 0,5 làm tròn lên.
- Thêm lệnh mới thì thêm một dòng vào khối cách dùng `USAGE`.

## Không được làm

- Không sửa tay `data/` và không chạy lệnh ghi lên `data/` thật.
- Không sửa `test/contract.test.js`, `docs/contract.md`, `scripts/try.js`, `package.json`.
- Không sửa spec đã duyệt trong `docs/specs/`; plan chỉ được đánh dấu task đã xong.
- Không cài gói npm (`npm install`), không thêm `node_modules/`.
- Không tự chạy `git add`, `git commit`, `git push`; người làm tự đọc diff rồi commit.
- Không làm thêm việc ngoài task đang giao.
