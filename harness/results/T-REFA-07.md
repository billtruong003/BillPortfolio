# T-REFA-07 — Restore Exact Moving Starfield, Fix Hero Tab Alignment & Rewrite Non-AI Hero Tabs

## Đã làm
- **`components/canvas/LiveBackground.tsx`**: Khôi phục chính xác chuyển động nền sao kiểu `b06bfde` (`group.rotation.z = Math.PI / 4`, `points.rotation.x -= dt / 15`, `points.rotation.y -= dt / 20`, `fov = 75`, `z = 1`, `4000` hạt tròn vàng trên desktop / `1500` trên mobile, cộng parallax nhẹ theo chuột) và gỡ hoàn toàn nhánh đóng băng khi Windows bật `prefers-reduced-motion`.
- **`components/canvas/Hero3D.tsx`**: Gỡ nhánh đóng băng tự xoay/scanline theo `prefers-reduced-motion` để nhân vật cáo 3D luôn xoay và bồng bềnh mượt (chỉ tạm dừng khi cuộn khỏi viewport hoặc ẩn tab).
- **`components/sections/Hero.tsx`**:
  - Xóa hẳn thanh icon dọc cầu vồng và lỗi lệch vạch chọn do Framer Motion `layoutId="active-indicator"` đè `-translate-y-1/2`.
  - Thay bằng dải tab ngang sắc nét đồng nhất tông vàng-đen (`01 Profile` · `02 What I Build` · `03 Highlights`) căn thẳng hàng tuyệt đối trên cả desktop lẫn mobile.
  - Viết lại hoàn toàn nội dung tab 2 & tab 3 (bỏ `SYSTEM_CAPABILITIES v.2.6.0` và `RUNTIME_LOGS LATEST`) bằng số liệu và sản phẩm thực chiến của Bill (`Applaydu 50M+`, `Shmackle VR 72→90 FPS Quest 2/3`, tool xử lý `30,000+ 3D scans`, `Animal Push Royale Top 6 GameVerse 2024`, `akaVerse Digital Twin` được Jensen Huang trải nghiệm).
- **`harness/results/visual-verification.md`**: Ghi nhận kết quả chụp kiểm chứng cả 3 tab Hero và chuyển động thực tế của nền sao + 3D.

## Kiểm tra
- `hero-starfield-check`: xác nhận không còn `SYSTEM_CAPABILITIES`, `RUNTIME_LOGS`, `active-indicator`, và `LiveBackground.tsx` không còn bị đóng băng bởi `prefers-reduced-motion` (`HERO_AND_STARFIELD_CLEAN`).
- `next-build-07`: `npm run build` xuất sạch 205/205 trang tĩnh (`First Load JS /` giữ 340 kB).
- Kiểm duyệt ảnh thực tế trên trình duyệt (`1440×900`): cả 3 tab `01 Profile`, `02 What I Build`, `03 Highlights` căn thẳng tuyệt đối, nền sao và nhân vật 3D đều chuyển động thực tế qua các mốc chụp (`Console errors: 0`, `Failed requests: 0`, `Horizontal overflow: 0`).

## Lệch
- Không có lệch phạm vi; toàn bộ thay đổi nằm đúng `owns` của `T-REFA-07`.

## Chưa xong
- Chờ Bill reload http://localhost:3000/ kiểm tra lại và chốt duyệt cổng `T-REFA-GATE` trước khi merge/push lên `main`.
