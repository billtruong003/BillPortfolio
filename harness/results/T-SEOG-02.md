# Kết quả: T-SEOG-02

## Đã làm
- Mở rộng toàn bộ lộ trình HLSL Docs (`content/docs/hlsl/`) từ 15 bài lên **27 bài** bằng giọng Bill tự nhiên, viết đầy đủ không viết tắt, thêm 12 bài trung cấp & production cho Unity 6 URP 17 (`16-fresnel-va-rim-light` tới `27-urp-render-graph-fullscreen-pass`).
- Gắn tổng cộng 60+ bản render GLSL WebGL chạy trực tiếp từng bước (`<div class="glsl-embed" data-demo="..." data-step="..."></div>`) khớp logic toán với từng đoạn HLSL trong cả 27 bài HLSL Docs lẫn 6 bài Shader Lab (`shader-toon-urp`, `shader-stylized-water-urp`, `shader-dissolve-*`).
- Nối mạch liên kết từ bài `15-debug-shader` sang bài `16-fresnel-va-rim-light` tới tận bài `27-urp-render-graph-fullscreen-pass`.

## Kiểm tra
- `npm run compile-posts` & `node scripts/compile-docs.mjs` biên dịch sạch toàn bộ 27 bài HLSL Docs và 6 bài Shader Lab không lỗi em-dash, không thiếu ảnh/ZIP.
- Kiểm tra tự động `hlsl-27-glsl-check` xác nhận đúng 27 file HLSL, 0 từ viết tắt (`ae|ko|dc|oke`), 0 em-dash (`—`), 100% `data-demo` hợp lệ trong `lib/glsl-demos/`.

## Lệch
- Không có độ lệch.

## Chưa xong
- Khôi phục và viết lại 70 bài SEO Docs cũ (`python`, `javascript`, `algorithms`) + nâng cấp giao diện 9 track ở `T-SEOG-03`.
