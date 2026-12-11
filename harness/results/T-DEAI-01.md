# T-DEAI-01 — Prune SwiftUI, Duplicate C# Lab, 13 Drafts & 3 W3Schools Doc Tracks

## Đã làm
- Xóa 5 bài `SwiftUI` cũ đậm mùi ChatGPT + lỗi lặp H1 (`content/posts/swift/`), 7 bài `C#` trùng lặp với `/docs/csharp/` (`content/posts/csharp/`), và 13 file draft rác (`content/posts/unity/`, `hidden-features-in-games.md`, `game-dev-journey.md`, `game-performance-optimization.md`, `scene-switcher-tool-unity.md`, 3 draft shader cũ). `content/posts/` giờ chỉ giữ **48 bài chủ lực** (`6 Shader URP` + `24 Shmup VI/EN` + `17 Platformer` + `1 Rapier Devlog`), **0 cảnh báo hotlink**, **0 bài lặp H1**.
- Rút gọn `lib/series.ts` về đúng 3 series lõi (`shader`, `shmup`, `platformer`).
- Xóa 3 track W3Schools/NeetCode đại trà (`content/docs/python/`, `javascript/`, `algorithms/` — 70 trang), cập nhật `lib/docs-tracks.ts` & `app/docs/page.tsx` tập trung vào **2 track đúng nghề**: `C# cho Unity` (33 bài) và `HLSL cho Unity URP` (15 bài).
- Đổi toàn bộ link `/lab/series/csharp` trong `unity-shmup-00-setup.md` và `unity-shmup-00-setup-en.md` sang `/docs/csharp`.

## Kiểm tra
- `prune-check`: xác nhận đúng 48 bài Lab + 48 trang Docs, 0 duplicate `# H1` (`PRUNE_AND_CONSOLIDATE_OK`).
- `compile-tsc-lint-01`: `npm run compile-posts && npx tsc --noEmit && npm run lint` pass hoàn toàn không lỗi và không còn cảnh báo hotlink.

## Lệch
- Không có lệch phạm vi.

## Chưa xong
- Bóc toàn bộ 70+ khối `<div class="lesson-...">`, đổi 18 tiêu đề dấu `—` và khử giọng Claude trên 6 bài `shader` + 24 bài `shmup` ở `T-DEAI-02`.
