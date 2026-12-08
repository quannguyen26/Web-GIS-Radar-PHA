# Kiểm thử tay — Giai đoạn 3: Ảnh ra đa và chữ ký (bước 3.8)

Đối chiếu với mục 2 (Chữ ký), mục 4 (Ngắt trang, cỡ ảnh) và mục 5 "Ảnh ra đa" trong
`Dac-ta-chuc-nang-ban-tin.md`. Chỉ kiểm phần đã làm ở giai đoạn 3 (bước 3.2–3.4, 3.7).
Bước 3.5 (cắt ảnh) đã gộp vào 3.7.

- **Môi trường:** máy nhà, DB dev, `npm run dev` (BE 5001, FE 5173), trình duyệt tích hợp của Claude ở 1280 px.
  Ca API chạy bằng script Node tạm (đăng nhập bằng `test-accounts.local`, không lưu vào repo).
- **Tài khoản thử** (mật khẩu trong `backend/test-accounts.local`, không ghi vào đây):
  `test_user17` (USER, Pha Đin), `test_admin` (ADMIN, Pha Đin), `test_sysadmin` (SYSTEM_ADMIN).
- **Cách thử:** `Web` = thao tác trên trình duyệt; `API` = gọi API từ trình duyệt hoặc Postman.
- **GeoServer:** ngày 05/12/2026 `radarphadin.com.vn` không truy cập được. Các ca ghi "cần GeoServer"
  để chờ; thử nốt khi máy chủ có mạng và đã bật CORS, rồi mới đóng bước 3.7.
- **Lần chạy:** 05/12/2026, máy nhà. 08/12/2026, máy cơ quan (GeoServer production, đã bật CORS):
  chủ dự án thử D7–D9.
- **Dọn dẹp:** nháp thử 19, 20 và mọi ảnh ra đa thử đã xóa. `test_user17` giữ lại chữ ký thử (trước đó chưa có).
- **Kết quả:** 33/34 ca đạt; D10 không thử được (GeoServer production đã bật CORS). Không có lỗi mới;
  ghi chú ở mục F.
- **Ký hiệu:** ✅ đạt · ❌ sai (ghi lỗi ở cột Ghi chú) · ⏸ chờ GeoServer · — không thử được · để trống = chưa thử.

## A. API tải ảnh ra đa `/api/uploads/radar-images` (3.2, 3.4)

| # | Ca | Cách | Mong đợi | Kết quả | Ghi chú |
|---|---|---|---|---|---|
| A1 | USER tải PNG, JPG hợp lệ | API | 201, trả `fileName` dạng `<uuid>.png` / `.jpg` | ✅ | PNG và JPG đều 201 |
| A2 | Ảnh lớn hơn 5 MB | API | 413 "Ảnh không được lớn hơn 5 MB" | ✅ | PNG 5,2 MB |
| A3 | File không phải ảnh, đổi đuôi thành `.png` | API | 400 "Chỉ nhận ảnh PNG hoặc JPG" (xét nội dung, không xét tên) | ✅ |  |
| A4 | Gửi không có file | API | 400 "Chưa chọn ảnh" | ✅ |  |
| A5 | SYSTEM_ADMIN tải; không có token | API | 403; 401 | ✅ |  |
| A6 | Xem ảnh của chính mình; xem `fileName` của người khác; tên lạ (`../..`) | API | 200; 404 "Không tìm thấy ảnh ra đa"; 400 "Tên ảnh không hợp lệ" | ✅ | Ảnh của test_user17 gọi bằng test_admin → 404; tên `../../.env` → 400 |

## B. Chữ ký (3.2, 3.3)

| # | Ca | Cách | Mong đợi | Kết quả | Ghi chú |
|---|---|---|---|---|---|
| B1 | USER mở "Thông tin tài khoản", tải PNG chữ ký | Web | Ảnh hiện ngay, có toast; F5 vẫn còn | ✅ | test_user17; ảnh còn sau F5 |
| B2 | Tải chữ ký JPG; PNG lớn hơn 1 MB | Web | Báo lỗi "Chỉ nhận ảnh PNG"; "…lớn hơn 1 MB" | ✅ | JPG → "Chỉ nhận ảnh PNG"; PNG 1,9 MB → "Ảnh không được lớn hơn 1 MB" |
| B3 | Thay chữ ký lần hai | Web | Ảnh mới hiện; file cũ bị xóa trên đĩa | ✅ | Thư mục chữ ký chỉ còn file mới |
| B4 | ADMIN thay chữ ký cho USER trong đơn vị ở Quản lý người dùng | Web | Được; cột Chữ ký cập nhật | ✅ | test_admin thay cho test_user17, có toast "Đã lưu chữ ký", vẫn chỉ 1 file |
| B5 | ADMIN đổi chữ ký của ADMIN khác; USER đổi chữ ký người khác | API | 403 hoặc 404 | ✅ | Cả hai 403 "Bạn không có quyền quản lý người dùng này" |
| B6 | Xem trước bản tin khi có / chưa có chữ ký | Web | Ảnh chữ ký thật / khung "Chưa có chữ ký" | ✅ | Có chữ ký: hiện ảnh thật. Nửa "Chưa có chữ ký" lần này chưa thử (cả 2 tài khoản thử đều đã có chữ ký); đã thử ở bước 3.3 |
| B7 | `/users/me` và danh sách user | API | Có `hasSignature`, không có đường dẫn file | ✅ | 7 dòng, không lộ đường dẫn |

## C. Ô ảnh ra đa trong trang soạn (3.4)

| # | Ca | Cách | Mong đợi | Kết quả | Ghi chú |
|---|---|---|---|---|---|
| C1 | Chụp màn hình (Win+Shift+S) rồi Ctrl+V ở trang soạn | Web | Ảnh vào ô, xem trước hiện ảnh trong khung 11,5 × 9,9 | ✅ | Dán ảnh tạo nháp id 20, xem trước hiện ảnh |
| C2 | Ctrl+V khi đang gõ chữ trong một ô nhập | Web | Chỉ dán chữ, không đổi ảnh | ✅ | Dán (chữ + ảnh) vào ô số: ảnh không đổi |
| C3 | Bấm ô để chọn file; kéo thả file vào ô | Web | Ảnh vào ô | ✅ | Chọn file JPG, kéo thả PNG đều vào ô |
| C4 | Chọn file sai loại hoặc lớn hơn 5 MB | Web | Báo lỗi tiếng Việt, ảnh cũ giữ nguyên | ✅ | "Chỉ nhận ảnh PNG hoặc JPG"; PNG 7,5 MB → "Ảnh không được lớn hơn 5 MB"; ảnh cũ giữ nguyên |
| C5 | Bấm × bỏ ảnh: Hủy, rồi Đồng ý | Web | Hủy: ảnh còn; Đồng ý: ảnh mất, file trên đĩa bị xóa | ✅ | Hộp "Bỏ ảnh ra đa?"; Đồng ý thì thư mục ảnh trống |
| C6 | Đổi "Cao ảnh" rồi F5 | Web | Cao ảnh và ảnh còn nguyên (lưu cùng nháp) | ✅ | Cao ảnh 12,5 và ảnh còn sau F5 |
| C7 | Thay ảnh bằng ảnh khác | Web | File ảnh cũ bị xóa trên đĩa | ✅ | Sau 3 lần thay, thư mục chỉ còn 1 file |
| C8 | Xóa nháp có ảnh | Web | File ảnh của nháp bị xóa | ✅ | Xóa nháp 20 trên web và nháp 19 qua API: file ảnh bị xóa |
| C9 | PATCH nháp với `fileName` của người khác; `heightMm` 50 hoặc 150 | API | 400, nháp không đổi | ✅ | File của người khác → 400 "Không tìm thấy ảnh ra đa đã tải lên…"; 50 và 150 mm → 400; nháp không đổi |

## D. Chụp từ bản đồ (3.7)

| # | Ca | Cách | Mong đợi | Kết quả | Ghi chú |
|---|---|---|---|---|---|
| D1 | Bấm "Chụp từ bản đồ" | Web | Hộp toàn màn hình mở; form phía sau giữ nguyên nội dung | ✅ | Tiêu đề MƯA DÔNG DIỆN RỘNG vẫn còn sau khi chụp |
| D2 | Kéo khung, kéo góc, lăn chuột | Web | Khung dời, đổi cỡ giữ tỉ lệ 11,5 × 9,9; bản đồ phóng to | ✅ | Khung 362 × 312 px (tỉ lệ 1,16 = 11,5/9,9) |
| D3 | Bật/tắt Nền bản đồ, Nền tối, Thang màu, Nhãn thời gian | Web | Bản đồ đổi theo | ✅ | Nhãn thời gian, Nền tối, Thang màu đổi đúng. Ô "Nền tối" đã bỏ ngày 08/12/2026 (luôn nền sáng) |
| D4 | "Dùng ảnh này" chỉ với nền ArcGIS (tắt các lớp GeoServer) | Web | Ảnh đúng vùng khung vào ô ảnh; có thang màu, nhãn giờ | ✅ | Ảnh có nền, nhãn "MAX · 23h20 · 06/06/2026", thang màu (lớp GeoServer không tải được nên không có trong ảnh) |
| D5 | Giờ ảnh sau khi chụp | Web | Giờ ảnh {15}–{19} bị ghi đè bằng mốc thời gian đã chọn | ✅ | Giờ ảnh 23:20 ngày 06/06/2026. Xem F2 |
| D6 | Đóng hộp không chụp | Web | Ảnh và giờ ảnh cũ giữ nguyên | ✅ | Đã đổi mốc giờ trong hộp rồi Hủy: ảnh và giờ ảnh giữ nguyên |
| D7 | Lớp ra đa MAX, đổi Mốc thời gian | Web | Ảnh ra đa hiện đúng mốc (cần GeoServer) | ✅ | 08/12/2026, máy cơ quan |
| D8 | Ranh giới tỉnh, Lớp gộp xã/phường | Web | Hiện đúng lớp (cần GeoServer) | ✅ | 08/12/2026, máy cơ quan |
| D9 | "Dùng ảnh này" khi có lớp GeoServer, GeoServer đã bật CORS | Web | Ảnh xuất được, có lớp ra đa (cần GeoServer) | ✅ | 08/12/2026, máy cơ quan; GeoServer trả `Access-Control-Allow-Origin: *` |
| D10 | GeoServer chưa bật CORS | Web | Báo lỗi dễ hiểu, không treo; bản đồ chính vẫn chạy (cần GeoServer) | — | GeoServer production đã bật CORS nên không giả lập được. Mã báo lỗi CORS có sẵn ở `handleUse` (`MapCaptureDialog.jsx`) |

## E. Lint, build

| # | Ca | Mong đợi | Kết quả | Ghi chú |
|---|---|---|---|---|
| E1 | `npm --prefix frontend run lint` | Không thêm lỗi mới (8 lỗi cũ) | ✅ | 05/12/2026: 8 problems (6 errors, 2 warnings), đều là lỗi cũ |
| E2 | `npm --prefix frontend run build` | Build đạt | ✅ | 05/12/2026; chỉ cảnh báo chunk lớn hơn 500 kB (đã có từ trước) |

## F. Lỗi và ghi chú

- **F1 (đã sửa 05/12/2026):** phím Esc không đóng hộp thoại Chữ ký ở Quản lý người dùng (đã biết từ 3.3). Sửa bằng hook
  dùng chung `lib/useEscapeKey.js`; đã thử lại: Esc đóng hộp. `ResetPasswordDialog` và `UserFormDialog` vẫn chưa đóng
  bằng Esc.
- **F2 (ghi chú, không phải lỗi):** DB dev chỉ có mốc ra đa cũ (06/06/2026), nên sau khi chụp, Giờ phát tin tự điền theo
  đồng hồ (07:05) bị báo "không được sau giờ ảnh quá 30 phút" và Ngày ban hành hiện "Theo giờ ảnh". Đúng đặc tả; khi
  có dữ liệu thời gian thực thì mốc mới nhất cách giờ hiện tại dưới 30 phút.
- **F3 (đã sửa 08/12/2026):** lớp mask tỉnh trong hộp chụp thiếu `bounds`, nên xin GeoServer cả các ô ngoài vùng
  các tỉnh. Đã thêm `boundsProvincesMask` (`lib/constants.js`), dùng chung với bản đồ chính.
- Console: chỉ có lỗi tải từ `radarphadin.com.vn` (mất mạng) và các mã 400/401 do chính ca thử gây ra.
