# T-VOICE-03 — Apply Clean Bill Conversational Voice to 6 Shader + 24 Shmup Posts

## Đã làm
- **6 bài `content/posts/shader/*.md`:** áp giọng Bill thân thiện, gần gũi với mở/kết bài đa dạng cho từng bài, sửa sạch `ae` → `anh em`, `Oke` → `Ok` và số viết chữ tự nhiên trên `shader-toon-urp.md`, giữ nguyên 100% code HLSL/C#, 88 ảnh Unity và link ZIP.
- **12 bài `content/posts/unity-shmup/*.md` (VI) & 12 bài `*-en.md` (EN):** áp giọng YouTube-dev tự nhiên, đa dạng câu chào đầu bài và lời kết dẫn sang bài kế tiếp, thêm các lưu ý thực tế dễ vấp trong Unity, xóa nốt 3 từ `seamless` còn sót ở bản EN bài `#1`, giữ nguyên 160/160 ảnh Unity và 68/68 khối code.

## Kiểm tra
- `voice-shader-shmup-check`: kiểm tra 30/30 file đạt `0` từ viết tắt kiểu chat (`ae|ko|dc|oke`), `0` dấu `—`, `0` hộp HTML `.lesson-*` (`VOICE_SHADER_SHMUP_OK`).
- `compile-posts-voice-03`: `node scripts/compile-posts.mjs` chạy sạch không lỗi.

## Lệch
- Không có lệch phạm vi; toàn bộ 30 file thuộc `owns` của `T-VOICE-03`.

## Chưa xong
- Tiếp tục áp cùng giọng Bill sạch viết tắt sang 17 bài `Platformer` ở `T-VOICE-04`.
