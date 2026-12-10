# T-REWR-04 — Full Static Build + Automated Desktop & Mobile Visual QA (Phase REWR)

## Đã làm
- Chạy `npm run build` toàn phần sau 3 task rewrite nội dung (`T-REWR-01..03`), xuất sạch **205/205 trang tĩnh** vào `out/` với First Load JS gọn hơn trước (`/` **338 kB**, `/about` **159 kB**, `/arcade` **322 kB**).
- Chạy kiểm duyệt trình duyệt tự động 9 góc nhìn Desktop (`1440×900`) và Mobile (`390×844`) trên bản live `http://localhost:3000/` và kiểm tra trực quan từng ảnh chụp màn hình:
  - Xác nhận dải `ImpactNumbers`, `TrustedBy` (5 hãng game/tech), `YouTubeChannels` (đồng nhất tối-vàng không còn cầu vồng), `Selected Works` (13 dự án chất lượng), `Recognition / Milestones & Awards` (4 mốc thực tế), `Contact` (`Team / Context`, email `billtruong003@gmail.com`), `/about/` mới, `/lab/` (`Shader & Rendering` #1), `/docs/` (`HLSL` #2), và `/arcade/` (10 mô tả mới sạch từ sáo AI).
- Ghi báo cáo kiểm chứng chi tiết tại `harness/results/rewrite-verification.md`.

## Kiểm tra
- `next-build-rewr`: `npm run build` thoát 0 (`Generating static pages (205/205)`).
- `C-DOC`: `harness/results/rewrite-verification.md` đủ thông số `1440`, `390`, `Console errors: 0`, `Horizontal overflow: 0`.
- Kiểm duyệt thực tế trên trình duyệt: 0 console errors, 0 failed network requests, 0 horizontal overflow trên cả Desktop và Mobile.

## Lệch
- Không có lệch phạm vi; toàn bộ thay đổi đúng spec của `T-REWR-04`.

## Chưa xong
- Giữ server preview tại http://localhost:3000/ để Bill rà lại toàn bộ nội dung mới và duyệt cổng `T-REWR-GATE` (cùng `T-REFA-GATE`) trước khi merge & push lên `main`.
