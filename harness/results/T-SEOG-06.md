# Kết quả: T-SEOG-06

## Đã làm
- Chạy full production static build (`npm run build` -> **294/294 trang tĩnh** gồm 192 bài SEO Docs trên 9 track, 71 bài Dev Lab song ngữ VI/EN, `sitemap.xml`, `feed.xml`).
- Chạy Browser Visual QA thật trên `http://localhost:3000/` cho cả Desktop (`1440x900`) và Mobile (`390x844`), kiểm tra trực tiếp hình ảnh chụp thực tế.
- Phát hiện và xử lý dứt điểm 2 lỗi hiển thị trong quá trình QA:
  1. Đảo chiều winding order tam giác (`a, c, b, b, c, d`) + thêm góc nghiêng 3/4 (`0.58`) cho `torus` trong `lib/glsl-runner.ts` để pass `Cull Front` Inverted Hull Outline vẽ đúng viền ngoài & viền lỗ trong khối Torus.
  2. Thêm `.no-scrollbar` trong `app/globals.css` để ẩn thanh cuộn xám mặc định dưới `DocsTabs` trên mobile.
- Ghi nhận báo cáo kiểm chứng đầy đủ tại `harness/results/seog-verification.md`.

## Kiểm tra
- `npm run build` tạo sạch 294/294 trang tĩnh, 0 lỗi TypeScript/ESLint/hotlink.
- Browser Visual QA xác nhận `Console errors: 0`, `Failed network requests: 0`, `Broken images: 0`, `Horizontal overflow: 0`, toàn bộ live GLSL canvas (Sphere, Torus Outline 2-pass, Quad SDF Metaball, Toon Lab EN) render rõ nét trên Desktop & Mobile.

## Lệch
- Không có độ lệch; 2 lỗi QA phát hiện đã sửa và chụp xác minh lại thành công.

## Chưa xong
- Chờ Bill kiểm tra trực tiếp trên `http://localhost:3000/` và duyệt cổng `T-SEOG-GATE` trước khi merge vào `main`.
