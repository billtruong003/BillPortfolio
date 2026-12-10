# T-REWR-03 — Rewrite Arcade Descriptions, Prioritize HLSL Docs & Tighten Lab Copy

## Đã làm
- **`public/webgl-games/registry.json`**: Viết lại mô tả cho cả 10 bản WebGL theo giọng kỹ sư thực tế, loại bỏ hoàn toàn từ sáo kiểu AI (`dynamic fusion`, `epic arena`), giữ nguyên toàn bộ ID, link build R2, controls và cấu hình hiển thị.
- **`lib/series.ts`**: Đưa series chủ lực `Shader & Rendering (URP)` lên vị trí #1, gọt lại mô tả song ngữ VI/EN cho `shmup` và `platformer`, gắn nhãn rõ `IOS · ARCHIVE` cho series `Swift & SwiftUI (Archive)`.
- **`lib/docs-tracks.ts`**: Đẩy track `HLSL cho Unity` lên vị trí #2 ngay sau `C#` đúng trọng tâm Technical Artist và tinh gọn mô tả tiếng Việt cả 5 track.
- **`app/lab/page.tsx` & `app/docs/page.tsx`**: Làm sắc tiêu đề và đoạn giới thiệu trên hai trang chủ chuyên mục.

## Kiểm tra
- `copy-rewrite-check`: JSON hợp lệ đủ 10 game, sạch từ sáo AI, `hlsl` đứng trước `javascript` (`ARCADE_LAB_DOCS_REWRITTEN`).
- `tsc-lint-rewr-03`: `npx tsc --noEmit && npm run lint` pass không lỗi.

## Lệch
- Không có lệch phạm vi; toàn bộ 5 file thuộc danh sách `owns` của `T-REWR-03`.

## Chưa xong
- Build 205 trang tĩnh và chạy kiểm duyệt trình duyệt thực (Desktop `1440×900` + Mobile `390×844`) ở `T-REWR-04`.
