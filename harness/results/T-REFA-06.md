# T-REFA-06 — Enable Live Raw Three.js 3D & Starfield Across All WebGL Browsers

## Đã làm
- **`hooks/useLive3D.ts`**: Gỡ bỏ điều kiện chặn `swiftshader|llvmpipe|mesa offscreen` và chặn `prefers-reduced-motion` vốn khiến trình duyệt tích hợp (webview/ANGLE SwiftShader) bị rơi về ảnh poster 2D thay vì dựng WebGL thật. Chỉ kiểm tra trình duyệt có hỗ trợ `webgl2` hoặc `webgl`.
- **`components/canvas/Hero3D.tsx`**: Tải `hero-model.glb` ngay khi mount (bỏ trễ idle), cân lại tỉ lệ `2.08 / maxDim` ở `z = 4.55` để toàn bộ nhân vật cáo từ tai tới chân hiện nổi bật không bị cắt mép, hỗ trợ xoay chuột mượt 360°, tôn trọng `prefers-reduced-motion` bằng cách dừng tự xoay thay vì ẩn 3D.
- **`components/canvas/LiveBackground.tsx`**: Tinh chỉnh hạt sao tròn mềm (`size: 0.011`, `opacity: 0.65`, `opacity-80`) nổi rõ và sâu trên nền `#050505`; tôn trọng `prefers-reduced-motion` bằng cách render tĩnh thay vì tắt hẳn.
- **`harness/results/visual-verification.md`**: Bổ sung kết quả kiểm chứng thực tế `canvasCount: 2`, `GET /models/hero-model.glb` HTTP `200`, và thử kéo xoay trực tiếp 220px xác nhận nhân vật 3D xoay mượt.

## Kiểm tra
- `live3d-unblocked-check`: xác nhận không còn bộ lọc `swiftshader` trong `hooks/useLive3D.ts` (`LIVE_3D_UNBLOCKED`).
- `next-build-06`: `npm run build` xuất sạch 205/205 trang tĩnh (`First Load JS /` giữ nguyên 340 kB).
- Kiểm duyệt thực tế trên trình duyệt (`1440×900`): `canvasCount: 2`, `Console errors: 0`, `Failed requests: 0`, ảnh chụp trước & sau khi kéo chuột xác nhận nhân vật 3D xoay thực tế + hạt sao tròn phủ nền sống động.

## Lệch
- Không có lệch phạm vi; tất cả thay đổi nằm gọn trong `owns` của `T-REFA-06`.

## Chưa xong
- Chờ Bill reload `http://localhost:3000/` kiểm tra lại bản 3D thật và duyệt cổng `T-REFA-GATE` trước khi merge/push lên `main`.
