# T-REFA-04 — De-AI Dev Lab (/lab), Vietnamese Docs (/docs) & Unified Arcade

## Đã làm
- **`lib/series.ts`**: Xóa toàn bộ emoji (`🎮 🍎 🚀 🏃 💻 🎨`) và bảng màu cầu vồng AI; thay bằng mã kỹ thuật gọn (`UNITY 6 · 2D`, `UNITY 6 · PIXEL`, `URP · HLSL`, `C# CORE`, `UNITY BASICS`, `IOS · SWIFTUI`).
- **`app/lab/page.tsx`, `app/lab/[slug]/page.tsx`, `app/lab/series/[id]/page.tsx`**: Thay `LabNav` và footer rời bằng `SiteNav` + `SiteFooter` đồng nhất, gắn `LiveBackground` nhẹ lên `/lab`, xóa icon `FlaskConical`/`BookOpen`/`Clock` dư thừa, bổ sung breadcrumb + language switcher gọn và thanh tiến độ series sắc nét.
- **`components/lab/PostGrid.tsx`, `PostCard.tsx`, `PostHeader.tsx`, `TableOfContents.tsx`**:
  - Xóa hoàn toàn emoji (`📚`), icon `Calendar`/`Clock`/`List` lặp lại và dãy 12 nút `#tag` gây rối mắt.
  - Chuyển tiêu đề, metadata và excerpt lên **trên** ảnh cover (`aspect-[21/9]`) ở `PostHeader` để bài đọc không bị đẩy xuống dưới fold.
  - Gắn `lang={lang}` / `lang={post.lang}` giúp bài tiếng Việt hiển thị trọn vẹn bằng `Be Vietnam Pro`, bài tiếng Anh giữ `Outfit`.
- **`app/arcade/page.tsx`**: Thay `ParticleBackground` (R3F nặng) bằng `LiveBackground` (raw Three.js), thay thanh `BACK_TO_BASE` bằng `SiteNav` + `SiteFooter` đồng nhất, giữ link ngoài sang `play.billthedevstudio.com`.
- **`app/docs/page.tsx`, `app/docs/[track]/page.tsx`, `app/docs/[track]/[slug]/page.tsx`, `components/docs/DocsTabs.tsx`**: Thêm `lang="vi"` cho `<main>` để tiếng Việt dùng `Be Vietnam Pro`, căn `DocsTabs` sát mép dưới `SiteNav` (`top-14`), đồng bộ card và nút chuyển bài theo thẩm mỹ `#0c0c0e` + `#FFB84D`.

## Kiểm tra
- `lab-no-emoji-check`: kiểm tra 0 emoji trong `lib/series.ts`, `components/lab/*.tsx`, `app/lab/**/*.tsx`.
- `tsc-lint-04`: `npx tsc --noEmit && npm run lint` pass hoàn toàn không lỗi.

## Lệch
- Không có lệch phạm vi; toàn bộ 13 file thay đổi nằm đúng danh sách `owns` của `T-REFA-04`.

## Chưa xong
- Kiểm tra build 205 trang tĩnh (`npm run build`) và visual QA trên trình duyệt thực (`Desktop 1440×900` & `Mobile 390×844`) sẽ thực hiện ở `T-REFA-05`.
