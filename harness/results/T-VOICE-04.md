# T-VOICE-04 — Apply Clean Bill Conversational Voice to 17 Platformer Posts

## Đã làm
- Áp giọng Bill thân thiện, gần gũi với mở/kết bài đa dạng cho toàn bộ **17 bài `content/posts/unity-platformer/unity-platformer-00..16.md`** (`#00–#08` và `#09–#16`), kể cả phần kết series tự nhiên ở `#16`.
- Không dùng bất kỳ từ viết tắt kiểu chat nào (`ae`, `ko`, `dc`, `oke`, `mn`, `ntn`), giữ trọn **129/129 ảnh Unity**, **73/73 khối code (byte-identical)**, toàn bộ công thức toán nhảy và link tải `.zip`, độ dài giữ gọn (+5% so với bản cô đọng).

## Kiểm tra
- `voice-platformer-check`: đủ 17 file, `imgs=129 >= 125`, `0` từ viết tắt kiểu chat, `0` dấu `—` (`VOICE_PLATFORMER_OK`).
- `compile-posts-voice-04`: `node scripts/compile-posts.mjs` chạy sạch không lỗi.

## Lệch
- Không có lệch phạm vi; toàn bộ 17 file nằm trong `content/posts/unity-platformer/**`.

## Chưa xong
- Tiếp tục áp cùng giọng Bill sạch viết tắt sang 15 trang `HLSL` + 33 trang `C#` Docs ở `T-VOICE-05`.
