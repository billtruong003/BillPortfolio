# T-DEAI-06 — Full Static Build, AI-Hygiene Verification & Browser QA (Phase DEAI)

## Đã làm
- Chạy `npm run build` toàn phần sau 5 task khử AI (`T-DEAI-01..05`), xuất sạch **118/118 trang tĩnh** vào `out/` (0 cảnh báo hotlink, First Load JS `/` **338 kB**, `/lab/[slug]` **112 kB**, `/docs` **106 kB**).
- Chạy lại script đo chỉ số AI-hygiene trên toàn bộ 48 bài Lab + 48 trang Docs: `0` hộp HTML `.lesson-*`, `0` em-dash `—`, `0` emoji, `0` duplicate `# H1`, `0` `imagePrompt` anime, `0` AI cliché trên 48 trang Docs.
- Kiểm duyệt trực quan trên trình duyệt thực (`http://localhost:3000/`) 8 góc nhìn Desktop (`1440×900`) & Mobile (`390×844`) qua `/lab/`, `/lab/shader-dissolve-transition-urp/`, `/lab/unity-shmup-04-object-pool/`, `/docs/`, `/docs/hlsl/shader-la-gi/`, `/docs/csharp/null/` — xác nhận từng ảnh chụp sạch đẹp, 0 lỗi console, 0 ảnh hỏng, 0 tràn ngang.
- Ghi đầy đủ bảng đối chiếu trước/sau vào `harness/results/deai-verification.md`.

## Kiểm tra
- `next-build-deai`: `npm run build` thoát 0 (`Generating static pages (118/118)`).
- `C-DOC`: `harness/results/deai-verification.md` đủ thông số `1440`, `390`, `Console errors: 0`, `Horizontal overflow: 0`.

## Lệch
- Không có lệch phạm vi; toàn bộ thay đổi đúng spec của `T-DEAI-06`.

## Chưa xong
- Giữ server preview tại http://localhost:3000/ để Bill duyệt toàn bộ 3 cổng (`T-REFA-GATE`, `T-REWR-GATE`, `T-DEAI-GATE`) trước khi merge & push lên `main`.
