# T-DEAI-04 — De-AI & Rewrite HLSL cho Unity Docs (15 Pages)

## Đã làm
- Viết lại toàn bộ **15 trang `content/docs/hlsl/01..15.md`** theo giọng Technical Artist thực chiến cho Unity 6 / URP 17:
  - Xóa sạch toàn bộ frontmatter rác (`image:`, `imageIdea:`, `imagePrompt:` vẽ anime) trên cả 15 file.
  - Phá hoàn toàn khuôn đúc AI 15/15 giống nhau: rút `> **Lỗi hay gặp:**` xuống chỉ còn **4/15** trang và `## Bài tập` xuống **4/15** trang nơi thực sự hữu ích; đa dạng hóa cấu trúc từng bài theo đúng tính chất kỹ thuật (bảng tra cứu, shader URP đầy đủ, ghi chú tối ưu GPU).
  - Bỏ hết ví von sách giáo khoa (*"đội thợ sơn"*, *"tờ hướng dẫn"*); bổ sung kiến thức thực chiến: SRP Batcher (`CBUFFER_START(UnityPerMaterial)` & `HLSLINCLUDE`), độ chính xác FP16 vs FP32 trên mobile/Quest (`_Time.y`, `positionWS`), gộp UV vào `float4` tiết kiệm `TEXCOORD`, `SafeNormalize`, `fwidth` anti-aliasing, mobile TBDR Early-Z cho `clip()`, debug `NaN`/`Inf` và Frame Debugger.
  - Gắn link chéo trực tiếp sang các bài shader URP chuyên sâu trên `/lab/` (`/lab/shader-toon-urp`, `/lab/shader-stylized-water-urp`, `/lab/shader-dissolve-urp`, `/lab/shader-dissolve-vertex-urp`, `/lab/shader-dissolve-transition-urp`).

## Kiểm tra
- `hlsl-docs-check`: đủ 15 file, `0` `imagePrompt`/`imageIdea`, `0` em-dash `—`, `baitap=4 <= 8`, `loi=4 <= 8`, có link chéo `/lab/shader-` (`HLSL_DOCS_DEAI_OK`).
- `compile-docs-04`: `node scripts/compile-docs.mjs` chạy sạch không lỗi.

## Lệch
- Không có lệch phạm vi; toàn bộ 15 file nằm trong `content/docs/hlsl/**`.

## Chưa xong
- Viết lại và phá khuôn AI trên toàn bộ 33 trang `C# cho Unity` Docs ở `T-DEAI-05`.
