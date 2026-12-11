# T-REWR-02 — Rewrite & Unify Homepage Sections & /about Page

## Đã làm
- **`components/sections/ImpactNumbers.tsx`**: Chuyển sang dải số liệu sắc nét `#070709` chia cột gọn, đưa chỉ số kỹ thuật thực chiến lên trước (`50M+ Global Downloads`, `72–90 Quest 2/3 VR FPS`, `10 Playable Builds — Game Arcade`, `48 Dev Lab Lessons`).
- **`components/sections/TrustedBy.tsx`**: Nâng cấp tiêu đề (`00 // Track Record` · `Teams & studios I've shipped with`), đồng bộ nút logo và nhãn vai trò sắc cạnh theo hệ màu `#0c0c0e` + `#FFB84D`.
- **`components/sections/YouTubeChannels.tsx`**: Bỏ hoàn toàn banner gradient đỏ/hồng/tím (`from-red-900`, `text-violet-400`) và card `rounded-2xl`; đồng bộ sang card `#0c0c0e` viền `border-white/10 hover:border-primary/45` nhất quán với toàn trang.
- **`components/sections/Certifications.tsx`**: Cập nhật tiêu đề sang `Recognition / Milestones & Awards` và lưới 4 cột cân đối cho 4 cột mốc thực tế.
- **`app/page.tsx`**: Gọt lại copy khối Interactive Lab (`Play the builds. Read the shaders.`).
- **`app/about/page.tsx`**: Viết lại trang `/about` thành tiểu sử cá nhân mạch lạc (Gameloft → FPT IS/Omniverse → Curly Blue Technical Artist → GEM + studio độc lập `Bill The Dev` + Dev Lab/Docs), thay toàn bộ nút `rounded-full` bằng nút vuông sắc nét kèm CTA tải CV.

## Kiểm tra
- `sections-rewrite-check`: xác nhận không còn style cầu vồng trên `YouTubeChannels`, không còn nhãn cũ `Game Lab` trên `ImpactNumbers`, không còn nút `rounded-full` trên `/about` (`SECTIONS_REWRITTEN`).
- `tsc-lint-rewr-02`: `npx tsc --noEmit && npm run lint` pass sạch.

## Lệch
- Không có lệch phạm vi; toàn bộ thay đổi nằm đúng 6 file `owns` của `T-REWR-02`.

## Chưa xong
- Rewrite mô tả 10 game WebGL (`/arcade`), đẩy `HLSL cho Unity` lên #2 ở `/docs`, gọt lại copy `/lab` ở `T-REWR-03`.
