# Đặc tả chức năng Bản tin — Web GIS Ra đa Pha Đin

Ngày lập: 16/11/2026. Trạng thái: **đã duyệt** ngày 17/11/2026 (bước 0.1), chưa viết mã.
Nguồn: README, hai mẫu bản tin docx, mã nguồn hiện tại và các câu trả lời của chủ dự án trong buổi trao đổi 16/11/2026.

## 1. Phạm vi

**Làm trong đợt này**

- Phân quyền theo vai trò và đơn vị.
- Bản tin Trạm ra đa: soạn theo mẫu, lưu nháp, xem trước, xuất docx/pdf.
- Ban hành, đánh số, lưu trữ, tra cứu, sửa và gửi lại.
- Gửi email qua Gmail của đơn vị, đính kèm pdf.
- Phương án khi server lỗi: bộ làm thủ công và nhập bổ sung.

**Để sau, nhưng thiết kế phải chừa chỗ**

- Bản tin Đài tỉnh: tất cả đài tỉnh dùng chung một mẫu, chỉ khác thông tin đơn vị. Đã thảo luận
  ngày 04/12/2026 (ghi ở "Mẫu Đài tỉnh", mục 4) nhưng **tạm dừng** ngày 05/12/2026 vì chủ dự án còn
  cần nghiên cứu thêm; làm tiếp theo lộ trình bản tin Trạm.
- Quy trình phê duyệt trước khi ban hành.

**Không làm**

- Gửi Zalo (người dùng tải file về tự gửi).
- Đánh giá bản tin.
- Trình thiết kế mẫu kéo-thả trên web.

## 2. Các quyết định đã chốt

| Vấn đề | Quyết định |
|---|---|
| Ban hành | User tự ban hành, không qua duyệt |
| Chức danh được soạn (chốt 04/12/2026) | Trạm ra đa: chỉ Quan trắc viên (`QTV`); Đài tỉnh: chỉ Dự báo viên (`DBV`). Áp dụng cho cả ADMIN và USER |
| Người chịu trách nhiệm | Mỗi bản tin một người, là người soạn |
| Chữ ký {26} | Ảnh PNG gắn theo tài khoản; user tự tải lên, Admin đơn vị thay được; chưa có thì không ban hành được |
| Số bản tin {1} | Đếm chung cả đơn vị, reset 1/1 hằng năm, cấp lúc ban hành; Admin đơn vị đặt số khởi đầu |
| Nội dung | Một đoạn, một ảnh; {9} có thể gồm nhiều tỉnh |
| Thời gian | Định dạng 24h. Giờ ảnh: phút tròn chục. Giờ phát tin: phút theo bước 5 (00, 05, 10, …, 55); tự điền giờ ảnh + 15 phút (chưa có giờ ảnh thì mốc 5 phút kế tiếp; đổi 07/12/2026), người soạn sửa được, nhưng vẫn phải theo bước 5 và sau giờ ảnh (đổi ngày 18/11/2026, trước đó là tròn chục); cách giờ ảnh không quá 30 phút, tính ngày theo giờ ảnh, qua nửa đêm là ngày hôm sau (đổi 01/12/2026) |
| Bản nháp | Chỉ tạo khi người soạn nhập trường đầu tiên (lần tự lưu đầu); bấm "Tạo bản tin" rồi thoát ra thì không tạo gì, server không nhận bản nháp rỗng (chốt 29/11/2026). Người soạn xóa được bản nháp của mình (có hộp xác nhận) |
| Tên file | `<mã 4 ký tự>_<DONG hoặc MLDR>_<yyyymmdd>_<hh>h<mm>`, ngày 8 ký tự; phút `<mm>` theo bước 5 như giờ phát tin |
| Hướng di chuyển {12} | 16 hướng chính của hoa gió khí tượng, chọn trên vòng tròn la bàn; chọn hướng vùng mây đi tới (đổi từ 32 hướng, 25/11/2026) |
| Lựa chọn có sẵn ({5}, {20}, {23}) | Chọn hoặc gõ tay; câu gõ tay không lưu lại thành lựa chọn |
| Xã/phường | Lấy từ lớp `radar:all_new_meger_sub_district`, địa giới sau sáp nhập 2025, 16 tỉnh từ Thanh Hóa trở ra |
| Ảnh ra đa | Dán, tải lên, hoặc chụp bản đồ web đang hiển thị; cả ba đều cắt được |
| Email | Mỗi đơn vị một hộp Gmail riêng (mật khẩu ứng dụng); danh sách nhận cố định do Admin đơn vị sửa; chỉ đính kèm pdf |
| Sau ban hành | Người soạn và Admin đơn vị của người soạn được sửa và gửi lại; phiên bản mới ghi tên người sửa; không xóa |
| Mẫu | Cố định, nhưng thêm/sửa trường không phải viết lại giao diện |
| Khách (chưa đăng nhập) | Xem danh sách bản tin đã ban hành và mở file PDF đã ban hành (có chữ ký); không tải docx; không xem được bản nháp (đổi 09/12/2026, trước đó khách xem nội dung trên web, không mở PDF, không thấy chữ ký) |
| Xem bản tin đã ban hành | Mở file PDF đã ban hành, không có trang web riêng hiện nội dung (chốt 09/12/2026). PDF gắn `X-Robots-Tag: noindex` để máy tìm kiếm không lập chỉ mục. Ảnh chữ ký gốc (PNG của tài khoản) vẫn kín |
| Tải docx | Chỉ người đã đăng nhập, mọi vai trò |
| Giao diện mobile, máy tính bảng | Màn hình hẹp hơn 1024 px (điện thoại, máy tính bảng) tạm thời chỉ xem danh sách và nội dung bản tin đã ban hành; không có Tạo bản tin và Bản nháp của tôi. Soạn, ban hành, sửa và gửi lại chỉ trên màn từ 1024 px trở lên (đổi ngày 29/11/2026, trước đó chỉ nói mobile) |
| Bố cục trang Bản tin | Dùng chung Sidebar và Header của app, không làm khung riêng như bản thiết kế. Ở trang Bản tin, Sidebar ẩn mục Tùy chọn; Header thay ô tìm kiếm bằng đường dẫn "Công cụ / Bản tin" và hiện họ tên, "chức danh · đơn vị" cạnh ô chữ tắt. Danh sách có 2 tab "Đã ban hành" và "Bản nháp của tôi (n)" như thiết kế (chốt 29/11/2026) |
| Thông tin công khai | API công khai chỉ trả về tên người soạn và đơn vị, không trả về email, số điện thoại hay thông tin tài khoản khác |
| Server production | Ubuntu 24.04 LTS |

## 3. Phân quyền

Vai trò đang có trong bảng `roles`: `SYSTEM_ADMIN`, `ADMIN`, `USER`. Đơn vị có hai loại: `RADAR_STATION`, `PROVINCIAL_STATION`.

| Việc | SYSTEM_ADMIN | ADMIN (đơn vị mình) | USER |
|---|---|---|---|
| Quản lý đơn vị | Có | Không | Không |
| Tạo tài khoản Admin | Có | Không | Không |
| Tạo tài khoản System Admin | Không (chỉ tạo trực tiếp trong DB) | Không | Không |
| Thêm/sửa/khóa user | Có | Trong đơn vị mình | Không |
| Cấu hình đơn vị (Gmail, người nhận, số khởi đầu) | Có | Trong đơn vị mình | Không |
| Soạn và ban hành bản tin | Không | Có | Có |
| Sửa và gửi lại | Không | Bản mình soạn và bản của mọi người trong đơn vị mình | Chỉ bản mình soạn |
| Xem bản tin đã ban hành của mọi đơn vị | Có | Có | Có |
| Tải docx/pdf bản đã ban hành | Có | Có | Có |
| Xem bản nháp | Không | Chỉ của mình | Chỉ của mình |

Khách (chưa đăng nhập): xem danh sách bản tin đã ban hành và mở PDF đã ban hành (có chữ ký); không tải docx, không xem bản nháp (đổi 09/12/2026).

Chức danh (chốt 04/12/2026): "Soạn và ban hành bản tin" ở bảng trên còn đòi chức danh đúng loại
đơn vị: Trạm ra đa cần `QTV`, Đài tỉnh cần `DBV`, áp dụng cho cả ADMIN và USER. Hiện quy tắc này
đã đúng sẵn: `titles.organization_type` (file `002`) chỉ cho gắn `QTV` với Trạm, `DBV` với Đài tỉnh,
và chỉ có hai chức danh này. Chỉ cần thêm kiểm tra ở API khi sau này có chức danh khác (ví dụ lãnh đạo).

Chi tiết quản lý user (chốt 20/11/2026, bước 1.5):

- Xem danh sách: System Admin xem mọi user; Admin xem user trong đơn vị mình.
- Sửa, khóa/mở, đặt lại mật khẩu: System Admin làm với mọi ADMIN và USER; Admin **chỉ với USER** trong đơn vị mình (không với ADMIN khác). Tài khoản SYSTEM_ADMIN không sửa/khóa được qua API. Không ai tự khóa chính mình.
- Trường được sửa: họ tên, email, số điện thoại, chức danh. Riêng System Admin đổi được vai trò (ADMIN ↔ USER) và đơn vị. Không ai đổi được username.
- Tài khoản bị khóa không đăng nhập và không refresh được; khi khóa hoặc đặt lại mật khẩu thì mọi phiên đăng nhập cũ của user đó bị hủy.

Thay đổi so với mã hiện tại:

- `/api/auth/signup` hiện cho mọi người đã đăng nhập tạo tài khoản với bất kỳ vai trò nào. Sẽ khóa lại theo bảng trên: System Admin tạo được ADMIN và USER ở mọi đơn vị; Admin chỉ tạo USER trong đơn vị mình; không ai tạo được System Admin qua API (chốt 20/11/2026).
- Access token hiện chứa `roleId` và `organizationId`. Sẽ thêm mã vai trò và thêm middleware kiểm tra vai trò, đơn vị cho từng API.
- System Admin không thuộc đơn vị nào, nên `users.organization_id` sẽ cho phép để trống với riêng vai trò này.

## 4. Mẫu bản tin

Mỗi mẫu gồm hai phần:

1. **File docx** có placeholder, giữ đúng thể thức văn bản.
2. **Bản mô tả trường**: với mỗi trường ghi rõ loại (số, chữ, chọn một, chọn nhiều, giờ, ảnh), các lựa chọn, giá trị mặc định, ràng buộc và trường nào tự điền.

Form nhập và việc kiểm tra dữ liệu đều sinh ra từ bản mô tả trường. Thêm hoặc sửa một trường là sửa bản mô tả và file docx. Mẫu Đài tỉnh sau này là thêm một cặp mới, gắn với loại đơn vị `PROVINCIAL_STATION`.

### Các trường của mẫu Trạm ra đa

| Trường | Nội dung | Cách nhập |
|---|---|---|
| {1} | Số bản tin | Tự cấp lúc ban hành; form hiện số dự kiến, ví dụ "300 (dự kiến)" (làm ở bước 5.1/5.2, chốt 01/12/2026) |
| {2}–{4} | Ngày ban hành | Tự điền theo ngày của giờ phát tin; hiện "Theo giờ ảnh" khi chưa có giờ ảnh hoặc giờ phát tin đang lỗi |
| {5} | Tiêu đề | Chọn MƯA DÔNG (mặc định) hoặc MƯA DÔNG DIỆN RỘNG, hoặc gõ tay |
| {6}, {7} | Giờ quan trắc | Tự lấy theo giờ ảnh {15}, {16}; không hiện ô trên form, chỉ thấy ở xem trước và bản tin (chốt 07/12/2026) |
| {8} | Lời dẫn | Tùy chọn, mặc định bỏ trống |
| {9} | Tỉnh có mưa dông | Chọn nhiều trong 16 tỉnh |
| {10} | Zmax (dBZ) | Số, 30–65; ô để trống, bấm tăng/giảm khi ô trống thì bắt đầu từ 40 (chốt 01/12/2026) |
| {11} | Tỉnh có Zmax | Chọn 1–3 tỉnh, chỉ trong các tỉnh đã chọn ở {9} |
| {12} | Hướng di chuyển | Vòng tròn la bàn 16 hướng (xem bên dưới) |
| {13}, {14} | Tốc độ (km/h) | 5–50, min < max; ô để trống, bấm tăng/giảm khi ô trống thì min bắt đầu từ 25, max từ 30 (đổi 01/12/2026, trước đó min ≤ max) |
| {15}–{19} | Giờ và ngày của ảnh | Tự điền khi chụp từ web; nhập tay khi dán hoặc tải ảnh. Bản tin mới (bấm "Tạo bản tin") được điền tạm mốc MAX mới nhất trên web, sửa được; không lấy được trong 5 giây thì để trống; mở lại nháp cũ thì giữ giờ đã lưu; giờ tạm này không tính là đã nhập (không tạo nháp) (chốt 07/12/2026) |
| {20} | Nhận định 1–3 giờ tới | Chọn câu có sẵn hoặc gõ tay |
| {21}, {22} | Xã/phường và tỉnh cảnh báo | Tìm theo tên (chọn trên bản đồ làm sau); hệ thống tự ghép câu |
| {23} | Hiện tượng cần đề phòng | Chọn câu có sẵn hoặc gõ tay |
| {24}, {25} | Giờ phát tin | Tự điền giờ ảnh + 15 phút, sửa được; giờ ảnh đổi (chụp từ bản đồ hoặc sửa tay) thì giờ phát tin đổi theo, trừ khi người soạn đã tự sửa giờ phát tin; chưa có giờ ảnh thì điền mốc 5 phút kế tiếp (đổi 07/12/2026); phút theo bước 5; sau giờ ảnh và không quá 30 phút. Mốc ngày là ngày của giờ ảnh: giờ phát tin không muộn hơn giờ ảnh thì hiểu là ngày hôm sau (ảnh 23:50 ngày 1/12, phát 00:10 → 00:10 ngày 2/12). Ngày phát tin là ngày ban hành {2}–{4} |
| {26}, {27} | Chữ ký, họ tên | Lấy từ tài khoản |
| {28} | Ảnh ra đa | Dán, tải lên hoặc chụp bản đồ |

Bản mô tả trường (chốt 26/11/2026, bước 2.2): `backend/templates/radar-station/fields.json`. Các trường cùng một giá trị được gộp thành một trường, ví dụ giờ ảnh {15}–{19}. Thứ tự: {2}–{4} là ngày, tháng, năm ban hành; {15}–{19} là giờ, phút, ngày, tháng, năm của ảnh. Danh sách 16 tỉnh của {9} theo địa giới sau sáp nhập 2025, tên phải khớp với lớp xã (kiểm tra ở bước 2.9). Phiên bản 2 (01/12/2026): Zmax bấm tăng/giảm bắt đầu từ 40, tốc độ bắt đầu từ 25 – 30, tốc độ min < max, giờ phát tin cách giờ ảnh tối đa 30 phút. Bản nháp cũ vẫn gắn với bản 1. Phiên bản 3 (02/12/2026): trường `warningAreas` thêm `"provincesFrom": "provinces"` (mượn danh sách 16 tỉnh của {9}, không tạo ràng buộc giữa hai ô).

### Hướng di chuyển {12} (chốt 25/11/2026, bước 2.1)

Dùng 16 hướng chính của hoa gió khí tượng, mỗi hướng cách nhau 22,5°. Người soạn bấm vào **hướng vùng mây đang đi tới** (mây đi về phía Đông Nam thì bấm Đông Nam), bản tin in "di chuyển theo hướng Đông Nam". Mã lưu trong dữ liệu là mã tiếng Anh.

| Góc | Mã | Tên in trong bản tin |
|---|---|---|
| 0° | N | Bắc |
| 22,5° | NNE | Bắc Đông Bắc |
| 45° | NE | Đông Bắc |
| 67,5° | ENE | Đông Đông Bắc |
| 90° | E | Đông |
| 112,5° | ESE | Đông Đông Nam |
| 135° | SE | Đông Nam |
| 157,5° | SSE | Nam Đông Nam |
| 180° | S | Nam |
| 202,5° | SSW | Nam Tây Nam |
| 225° | SW | Tây Nam |
| 247,5° | WSW | Tây Tây Nam |
| 270° | W | Tây |
| 292,5° | WNW | Tây Tây Bắc |
| 315° | NW | Tây Bắc |
| 337,5° | NNW | Bắc Tây Bắc |

### Câu có sẵn {5}, {20}, {23} (chốt 25/11/2026, bước 2.1)

Lấy từ chú giải của file mẫu, đã sửa chính tả. Người soạn chọn một câu hoặc gõ tay; câu gõ tay không lưu thành lựa chọn. Thêm câu sau này chỉ cần sửa bản mô tả trường. Lúc ban hành: mọi ô gõ tay được bỏ dấu cách thừa ở đầu và cuối; tiêu đề {5} luôn in hoa trong bản tin (chốt 01/12/2026). Bấm "Nhập khác" mà không sửa thì giá trị vẫn là câu đang chọn.

| Trường | Vị trí trong câu | Các lựa chọn (câu đầu là mặc định) |
|---|---|---|
| {5} | "BẢN TIN CẢNH BÁO {5} TRÊN KHU VỰC" | MƯA DÔNG · MƯA DÔNG DIỆN RỘNG |
| {20} | "tiếp tục gây {20} cho các xã/phường" | mưa, mưa rào và dông · mưa, mưa vừa, có nơi mưa to và dông · mưa to và dông |
| {23} | "Trong cơn dông cần đề phòng {23}." | lốc, sét, gió giật mạnh · lốc, sét, mưa đá và gió giật mạnh |

### Xã/phường cảnh báo {21}, {22} (chốt 02/12/2026, bước 2.9)

- Danh sách xã lấy từ lớp `radar:all_new_meger_sub_district` (xã/phường gộp). Hiện lớp có
  6 tỉnh: Điện Biên, Lai Châu, Sơn La, Lào Cai, Tuyên Quang, Phú Thọ. Tỉnh nào có xã thì
  lấy theo dữ liệu của lớp; thêm xã gộp cho tỉnh mới trên GeoServer thì form tự có, không sửa mã.
- Ô chọn hiện đủ 16 tỉnh theo thứ tự của {9}, độc lập với {9} (không ràng buộc, không tự bỏ).
  - Tỉnh có xã trong lớp: tích từng xã, hoặc "Cả tỉnh".
  - Tỉnh không có xã trong lớp: chỉ có "Cả tỉnh".
- Ghép câu:
  - Tỉnh chọn một phần xã vào {21}: `Tuần Giáo, Mường Ảng (Điện Biên); Mộc Châu (Sơn La)`.
  - Tỉnh chọn đủ xã hoặc "Cả tỉnh" vào {22}: `các xã phường thuộc tỉnh Lai Châu, Hà Nội`.
  - Chỉ in tên xã, không in "Xã"/"Phường". Tỉnh theo thứ tự 16 tỉnh; xã theo chữ cái tiếng Việt.
- Câu do hệ thống ghép, chưa cho sửa tay (sẽ xem lại sau).
- Dữ liệu lưu: `{ communes: [{ province, name }], wholeProvinces: [province] }`. Lưu tên, không
  lưu mã của lớp. Câu {21}, {22} được tính ra khi hiển thị và khi xuất file.
- Bắt buộc chọn ít nhất một xã hoặc một tỉnh.
- Không tải được lớp xã: mọi tỉnh chỉ có "Cả tỉnh", kèm dòng báo lỗi.
- Bước 2.9 chỉ làm danh sách và ô tìm theo tên; chọn trên bản đồ làm ở bước riêng sau.
- Câu trong mẫu: "…cho các xã/phường: {21}; {22} và vùng lân cận." Khi {21} hoặc {22} trống
  thì bỏ dấu "; " (sửa 02/12/2026; trước ghi nhầm là chữ "và"). Áp dụng ở xem trước và xuất file.

### Bản xem trước (chốt 02/12/2026, bước 2.10)

- Khổ A4 (21 × 29,7 cm), lề theo file mẫu: trên/dưới 1,75 cm, trái 2,49 cm, phải 2,01 cm. Nội dung
  dài thì tách sang trang 2 (xem "Ngắt trang").
- Chữ theo file mẫu: Times New Roman 14pt, đoạn văn căn đều, thụt đầu dòng 1,27 cm, giãn dòng 1,5;
  ảnh ra đa 11,5 × 9,9 cm.
- Gạch chân và tô vàng trong file mẫu chỉ là đánh dấu chú giải; bản tin thật in chữ thường.
- Xem trước tô nền nhạt phần lấy từ form; trường chưa nhập hiện "…" tô nền khác; lời dẫn {8}
  trống thì không in gì.
- Ngày, tháng theo Nghị định 30/2020: ngày dưới 10 và tháng 1, 2 thêm số 0 ("05 tháng 02").
- Xem trước điền chữ theo số {n} của bản mô tả trường, giống cách điền file docx ở giai đoạn 4.

### Ngắt trang (chốt 03/12/2026)

Bản tin thường sang trang 2 (phần sau ảnh dài hơn chỗ còn lại của trang 1). Theo thói quen của trạm:

- Các khối theo thứ tự: phần đầu; tiêu đề; "Hiện nay"; ảnh + dòng chú thích; "Dự báo 1-3h tới";
  khối cuối "Đề nghị" + "Tin phát lúc" + Nơi nhận/chữ ký.
- "Dự báo 1-3h tới" luôn nối ngay sau chú thích ảnh và được ngắt giữa đoạn theo dòng (có thể trải
  trên 2–3 trang), mỗi bên chỗ ngắt ít nhất 2 dòng (chống dòng mồ côi). Chốt 03/12/2026.
- Các khối còn lại ở trọn một trang; không vừa chỗ còn lại thì sang trang sau. Khoảng cách phía
  trên khối đầu trang được bỏ.
- Không đánh số trang.
- Người soạn tự chỉnh cỡ ảnh để phân bổ cho hợp lý, tránh khoảng trắng lớn. Ảnh giữ tỉ lệ, rộng
  tối đa 16,5 cm (vùng chữ), cao tối thiểu 6 cm; mặc định 11,5 × 9,9 cm như mẫu. Cỡ ảnh lưu cùng
  bản nháp và dùng khi sinh docx/pdf.
  - Bước 2.10: bản xem trước có ô "Cao ảnh" cho khung giữ chỗ (chưa lưu).
  - Bước 3.4 (xong 04/12/2026): "Cao ảnh" lưu cùng ảnh trong nháp (`{ fileName, heightMm }`, 60–142 mm).
  - Khung ảnh luôn theo tỉ lệ mẫu 11,5 × 9,9 (chốt 04/12/2026): khi sinh docx/pdf, ảnh được ép vào
    khung này, giống bản xem trước. Ảnh dán/tải lên khác tỉ lệ được đặt vừa trong khung.
- File docx mẫu (bước 4.1) đặt các quy tắc tương ứng: các đoạn không ngắt giữa đoạn (keep lines
  together), trừ "Dự báo" (chỉ bật widow/orphan control); ảnh dính chú thích, "Đề nghị" và "Tin phát lúc" dính bảng chữ ký (keep with next);
  hàng bảng không cắt đôi.
- Bản xem trước tách từng trang A4 theo các quy tắc trên. Bản chính xác là PDF ("Xem thử PDF",
  giai đoạn 4).

### File docx mẫu (chốt 05/12/2026, bước 4.1)

- `backend/templates/radar-station/template.docx`, làm từ `docs/mau/PDIN_DONG_20260928_01h20 (Mẫu tin
  Trạm Ra đa).docx` (bỏ chú giải, tô vàng, gạch chân; đổi khổ trang về A4).
- Chỗ điền theo kiểu easy-template-x, backend đưa sẵn chuỗi đã định dạng: `{bulletinNumber}`,
  `{docSymbol}` (số hiệu và dòng "Lưu"), `{placeName}` (dòng đầu, in hoa bằng All Caps; dòng ngày tháng),
  `{issueDay}` `{issueMonth}` `{issueYear}`, `{title}`, `{observationHour}` `{observationMinute}`,
  `{intro}` (trống thì không in gì; có thì backend thêm một dấu cách phía trước), `{provinces}`,
  `{zmax}`, `{zmaxProvinces}`, `{direction}`, `{speedMin}` `{speedMax}`, `{imageHour}`
  `{imageMinute}` `{imageDay}` `{imageMonth}` `{imageYear}`, `{forecast}`, `{warningAreas}`
  ({21} và {22} gộp, để không thừa "; "), `{hazards}`, `{issueHour}` `{issueMinute}`, `{authorName}`.
- Ảnh: `{radarImage}` ở Alt Text của ảnh giữ chỗ 11,5 × 9,9 cm; `{signature}` là chỗ điền chữ, thư
  viện chèn ảnh chữ ký với cỡ do backend đưa.
- Ảnh và chú thích sát nhau, không có dòng trống (đoạn chứa ảnh dãn dòng đơn).
- Khoảng trống trước khối chữ ký (05/12/2026): giữ quy tắc ngắt trang như trên; người soạn chỉnh
  "Cao ảnh" để cân trang.

### Tên file và tiêu đề mail

- Tên file: `PDIN_DONG_20260928_01h20.docx` (và `.pdf`); phút theo bước 5, ví dụ `01h25`. Loại là `MLDR` khi {5} có chứa "DIỆN RỘNG" (không phân biệt hoa thường, kể cả câu gõ tay), còn lại là `DONG` (chốt 01/12/2026).
- Tiêu đề mail: `28.09.2026 - Bản tin cảnh báo mưa dông. RĐPĐ-913`. Khi gửi lại thêm ` (gửi lại)` ở cuối.

### Mẫu Đài tỉnh (thảo luận 04/12/2026, tạm dừng 05/12/2026)

> Tạm dừng: các điểm dưới đây là kết quả thảo luận, dùng lại khi làm tiếp. Còn mở: nguồn danh sách
> xã của từng tỉnh (lớp xã gộp chưa đủ), câu nguồn ảnh khi chụp từ web, câu hiện tượng ở mục 2 có
> theo mục 1 không, tên viết tắt của đài trong tiêu đề mail, quy tắc ngắt trang.

Nguồn: `docs/mau/SOLA_DONG_20260917_1130 (Mẫu tỉnh Đài Tỉnh).docx` (có chú giải {1}–{18}) và bản
chuẩn `docs/mau/SOLA_DONG_20261118_1545.pdf`. Mọi Đài tỉnh dùng chung mẫu này; phần khác nhau lấy
từ đơn vị. Loại đơn vị `PROVINCIAL_STATION`, người soạn là Dự báo viên.

Phần cố định và phần lấy từ đơn vị:

- Đầu trang trái: "ĐÀI KHÍ TƯỢNG THỦY VĂN BẮC BỘ" (chung mọi đài) / "ĐÀI KHÍ TƯỢNG THỦY VĂN" /
  "TỈNH <TÊN TỈNH>" (tên tỉnh của đơn vị, in hoa; chú giải ghi nhầm là {1}).
- "Số: DONG-{1}/{2}/<mã>", ví dụ `DONG-784/15h45/SOLA`; `<mã>` là mã tên file của đơn vị.
- "<địa danh>, ngày {3} tháng {4} năm {5}"; địa danh lấy từ đơn vị (`Sơn La`).
- Tiêu đề cố định: "TIN CẢNH BÁO DÔNG, LỐC, SÉT, MƯA ĐÁ VÀ MƯA LỚN CỤC BỘ TỈNH <TÊN TỈNH>".
- Các đoạn cố định: hậu quả của mưa dông, khuyến cáo người dân, "Đề nghị: …". Câu mục 2 "Những
  vùng mây sau đó phát triển, di chuyển và lan sang …" cố định.
- Chữ "Dự báo viên" trên chữ ký.

| Trường | Nội dung | Cách nhập |
|---|---|---|
| {1} | Số bản tin | Giống Trạm: đếm theo đơn vị, reset 1/1, cấp lúc ban hành |
| {2} | Giờ phát tin trong số hiệu, dạng `15h45` | Tự lấy theo {14}, {15} |
| {3}–{5} | Ngày ban hành | Giống Trạm (theo ngày của giờ phát tin) |
| {6} | "Qua theo dõi" / "Tiếp tục theo dõi" | Chọn một. Tự gợi ý "Tiếp tục theo dõi" khi đơn vị đã ban hành bản tin có giờ phát tin trong vòng 3 giờ trước giờ ảnh; còn lại gợi ý "Qua theo dõi". Người soạn đổi được |
| — | Hiện tượng ở mục 1, sau chữ "đang" | Chọn câu có sẵn hoặc gõ tay: "phát triển gây ra mưa, mưa rào và có nơi có dông, cục bộ có mưa to" (mặc định) · "gây mưa rào và dông, cục bộ có mưa to" |
| {7}, {8} | Giờ ảnh, in dạng `15h30'` (có dấu phẩy trên) | Giống giờ ảnh của Trạm, phút tròn chục |
| {9} | Xã/phường đang có mưa dông | Chọn nhiều, chỉ trong tỉnh của đơn vị; bắt buộc; in theo thứ tự bấm chọn |
| {10} | Zmax, in dạng `43dBZ.` | Giống Trạm: 30–65, bấm tăng/giảm khi trống bắt đầu từ 40 |
| {11} | "hiện tại" / "30 phút" | Chọn một, mặc định "hiện tại". Dùng "30 phút" khi mây chưa vào tỉnh |
| {12} | Xã/phường mây sẽ lan sang | Như {9}; bắt buộc; không trùng xã đã chọn ở {9} |
| {13} | Cấp độ rủi ro thiên tai | Chọn Cấp 1 (mặc định) hoặc Cấp 2 |
| {14}, {15} | Giờ phát tin | Giống Trạm: bước 5 phút, sau giờ ảnh, không quá 30 phút |
| {16}, {17} | Chữ ký, họ tên | Lấy từ tài khoản |
| {18} | Ảnh ra đa kèm thang màu | Dán, tải lên hoặc chụp bản đồ, giống Trạm. Khi chụp bản đồ, khung mở sẵn ở vị trí tỉnh của đơn vị (như mục Vị trí trong Tùy chọn bản đồ) |

- Chú thích ảnh: "Hình 1: Ảnh radar thời tiết tỉnh <tên tỉnh>", dòng nguồn đổi theo cách lấy ảnh:
  dán/tải lên thì "(Nguồn: Trung tâm Mạng lưới KTTV Quốc gia, http://hymetnet.gov.vn)"; chụp từ web
  ra đa Pha Đin thì dùng nguồn khác (câu cụ thể: chưa chốt).
- Chọn xã: ô tìm theo tên như Trạm, và làm luôn công cụ **vẽ vùng trên bản đồ để chọn xã** (dùng cho
  cả hai mẫu, bước riêng). Không có "Cả tỉnh".
- Trình bày: khổ A4, lề và cỡ chữ giống mẫu Trạm (lề trong file docx Đài tỉnh không dùng). Quy tắc
  ngắt trang: chưa chốt.
- Tên file: `<mã>_DONG_<yyyymmdd>_<hhmm>`, ví dụ `SOLA_DONG_20261118_1545.docx`; giờ phút viết liền,
  không có chữ "h" (khác Trạm); ngày 8 ký tự.
- Tiêu đề mail: `TIN CẢNH BÁO DÔNG, LỐC, SÉT, MƯA ĐÁ VÀ MƯA LỚN CỤC BỘ - Đài KTTV tỉnh Sơn La phát
  tin ngày 18/11/2026`; khi gửi lại thêm ` (gửi lại)`. Gmail và danh sách nhận riêng từng đài.
- Dữ liệu đơn vị: SOLA cần bổ sung `place_name` = `Sơn La` (hiện chỉ có `file_code`).

## 5. Luồng sử dụng

1. Mục **Bản tin** trên Sidebar (hiện đã có nút nhưng chưa hoạt động) mở danh sách bản tin, có lọc theo đơn vị, loại đơn vị, ngày (bỏ lọc người soạn, đổi 09/12/2026).
2. **Tạo bản tin**: hệ thống chọn mẫu theo loại đơn vị của người dùng.
3. Màn hình soạn hai cột: form bên trái, bản xem trước giống văn bản thật bên phải.
4. Bấm "Tạo bản tin" chỉ mở form trống. Bản nháp được tạo trên server ở lần tự lưu đầu tiên, khi đã có ít nhất một trường; sau đó tự lưu tiếp. Nội dung đang soạn cũng được giữ tạm trên trình duyệt phòng khi mất mạng. Trường còn giữ giá trị mặc định của mẫu (Tiêu đề, Nhận định, giờ phát tin tự điền…) chưa tính là đã nhập.
   - Mở nháp soạn tiếp (chốt 03/12/2026, làm cùng bước 2.11): bấm một dòng ở tab "Bản nháp của tôi" mở trang soạn `/bulletins/:id/edit` với đủ nội dung đã lưu. Nháp mở bằng đúng phiên bản mẫu lúc tạo (cần API lấy mẫu theo id). Sau lần tự lưu đầu, trang "Tạo bản tin" chuyển sang địa chỉ của nháp vừa tạo.
   - Tự lưu (chốt 03/12/2026, bước 2.11): lưu sau khi ngừng gõ 1,5 giây; nháp chưa đủ hoặc còn lỗi vẫn được lưu (kiểm tra đủ khi ban hành). Mỗi lần sửa thì giữ một bản trên trình duyệt, xóa khi server lưu xong; có mạng lại thì tự lưu tiếp. Bản tin mới chưa kịp tạo nháp mà đã đóng trang: lần sau bấm "Tạo bản tin" thì hỏi "Khôi phục / Bỏ". Hai tab cùng sửa một nháp: bản lưu sau cùng thắng. Nút "Lưu nháp" (lưu ngay) và "Xóa nháp" (có xác nhận, xóa xong về danh sách) bật từ bước này.
   - Nháp tạo bằng mẫu cũ không có `provincesFrom` (v1, v2): ô xã/phường báo "Nháp tạo bằng mẫu cũ, không chọn được xã/phường"; các ô khác vẫn sửa được.
   - Giữ trang soạn khi sang bản đồ (form chỉ ẩn đi, quay lại đúng chỗ đang soạn): làm ở bước 3.7 cùng chức năng chụp bản đồ. Trước đó, rời trang soạn thì mở lại từ danh sách nháp.
5. **Ban hành**: kiểm tra ràng buộc, cấp số, chốt giờ phát, sinh docx và pdf, lưu trữ, gửi mail.
   - Backend kiểm tra lại mọi ràng buộc giống form, kể cả cách tính ngày qua nửa đêm và giới hạn 30 phút. Nếu lúc bấm Ban hành đã muộn hơn giờ phát tin đã chọn thì chỉ cảnh báo, vẫn cho ban hành (chốt 01/12/2026).
   - Số dự kiến trên form do API trả về: chưa ban hành bản nào trong năm thì là số khởi đầu, đã có thì là số lớn nhất + 1. Hộp xác nhận Ban hành hiện số chính thức, vì người khác có thể ban hành trước. Năm để reset số tính theo ngày ban hành (ngày của giờ phát tin) (chốt 01/12/2026).
   - Không có pdf thì không ban hành (chốt 08/12/2026, bước 5.2): docx và pdf được sinh trong cùng giao dịch cấp số (dòng đơn vị bị khóa trong lúc chuyển pdf, thường vài giây, tối đa 60 giây). Chuyển pdf lỗi thì hủy cả giao dịch: bản tin vẫn là nháp, số chưa bị dùng, file vừa ghi bị xóa, người soạn bấm Ban hành lại. Vì vậy mọi bản đã ban hành đều có đủ docx và pdf, mail luôn có file đính kèm. Mail được gửi sau khi giao dịch đã xong.
   - Giờ phát tin phải cách lúc bấm Ban hành không quá 20 phút, sớm hay muộn đều vậy (chốt 09/12/2026). Quá thì từ chối: "Giờ phát tin phải cách giờ hiện tại không quá 20 phút, hãy kiểm tra lại Giờ ảnh và Giờ phát tin". Mục đích: bắt lỗi gõ nhầm ngày ở Giờ ảnh (tránh lấy số của năm khác) và giữ bản tin luôn mới. Muộn trong 20 phút vẫn ban hành, kèm cảnh báo "ban hành muộn".
   - Giao diện ban hành (chốt 09/12/2026): nút ghi "Ban hành" (thêm "và gửi mail" khi làm xong phần mail). Bấm thì trình duyệt kiểm tra trước: ô sai thì tô đỏ, cuộn tới ô đầu, không mở hộp; lệch quá 20 phút thì báo ngay. Hộp xác nhận chỉ ghi số lấy mới lúc bấm ("Bản tin sẽ mang số 1/2026."), muộn thì thêm một câu báo muộn. Đồng ý thì lưu nháp rồi ban hành; trong lúc chờ khóa form. Xong thì về trang Bản tin, báo "Đã ban hành bản tin số 1/2026". Xem và tải file của bản đã ban hành làm cùng trang Xem bản tin.
6. **Xem bản tin** (bấm số bản tin trong danh sách): nội dung như văn bản thật, thông tin, lịch sử phiên bản; nút hiện theo quyền. Khách và mobile cũng dùng màn này (chỉ đọc).
   - Danh sách Đã ban hành (chốt 09/12/2026, bước 5.5): ô lọc Đơn vị, Loại đơn vị, Từ ngày, Đến ngày nằm bên phải, cùng hàng với 2 tab (đổi là tải lại ngay, về trang 1; có nút Xóa lọc). Cột Số, Loại (Mưa dông / Mưa dông diện rộng theo tiêu đề, như mã DONG/MLDR), Đơn vị, Người ban hành, Tin phát lúc (giờ Việt Nam), Tải về (PDF cho mọi người, Word khi đã đăng nhập); nhãn "Làm thủ công". Bấm vào dòng (hoặc Enter) mở PDF ở tab mới bằng trình xem PDF của trình duyệt; hai nút Tải về chỉ tải file. Không lọc theo người soạn, không có cột Khu vực cảnh báo. Màn dưới 768 px (điện thoại): mỗi bản tin một thẻ (số, loại, đơn vị, người ban hành · giờ phát, nút tải), bấm thẻ mở PDF; ô lọc xếp lưới 2 cột kín chiều ngang. Ô Tìm kiếm bằng chữ của bản thiết kế để sau; cột Gửi mail làm ở giai đoạn 6.
   - Đổi 09/12/2026 (bước 5.4): xem nội dung = mở PDF đã ban hành, không có trang web hiện nội dung. Còn phải chốt khi làm giao diện (5.5, 5.6): lịch sử phiên bản và nút Sửa và gửi lại đặt ở đâu (ví dụ trên dòng của danh sách).
   - Lịch sử phiên bản (chốt 08/12/2026): chỉ người đã đăng nhập thấy (mọi vai trò, mọi đơn vị). Khách không thấy, API công khai không trả lịch sử. Tùy chọn quyết khi làm giao diện: khách thấy một dòng "Đã sửa và gửi lại lúc …" nhưng không xem được nội dung cũ.
7. Sau ban hành: tải docx/pdf, người soạn hoặc Admin đơn vị được **sửa và gửi lại** (giữ số, tạo phiên bản mới ghi tên người sửa, tiêu đề mail thêm "(gửi lại)").
   - Phạm vi sửa (chốt 07/12/2026): chỉ sửa nội dung; giờ phát tin và ngày ban hành {2}–{4} giữ nguyên như lúc ban hành. Sửa lúc nào cũng được, không có thời hạn. Sửa xong thì sinh lại docx/pdf, không giữ file của phiên bản cũ (lịch sử phiên bản chỉ giữ nội dung và tên người sửa).
   - Ảnh ra đa (chốt 08/12/2026): ảnh đã nằm trong một phiên bản đã gửi thì không xóa khi thay ảnh, để xem lại phiên bản cũ vẫn đủ ảnh. Bản nháp thay ảnh thì vẫn xóa file cũ ngay như bước 3.4. File docx/pdf cũ vẫn không giữ (sinh lại được từ nội dung và ảnh).

### Ảnh ra đa

- **Dán** từ clipboard hoặc **tải file** lên: dùng cho ảnh chụp từ phần mềm quan trắc.
- **Chụp bản đồ web**: chụp đúng phần đang hiển thị (sản phẩm MAX, nền, ranh giới, thang màu, nhãn giờ) rồi kéo khung để cắt.
- Cắt ảnh bằng khung kéo (chốt 04/12/2026): bước 3.5 gộp vào 3.7, chỉ làm cho ảnh chụp từ bản đồ;
  khung cắt khóa theo tỉ lệ mẫu 11,5 × 9,9. Ảnh dán/tải lên không cắt trong web: người soạn tự
  khoanh vùng khi chụp màn hình (Win+Shift+S) rồi Ctrl+V.
- Rủi ro chưa kiểm tra: trình duyệt chỉ đọc lại được ảnh bản đồ khi GeoServer và nền ArcGIS cho phép (CORS). Phương án thay thế là tính năng chụp tab của trình duyệt, luôn chạy nhưng mỗi lần chụp phải cấp quyền. Sẽ thử ở bước đầu của phần ảnh.

## 6. Khi server lỗi

**Lỗi hoàn toàn**

1. Mỗi máy trực tải sẵn "bộ làm bản tin thủ công": file docx mẫu và danh sách người nhận. Tải lại khi Admin đổi mẫu hoặc danh sách.
2. User điền mẫu trong Word, xuất pdf, gửi từ hộp Gmail đơn vị.
3. Số kế tiếp lấy từ tiêu đề mail gần nhất trong mục "Đã gửi", cộng 1.
4. Khi server chạy lại, dùng **Nhập bản tin làm thủ công**: tải file đã ban hành lên, khai số, giờ phát và các trường chính. Bản tin được lưu là đã ban hành với nhãn "làm thủ công", không gửi mail lại, bộ đếm được đẩy lên, số trùng bị báo lỗi. Bản nhập bổ sung không sửa và gửi lại được.
   Nhập thủ công nhận mọi số còn trống trong năm, kể cả số nhỏ hơn số lớn nhất, để điền bù sau khi Admin nhảy số (ví dụ đã nhảy 512 → 520 thì sau đó nhập bù 513–519); số đã dùng thì báo trùng (chốt 09/12/2026).

**Lỗi một phần**

| Phần bị lỗi | Xử lý |
|---|---|
| Gửi Gmail | Bản tin vẫn ban hành, ghi trạng thái "gửi mail thất bại", có nút gửi lại; user tải pdf tự gửi |
| Chuyển pdf | Không ban hành được (hủy giao dịch, giữ nháp, chưa dùng số); thử lại sau. Lỗi kéo dài thì làm thủ công như "Lỗi hoàn toàn" (tải docx nháp, xuất pdf bằng Word, gửi Gmail, sau nhập bổ sung) (đổi 08/12/2026) |
| GeoServer, bản đồ | Vẫn dán hoặc tải ảnh |
| Mất mạng lúc soạn | Giữ tạm trên trình duyệt, có mạng lại thì lưu tiếp |

## 7. Dữ liệu

Chưa có migration; mọi thay đổi sẽ gửi dưới dạng SQL để duyệt và chỉ chạy trên DB local.

Các cột giờ kiểu `timestamp` (không múi giờ) lưu giờ UTC; backend đọc ra là giờ UTC, trình duyệt tự đổi sang giờ Việt Nam (chốt 29/11/2026).

**Bổ sung bảng hiện có**

- `organizations`: mã tên file 4 ký tự (`PDIN`), ký hiệu văn bản (`RĐPĐ`), địa danh ghi trong ngày tháng (`Pha Đin`), địa chỉ Gmail, mật khẩu ứng dụng (lưu mã hóa), danh sách người nhận. Giữ nguyên cột `code` hiện có (`RDPD`, `SOLA`).
- `users`: ảnh chữ ký; cho phép `organization_id` trống với System Admin.

**Bảng mới**

- Mẫu bản tin: loại đơn vị áp dụng, file docx, bản mô tả trường, phiên bản.
- Bản tin: đơn vị, người soạn, mẫu, giá trị các trường, ảnh, trạng thái (nháp, đã ban hành), số, năm, giờ ban hành, nhãn làm thủ công, file docx/pdf đã sinh.
- Phiên bản bản tin: nội dung từng lần gửi lại.
- Bộ đếm số: theo đơn vị và năm, kèm số khởi đầu; cấp số trong giao dịch để hai người ban hành cùng lúc không trùng số.
  Chốt 08/12/2026 (bước 5.1, `backend/sql/005_bulletin_publishing.sql`): không có bảng đếm riêng. Số kế tiếp =
  số lớn nhất của đơn vị trong năm + 1 (chưa có thì `organizations.bulletin_start_number`), tính trong giao dịch
  có khóa dòng đơn vị; `UNIQUE (organization_id, bulletin_year, bulletin_number)` chặn trùng. Bản nhập bổ sung
  tự đẩy số lên. Cột ban hành nằm trong `bulletins`; lịch sử ở `bulletin_versions` (v1 = ban hành, v2+ = mỗi lần
  sửa và gửi lại, kèm người sửa).
  Số khởi đầu gắn với một năm (chốt 09/12/2026, bước 5.3, `backend/sql/006_bulletin_start_year.sql`):
  `organizations.bulletin_start_year` + `bulletin_start_number`. Số kế tiếp = số lớn hơn trong (số lớn nhất của năm + 1) và số
  khởi đầu nếu đúng năm đó; các năm khác khởi đầu là 1 (ví dụ đặt 914 cho 2026 thì bản đầu 2027 vẫn là 1). Năm đã
  có bản tin thì chỉ được nhảy lên: số khởi đầu phải lớn hơn số lớn nhất + 1, không thì 409; các số bị nhảy qua bỏ
  trống vĩnh viễn. Bản làm tay khi server lỗi thì nhập bằng chức năng ở giai đoạn 7, không dùng cách nhảy số. Người đặt: ADMIN trong đơn vị mình, SYSTEM_ADMIN mọi đơn vị. API
  `GET/PUT /api/organizations/:id/bulletin-start` (`{ year, startNumber }`, số từ 1 đến 99999); giao diện ở bước 6.4.
- Nhật ký gửi mail: thời điểm, người nhận, kết quả.

File ảnh, docx, pdf lưu trên đĩa server; CSDL lưu đường dẫn.

## 8. API dự kiến

Tất cả đặt sau `protectedRoute` và kiểm tra vai trò, trừ phần đọc bản tin đã ban hành (bên dưới).

- `/api/bulletins` (cần đăng nhập): tạo nháp, xem nháp, sửa nháp, xóa nháp, ban hành, sửa và gửi lại, gửi lại mail, nhập bản làm thủ công.
- `/api/bulletins/published` (công khai, chỉ đọc; bước 5.4, chốt 09/12/2026):
  - `GET /`: danh sách, 20 bản mỗi trang, giờ phát tin mới nhất trước. Lọc (đều tùy chọn, ghép được với nhau): `organizationId`, `organizationType` (loại đơn vị = loại mẫu: `RADAR_STATION`, `PROVINCIAL_STATION`), `from`/`to` (khoảng ngày phát tin `YYYY-MM-DD` theo giờ Việt Nam, tính cả hai đầu), `page`. Trả `{ items, total, page, pageSize }`; mỗi dòng có số, năm, ký hiệu, tiêu đề, giờ phát tin, nhãn làm thủ công, đơn vị, người soạn (chỉ id và tên).
  - `GET /filters`: đơn vị đã có bản tin ban hành, cho ô lọc Đơn vị.
  - `GET /:id/pdf`: mở PDF đã ban hành, ai cũng mở được.
  - `GET /:id/docx`: tải file Word, cần đăng nhập.
  - Không trả bản nháp, email, số điện thoại hay thông tin tài khoản khác của người soạn. Không có API chi tiết nội dung, không có API ảnh ra đa công khai (xem bản tin = mở PDF).
- `/api/bulletin-templates`: lấy mẫu và bản mô tả trường theo loại đơn vị; tải bộ làm thủ công.
- `/api/uploads`: tải ảnh ra đa, ảnh chữ ký.
- `/api/organizations`: cấu hình đơn vị (Gmail, người nhận, số khởi đầu).
- `/api/users`: thêm, sửa, khóa user theo quyền.

## 9. Cần chủ dự án duyệt trước khi cài

Quy tắc dự án: không cài gói khi chưa được duyệt. Tên gói cụ thể sẽ xác nhận lại lúc triển khai.

| Nhu cầu | Dự kiến |
|---|---|
| Điền dữ liệu và ảnh vào docx | **`easy-template-x`** (MIT), chốt 05/12/2026, bước 4.2. Chỗ điền viết `{tên}`; đoạn tùy chọn `{#tên}…{/tên}`; ảnh ra đa và chữ ký là ảnh giữ chỗ trong file mẫu, ghi `{tên}` ở Alt Text, khi sinh file thì thay ảnh thật, đổi cỡ theo "Cao ảnh". Không chọn `docxtemplater` (chèn ảnh trả phí) và `docx-templates` (chạy JavaScript trong file mẫu, thừa cho nhu cầu) |
| Chuyển docx sang pdf | LibreOffice chạy nền, cài trên server Ubuntu và trên máy dev Windows |
| Gửi mail | Thư viện SMTP phía backend |
| Nhận file tải lên | Thư viện upload phía backend; nâng giới hạn dung lượng riêng cho API ảnh |
| Cắt ảnh, chụp bản đồ | Thư viện phía frontend, hoặc tự viết nếu đủ gọn |
| Mã hóa mật khẩu ứng dụng | Thêm một khóa bí mật trong `backend/.env` |

## 10. Thứ tự triển khai

1. Phân quyền và quản lý user theo đơn vị.
2. Mẫu, form soạn, xem trước, lưu nháp.
3. Ảnh: dán, tải lên, cắt; sau đó chụp bản đồ.
4. Xuất docx, pdf.
5. Ban hành, đánh số, danh sách và tra cứu, sửa và gửi lại.
6. Gửi Gmail, cấu hình đơn vị.
7. Bộ làm thủ công và nhập bổ sung.
8. Mẫu Đài tỉnh (giữ ở cuối; 04/12/2026 đã định làm xen vào, 05/12/2026 hoãn lại). Khi làm: mô tả
   trường `backend/templates/provincial-station/fields.json`, chọn xã trong một tỉnh, chụp bản đồ
   mở ở tỉnh của đơn vị, công cụ vẽ vùng để chọn xã.

## 11. Việc còn mở

- ~~Lớp `radar:all_new_meger_sub_district` có thuộc tính tên tỉnh hay không~~: đã kiểm tra 02/12/2026, có (`tentinh`, `loaitinh`, `loaixa`, `tenxa`); 98 xã của 6 tỉnh, tên tỉnh khớp {9}.
- ~~CORS của GeoServer và nền ArcGIS cho chức năng chụp bản đồ~~: chốt 04/12/2026 (bước 3.6) chụp bằng cách ghép ảnh trên Canvas. ArcGIS cho phép CORS (đã thử). GeoServer: chủ dự án tự bật CORS (header `Access-Control-Allow-Origin`) cho `/geoserver/`; chưa thử được vì máy chủ mất mạng, kiểm tra lại ở bước 3.7. Chỉ bản đồ chụp ảnh tải tile kèm `crossOrigin`, bản đồ chính giữ nguyên.
- Triển khai production (Nginx, nơi lưu file) chưa rõ.
- Gợi ý "Cao ảnh" trong bản xem trước (thêm sau nếu cần, ghi 05/12/2026): khi trang trước khối chữ
  ký còn trống nhiều, nhắc "Giảm Cao ảnh còn … mm thì vừa 1 trang" kèm nút áp dụng.
- Ban hành trên web trước khi nhập bổ sung (ghi 08/12/2026, quyết ở giai đoạn 7): server vừa chạy lại mà có người
  ban hành trước khi nhập các bản làm tay, máy sẽ cấp lại số đã dùng (ví dụ 914) và bản nhập bổ sung 914 bị báo trùng.
  Phương án: (a) quy định nhập bổ sung trước rồi mới ban hành; (b) Admin đơn vị bật cờ "đang chờ nhập bổ sung" để
  tạm khóa nút Ban hành.
- Nhận lại nháp của người khác (ghi 06/12/2026): hiện nháp chỉ người soạn thấy. Khi máy người soạn
  mất mạng lâu, đồng nghiệp phải tạo bản tin mới. Cân nhắc cho Admin đơn vị xem/nhận lại nháp của
  người trong đơn vị.