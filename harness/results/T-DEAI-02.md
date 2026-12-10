# T-DEAI-02 — Strip HTML Lesson Boxes & De-Claude Shader (6) + Shmup (24)

## Đã làm
- **6 bài `content/posts/shader/*.md`:**
  - Xóa toàn bộ các hộp `<div class="lesson-map">`, `.lesson-flow`, `.lesson-files`, `.lesson-assets` và `<img class="strip">` sang danh sách / bảng Markdown thuần (giữ 100% ảnh Unity thật, texture preview và link tải `.zip`).
  - Loại bỏ câu chuyển ý thừa kiểu Claude (`không chỉ là... mà...`, `cái hay của X là...`, `Chỗ đáng để ý là...`), `0` dấu gạch dài `—`.
- **12 bài `content/posts/unity-shmup/*.md` (VI) & 12 bài `*-en.md` (EN):**
  - Viết lại toàn bộ 24 tiêu đề theo giọng kỹ sư ngắn gọn trực diện (bỏ hoàn toàn công thức `Chủ đề — giải thích` dùng em-dash `—`).
  - Xóa toàn bộ 52 khối `<div class="lesson-...">` (chuyển bảng so sánh, stack, timeline, state sang Markdown table/list thuần).
  - Rút gọn prose thừa **-20.8%** ở bản VI và **-24.2%** ở bản EN, xóa `0` còn dấu `—`, giữ nguyên 100% 160/160 ảnh Unity (80 VI + 80 EN), 68/68 khối code và toàn bộ link `.zip` + `/docs/csharp`.

## Kiểm tra
- `shader-shmup-deai-check`: xác nhận đủ 30 file, `0` hộp `class="lesson-` / `class="strip"`, `0` dấu `—` (`SHADER_SHMUP_DEAI_CLEAN`).
- `compile-posts-02`: `node scripts/compile-posts.mjs` chạy sạch không lỗi.

## Lệch
- Không có lệch phạm vi; toàn bộ 30 file thuộc `owns` của `T-DEAI-02`.

## Chưa xong
- Tiếp tục rút gọn & khử giọng Claude trên 17 bài `Platformer` ở `T-DEAI-03`.
