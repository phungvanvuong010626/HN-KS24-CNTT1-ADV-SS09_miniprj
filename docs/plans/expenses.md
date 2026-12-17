# Plan: sổ chi tiêu, bốn lệnh hợp đồng và lệnh `remain`

**Spec:** `docs/specs/expenses.md`

Hợp đồng: `docs/contract.md`. Quy ước: `AGENTS.md`. Hôm nay mặc định 18/12/2026 (do `scripts/try.js` và bộ test đặt).

Cách đọc các dòng kiểm:

- Mọi lệnh thử chạy bằng `node scripts/try.js ...` (trên bản sao `data/`), không chạy thẳng `node src/app.js` lên `data/`.
- `scripts/try.js` in kết quả (cả `console.log` lẫn `console.error`) rồi dòng `mã thoát N`. Khi nối lệnh bằng `+`, trước mỗi lệnh có dòng `$ node src/app.js ...` và sau mỗi lệnh có dòng `mã thoát N`; mã thoát ghi trong Expected là của lệnh cuối.
- Dòng Run có `TODAY=...` viết theo Git Bash. Trong PowerShell gõ: `$env:TODAY='2026-12-31'; node scripts/try.js remain an-uong; Remove-Item Env:TODAY`.
- `npm test` chạy `node --test`; dòng tóm tắt cuối có `pass N` và `fail N` (Node mới in dạng `ℹ pass N`, Node cũ in `# pass N`).
- "TC n" là tiêu chí chấp nhận số n trong spec.

Bảng tiêu chí → task:

| Tiêu chí | Task |
|---|---|
| TC 15, 16, 17, 18 (`list`) | Task 1 |
| TC 19, 20, 21 (`total`) | Task 2 |
| TC 22, 23, 24, 25, 26, 27 (`add`) | Task 3 |
| TC 28, 29, 30 (`delete`) | Task 4 |
| TC 1, 8, 10 (`remain` không gõ mã) | Task 5 |
| TC 2, 3, 4, 5, 6, 7, 9, 11, 12, 13, 14 (`remain` có mã, lỗi, cách dùng) | Task 6 |
| 18 ca `npm test`, dữ liệu thật không đổi | Task 6 |

---

### Task 1: khung `run`, hàm in tiền và lệnh `list`

**Files:**

- Create: `src/format.js`
- Modify: `src/app.js`

**Interfaces:**

- Consumes: không có (task đầu tiên).
- Produces:
  - `src/format.js`: `formatNumber(n)` → `'1.510.000'` (dấu chấm ngăn hàng nghìn, `0` → `'0'`); `formatMoney(n)` → `'1.510.000 đ'`.
  - `src/app.js`: `run(params)` chọn lệnh theo `params[0]` từ một bảng `{ list, ... }`, gọi hàm lệnh với phần tham số còn lại; không gõ lệnh hoặc lệnh lạ trả `{ code: 1, errors: USAGE }`.
  - `src/app.js`: `parseMonth(arg)` → `{ month: 'YYYY-MM' }` hoặc `{ error: 'Tháng không hợp lệ: <arg>' }`; không có `arg` thì lấy tháng của `today()`. Hợp lệ khi đúng dạng `YYYY-MM` và `isDate(arg + '-01')`.
  - `src/app.js`: `findCategory(categories, input)` → danh mục có `code` trùng `input` sau khi bỏ khoảng trắng hai đầu và so không phân biệt hoa thường, không có thì `undefined`.
  - `src/app.js`: `list(args)` theo hợp đồng mục 3.2.

Bước:

- Tạo `src/format.js` với `formatNumber`, `formatMoney` (CommonJS, `module.exports`).
- Trong `src/app.js`: thêm bảng lệnh và sửa `run` như phần Produces; giữ nguyên khối in kết quả ở cuối tệp.
- Viết `parseMonth`, `findCategory` (hàm dùng chung cho các task sau).
- Viết `list(args)`: đọc `transactions` và `categories` qua `readData`; lọc khoản có `date` thuộc tháng; xếp theo `date`, cùng ngày theo `code`; mỗi dòng `<mã> | <dd/mm> | <tên danh mục> | <formatMoney> | <ghi chú hoặc ->`; dòng cuối `Tổng: <formatMoney> (<n> khoản)`. Tháng không có khoản: `Tháng <MM/YYYY> chưa có khoản chi nào`. Ngày `dd/mm` lấy từ `formatDate`.
- Run: `node scripts/try.js list 2026-11`
  Expected: (TC 15) `GD001 | 25/11 | Ăn uống | 45.000 đ | Cơm trưa`, `GD002 | 28/11 | Học tập | 120.000 đ | Sách tiếng Anh`, `GD003 | 30/11 | Đi lại | 30.000 đ | Xe buýt`, `Tổng: 195.000 đ (3 khoản)`, `mã thoát 0`.
- Run: `node scripts/try.js list`
  Expected: (TC 16) 13 dòng khoản chi tháng 12; trong đó `GD010 | 10/12 | Ăn uống | 155.000 đ | Lẩu cùng lớp` đứng ngay trước `GD015 | 11/12 | Đi lại | 50.000 đ | Đổ xăng`, có dòng `GD014 | 16/12 | Ăn uống | 30.000 đ | -`; dòng cuối `Tổng: 1.510.000 đ (13 khoản)`, rồi `mã thoát 0`.
- Run: `node scripts/try.js list 2027-01`
  Expected: (TC 17) `Tháng 01/2027 chưa có khoản chi nào`, `mã thoát 0`.
- Run: `node scripts/try.js list 12-2026`
  Expected: (TC 18) `Tháng không hợp lệ: 12-2026`, `mã thoát 1`.
- Run: `npm test`
  Expected: tóm tắt cuối `pass 6`, `fail 12` (4 ca `list` + 2 ca cách dùng qua).
- Dừng để bạn đọc diff (`git diff`, `git status`), chưa làm Task 2.

---

### Task 2: lệnh `total`

**Files:**

- Modify: `src/app.js`

**Interfaces:**

- Consumes: Task 1: `parseMonth`, `formatNumber`, `formatMoney`, bảng lệnh trong `run`.
- Produces: `total(args)` theo hợp đồng mục 3.3, đăng ký vào bảng lệnh.

Bước:

- Viết `total(args)`: tháng qua `parseMonth`; cộng `amount` theo `category` của các khoản trong tháng; mỗi danh mục theo thứ tự `categories.json`: `<tên>: <formatNumber(đã chi)> / <formatMoney(hạn mức)> (<phần trăm>%)`, thêm ` vượt hạn mức` khi đã chi lớn hơn hạn mức; dòng cuối `Tổng: <formatMoney>`.
- Phần trăm: `Math.round(đã chi * 100 / hạn mức)` (tính `đã chi * 100` trước để 107,5 ra đúng và làm tròn lên 108).
- Đăng ký `total` vào bảng lệnh.
- Run: `node scripts/try.js total`
  Expected: (TC 19) `Ăn uống: 330.000 / 1.500.000 đ (22%)`, `Đi lại: 310.000 / 300.000 đ (103%) vượt hạn mức`, `Học tập: 350.000 / 500.000 đ (70%)`, `Giải trí: 430.000 / 400.000 đ (108%) vượt hạn mức`, `Khác: 90.000 / 200.000 đ (45%)`, `Tổng: 1.510.000 đ`, `mã thoát 0`.
- Run: `node scripts/try.js total 2026-11`
  Expected: (TC 20) 5 dòng danh mục, trong đó `Ăn uống: 45.000 / 1.500.000 đ (3%)`, `Giải trí: 0 / 400.000 đ (0%)`, `Khác: 0 / 200.000 đ (0%)`; dòng cuối `Tổng: 195.000 đ`, rồi `mã thoát 0`.
- Run: `node scripts/try.js total 2026-13`
  Expected: (TC 21) `Tháng không hợp lệ: 2026-13`, `mã thoát 1`.
- Run: `npm test`
  Expected: tóm tắt cuối `pass 7`, `fail 11`.
- Dừng để bạn đọc diff, chưa làm Task 3.

---

### Task 3: lệnh `add`

**Files:**

- Modify: `src/app.js`

**Interfaces:**

- Consumes: Task 2: bảng lệnh đã có `list`, `total` (và qua đó các hàm của Task 1: `findCategory`, `formatMoney`, `list` để xem lại).
- Produces: `add(args)` theo hợp đồng mục 3.1, đăng ký vào bảng lệnh; ghi `transactions` qua `writeData`.

Bước:

- Viết `add(args)`, kiểm lỗi đúng thứ tự hợp đồng, gặp lỗi đầu tiên thì trả `{ code: 1, errors: [câu] }` và không ghi:
  1. ít hơn 3 tham số → `Cách dùng: node src/app.js add <ngày> <số tiền> <mã danh mục> [ghi chú]`;
  2. `!isDate(ngày)` → `Ngày không hợp lệ: <ngày>`;
  3. `ngày > today()` → `Không ghi khoản chi cho ngày sau hôm nay: <formatDate(ngày)>`;
  4. số tiền không khớp `^\d+$` hoặc bằng 0 → `Số tiền không hợp lệ: <số tiền>`;
  5. `findCategory` không thấy → `Không có danh mục <mã đã bỏ khoảng trắng hai đầu>`.
- Hợp lệ: mã mới = số lớn nhất trong các mã `GDnnn` + 1, đủ 3 chữ số; ghi chú = các tham số sau mã danh mục nối bằng một dấu cách (không có thì `''`); thêm `{ code, date, amount, category: <code trong dữ liệu>, note }` vào cuối mảng, `writeData('transactions', ...)`; in `Đã thêm <mã>: <formatDate(ngày)>, <tên danh mục>, <formatMoney>`.
- Đăng ký `add` vào bảng lệnh.
- Run: `node scripts/try.js add 2026-12-18 35000 an-uong Cơm trưa + list`
  Expected: (TC 22) lệnh đầu in `Đã thêm GD017: 18/12/2026, Ăn uống, 35.000 đ`; lệnh `list` có dòng `GD017 | 18/12 | Ăn uống | 35.000 đ | Cơm trưa` rồi `Tổng: 1.545.000 đ (14 khoản)`; dòng cuối `mã thoát 0`.
- Run: `node scripts/try.js add 2026-11-30 20000 KHAC`
  Expected: (TC 23) `Đã thêm GD017: 30/11/2026, Khác, 20.000 đ`, `mã thoát 0`.
- Run: `node scripts/try.js add 2026-02-30 35000 an-uong`
  Expected: (TC 24) `Ngày không hợp lệ: 2026-02-30`, `mã thoát 1`.
- Run: `node scripts/try.js add 2026-12-19 35k an-vat`
  Expected: (TC 25) đúng một dòng lỗi `Không ghi khoản chi cho ngày sau hôm nay: 19/12/2026`, `mã thoát 1`.
- Run: `node scripts/try.js add 2026-12-18 0 an-uong`
  Expected: (TC 26) `Số tiền không hợp lệ: 0`, `mã thoát 1`.
- Run: `node scripts/try.js add 2026-12-18 35000`
  Expected: (TC 27) `Cách dùng: node src/app.js add <ngày> <số tiền> <mã danh mục> [ghi chú]`, `mã thoát 1`.
- Run: `npm test`
  Expected: tóm tắt cuối `pass 14`, `fail 4` (4 ca `delete` còn trượt).
- Dừng để bạn đọc diff, chưa làm Task 4.

---

### Task 4: lệnh `delete`

**Files:**

- Modify: `src/app.js`

**Interfaces:**

- Consumes: Task 3: bảng lệnh đã có `add`, `list`, `total`; cách ghi `transactions` qua `writeData` như `add`.
- Produces: `delete` theo hợp đồng mục 3.4, đăng ký vào bảng lệnh với khóa `'delete'` (tên hàm khác từ khóa `delete`, ví dụ `remove`).

Bước:

- Viết hàm xóa, kiểm lỗi đúng thứ tự hợp đồng:
  1. thiếu mã → `Cách dùng: node src/app.js delete <mã khoản chi>`;
  2. không có khoản nào có `code` trùng mã (bỏ khoảng trắng hai đầu, so không phân biệt hoa thường) → `Không có khoản chi <mã đã bỏ khoảng trắng>`;
  3. `date` của khoản không thuộc tháng của `today()` → `Không xóa được <mã trong dữ liệu>: khoản chi tháng <MM/YYYY> đã chốt`.
- Hợp lệ: bỏ khoản khỏi mảng, `writeData('transactions', ...)`, in `Đã xóa <mã trong dữ liệu>`.
- Đăng ký vào bảng lệnh.
- Run: `node scripts/try.js delete gd016 + list`
  Expected: (TC 28) lệnh đầu in `Đã xóa GD016`; lệnh `list` không còn dòng `GD016`, dòng cuối `Tổng: 1.485.000 đ (12 khoản)`; dòng cuối cùng `mã thoát 0`.
- Run: `node scripts/try.js delete GD002`
  Expected: (TC 29) `Không xóa được GD002: khoản chi tháng 11/2026 đã chốt`, `mã thoát 1`.
- Run: `node scripts/try.js delete GD999`
  Expected: (TC 30) `Không có khoản chi GD999`, `mã thoát 1`.
- Run: `npm test`
  Expected: tóm tắt cuối `pass 18`, `fail 0`.
- Dừng để bạn đọc diff, chưa làm Task 5.

---

### Task 5: lệnh `remain` cho cả tháng (không gõ mã danh mục)

**Files:**

- Modify: `src/app.js`

**Interfaces:**

- Consumes: Task 4: bảng lệnh đủ bốn lệnh hợp đồng (dùng lại `formatMoney`, `findCategory` từ các task trước; `add` để ghi thêm khi kiểm).
- Produces:
  - `remainLine(label, limit, spent, daysLeft)` → `'<label>: còn <formatMoney(còn lại)>, <formatMoney(mỗi ngày)>/ngày'` hoặc `'<label>: đã vượt <formatMoney(đã chi − hạn mức)>'`; mỗi ngày = `Math.floor(còn lại / daysLeft / 1000) * 1000`.
  - `remain(args)` đăng ký vào bảng lệnh, chưa xử lý tham số (Task 6 làm).

Bước:

- Tính tháng của `today()`; ngày cuối tháng = ngày trước ngày 01 của tháng sau (dùng `addDays`, ví dụ `addDays(<tháng>-28, 4)` lấy một ngày ở tháng sau, cắt `YYYY-MM` + `-01`, rồi `addDays(..., -1)`); số ngày còn lại = `daysBetween(today(), ngày cuối) + 1`.
- Dòng đầu: `Còn <N> ngày đến hết <formatDate(ngày cuối)>`.
- Đã chi mỗi danh mục = tổng `amount` các khoản trong tháng; in `remainLine` cho từng danh mục theo thứ tự `categories.json`, rồi `remainLine('Cả tháng', tổng hạn mức, tổng đã chi, N)`.
- Đăng ký `remain` vào bảng lệnh.
- Run: `node scripts/try.js remain`
  Expected: (TC 1) `Còn 14 ngày đến hết 31/12/2026`, `Ăn uống: còn 1.170.000 đ, 83.000 đ/ngày`, `Đi lại: đã vượt 10.000 đ`, `Học tập: còn 150.000 đ, 10.000 đ/ngày`, `Giải trí: đã vượt 30.000 đ`, `Khác: còn 110.000 đ, 7.000 đ/ngày`, `Cả tháng: còn 1.390.000 đ, 99.000 đ/ngày`, `mã thoát 0`.
- Run: `node scripts/try.js add 2026-12-18 1400000 khac + remain`
  Expected: (TC 8) lệnh `remain` có dòng `Khác: đã vượt 1.290.000 đ` và dòng cuối `Cả tháng: đã vượt 10.000 đ`; dòng cuối cùng `mã thoát 0`.
- Run: `TODAY=2027-01-05 node scripts/try.js remain`
  Expected: (TC 10, chạy tay) `Còn 27 ngày đến hết 31/01/2027`, `Ăn uống: còn 1.500.000 đ, 55.000 đ/ngày`, `Đi lại: còn 300.000 đ, 11.000 đ/ngày`, `Học tập: còn 500.000 đ, 18.000 đ/ngày`, `Giải trí: còn 400.000 đ, 14.000 đ/ngày`, `Khác: còn 200.000 đ, 7.000 đ/ngày`, `Cả tháng: còn 2.900.000 đ, 107.000 đ/ngày`, `mã thoát 0`.
- Run: `npm test`
  Expected: tóm tắt cuối `pass 18`, `fail 0`.
- Dừng để bạn đọc diff, chưa làm Task 6.

---

### Task 6: `remain` theo một danh mục, câu lỗi và dòng cách dùng

**Files:**

- Modify: `src/app.js`

**Interfaces:**

- Consumes: Task 5: `remain(args)`, `remainLine`, cách tính số ngày còn lại và dòng đầu.
- Produces: `remain(args)` đủ quy tắc 7 và 9 của spec; khối `USAGE` có dòng `remain`.

Bước:

- Kiểm lỗi trước khi in gì, đúng thứ tự spec:
  1. `args.length > 1` → `Cách dùng: node src/app.js remain [mã danh mục]`;
  2. có một tham số mà `findCategory` không thấy → `Không có danh mục <chữ đã bỏ khoảng trắng hai đầu>`.
- Có mã hợp lệ: chỉ in dòng đầu và `remainLine` của danh mục đó (tên lấy từ dữ liệu), không có dòng `Cả tháng`.
- Thêm vào `USAGE`, ngay sau dòng `delete`, đúng dòng: `  node src/app.js remain [mã danh mục]                           số tiền còn được tiêu tháng này`.
- Run: `node scripts/try.js remain an-uong`
  Expected: (TC 2) đúng hai dòng `Còn 14 ngày đến hết 31/12/2026`, `Ăn uống: còn 1.170.000 đ, 83.000 đ/ngày`, rồi `mã thoát 0` (không có dòng `Cả tháng`).
- Run: `node scripts/try.js remain " AN-UONG "`
  Expected: (TC 3) `Còn 14 ngày đến hết 31/12/2026`, `Ăn uống: còn 1.170.000 đ, 83.000 đ/ngày`, `mã thoát 0`.
- Run: `node scripts/try.js remain di-lai`
  Expected: (TC 4) `Còn 14 ngày đến hết 31/12/2026`, `Đi lại: đã vượt 10.000 đ`, `mã thoát 0`.
- Run: `node scripts/try.js add 2026-12-18 35000 an-uong Cơm trưa + remain an-uong`
  Expected: (TC 5) lệnh đầu in `Đã thêm GD017: 18/12/2026, Ăn uống, 35.000 đ`; lệnh `remain` in `Còn 14 ngày đến hết 31/12/2026`, `Ăn uống: còn 1.135.000 đ, 81.000 đ/ngày`; dòng cuối `mã thoát 0`.
- Run: `node scripts/try.js add 2026-12-18 110000 khac + remain khac`
  Expected: (TC 6) lệnh `remain` in `Khác: còn 0 đ, 0 đ/ngày`; dòng cuối `mã thoát 0`.
- Run: `node scripts/try.js add 2026-12-18 105000 khac + remain khac`
  Expected: (TC 7) lệnh `remain` in `Khác: còn 5.000 đ, 0 đ/ngày`; dòng cuối `mã thoát 0`.
- Run: `TODAY=2026-12-31 node scripts/try.js remain an-uong`
  Expected: (TC 9, chạy tay) `Còn 1 ngày đến hết 31/12/2026`, `Ăn uống: còn 1.170.000 đ, 1.170.000 đ/ngày`, `mã thoát 0`.
- Run: `node scripts/try.js remain an-vat`
  Expected: (TC 11) `Không có danh mục an-vat`, `mã thoát 1`.
- Run: `node scripts/try.js remain an-vat khac`
  Expected: (TC 12) `Cách dùng: node src/app.js remain [mã danh mục]`, `mã thoát 1`.
- Run: `node scripts/try.js remain an-vat + list`
  Expected: (TC 13) lệnh đầu in `Không có danh mục an-vat`, `mã thoát 1`; lệnh `list` có dòng cuối `Tổng: 1.510.000 đ (13 khoản)`; dòng cuối cùng `mã thoát 0`.
- Run: `node scripts/try.js help`
  Expected: (TC 14) dòng đầu `Cách dùng:`, có dòng `  node src/app.js remain [mã danh mục]                           số tiền còn được tiêu tháng này` ngay sau dòng `delete`, rồi `mã thoát 1`.
- Run: `npm test`
  Expected: tóm tắt cuối `pass 18`, `fail 0`.
- Run: `git status --short`
  Expected: chỉ có ` M src/app.js` (và các tệp `src/` của plan); không có dòng nào dưới `data/`, `test/`, `docs/contract.md`, `docs/specs/`, `scripts/`, `package.json`.
- Dừng để bạn đọc diff và tự commit.

