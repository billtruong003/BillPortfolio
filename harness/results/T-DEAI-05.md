# T-DEAI-05 — De-AI & Rewrite C# Docs (33 Pages)

## Đã làm
- Viết lại toàn bộ **33 trang `content/docs/csharp/01..33.md`** theo giọng sổ tay kỹ thuật C# cho lập trình viên game Unity:
  - Xóa sạch 33 bộ frontmatter rác (`image:`, `imageIdea:`, `imagePrompt:` vẽ anime).
  - Phá hoàn toàn khuôn đúc AI 33/33 giống nhau: rút `> **Lỗi hay gặp:**` xuống còn **9/33** trang và `## Bài tập` xuống còn **9/33** trang nơi thực sự hữu ích; đa dạng hóa cấu trúc từng trang bằng bảng tra cứu, bảng so sánh quyết định và snippet .NET 8 / C# 12 gọn gàng.
  - Bỏ hết ví von sách giáo khoa (*"C# là tiếng nói, .NET là căn nhà"*, *"cái hộp có tên"*, *"tay quen thì đầu mới nhớ"*) và bổ sung thói quen Unity C# thực chiến: `Mathf` vs `Math`, `Random.Range` int/float, `TMP_Text.SetText` & `StringBuilder` tránh GC trong `Update()`, `OverlapSphereNonAlloc`, `for` ngược khi xóa `List`, `TryGetValue`, `[SerializeField] private`, `Awake/Start` vs constructor, enum `[Flags]` và serialize Prefab, và bẫy fake-null của `UnityEngine.Object` khi dùng `?.`/`??`.

## Kiểm tra
- `csharp-docs-check`: đủ 33 file, `0` `imagePrompt`/`imageIdea`, `0` em-dash `—`, `baitap=9 <= 14`, `loi=9 <= 14` (`CSHARP_DOCS_DEAI_OK`).
- `compile-docs-05`: `node scripts/compile-docs.mjs` chạy sạch không lỗi.

## Lệch
- Không có lệch phạm vi; toàn bộ 33 file nằm trong `content/docs/csharp/**`.

## Chưa xong
- Chạy `npm run build` toàn phần và kiểm duyệt trình duyệt thực (Desktop `1440×900` & Mobile `390×844`) ở `T-DEAI-06`.
