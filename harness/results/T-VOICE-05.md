# T-VOICE-05 — Apply Clean Bill Conversational Voice to 15 HLSL + 33 C# Docs

## Đã làm
- **15 trang `content/docs/hlsl/01..15.md`:** sửa sạch `ae` → `anh em`, `Oke` → `Ok` và số viết chữ tự nhiên trên `01-shader-la-gi.md`; áp giọng sổ tay gần gũi của Bill với mở/kết đa dạng trên cả 15 trang, giữ trọn bảng tra cứu URP 17, ghi chú SRP Batcher/FP16/TBDR/NaN và link chéo vào `/lab/shader-*`.
- **33 trang `content/docs/csharp/01..33.md`:** áp giọng Bill tự nhiên, thân thiện trên cả 33 trang (`01–17` và `18–33`), có lời chào mở đầu ở `01`, điểm nhấn ở các cột mốc và `## Tạm kết chặng C#` ở `33-null.md` dẫn sang `/docs/hlsl` và `/lab`.
- Không dùng bất kỳ từ viết tắt kiểu chat nào (`ae`, `ko`, `dc`, `oke`, `mn`, `ntn`), không thêm lại khuôn đúc AI `Bài tập`/`Lỗi hay gặp` rập khuôn.

## Kiểm tra
- `voice-docs-check`: kiểm tra đủ 48/48 file đạt `0` từ viết tắt kiểu chat, `0` dấu `—`, `0` `imagePrompt` (`VOICE_DOCS_48_OK`).
- `compile-docs-voice-05`: `node scripts/compile-docs.mjs` chạy sạch không lỗi.

## Lệch
- Không có lệch phạm vi; toàn bộ 48 file nằm trong `content/docs/hlsl/**` và `content/docs/csharp/**`.

## Chưa xong
- Chạy `npm run build` toàn phần xuất 118 trang tĩnh lên `http://localhost:3000/` ở `T-VOICE-06`.
