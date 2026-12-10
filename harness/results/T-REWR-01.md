# T-REWR-01 — Unify Brand Data, Curate Portfolio/Milestones & Align Contact/Lucy Copy

## Đã làm
- **Đồng nhất email toàn site (`billtruong003@gmail.com`):** sửa lỗi lệch `truongbill003@gmail.com` trong `components/overlay/Lucy.tsx` để khớp 100% với `data/site.json`, `data/resume.json` và `Contact.tsx`.
- **`data/site.json` & `data/resume.json`:**
  - Viết gọn mô tả thương hiệu cá nhân theo hướng *Unity Engineer & Technical Artist* (tách bạch khỏi studio outsource `billthedevstudio.com`).
  - Rút dải `companies` còn 5 hãng game/công nghệ chính (`GEM Corporation`, `Curly Blue`, `FPT IS (akaVerse)`, `Gameloft`, `Golden Sea Studio`); giữ `Marathon Education` đúng vị trí trong `experience.teaching`.
  - Sắp lại thứ tự `productions` theo sức nặng thực tế (`SHMACKLE VR`, `APPLAYDU`, `AKAVERSE TWIN`, `ANIMAL PUSH ROYALE`, `KINDLY'S PROMISE`, `BILL BIOME SHADER`, `BILL SSOUTLINE`) và gọt lại toàn bộ mô tả ngắn gọn, trực diện.
  - Tinh lọc `portfolio` xuống **13 dự án chất lượng cao** (bổ sung `Timeless Soul` & `Zombie War`, cắt 6 mục cũ loãng định vị: `MemeCrawler AI`, `Sketchfab Gallery`, `Chatbot Gemini API`, `DevSprint`, `Video to Subtitle`, `Brush Hit Clone`), xóa mảng `feed` thừa.
  - Thay các chứng chỉ cơ bản (`IELTS 6.0`, `Udemy 2D`, `Figma Marketing`) trong `certifications` bằng 4 mốc thành tích có thật từ hồ sơ (`Vietnam GameVerse 2024 Top 6`, `NVIDIA AI Summit Tokyo`, `FPT Talent Scholarship`, `First Prize Game Coding Competition`).
- **`data/services.ts`, `Contact.tsx`, `Lucy.tsx`:**
  - Chuyển trọng tâm `CONTACT_TOPICS`, form liên hệ (đổi `Budget` thành `Team / Context`) và 3 chip gợi ý trong `Lucy.tsx` (bỏ `"What are his rates?"`) sang đúng giọng kỹ sư cá nhân, vẫn giữ link rõ sang `billthedevstudio.com` cho outsource.

## Kiểm tra
- `core-content-check`: kiểm tra 0 chuỗi `truongbill003`, email khớp ở cả 3 file, không còn `"What are his rates?"` (`CORE_CONTENT_UNIFIED`).
- `tsc-lint-rewr-01`: `npx tsc --noEmit && npm run lint` pass hoàn toàn.

## Lệch
- Không có lệch phạm vi; toàn bộ dữ liệu sự nghiệp giữ 100% sự thật từ `resume.json` gốc.

## Chưa xong
- Viết lại và đồng bộ UI/copy các section Homepage + trang `/about` ở `T-REWR-02`.
