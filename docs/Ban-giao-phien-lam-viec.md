# Bàn giao phiên làm việc — chức năng Bản tin

Cập nhật: 07/12/2026. Dùng để tiếp tục công việc ở phiên mới, ở bất kỳ máy nào.

## 0. Cách dùng file này (đọc trước)

- File này và đặc tả nằm trong thư mục `docs/` của repo, đi theo code qua GitHub. Đây là **bản chính duy nhất**; các bản cũ trong Project claude.ai không dùng nữa.
- Chủ dự án làm trên **2 máy Windows** (nhà và cơ quan), repo ở `D:\Web-GIS-Radar-PHA` (máy nhà: `D:\Web-GIS`).
- Nhánh làm việc của chức năng Bản tin: **`feature/ban-tin`**.
- **Đầu phiên:** kéo code mới nhất về (`git pull`), đọc file này và `docs/Dac-ta-chuc-nang-ban-tin.md`.
- **Cuối phiên:** cập nhật file này (mục 1, 7 và ngày cập nhật), rồi commit và push lên `feature/ban-tin`.
- Bên chat claude.ai chỉ đọc được (qua đồng bộ GitHub của Project). Điều gì chốt ở chat thì đem sang Code để ghi vào `docs/`.

## 1. Đang ở đâu

- Tiến độ (07/12): xong giai đoạn 0, 1, 2; giai đoạn 3 xong trừ 4 ca kiểm thử chờ GeoServer; giai đoạn 4 xong 4.1–4.4, **bước kế tiếp là 4.5**. Trạng thái từng bước và ghi chú ở tab Lộ trình (mục 2).
- Giai đoạn 2 (soạn bản tin, xong 03/12): form tự sinh từ `fields.json` (2.7), la bàn 16 hướng (2.8), chọn xã/phường cảnh báo (2.9), bản xem trước A4 (2.10), tự lưu nháp và mở lại nháp `/bulletins/:id/edit` (2.11), kiểm thử `docs/Kiem-thu-soan-ban-tin.md` (2.12). Kèm: thông báo dạng toast (sonner, `lib/notify.js`).
- Giai đoạn 3 (ảnh ra đa, chữ ký):
  - 3.1 cài `multer`; 3.2 API tải ảnh ra đa và chữ ký (`/api/uploads`, thư mục `UPLOAD_DIR`); 3.3 trang tài khoản, tải ảnh chữ ký; 3.4 ô ảnh ra đa (dán, chọn file); 3.7 "Chụp từ bản đồ" (MAX/HMAX, chọn mốc thời gian, khung tỉ lệ 11,5 × 9,9).
  - 3.7 và 3.8 vẫn **"Đang làm"**: kiểm thử `docs/Kiem-thu-anh-ra-da.md` đạt 30/34, còn D7–D10 chờ GeoServer (lớp ra đa, ranh giới, CORS). Thử được ở máy cơ quan nếu GeoServer production có dữ liệu mới.
- Giai đoạn 4 (xuất file):
  - 4.1 file mẫu sạch `backend/templates/radar-station/template.docx` (29 thẻ `{tên}`), mẫu gốc có chú giải ở `docs/mau/`. Quy tắc ngắt trang đã đặt trong file mẫu.
  - 4.2 cài `easy-template-x` 8.1.1.
  - 4.3 `GET /api/bulletins/:id/docx`: điền nháp vào mẫu (`bulletinTextService.js`, `bulletinDocxService.js`); tên file `PDIN_DONG_yyyymmdd_HHhMM`. SQL `004_template_docx_path.sql` (chỉ dữ liệu: ghi đường dẫn file mẫu).
  - 4.4 `GET /api/bulletins/:id/pdf`: LibreOffice chuyển docx → pdf (`pdfService.js`; mỗi lần một file, tối đa 60 giây; lỗi trả 502/503/504 kèm nút "Tải file Word"). Biến `SOFFICE_PATH` (mặc định `C:\Program Files\LibreOffice\program\soffice.exe`).
- Phiên 07/12 (commit `57805f3`, `4c2b9e1`):
  - Nút "Xem thử PDF" mở tab có trang chờ (vòng xoay, đếm giây), rồi hiện PDF dưới một thanh có "Tải Word (.docx)" và "Tải PDF" (đúng tên file; Word lấy cùng lúc với PDF từ cùng bản nháp đã lưu).
  - Bản tin mới: giờ ảnh tạm = mốc MAX mới nhất trên web; giờ phát tin tạm = giờ ảnh + 15 phút, đi theo giờ ảnh cho tới khi người soạn tự sửa. Ô "Giờ quan trắc" không hiện trên form nữa.
  - Bản xem trước đã khớp PDF: dòng 1,5 = 24,15pt, dòng đơn = 1,15 × cỡ chữ, giữ các dòng trống của file Word; đo lệch dưới 0,02 mm, ngắt trang giống PDF.
  - Đặc tả: chốt sửa bản tin sau ban hành (chỉ sửa nội dung, giữ giờ phát tin và ngày ban hành, không thời hạn, không giữ file cũ) và các quy tắc giờ tạm.
- Bước kế tiếp: **4.5 — so với mẫu thật, in thử**:
  - Đã biết: trong PDF, đường kẻ dưới "TRẠM RA ĐA THỜI TIẾT PHA ĐIN" và "Độc lập – Tự do – Hạnh phúc" (hình vẽ trong file Word) đè lên chân chữ. Sửa trong file mẫu (vị trí hình) rồi tạo lại.
  - So từng dòng PDF với mẫu gốc `docs/mau/…`, in thử một bản ra giấy A4.
  - Xong thì đánh dấu 4.5 "Xong" trên tab Lộ trình, rồi sang giai đoạn 5 (ban hành).
- Cách làm phiên này: chủ dự án nhiều lần cho "làm hết các mảnh" rồi xem kết quả, thay vì duyệt từng mảnh 5–20 dòng. Commit chỉ khi chủ dự án đồng ý.
- File SQL trong `backend/sql/`: `000` (tạo DB trống, đồng bộ tới 003), `001`–`004` (`004` chỉ là dữ liệu, không đổi `000`).
- Gói đã cài từ 30/11: `sonner` (frontend), `multer`, `easy-template-x` (backend). Máy kia phải chạy `npm run install:all`.

## 2. Tài liệu đã có

| Tài liệu | Ở đâu |
|---|---|
| **Lộ trình và theo dõi tiến độ** (66 bước, 10 giai đoạn; cột Xong khi, Học gì; tab Theo giai đoạn, Cách làm mỗi bước) | https://claude.ai/artifact/VZFEyQZpqiJvjGeghiyPo2 |
| Đặc tả chức năng (quyết định, phân quyền, trường mẫu, luồng, dữ liệu, API, thứ tự làm) | `docs/Dac-ta-chuc-nang-ban-tin.md` |
| Thiết kế giao diện, 4 màn hình: danh sách, soạn bản tin, chọn ảnh, xem bản tin (đổi người xem bằng Tweaks › viewer) | https://claude.ai/artifact/LPcbvPoyUWhiwaXh24Xc87 |
| Mẫu bản tin Trạm ra đa có chú giải trường {1}–{28} | Project claude.ai: `PDIN_DONG_20260928_01h20 (Mẫu tin Trạm Ra đa).docx`; bản gốc trong repo ở `docs/mau/`, bản sạch ở `backend/templates/radar-station/template.docx` |
| Mẫu bản tin Đài tỉnh (chưa hoàn thiện) | Project claude.ai: `SOLA_DONG_20260917_1130 (Mẫu tỉnh Đài Tỉnh).docx` |
| Quy tắc làm việc với mã nguồn | `CLAUDE.md` ở gốc repo |

Đặc tả là nguồn chính cho mọi quyết định; file này chỉ ghi phần chưa có trong đặc tả.

## 3. Tóm tắt các quyết định chính

- Làm bản tin Trạm ra đa trước; thiết kế mẫu theo kiểu "file docx + bản mô tả trường" để sau thêm mẫu Đài tỉnh.
- User tự ban hành, không duyệt. Người soạn và Admin đơn vị được sửa và gửi lại. Không xóa bản đã ban hành.
- Khách chỉ xem nội dung bản tin đã ban hành; tải docx/pdf phải đăng nhập (file có chữ ký). Mobile chỉ xem.
- Số bản tin đếm chung cả đơn vị, reset 1/1, cấp lúc ban hành, Admin đơn vị đặt số khởi đầu.
- Một đoạn, một ảnh. Ảnh: dán, tải lên, hoặc chụp bản đồ web đang hiển thị rồi cắt.
- Hướng di chuyển 16 hướng chính, chọn trên vòng la bàn, hướng vùng mây đi tới (đổi từ 32, 25/11/2026). Giờ ảnh phút tròn chục; giờ phát tin và phút trong tên file theo bước 5 (đổi 18/11/2026). Ngày trong tên file 8 ký tự.
- Xã/phường lấy từ lớp `radar:all_new_meger_sub_district`; tỉnh chọn đủ xã thì ghi "các xã phường thuộc tỉnh ...".
- Gmail riêng từng đơn vị (mật khẩu ứng dụng, lưu mã hóa), danh sách nhận do Admin đơn vị sửa, chỉ đính kèm pdf. Gửi lỗi thì bản tin vẫn ban hành, có nút gửi lại.
- Chữ ký là ảnh PNG theo tài khoản; chưa có thì không ban hành được.
- Khi server lỗi: làm tay bằng bộ mẫu tải sẵn, sau đó nhập bổ sung (không sửa và gửi lại được).
- Bỏ qua: Zalo, đánh giá bản tin, phê duyệt, trình thiết kế mẫu.
- Server production: Ubuntu 24.04 LTS.
- Nhánh làm việc: `feature/ban-tin` (chốt 17/11/2026).

## 4. Cấu trúc DB ứng dụng hiện có (chủ dự án cung cấp)

- `roles(id, code, name, description)`: 1 `SYSTEM_ADMIN`, 2 `ADMIN`, 3 `USER`.
- `titles(id, code, name, description)`: 1 `QTV` (Quan trắc viên), 2 `DBV` (Dự báo viên).
- `organizations(id, code, name, organization_type, province, address, active, created_at, updated_at)`; `organization_type` chỉ nhận `RADAR_STATION` hoặc `PROVINCIAL_STATION`. Dữ liệu: 1 `RDPD` Trạm Ra đa thời tiết Pha Đin (Điện Biên), 2 `SOLA` Đài KTTV tỉnh Sơn La.
- `users(id bigint, username, password_hash, full_name, email, phone, title_id, role_id, organization_id, active, last_login, created_at, updated_at)`; `title_id`, `role_id`, `organization_id` đều NOT NULL và có khóa ngoại.
- `sessions` tham chiếu `users(id)` ON DELETE CASCADE.

Chủ dự án cho biết các bảng này chưa hoàn thiện, cần bổ sung.

**Đã bổ sung ở bước 1.1 (18/11):**
- `users.organization_id` được để trống, ràng buộc `CHECK ((role_id = 1) = (organization_id IS NULL))`: System Admin thì không có đơn vị, vai trò khác bắt buộc có.
- `users` thêm cột `signature_path`.
- `organizations` thêm các cột:
  - `file_code`: 4 ký tự, không trùng giữa các đơn vị.
  - `doc_symbol`, `place_name`.
  - `bulletin_start_number`: mặc định 1.
  - `gmail_address`, `gmail_app_password_enc`.
  - `email_recipients`: kiểu `text[]`. Tạm để đơn giản; sau này Admin thêm, sửa ở bước 6.4.
- Dữ liệu: RDPD có `PDIN` / `RĐPĐ` / `Pha Đin`. SOLA chỉ có `file_code` = `SOLA`.
- Phát hiện, chưa sửa: `sessions.user_id` có kiểu `integer` trong khi `users.id` là `bigint`.

**Làm việc 2 máy:** mỗi máy có CSDL local riêng. Mọi lệnh SQL thay đổi cấu trúc phải lưu thành file trong repo (ví dụ `backend/sql/` — đặt tên khi làm bước 1) để chạy lại trên máy kia.

## 5. Điều đã biết từ mã nguồn

- Access token chứa `roleId` và `organizationId`; chưa có mã vai trò.
- `protectedRoute` chỉ kiểm tra token, gắn `req.user`; không kiểm tra vai trò.
- `/api/auth/signup` đặt sau `protectedRoute` nhưng ai đăng nhập cũng tạo được tài khoản với bất kỳ vai trò nào (có ghi chú TODO trong `authRoute.js`).
- `userService.js` có `toUserDTO`, trả `roleName`, `organizationName` nhưng không trả mã vai trò hay loại đơn vị.
- Frontend chỉ có 3 route: `/`, `/login`, `*`. Nút "Bản tin" đã có trong `navItems.js` nhưng chưa hoạt động.
- Backend giới hạn body JSON 100kb; chưa có thư viện docx, mail, upload.
- Mã đơn vị `RDPD` khác mã tên file `PDIN` và ký hiệu văn bản `RĐPĐ`: giữ `code`, thêm hai cột riêng.

## 6. Việc dự kiến cho bước 1 (chưa duyệt)

- SQL: cho `users.organization_id` trống với System Admin; thêm cột ảnh chữ ký; thêm các cột mới cho `organizations` (mã tên file, ký hiệu văn bản, địa danh, số khởi đầu, Gmail, người nhận). Gửi SQL để duyệt, chỉ chạy trên DB local, lưu thành file trong repo.
- Backend: thêm mã vai trò vào token; middleware kiểm tra vai trò và đơn vị; khóa `/signup` theo bảng phân quyền; API thêm, sửa, khóa user.
- Frontend: trang quản lý người dùng cho Admin; hiện mục Quản trị trên Sidebar theo vai trò.

## 7. Đang chờ chủ dự án

1. **Máy cơ quan, sau khi `git pull` nhánh `feature/ban-tin`** (máy này trỏ vào DB production: chủ dự án tự chạy, sao lưu trước, chỉ trong `webgis_app`):
   - `npm run install:all` (gói mới: `sonner`, `multer`, `easy-template-x`).
   - Kiểm tra mẫu đang có: `SELECT id, code, version, docx_path FROM bulletin_templates ORDER BY id;`. Production (29/11) mới có `RADAR_STATION_STORM` v1; `fields.json` đã đổi nhiều lần từ đó (máy nhà đã nạp tới bản id 6). Từ thư mục `backend` chạy `node scripts/load-template.mjs templates/radar-station/fields.json` để nạp bản mới (script tự ghi `docx_path`).
   - Chạy `backend/sql/004_template_docx_path.sql` để các bản mẫu cũ cũng có file Word (nháp tạo bằng mẫu cũ mới xuất được docx/pdf).
   - Cài LibreOffice. Nếu không cài vào `C:\Program Files\LibreOffice`, thêm `SOFFICE_PATH` vào `backend/.env`.
   - Thư mục ảnh tải lên: mặc định `backend/uploads` (hoặc `UPLOAD_DIR` trong `.env`).
   - Lưu ý: ở máy cơ quan, thao tác trên web (tạo nháp, tải ảnh, chữ ký) ghi thẳng vào DB production.
2. Thử ở máy cơ quan các ca D7–D10 trong `docs/Kiem-thu-anh-ra-da.md` (chụp bản đồ có lớp GeoServer, CORS). Đạt thì đánh dấu 3.7, 3.8 "Xong".
3. Chuẩn bị cho giai đoạn 6: Gmail của trạm kèm mật khẩu ứng dụng và danh sách người nhận.
4. Bản nháp id 4 của `test_user_rdpd` trên production là bản thử chủ dự án muốn giữ, không xóa.
5. Trong Project claude.ai: thêm thư mục `docs` vào nguồn GitHub, đổi nhánh đồng bộ sang `feature/ban-tin`, rồi xóa 2 bản cũ `claude/Dac-ta-chuc-nang-ban-tin.md` và `claude/Ban-giao-phien-lam-viec.md` (nếu chưa làm).
6. Tab Lộ trình chưa ghi các thay đổi phiên 07/12 (giờ tạm, trang chờ PDF, nút Tải Word, bản xem trước khớp PDF); cập nhật khi làm 4.5.

## 8. Việc còn mở về kỹ thuật

- Lớp gộp xã có thuộc tính tên tỉnh hay không: chưa kiểm tra.
- CORS của GeoServer và nền ArcGIS cho chức năng chụp bản đồ: chưa kiểm tra; phương án thay thế là chụp tab của trình duyệt.
- Triển khai production (Nginx, nơi lưu file): chưa rõ.
