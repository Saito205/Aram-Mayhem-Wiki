# Giao diện "Cầu Băng Hỗn Loạn" — kế hoạch làm

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Đưa bản Figma "Cầu Băng Hỗn Loạn" lên web thật, không đổi logic gợi ý.

**Architecture:** Chỉ đổi giao diện: `src/styles.css` viết lại theo bảng màu mới; JSX của `Layout`, `Champion`, `Champions`, `Augments`, `AugmentTable` đổi khung để có ảnh cắt chéo, ván bài lõi, cây cầu lên đồ, bục top 3. Mọi hàm trong `src/lib/` giữ nguyên.

**Tech Stack:** React 19, react-router 7, Vite 8, CSS thuần, `node:test`.

**Spec:** `docs/superpowers/specs/2026-12-21-giao-dien-cau-bang-design.md` và tệp Figma `KVeyek9glcqm1Vfpu1AwkX`.

## Global Constraints
- Mọi chữ tiếng Việt; bậc S+, S, A, B, C, D.
- Bảng lõi: chỉ cột Tên và Bậc, một cột từ trên xuống, chứa tất cả lõi, cao cố định và có thanh lướt riêng; không có nút "Xem thêm".
- Phong cách là ô thả xuống (như bản cũ) có icon món tiêu biểu, chỉ hiện phong cách đổi được bộ đồ.
- Giữ link ghi nguồn MetaBot.GG trên trang tướng.
- Giữ `html { zoom: .88 }` trên màn rộng (Tooltip đã tính zoom).
- Màu bảng: mực `#060A14`, khung `#0E1830`, khung nổi `#132140`, kẻ `#1F3358`, chữ `#E6F2FF`, chữ phụ `#8EA3C2`, hồng `#FF3DA5`, axit `#C6FF3D`, băng xanh `#5CE1FF`, bạc `#C9D6E3`, vàng `#FFC857`, tím `#9B6BFF`.
- Phông: Be Vietnam Pro (chữ), Unbounded (con dấu bậc, phím kỹ năng), JetBrains Mono (số).
- Màu mô tả: xanh lá cho hồi máu, đỏ cho hút máu (giữ `.c-hp`, `.c-ls`).

## Review Focus
- Màn hẹp (điện thoại 375px): ảnh tướng, bộ chọn và cây cầu không tràn ngang.
- Tướng không có MetaBot (không `path`): cây cầu vẫn hiện từ bộ đồ gợi ý, không vỡ.
- Tướng có ít lõi ở một độ hiếm: ván bài thiếu lá vẫn đẹp.
- Ô thả xuống mở trong ảnh tướng không bị cắt.
- Khung chi tiết khi rê chuột vẫn đúng vị trí với zoom.

---

### Task 1: Nền tảng (màu, chữ, khung, con dấu bậc, nút)
**Files:** Modify `index.html` (nạp phông), `src/styles.css` (biến màu, `.panel`, `.tier` thành con dấu, `.segmented`, `.picker`, `.search`, bảng, chú giải).
- [ ] Viết lại phần đầu `styles.css` và các khối dùng chung theo bảng màu trên.
- [ ] `npm test` vẫn qua; `npx vite build` không lỗi.

### Task 2: Khung trang
**Files:** Modify `src/components/Layout.jsx`, `src/styles.css`.
- [ ] Thanh trên: logo chữ "ARAM/HỖN LOẠN", điều hướng Tướng/Lõi/Trang bị (gạch hồng dưới mục đang xem), ô tìm, chip bản vá. Bỏ thanh dọc; màn hẹp đưa điều hướng xuống đáy.
- [ ] Bỏ câu "Giao diện lấy cảm hứng từ METAsrc." ở chân trang.

### Task 3: Trang tướng
**Files:** Modify `src/pages/Champion.jsx`, `src/styles.css`.
- [ ] Hero: ảnh tràn, cắt chéo có vệt cyan→hồng→axit, tên chữ rất to, con dấu bậc + hạng, phím kỹ năng (giữ chú giải), hai ô chọn.
- [ ] "Ván bài lõi": lá mạnh nhất mỗi độ hiếm xếp xòe; "Tất cả lõi đáng chọn": 3 lõi mỗi độ hiếm.
- [ ] "Cây cầu lên đồ": `build.order` thành trụ có số thứ tự, tên, giá; 3 món đầu viền axit; tổng giá.
- [ ] Thứ tự kỹ năng: ô có số cấp, màu Q cyan, W tím, E axit, R hồng.
- [ ] Giữ các khung: phép, khởi đầu, thứ tự xây dựng, ô 4–6, thuốc, giày, nguồn, bảng lõi.

### Task 4: Bảng lõi, trang Lõi, trang Tướng
**Files:** Modify `src/components/AugmentTable.jsx`, `src/pages/Augments.jsx`, `src/pages/Champions.jsx`, `src/styles.css`.
- [ ] Bảng lõi một cột, khung lướt riêng có thanh lướt mảnh màu cyan→hồng.
- [ ] Trang Lõi: tiêu đề "Bộ bài Hỗn Loạn", chế độ Lưới hiện lá bài.
- [ ] Trang Tướng: tiêu đề "Ai đang cầm trịch cầu băng?", bục top 3 (thẻ 1 dùng ảnh lớn), bảng tướng.

### Task 5: Kiểm tra
- [ ] `npm test`, `npx vite build`.
- [ ] Mở `npx vite --port 4180 --strictPort`: xem 3 trang trên máy tính và 375px, rê chuột vào lõi/trang bị, đổi phong cách, thêm lõi đang có; không lỗi console.
- [ ] Commit.
