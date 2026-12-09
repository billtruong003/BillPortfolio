# T-REFA-05 — Full Next.js Static Export + Automated Desktop & Mobile Visual QA

## Đã làm
- Chạy `npm run build` toàn phần (`prebuild` optimize-assets + compile-posts + compile-docs + `next build`) tạo thành công **205/205 trang tĩnh** vào `out/`, xác nhận First Load JS gọn (`/` **340 kB**, `/arcade` **324 kB**, `/lab` **312 kB**, `/lab/[slug]` **112 kB**, `/docs` **106 kB**).
- Dựng bản static preview tại `http://localhost:3000/` phục vụ trực tiếp thư mục `out/`.
- Chạy kiểm duyệt trình duyệt tự động trên 9 góc nhìn Desktop (`1440×900`) và Mobile (`390×844`), kiểm tra từng ảnh chụp màn hình:
  - Phát hiện và sửa gọn 2 lỗi từ ảnh thực tế: bỏ tiêu đề trùng lặp trên `app/arcade/page.tsx` (thay bằng dải sub-bar gọn `10 WEBGL BUILDS | STUDIO GAMES PORTAL ↗` phía trên `GameArcade`) và sửa toàn bộ chuỗi lỗi mã hóa UTF-8 mojibake (`â€”`, `MÃ¨o Sen`) trong `public/webgl-games/registry.json`.
  - Rebuild lại `out/` và chụp kiểm tra lại `/arcade/` đạt 100%.
- Ghi đầy đủ báo cáo thông số và bằng chứng kiểm duyệt vào `harness/results/visual-verification.md`.

## Kiểm tra
- `next-build`: `npm run build` thoát 0, xuất đủ `Generating static pages (205/205)` không lỗi.
- `C-DOC`: `harness/results/visual-verification.md` có đủ thông số `1440`, `390`, `Console errors: 0`, `Horizontal overflow: 0`.
- Kiểm duyệt thực tế trên trình duyệt: 0 console errors, 0 failed network requests, 0 horizontal overflow trên cả Desktop `1440×900` và Mobile `390×844`.

## Lệch
- Trong quá trình visual QA phát hiện tiêu đề trùng lặp ở `app/arcade/page.tsx` và mojibake UTF-8 có sẵn ở `public/webgl-games/registry.json`; đã cập nhật phạm vi `T-REFA-05` bằng commit `harness:` hợp lệ (`dfe7bb6`) trước khi sửa và kiểm tra lại.

## Chưa xong
- Đang giữ server preview chạy tại `http://localhost:3000/` để Bill trực tiếp kiểm tra (cổng duyệt `T-REFA-GATE` chờ xác nhận từ Bill trước khi merge/push lên `main`).
