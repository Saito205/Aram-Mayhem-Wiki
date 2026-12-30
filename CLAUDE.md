# ARAM Hỗn Loạn Wiki — ghi chú cho trợ lý

Wiki cá nhân cho chế độ ARAM: Hỗn Loạn (Mayhem) của Liên Minh Huyền Thoại, toàn bộ bằng tiếng Việt.
Dùng React 19 + react-router 7 + Vite 8, CSS thuần, kiểm thử bằng `node:test` (Node 24). Không có server: dữ liệu là các tệp JSON tĩnh.
Web thật: https://saito205.github.io/Aram-Mayhem-Wiki/ (GitHub Pages, repo công khai Saito205/Aram-Mayhem-Wiki, nhánh `main`).

## Lệnh
- Cài đặt: `npm install` (CI dùng `npm ci`).
- Chạy thử: `npm run dev` → http://localhost:5173 (cổng này là của người dùng; tự kiểm tra thì chạy `npx vite --port 4180 --strictPort` rồi tắt khi xong).
- Kiểm thử: `npm test`. Đóng gói: `npm run build` (hoặc `npx vite build`). Không có lint.
- Cập nhật dữ liệu: `npm run update` (~2 phút, ghi vào `public/data/`).
- Deploy: push lên `main` là đủ; `.github/workflows/deploy.yml` chạy test, tải dữ liệu mới, build rồi đăng. Cũng chạy tự động 5 giờ sáng (giờ VN) mỗi ngày. Dữ liệu tải trên CI không ghi ngược vào repo.

## Bản đồ thư mục
- `scripts/update.mjs`: lệnh cập nhật, ghép mọi nguồn thành `public/data/{champions,augments,items,meta}.json` và `public/data/champion/<key>.json`.
- `scripts/lib/opgg.mjs`: đọc trang OP.GG (bậc tướng/lõi, phép, kỹ năng, đồ khởi đầu). `metabot.mjs`: thứ tự lên đồ từ MetaBot.GG.
- `scripts/lib/pool.mjs`: danh sách lõi thật có trong bản hiện tại (từ tệp game `kiwi.bin.json`).
- `scripts/lib/values.mjs`: điền con số thật vào mô tả lõi và đọc lõi tăng theo chỉ số nào (`describe.scaling`).
- `scripts/lib/groups.mjs`: luật chỉ mua 1 món trong nhóm (Kiếm Phép, Mãng Xà...) từ tệp game, ghi vào `items.json` (`groups`). `items.mjs`: thay số 0 của Data Dragon trong mô tả trang bị bằng số thật.
- `scripts/lib/text.mjs`: đổi mô tả của game thành chữ có màu (`richText`). `styles.mjs`: phân loại chỉ số của trang bị và lõi (`itemStyles`, `augmentFocus`).
- `src/lib/build.js`: gợi ý bộ đồ (`suggestBuild`), bậc trang bị, đồ khởi đầu theo phong cách, xếp/chỉnh bậc lõi theo phong cách (`rankAugments`).
- `src/lib/data.js`: tải JSON, tên bậc S+…D, độ hiếm Bạc/Vàng/Lăng kính.
- `src/pages/`: `Champions` (/), `Champion` (/tuong/:key), `Augments` (/loi), `Items` (/trang-bi). Đường dẫn khai báo trong `src/main.jsx`.
- `src/components/`: `AugmentTable` (bảng lõi), `AugmentPicker` (chọn nhiều lõi đang có), `AugmentFilter`, `Tooltip`, `Game` (icon, bậc, khung chi tiết), `Controls`.
- `src/styles.css`: toàn bộ giao diện. `tests/`: `build`, `update`, `values`.

## Quy tắc (đang đúng ý người dùng, không tự đổi)
- Chỉ chế độ ARAM: Hỗn Loạn; mọi chữ trên trang bằng tiếng Việt; bậc hiển thị S+, S, A, B, C, D.
- Danh sách lõi theo tệp game của Riot, không theo OP.GG (OP.GG còn giữ lõi cũ).
- Bảng lõi chỉ hiện Tên và Bậc. Không thêm cột phụ kiểu "mức hợp": khi chọn phong cách thì nâng/hạ thẳng bậc của lõi.
- Chọn bậc (Bạc/Vàng/Lăng kính) thì ô tìm chỉ gợi ý lõi của bậc đó.
- Rê chuột vào tên hoặc icon lõi/trang bị hiện khung chi tiết lớn, có số thật từ game (không để "?").
- Màu chữ trong mô tả: xanh lá cho hồi máu, đỏ cho hút máu.
- Phong cách đang chọn làm đổi cả bộ đồ, đồ khởi đầu và bậc lõi. Lõi đang có (chọn được nhiều, lọc theo độ hiếm) làm đổi bộ đồ theo chỉ số mà lõi tăng theo (lõi theo AP → đồ AP).
- Lõi nhiệm vụ (Siêu Mãng Xà, Wooglet, Icathia): bộ đồ hiện đủ các món cần có rồi tới món phần thưởng (`augmentItems` trong `build.js`).
- Phải giữ link ghi nguồn MetaBot.GG trên trang tướng (điều khoản của họ).
- Trang được thu nhỏ bằng `html { zoom: .88 }` trên màn rộng; `Tooltip.jsx` đã tính đến zoom này.
- METAsrc chặn truy cập tự động: không tìm cách vượt qua.

## Giới hạn
- Repo công khai: không ghi mật khẩu, khóa, token, email hay thông tin cá nhân vào code, commit hay file này.

## Cách làm cho tiết kiệm
- Dùng bản đồ trên để tìm đúng file, rồi chỉ đọc đoạn cần sửa (grep trước, đọc sau).
- Việc nhỏ hoặc chỉ đổi logic: chạy `npm test` là đủ. Đổi giao diện mới mở trình duyệt kiểm tra.
- Sau khi push, kiểm tra web thật bằng cách tìm chữ mới trong các tệp JS trên trang (API GitHub hay bị giới hạn lượt).
