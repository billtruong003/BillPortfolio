# Kết quả: T-SEOG-01

## Đã làm
- Xây dựng engine WebGL/GLSL dùng chung 1 context duy nhất (`lib/glsl-runner.ts`) hỗ trợ 4 mesh procedural (`quad`, `sphere`, `torus`, `plane`), pass thứ hai `Cull Front` (Inverted Hull Outline), tự pause theo `IntersectionObserver`, kéo xoay 3D bằng chuột/chạm và blit sang 2D canvas.
- Viết thư viện 29 preset GLSL nhiều bước có thanh kéo uniform & code GLSL đối chiếu trong `lib/glsl-demos/` (`types.ts`, `basics.ts`, `lighting.ts`, `procedural.ts`, `lab.ts`, `index.ts`).
- Tạo hydrator `components/shader/hydrateGlslDemos.ts` và nối vào cả `components/docs/DocEnhancer.tsx` (`/docs/`) lẫn `components/lab/PostBody.tsx` (`/lab/`), bổ sung style `.glsl-embed` trong `app/globals.css`.

## Kiểm tra
- `python` script xác nhận đủ file engine/demos và hydrator đã nối vào `DocEnhancer.tsx` + `PostBody.tsx`.
- `npx tsc --noEmit && npm run lint` pass sạch không cảnh báo.

## Lệch
- Không có độ lệch so với thiết kế.

## Chưa xong
- Gắn thẻ `<div class="glsl-embed" data-demo="..."></div>` vào bài HLSL Docs + 6 bài Shader Lab ở task kế tiếp (`T-SEOG-02`).
