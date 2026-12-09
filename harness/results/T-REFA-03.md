# T-REFA-03 Result

## Đã làm
- Chỉnh `SiteNav.tsx` và `lib/nav.ts`: ẩn hoàn toàn trên đầu trang `/` (chỉ trượt hiện mượt khi cuộn qua Hero > 420px) để Hero giữ nguyên sân khấu sạch của `b06bfde`, đồng thời luôn hiện đồng nhất 5 link + trạng thái active trên các trang con (`/lab`, `/arcade`, `/docs`, `/about`).
- Tinh gọn nhịp trang chủ `app/page.tsx` về đúng portfolio cá nhân (gỡ `Services` 4 card bán hàng và `LabShowcase` trùng lặp, thay bằng khối Interactive Lab gọn dẫn sang `/arcade`, `/lab`, `/docs`).
- Thay link ảnh `Applaydu` bị ORB chặn trong `data/resume.json` bằng ảnh local `/image/life/gameloftscreen.webp`.
- Dọn sạch các chi tiết thừa ở `Testimonials.tsx`, `Certifications.tsx`, `Contact.tsx`, `Experience.tsx`, `BigProductions.tsx`, `Portfolio.tsx` và chỉnh `Lucy.tsx` chỉ xuất hiện sau khi cuộn qua Hero trong khung kính tối bo mềm hài hòa.

## Kiểm tra
- `resume-assets-check`: xác nhận không còn link `globalbrandsmagazine.com` và mọi ảnh local trong `productions` đều tồn tại.
- `npx tsc --noEmit && npm run lint`: pass 0 lỗi.

## Lệch
- Không có.

## Chưa xong
- Không có.
