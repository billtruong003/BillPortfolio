# Kết quả: T-SEOG-05

## Đã làm
- Cập nhật `lib/series.ts` bổ sung `nameEn` và `descriptionEn` cho series `shader`.
- Bổ sung `translationKey` khớp chính xác cho toàn bộ 6 bài Shader VI và 17 bài Platformer VI, đồng thời tạo trọn bộ **23 bản tiếng Anh (`*-en.md`)** bằng giọng Bill tiếng Anh tự nhiên, thực chiến:
  - **Shader & Rendering (URP)**: 6 bản EN giữ nguyên 100% ảnh Unity, ZIP tải về, block code HLSL/C# và **15/15 live GLSL embeds**.
  - **Pixel-Art Platformer (Unity 6)**: 17 bản EN giữ nguyên **129/129 ảnh Unity**, **73/73 block code**, bảng Inspector và công thức nhảy.
- Toàn bộ 3 flagship series trên `/lab/` (`shader`, `shmup`, `platformer`) hiện đều hỗ trợ song ngữ VI ↔ EN đầy đủ (71 bài tổng cộng, khớp `hrefLang` + `sitemap.xml`).

## Kiểm tra
- `en-lab-check` xác nhận đúng 6 Shader EN + 17 Platformer EN, đủ ảnh & GLSL embeds, 0 em-dash (`—`).
- `node scripts/compile-posts.mjs` biên dịch sạch 71 bài viết và xác thực toàn bộ cặp `translationKey` không lệch `series`/`order` hay thiếu partner.

## Lệch
- Không có độ lệch.

## Chưa xong
- Chạy full `npm run build`, `harness/run.ps1 audit` (0 hồi quy toàn repo), và Browser Visual QA trên `http://localhost:3000/` (`T-SEOG-06`).
