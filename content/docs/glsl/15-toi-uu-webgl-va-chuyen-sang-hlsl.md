---
title: "Tối ưu WebGL cho Production và chuyển đổi sang HLSL"
description: "Kinh nghiệm đưa shader GLSL lên production mượt 60 FPS trên cả mobile: mediump vs highp, tránh phân nhánh và giới hạn WebGL context, checklist Three.js ShaderMaterial cùng bảng quy đổi đầy đủ GLSL sang HLSL."
section: "Production"
order: 15
tags: ["glsl", "webgl", "optimization", "threejs", "hlsl", "cheatsheet"]
---

Chạy đẹp trên máy tính cá nhân có card rời là chuyện dễ, nhưng mở link web đó lên điện thoại tầm trung rồi thấy máy nóng ran, khung hình tụt xuống 20 FPS hoặc đen thui màn hình lại là câu chuyện rất hay gặp khi mới đưa WebGL lên production.

Bài cuối cùng của series này mình tổng hợp lại toàn bộ kinh nghiệm tối ưu thực chiến cho WebGL và Three.js, kèm theo một **bảng quy đổi trọn bộ GLSL sang HLSL** để anh em nào muốn bước tiếp sang làm game Unity URP có thể mang hết kiến thức vừa học sang dùng ngay lập tức.

## 1. Mobile WebGL: Chọn đúng `mediump` và `highp`

Trên desktop GPU (NVIDIA, AMD), `mediump` thường vẫn chạy ở 32-bit nên anh em không thấy lỗi gì. Nhưng trên điện thoại (Adreno, Mali, Apple GPU), `mediump` thật sự là **16-bit half-float**:

- Giá trị lớn nhất của `mediump` chỉ tầm `65504`, và độ phân giải thập phân giảm rất nhanh khi số lớn lên.
- **Dùng `highp` cho:** tọa độ vị trí 3D, `uTime`, UV khi tiling lớn, và biến tính toán trong các hàm Hash/Noise/Raymarching.
- **Dùng `mediump` cho:** màu sắc RGBA, normal đã chuẩn hóa, kết quả `dot(N, L)` và các hệ số pha trộn trong `[0, 1]`.

Mẹo kiểm tra thiết bị có hỗ trợ `highp` trong Fragment Shader (dùng ở WebGL 1 cũ):

```glsl
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
```

## 2. Tránh phân nhánh nặng và tính thừa trong Fragment Shader

Fragment Shader chạy gấp hàng trăm lần Vertex Shader, nên tối ưu chỗ này mang lại hiệu quả lớn nhất:

1. **Đẩy phép tính nhẹ về Vertex Shader hoặc CPU**: ma trận, hướng đèn đã `normalize`, hằng số `1.0 / uResolution`, hay giá trị `sin(uTime)` giống nhau trên mọi pixel đừng tính lại 2 triệu lần trong Fragment Shader! Tính một lần trên JavaScript rồi truyền xuống qua `uniform`.
2. **Thay `if / else` bằng `step`, `smoothstep`, `mix`**: đặc biệt khi điều kiện thay đổi theo từng pixel, viết không phân nhánh giúp các luồng GPU chạy đồng bộ và nhanh hơn.
3. **Cẩn thận với `discard` và độ trong suốt (Overdraw)**: nhiều lớp kính trong suốt hoặc hạt particle chồng đè lên nhau sẽ bắt GPU Mobile (kiến trúc Tile-Based Deferred Rendering) phải vẽ đi vẽ lại cùng một pixel nhiều lần.
4. **Giới hạn `devicePixelRatio`**: trên điện thoại đời mới, `window.devicePixelRatio` có thể lên tới `3` hoặc `4`, tức là tăng số pixel cần tô gấp **9 đến 16 lần**! Luôn khóa trần ở mức tối đa `2` (hoặc `1.5` cho shader nặng):

```js
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
```

## 3. Cái bẫy giới hạn WebGL Context trên trình duyệt

Một lỗi kinh điển khi làm trang blog hoặc portfolio nhúng nhiều demo WebGL: trình duyệt (Chrome, Safari, Firefox) chỉ cho phép tồn tại đồng thời khoảng **8 đến 16 WebGL Context** trên cùng một tab. Nếu anh em tạo 20 thẻ `<canvas>` WebGL mở cùng lúc, những thẻ đầu tiên sẽ bị trình duyệt thu hồi đột ngột và báo lỗi `WARNING: Too many active WebGL contexts. Oldest context will be lost.`

Cách xử lý chuẩn production:
- **Dùng `IntersectionObserver`**: chỉ khởi tạo và chạy `requestAnimationFrame` cho những canvas đang nằm trong vùng nhìn thấy (viewport), tạm dừng hoặc giải phóng khi người dùng cuộn qua.
- **Hoặc dùng chung 1 WebGL canvas duy nhất** kết hợp `gl.scissor` / `renderer.setScissor` để vẽ nhiều vùng nhỏ (kỹ thuật mà Three.js và các trang portfolio lớn rất hay áp dụng).
- Luôn lắng nghe sự kiện `webglcontextlost` để xử lý lịch sự thay vì để trang treo cứng.

## 4. Checklist nhanh trước khi ship Three.js `ShaderMaterial`

Trước khi đẩy code Three.js có custom shader lên production, anh em rà nhanh 5 gạch đầu dòng này:

- [ ] Đã gọi `geometry.dispose()`, `material.dispose()` và `texture.dispose()` khi unmount component (React/Next.js) để tránh rò rỉ VRAM GPU chưa?
- [ ] Đã cập nhật lại `uResolution` khi cửa sổ `resize` (có nhân kèm `pixelRatio` nếu dùng `gl_FragCoord`) chưa?
- [ ] Các texture lặp lại đã bật `texture.wrapS = texture.wrapT = THREE.RepeatWrapping` chưa?
- [ ] Nếu shader dùng với tone mapping / màu sRGB chuẩn của Three.js, đã chèn `#include <tonemapping_fragment>` và `#include <colorspace_fragment>` cuối Fragment Shader chưa?
- [ ] Đã tắt `depthWrite: false` cho các hiệu ứng phát sáng cộng dồn (`AdditiveBlending`) hoặc hạt trong suốt chưa?

## 5. Bảng quy đổi toàn diện GLSL (WebGL) sang HLSL (Unity URP)

Toàn bộ tư duy toán học anh em vừa luyện qua 15 bài này đều dùng thẳng được trong Unity, Unreal hay Godot. Dưới đây là bản đồ quy đổi đầy đủ nhất khi anh em chuyển sang viết **HLSL**:

| Khái niệm | GLSL (WebGL 1 / WebGL 2) | HLSL (Unity 6 URP 17) |
| --- | --- | --- |
| Vector 2, 3, 4 | `vec2`, `vec3`, `vec4` | `float2`, `float3`, `float4` (hoặc `half2..4`) |
| Vector nguyên / bool | `ivec2..4`, `bvec2..4` | `int2..4`, `bool2..4` |
| Ma trận 3x3, 4x4 | `mat3`, `mat4` | `float3x3`, `float4x4` |
| Khởi tạo 1 giá trị cho vector | `vec3(1.0)` | `float3(1, 1, 1)` hoặc `(float3)1` |
| Nhân ma trận với vector | `uMVP * vec4(pos, 1.0)` | `mul(UNITY_MATRIX_MVP, float4(pos, 1))` |
| Đầu vào Vertex Shader | `attribute` / `in` | `struct Attributes` + semantic (`: POSITION`, `: TEXCOORD0`) |
| Truyền Vertex -> Fragment | `varying` / `out` -> `in` | `struct Varyings` + semantic (`: SV_POSITION`, `: TEXCOORD0`) |
| Tham số từ CPU | `uniform float uSpeed;` | `Properties` + `CBUFFER_START(UnityPerMaterial)` |
| Xuất màu Fragment | `gl_FragColor = col;` / `out vec4 fragColor;` | `return col;` với `: SV_Target` |
| Đọc Texture 2D | `texture2D(uTex, uv)` / `texture(uTex, uv)` | `SAMPLE_TEXTURE2D(_MainTex, sampler_MainTex, uv)` |
| Nội suy tuyến tính | `mix(a, b, t)` | `lerp(a, b, t)` |
| Lấy phần thập phân | `fract(x)` | `frac(x)` |
| Kẹp giá trị `[0, 1]` | `clamp(x, 0.0, 1.0)` | `saturate(x)` |
| Chia dư số thực | `mod(x, y)` | `fmod(x, y)` (lưu ý dấu số âm) |
| Góc cực 2 tham số | `atan(y, x)` | `atan2(y, x)` |
| Đạo hàm màn hình | `dFdx`, `dFdy`, `fwidth` | `ddx`, `ddy`, `fwidth` |
| Hủy pixel (Alpha Clip) | `discard;` | `clip(value);` (hủy khi `value < 0`) |
| Ép kiểu số thực | Bắt buộc viết `1.0` | Cho phép viết `1` hoặc `1.0` |

## Chặng đường tiếp theo

Chúc mừng anh em đã đi trọn vẹn 15 bài của track **GLSL & WebGL Shader**! Từ đây anh em có hai hướng cực kỳ thú vị để nâng cấp tay nghề:

1. **Đào sâu nghệ thuật web & Creative Coding**: tự dựng một trang portfolio 3D bằng Three.js, thử thách bản thân viết lại 1 hiệu ứng mỗi tuần trên ShaderToy, hoặc tìm hiểu thêm **3D SDF Raymarching** và **WebGPU (WGSL)**.
2. **Mang toàn bộ kiến thức này sang làm Game Engine**: nhảy ngay sang bộ tài liệu [Nhập môn Shader HLSL cho Unity 6 URP](/docs/hlsl/shader-la-gi) của mình. Anh em sẽ bất ngờ vì mình đọc hiểu gần như ngay lập tức từ Lambert, Fresnel, Noise, SDF cho tới Render Graph Fullscreen Pass luôn!

Cảm ơn anh em đã đồng hành cùng Bill suốt series này. Chúc anh em code shader luôn xanh mượt 60 FPS và không bao giờ phải gặp màn hình đen nữa nhé!
