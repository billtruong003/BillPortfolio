# T-REFA-02 Result

## Đã làm
- Viết lại `components/canvas/Hero3D.tsx` bằng raw `three` + `GLTFLoader` (bỏ `@react-three/fiber`, `@react-three/drei`, `<ContactShadows>`), giữ nguyên tỷ lệ cận cảnh lớn và shader hologram tối `#2A1805` + viền Fresnel cam cháy `#FFB84D` của bản cũ `b06bfde`, hỗ trợ kéo xoay, tạm dừng khi cuộn khuất và tải GLB sau idle.
- Viết lại `components/canvas/LiveBackground.tsx` bằng raw `three` sử dụng `CanvasTexture` + `createRadialGradient` tạo hạt tròn siêu mảnh mềm (không bao giờ thành ô vuông cam), tự pause khi tab ẩn.
- Cập nhật `hooks/useLive3D.ts` chạy trên mọi thiết bị có WebGL phần cứng (chỉ bỏ qua software renderer SwiftShader/llvmpipe của Lighthouse).
- Khôi phục đầy đủ Hero 3 tab HUD (`Terminal` / `Cpu` / `Network`), `SYSTEM::READY`, 2 CTA (`Download CV` + `Play My Games`), social row và `COORD/ALTITUDE` trong `components/sections/Hero.tsx` với crossfade mượt từ poster sang 3D.

## Kiểm tra
- `raw-three-check`: xác nhận không còn import R3F/Drei và có procedural circular sprite texture.
- `npx tsc --noEmit && npm run lint`: pass 0 lỗi.

## Lệch
- Không có.

## Chưa xong
- Không có.
