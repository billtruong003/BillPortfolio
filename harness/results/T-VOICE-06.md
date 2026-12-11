# T-VOICE-06 — Full Static Build & Final Voice-Hygiene Verification

## Đã làm
- Chạy `npm run build` toàn phần sau khi áp giọng văn Bill sạch từ viết tắt cho trọn bộ **48 bài Dev Lab** (`6 Shader` + `24 Shmup VI/EN` + `17 Platformer` + `1 Devlog`) và **48 trang Docs** (`15 HLSL` + `33 C#`).
- Xuất sạch **118/118 trang tĩnh** vào `out/` phục vụ trực tiếp trên `http://localhost:3000/`.

## Kiểm tra
- `next-build-voice-final`: `npm run build` thoát 0 (`Generating static pages (118/118)`), 0 cảnh báo hotlink, 0 lỗi TypeScript/ESLint.
- Kiểm tra xuyên suốt `T-VOICE-03..05`: `0` từ viết tắt kiểu chat (`ae`, `ko`, `dc`, `oke`) ngoài code block, `0` dấu `—`, `0` hộp HTML `.lesson-*`, `0` `imagePrompt` anime, giữ trọn 100% ảnh Unity thật, khối code và file ZIP.

## Lệch
- Không có lệch phạm vi.

## Chưa xong
- Chờ Bill reload http://localhost:3000/ kiểm tra lại và chốt duyệt merge nhánh `feat/portfolio-a-refined` lên `main`.
