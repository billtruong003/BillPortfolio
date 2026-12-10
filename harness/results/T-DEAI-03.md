# T-DEAI-03 — Tighten & De-Claude Platformer Series (17 VI Posts)

## Đã làm
- Biên tập lại toàn bộ **17 bài `content/posts/unity-platformer/unity-platformer-00..16.md`** theo giọng kỹ sư thực chiến:
  - Nhóm `#00–#08`: rút gọn từ **21,743 → 14,598 chữ (-32.9%)**, giữ nguyên **82/82 ảnh Unity** và **26/26 khối code**.
  - Nhóm `#09–#16`: rút gọn từ **20,052 → 12,293 chữ (-38.7%)**, giữ nguyên **47/47 ảnh Unity** và **47/47 khối code**.
  - Tổng toàn series: giảm **41,795 → 26,891 chữ (-35.7%)**, loại bỏ hoàn toàn các đoạn giảng giải lê thê, rào đón kiểu Claude, đối lập lặp *"không phải A, mà là B"* và danh sách `- **Term**: ...` dài dòng; chuyển bảng thông số Inspector / probe / boss / checklist sang bảng Markdown sắc gọn.
  - Bảo toàn 100% **129/129 ảnh Unity**, **73/73 khối code**, công thức toán nhảy, và link tải `.zip`.

## Kiểm tra
- `platformer-deai-check`: đủ 17 file, `imgs=129 >= 125`, `0` em-dash `—`, tổng prose dưới ngưỡng 34,000 chữ (`PLATFORMER_TIGHTENED_OK`).
- `compile-posts-03`: `node scripts/compile-posts.mjs` chạy sạch không lỗi.

## Lệch
- Không có lệch phạm vi; toàn bộ 17 file nằm trong `content/posts/unity-platformer/**`.

## Chưa xong
- Khử AI toàn diện & viết lại 15 trang `HLSL cho Unity` Docs ở `T-DEAI-04`.
