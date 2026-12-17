# Spec: lệnh `remain`, còn được tiêu bao nhiêu trong tháng

Người duyệt: Phùng Văn Vượng · Trạng thái: đã duyệt

Bốn lệnh `add`, `list`, `total`, `delete` giữ nguyên theo `docs/contract.md`. Spec này chốt lệnh mới `remain [mã danh mục]`.

## User story

Là Minh, người hay vượt hạn mức chi tiêu mà cuối tháng mới biết, mình muốn giữa tháng gõ một lệnh để biết mỗi danh mục và cả tháng còn được tiêu bao nhiêu, mỗi ngày tiêu được bao nhiêu, để chỉnh cách tiêu ngay trong tháng thay vì đợi cuối tháng cộng tay.

## Quy tắc

1. Chỉ tính cho tháng chứa hôm nay (lấy qua `today()`); lệnh không nhận tham số tháng. Đã chi = tổng mọi khoản chi trong tháng đó.
2. Số ngày còn lại tính từ hôm nay tới hết ngày cuối tháng, kể cả hôm nay (18/12 còn 14 ngày, 31/12 còn 1 ngày).
3. Mỗi danh mục: còn lại = hạn mức − đã chi; mỗi ngày = còn lại ÷ số ngày còn lại, làm tròn xuống tới nghìn đồng.
4. Đã chi lớn hơn hạn mức: in `<tên>: đã vượt <đã chi − hạn mức>`, không in phần mỗi ngày. Đã chi bằng hạn mức: in `còn 0 đ, 0 đ/ngày`.
5. Dòng cả tháng: còn lại = tổng hạn mức − tổng đã chi, chia mỗi ngày như quy tắc 3; vượt thì in `Cả tháng: đã vượt <số tiền>`.
6. Dòng đầu luôn là `Còn <N> ngày đến hết <dd/mm/yyyy ngày cuối tháng>`.
7. Không gõ mã danh mục: in mọi danh mục theo thứ tự trong `categories.json`, rồi dòng `Cả tháng`. Gõ mã: chỉ in dòng đầu và dòng của danh mục đó (không có dòng `Cả tháng`). Mã không phân biệt hoa thường, bỏ khoảng trắng hai đầu; câu in ra dùng tên danh mục trong dữ liệu.
8. Dòng danh mục còn tiền: `<tên>: còn <còn lại> đ, <mỗi ngày> đ/ngày` (tiền có dấu chấm ngăn hàng nghìn).
9. Lỗi, kiểm theo thứ tự, gặp lỗi đầu tiên thì in đúng một câu bằng `console.error`, mã thoát 1, không ghi dữ liệu:
   1. Thừa tham số (hơn một): `Cách dùng: node src/app.js remain [mã danh mục]`
   2. Không có danh mục: `Không có danh mục <chữ người dùng gõ, đã bỏ khoảng trắng hai đầu>`
10. Khối cách dùng `USAGE` thêm dòng `  node src/app.js remain [mã danh mục]                           số tiền còn được tiêu tháng này` (sau dòng `delete`).

## Tiêu chí chấp nhận

Hôm nay mặc định là 18/12/2026 (do `scripts/try.js` đặt), chạy trên bản sao dữ liệu. Kết quả nhiều dòng thì mỗi dòng ghi trong một cặp dấu backtick, theo đúng thứ tự in ra. Khi nối nhiều lệnh bằng `+`, mã thoát ghi ở cuối tiêu chí là của lệnh cuối cùng.

### Lệnh mới `remain`

1. Không gõ mã danh mục: `node scripts/try.js remain` → in `Còn 14 ngày đến hết 31/12/2026`, `Ăn uống: còn 1.170.000 đ, 83.000 đ/ngày`, `Đi lại: đã vượt 10.000 đ`, `Học tập: còn 150.000 đ, 10.000 đ/ngày`, `Giải trí: đã vượt 30.000 đ`, `Khác: còn 110.000 đ, 7.000 đ/ngày`, `Cả tháng: còn 1.390.000 đ, 99.000 đ/ngày` → mã thoát 0.
2. Gõ một mã danh mục: `node scripts/try.js remain an-uong` → in `Còn 14 ngày đến hết 31/12/2026`, `Ăn uống: còn 1.170.000 đ, 83.000 đ/ngày`, không có dòng Cả tháng → mã thoát 0.
3. Mã viết hoa, có khoảng trắng hai đầu: `node scripts/try.js remain " AN-UONG "` → in `Ăn uống: còn 1.170.000 đ, 83.000 đ/ngày` → mã thoát 0.
4. Một danh mục đã vượt: `node scripts/try.js remain di-lai` → in `Còn 14 ngày đến hết 31/12/2026`, `Đi lại: đã vượt 10.000 đ` → mã thoát 0.
5. Số còn lại đổi sau khi ghi thêm: `node scripts/try.js add 2026-12-18 35000 an-uong Cơm trưa + remain an-uong` → in `Đã thêm GD017: 18/12/2026, Ăn uống, 35.000 đ`, `Ăn uống: còn 1.135.000 đ, 81.000 đ/ngày` → mã thoát 0.
6. Chi đúng bằng hạn mức: `node scripts/try.js add 2026-12-18 110000 khac + remain khac` → in `Khác: còn 0 đ, 0 đ/ngày` → mã thoát 0.
7. Còn ít hơn 1.000 đ mỗi ngày thì làm tròn xuống còn 0: `node scripts/try.js add 2026-12-18 105000 khac + remain khac` → in `Khác: còn 5.000 đ, 0 đ/ngày` → mã thoát 0.
8. Cả tháng vượt hạn mức: `node scripts/try.js add 2026-12-18 1400000 khac + remain` → in `Khác: đã vượt 1.290.000 đ`, `Cả tháng: đã vượt 10.000 đ` → mã thoát 0.
9. Ngày cuối tháng còn 1 ngày: `TODAY=2026-12-31 node scripts/try.js remain an-uong` → in `Còn 1 ngày đến hết 31/12/2026`, `Ăn uống: còn 1.170.000 đ, 1.170.000 đ/ngày` → mã thoát 0. (Lệnh đặt `TODAY` nên bộ tự kiểm không chạy tiêu chí này; người duyệt chạy tay.)
10. Tháng mới chưa có khoản chi: `TODAY=2027-01-05 node scripts/try.js remain` → in `Còn 27 ngày đến hết 31/01/2027`, `Ăn uống: còn 1.500.000 đ, 55.000 đ/ngày`, `Đi lại: còn 300.000 đ, 11.000 đ/ngày`, `Học tập: còn 500.000 đ, 18.000 đ/ngày`, `Giải trí: còn 400.000 đ, 14.000 đ/ngày`, `Khác: còn 200.000 đ, 7.000 đ/ngày`, `Cả tháng: còn 2.900.000 đ, 107.000 đ/ngày` → mã thoát 0. (Chạy tay như tiêu chí 9.)
11. Lỗi, không có danh mục: `node scripts/try.js remain an-vat` → báo lỗi `Không có danh mục an-vat` → mã thoát 1.
12. Lỗi, thừa tham số (kiểm trước danh mục): `node scripts/try.js remain an-vat khac` → báo lỗi `Cách dùng: node src/app.js remain [mã danh mục]` → mã thoát 1.
13. Báo lỗi thì dữ liệu giữ nguyên: `node scripts/try.js remain an-vat + list` → in `Không có danh mục an-vat`, `Tổng: 1.510.000 đ (13 khoản)` → mã thoát 0.
14. Khối cách dùng có lệnh mới: `node scripts/try.js help` → báo lỗi, dòng đầu `Cách dùng:`, có dòng chứa `remain [mã danh mục]` và `số tiền còn được tiêu tháng này` → mã thoát 1.

### Lệnh `list` (theo hợp đồng)

15. `node scripts/try.js list 2026-11` → in `GD001 | 25/11 | Ăn uống | 45.000 đ | Cơm trưa`, `GD002 | 28/11 | Học tập | 120.000 đ | Sách tiếng Anh`, `GD003 | 30/11 | Đi lại | 30.000 đ | Xe buýt`, `Tổng: 195.000 đ (3 khoản)` → mã thoát 0.
16. Không ghi tháng thì lấy tháng của hôm nay, khoản ghi muộn xếp theo ngày, ghi chú rỗng in dấu gạch: `node scripts/try.js list` → in `GD010 | 10/12 | Ăn uống | 155.000 đ | Lẩu cùng lớp`, `GD015 | 11/12 | Đi lại | 50.000 đ | Đổ xăng`, `GD014 | 16/12 | Ăn uống | 30.000 đ | -`, `Tổng: 1.510.000 đ (13 khoản)` → mã thoát 0.
17. Tháng chưa có khoản chi: `node scripts/try.js list 2027-01` → in `Tháng 01/2027 chưa có khoản chi nào` → mã thoát 0.
18. Tháng sai dạng: `node scripts/try.js list 12-2026` → báo lỗi `Tháng không hợp lệ: 12-2026` → mã thoát 1.

### Lệnh `total` (theo hợp đồng)

19. Không ghi tháng: `node scripts/try.js total` → in `Ăn uống: 330.000 / 1.500.000 đ (22%)`, `Đi lại: 310.000 / 300.000 đ (103%) vượt hạn mức`, `Học tập: 350.000 / 500.000 đ (70%)`, `Giải trí: 430.000 / 400.000 đ (108%) vượt hạn mức`, `Khác: 90.000 / 200.000 đ (45%)`, `Tổng: 1.510.000 đ` → mã thoát 0.
20. Danh mục chưa chi vẫn có dòng: `node scripts/try.js total 2026-11` → in `Ăn uống: 45.000 / 1.500.000 đ (3%)`, `Giải trí: 0 / 400.000 đ (0%)`, `Khác: 0 / 200.000 đ (0%)`, `Tổng: 195.000 đ` → mã thoát 0.
21. Tháng không có thật: `node scripts/try.js total 2026-13` → báo lỗi `Tháng không hợp lệ: 2026-13` → mã thoát 1.

### Lệnh `add` (theo hợp đồng)

22. Ghi một khoản chi rồi xem lại: `node scripts/try.js add 2026-12-18 35000 an-uong Cơm trưa + list` → in `Đã thêm GD017: 18/12/2026, Ăn uống, 35.000 đ`, `GD017 | 18/12 | Ăn uống | 35.000 đ | Cơm trưa`, `Tổng: 1.545.000 đ (14 khoản)` → mã thoát 0.
23. Mã danh mục viết hoa, ngày tháng trước, không ghi chú: `node scripts/try.js add 2026-11-30 20000 KHAC` → in `Đã thêm GD017: 30/11/2026, Khác, 20.000 đ` → mã thoát 0.
24. Ngày không có thật: `node scripts/try.js add 2026-02-30 35000 an-uong` → báo lỗi `Ngày không hợp lệ: 2026-02-30` → mã thoát 1.
25. Sai cả ngày, số tiền, danh mục thì chỉ báo lỗi đầu tiên theo thứ tự: `node scripts/try.js add 2026-12-19 35k an-vat` → báo lỗi `Không ghi khoản chi cho ngày sau hôm nay: 19/12/2026` → mã thoát 1.
26. Số tiền bằng 0: `node scripts/try.js add 2026-12-18 0 an-uong` → báo lỗi `Số tiền không hợp lệ: 0` → mã thoát 1.
27. Thiếu mã danh mục: `node scripts/try.js add 2026-12-18 35000` → báo lỗi `Cách dùng: node src/app.js add <ngày> <số tiền> <mã danh mục> [ghi chú]` → mã thoát 1.

### Lệnh `delete` (theo hợp đồng)

28. Mã viết thường vẫn xóa được, rồi xem lại: `node scripts/try.js delete gd016 + list` → in `Đã xóa GD016`, `Tổng: 1.485.000 đ (12 khoản)` → mã thoát 0.
29. Khoản chi tháng trước đã chốt: `node scripts/try.js delete GD002` → báo lỗi `Không xóa được GD002: khoản chi tháng 11/2026 đã chốt` → mã thoát 1.
30. Không có khoản chi: `node scripts/try.js delete GD999` → báo lỗi `Không có khoản chi GD999` → mã thoát 1.

## Ngoài phạm vi

- Xem số còn lại của tháng khác tháng hôm nay (tháng cũ đã có `total`).
- Sửa hạn mức danh mục.
- Tự cảnh báo khi `add` làm vượt hạn mức.
- Gợi ý chuyển tiền giữa các danh mục.
- Mọi thay đổi với bốn lệnh `add`, `list`, `total`, `delete` trong hợp đồng.
