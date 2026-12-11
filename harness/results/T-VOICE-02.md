# T-VOICE-02 — Recalibrate Pilot Voice to Bill's Exact Relaxed YouTube-Dev Tone

## Đã làm
- Chỉnh lại 2 bài mẫu (`content/posts/shader/shader-toon-urp.md` và `content/docs/hlsl/01-shader-la-gi.md`) bỏ hoàn toàn các câu pha trò "gồng" từ `T-VOICE-01`, chuyển sang đúng giọng nói chuyện tự nhiên, gần gũi của Bill (đúng theo đoạn mẫu *"Hello ae, lại là Bill đây... Oke rồi không chần chừ nữa, let's gooo!"*, cách dùng *"nhé"*, *"nha"*, *"nè"*, *"hơi phèn tí"*, số gọn `1`, `2`, `3`, và những chia sẻ nhẹ nhàng tự nhiên như lúc quay video hướng dẫn Unity).
- Giữ nguyên 100% toàn bộ khối code HLSL/C#, 12 ảnh Unity, 8 texture preview, link tải ZIP và link tham khảo.

## Kiểm tra
- `voice-v2-check`: xác nhận đúng mở bài Bill, `0` dấu `—`, `0` hộp HTML `.lesson-*` (`VOICE_CALIBRATED_V2`).
- `next-build-voice-02`: `npm run build` xuất sạch 118/118 trang tĩnh vào `out/`.

## Lệch
- Không có lệch phạm vi.

## Chưa xong
- Chờ Bill nhấn F5 đọc thử 2 bài mẫu ở `http://localhost:3000/lab/shader-toon-urp/` & `http://localhost:3000/docs/hlsl/shader-la-gi/` xác nhận trước khi áp dụng rộng cho toàn bộ Lab & Docs.
