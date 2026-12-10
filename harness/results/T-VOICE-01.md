# T-VOICE-01 — Calibrate Bill's Playful Personal Voice (Pilot: 2 Flagship Pages)

## Đã làm
- Viết lại giọng văn mẫu trên 2 bài đại diện để Bill kiểm duyệt độ gần gũi & "cợt nhã":
  - `content/posts/shader/shader-toon-urp.md` (đúng trang đang mở trên trình duyệt): mở bài chào tự nhiên *"Hello anh em, lại là Bill đây"*, chêm các câu cà khịa/tự khịa thực tế của dân làm game (sticker phẳng lì, cúp điện kinh dị, nốt ruồi vô duyên khi quên Clamp, shadow acne lởm chởm, cú lừa UV3 primitive muốn đập phím, mất nguyên buổi chiều chửi thầm vì quên `DepthNormals`) trong khi giữ nguyên 100% code HLSL/C#, 12 ảnh Unity, 8 texture preview và link ZIP.
  - `content/docs/hlsl/01-shader-la-gi.md`: đổi từ giọng tài liệu khô sang giọng Bill trò chuyện thẳng thắn (đóng tab đi pha nước khi mới gặp `SV_Target`, pixel "tự kỷ hoàn toàn", skin hồng cánh sen huyền thoại của Unity khi copy nhầm `CGPROGRAM`).

## Kiểm tra
- `voice-pilot-check`: `0` dấu `—`, `0` hộp HTML `.lesson-*`, có giọng cá nhân Bill ở cả 2 file (`VOICE_PILOT_CLEAN`).
- `next-build-voice-01`: `npm run build` xuất sạch 118/118 trang tĩnh vào `out/`.

## Lệch
- Không có lệch phạm vi; chỉ chạy mẫu đúng 2 file để Bill duyệt gu trước khi mở rộng toàn bộ 96 bài.

## Chưa xong
- Chờ Bill reload `http://localhost:3000/lab/shader-toon-urp/` và `http://localhost:3000/docs/hlsl/shader-la-gi/` chấm độ "cợt nhã" rồi chốt nhân rộng ra toàn bộ Lab & Docs.
