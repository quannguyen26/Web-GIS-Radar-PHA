# Kiểm thử tay — Giai đoạn 2: Soạn bản tin và nháp (bước 2.12)

Đối chiếu với mục 4 "Mẫu bản tin" và mục 5 "Luồng sử dụng" trong `Dac-ta-chuc-nang-ban-tin.md`.
Chỉ kiểm phần đã làm ở giai đoạn 2 (bước 2.1–2.11): danh sách, form soạn, xem trước, tự lưu nháp.
Ảnh, xuất file, ban hành thuộc giai đoạn sau.

- **Môi trường:** máy nhà, DB dev, `npm run dev` (BE 5001, FE 5173), trình duyệt tích hợp của Claude.
- **Tài khoản thử** (mật khẩu trong `backend/test-accounts.local`, không ghi vào đây):
  `test_user17` (USER, Pha Đin), `test_admin` (ADMIN, Pha Đin), `test_sysadmin` (SYSTEM_ADMIN), khách.
- **Cách thử:** `Web` = thao tác trên trình duyệt; `API` = gọi API từ trình duyệt.
- **Lần chạy:** 03/12/2026, máy nhà. Trước khi thử, `test_user17` đang bị khóa trên DB dev; đã mở
  khóa bằng `test_admin` trên trang Quản lý người dùng.
- **Dọn dẹp:** nháp thử id 6–9 đã xóa khi xong; DB dev không còn nháp nào.
- **Kết quả:** 38/39 ca đạt, 1 ca chưa thử (E8). Phát hiện 1 lỗi (G1, đã sửa) và 2 ghi chú (G2, G3), xem mục G.
- **Ký hiệu:** ✅ đạt · ❌ sai (ghi lỗi ở cột Ghi chú) · để trống = chưa thử.

## A. Trang danh sách `/bulletins`

| # | Ca | Cách | Mong đợi | Kết quả | Ghi chú |
|---|---|---|---|---|---|
| A1 | Khách mở `/bulletins` | Web | Xem được; không có "Tạo bản tin", không có tab nháp | ✅ |  |
| A2 | USER mở, màn 1280 px | Web | Có "Tạo bản tin" và tab "Bản nháp của tôi (n)" | ✅ | test_user17 và test_admin |
| A3 | USER, màn dưới 1024 px | Web | Không có "Tạo bản tin", không có tab nháp | ✅ | 900 px, test_admin (cùng điều kiện với USER) |
| A4 | SYSTEM_ADMIN mở | Web | Không có "Tạo bản tin" (không soạn) | ✅ |  |
| A5 | Bấm một dòng nháp | Web | Mở `/bulletins/:id/edit` với đủ nội dung | ✅ |  |
| A6 | Xóa nháp ở danh sách: Hủy, rồi Đồng ý | Web | Hủy: nháp còn; Đồng ý: nháp mất, có toast | ✅ | Toast "Đã xóa bản nháp", tab về (0) |

## B. Quyền vào trang soạn

| # | Ca | Cách | Mong đợi | Kết quả | Ghi chú |
|---|---|---|---|---|---|
| B1 | Khách gõ `/bulletins/new` | Web | Chuyển sang đăng nhập | ✅ | Đăng nhập xong quay lại `/bulletins/new` |
| B2 | SYSTEM_ADMIN gõ `/bulletins/new` | Web | Trang 403 | ✅ |  |
| B3 | USER mở nháp của người khác `/bulletins/:id/edit` | Web, API | Báo không tìm thấy | ✅ | "Không tìm thấy bản nháp", 4 nút đầu trang khóa; API PATCH và DELETE cũng trả 404 |
| B4 | Trang soạn trên màn dưới 1024 px | Web | "Soạn bản tin trên máy tính" | ✅ | 900 px, form ẩn |

## C. Form tự sinh (2.7–2.9)

| # | Ca | Cách | Mong đợi | Kết quả | Ghi chú |
|---|---|---|---|---|---|
| C1 | Mở "Tạo bản tin" | Web | Đủ 5 phần, mỗi ô đúng loại | ✅ | Lưu nháp khóa đến khi nhập; Xem thử PDF, Ban hành khóa (giai đoạn 4, 5) |
| C2 | Zmax ngoài 30–65; ô trống bấm tăng | Web | Báo lỗi; bấm tăng bắt đầu từ 40 | ✅ | 70 → "Phải từ 30 đến 65" |
| C3 | Tốc độ min ≥ max; ô trống bấm tăng | Web | Báo lỗi; bắt đầu từ 25 và 30 | ✅ | 25/20 → "Tốc độ nhỏ nhất phải nhỏ hơn tốc độ lớn nhất" |
| C4 | Bỏ một tỉnh ở {9}; chọn hơn 3 tỉnh Zmax | Web | Tỉnh bị bỏ khỏi "Tỉnh có Zmax"; không chọn quá 3 | ✅ | Danh sách Zmax chỉ có tỉnh của {9}; đủ 3 thì mất nút Thêm |
| C5 | Tiêu đề "Nhập khác", gõ tay | Web | Xem trước đổi theo | ✅ | Ô gõ tay điền sẵn câu đang chọn; xem trước in hoa |
| C6 | Giờ phát tin trước giờ ảnh / cách quá 30 phút / phút không theo bước 5 | Web | Báo lỗi | ✅ | "Giờ phát tin phải sau giờ ảnh", "…không được sau giờ ảnh quá 30 phút"; ô phút chỉ có bước 5; tự điền mốc 5 phút kế tiếp |
| C7 | Giờ ảnh 23:50, giờ phát 00:10 | Web | Hợp lệ; ngày ban hành là ngày hôm sau | ✅ | Ảnh 03/12 → ban hành 04/12/2026 |
| C8 | La bàn: bấm Đông Nam; phím mũi tên | Web | {12} = "Đông Nam"; mũi tên xoay hướng | ✅ | → sang "Nam Đông Nam", ← về lại |
| C9 | Xã/phường: tìm không dấu; tích hết xã một tỉnh | Web | Tìm được; tỉnh chuyển sang {22} | ✅ | "muong ang" ra Mường Ảng; Lai Châu 8/8 → "các xã phường thuộc tỉnh Lai Châu" |

## D. Xem trước A4 (2.10)

| # | Ca | Cách | Mong đợi | Kết quả | Ghi chú |
|---|---|---|---|---|---|
| D1 | Trường trống và trường đã nhập | Web | Trống hiện "…"; đã nhập tô nền nhạt | ✅ |  |
| D2 | Ngày tháng trong xem trước | Web | Dạng "05 tháng 02" (NĐ 30) | ✅ | "ngày 04 tháng 12", ảnh "ngày 03 tháng 12" |
| D3 | Tăng "Cao ảnh" | Web | Khối tràn sang trang 2; Dự báo ngắt theo dòng | ✅ | Dự báo 3 dòng: sang trọn trang 2 (không ngắt được mà giữ ≥ 2 dòng mỗi bên); Dự báo 7 dòng: 3 dòng trang 1, 4 dòng trang 2. Cao ảnh về 9,9 sau khi tải lại (chưa lưu, đúng đặc tả) |

## E. Tự lưu và nháp (2.11)

| # | Ca | Cách | Mong đợi | Kết quả | Ghi chú |
|---|---|---|---|---|---|
| E1 | Mở "Tạo bản tin" rồi thoát, không nhập | Web | Không tạo nháp | ✅ |  |
| E2 | Nhập một ô, chờ 1,5 giây | Web | Tạo nháp, địa chỉ đổi sang `/bulletins/:id/edit` | ✅ |  |
| E3 | Sửa tiếp rồi tải lại trang (F5) | Web | Nội dung còn đủ | ✅ |  |
| E4 | Mất mạng (giả lập), gõ tiếp, có mạng lại | Web | Tự lưu tiếp, không mất chữ | ✅ | Giả lập bằng cách chặn yêu cầu ghi trong trang. Báo "Chưa lưu được lên máy chủ: đã giữ tạm trên trình duyệt…"; có mạng lại thì server có giá trị mới, bản tạm bị xóa, bản tạm không chứa token |
| E5 | Bản mới chưa kịp lưu, đóng trang, mở lại "Tạo bản tin" | Web | Hỏi "Khôi phục / Bỏ" | ✅ | Khôi phục xong tự tạo nháp |
| E6 | Bấm "Lưu nháp" | Web | Toast lưu thành công | ✅ | "Đã lưu nháp" |
| E7 | "Xóa nháp" trong trang soạn | Web | Hỏi xác nhận; xóa xong về danh sách, có toast | ✅ |  |
| E8 | Mở nháp tạo bằng mẫu cũ (v1, v2) | Web | Ô xã/phường báo "Nháp tạo bằng mẫu cũ…", ô khác sửa được |  | Chưa thử: DB dev không có nháp mẫu cũ; API chỉ tạo nháp bằng mẫu đang dùng |

## F. Lint và build

| # | Ca | Cách | Mong đợi | Kết quả | Ghi chú |
|---|---|---|---|---|---|
| F1 | `npm --prefix frontend run lint` | Lệnh | Không thêm lỗi mới (8 lỗi cũ) | ✅ | 8 lỗi cũ, không có lỗi ở file giai đoạn 2 |
| F2 | `npm --prefix frontend run build` | Lệnh | Build đạt | ✅ | Có cảnh báo gói JS > 500 kB (đã có từ trước) |

## G. Phát hiện khi thử

| # | Nội dung | Mức | Ghi chú |
|---|---|---|---|
| G1 | Trên DB dev, cột "Tạo lúc", "Sửa lần cuối" (và `last_login`) **lệch +7 giờ** | ✅ Đã sửa | DB dev ở máy nhà đặt `TimeZone = Asia/Bangkok`, nên `CURRENT_TIMESTAMP` ghi giờ địa phương vào cột `timestamp`; app lại đọc cột này là giờ UTC (commit 01ec8b9). DB production chạy UTC nên không bị. Đã sửa: pool DB ứng dụng (`backend/libs/dbWebApp.js`) đặt `TimeZone=UTC` cho mỗi kết nối. Thử lại: nháp mới có `createdAt` khớp giờ UTC thật. Dòng ghi trước khi sửa trên DB dev (vd `last_login` cũ) vẫn lệch, lần ghi sau sẽ đúng |
| G2 | Chuyển trang hai lần liên tiếp thật nhanh có thể làm mất phiên đăng nhập | Ghi chú | Lần `/auth/refresh` bị hủy giữa chừng: server đã đổi token nhưng trình duyệt không nhận cookie mới, lần sau trả 403. Do cơ chế xoay vòng refresh token (giai đoạn 1), hiếm gặp khi dùng bình thường |
| G3 | Header của System Admin hiện chức danh "Quan trắc viên" | Ghi chú | `users.title_id` bắt buộc nên System Admin vẫn có chức danh. Không thuộc giai đoạn 2 |
