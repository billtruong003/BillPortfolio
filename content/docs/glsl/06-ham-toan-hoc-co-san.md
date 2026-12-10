---
title: "Các hàm toán học có sẵn trong GLSL"
description: "Tổng hợp bộ công cụ toán học cốt lõi trong GLSL: mix, clamp, step, smoothstep, fract, mod, dot, cross kèm bảng quy đổi trực tiếp giữa GLSL và HLSL."
section: "Toán học"
order: 6
tags: ["glsl", "math", "mix", "smoothstep", "fract", "dot", "hlsl"]
---

Khi mới tập viết shader, nhiều anh em có thói quen mang tư duy `if / else` từ JavaScript hay C# sang để cắt màu, lọc ngưỡng hoặc vẽ hình. Viết kiểu đó không sai cú pháp, nhưng trên GPU nó vừa dài dòng vừa dễ làm giảm hiệu năng khi các pixel trong cùng một nhóm (warp/wavefront) rẽ sang hai nhánh khác nhau.

Thay vào đó, GLSL trang bị sẵn một bộ hàm toán học chạy cực nhanh trên phần cứng GPU, giúp anh em thay thế hầu hết `if / else` bằng các phép toán mượt mà và gọn gàng hơn nhiều.

## Nhóm hàm pha trộn và giới hạn: `mix`, `clamp`, `step`, `smoothstep`

### 1. `mix(a, b, t)`: Pha trộn tuyến tính

`mix` trả về `a * (1.0 - t) + b * t`. Khi `t = 0.0` ra `a`, khi `t = 1.0` ra `b`, và khi `t = 0.5` ra điểm chính giữa. Hàm này hoạt động với cả `float`, `vec2`, `vec3` lẫn `vec4`, dùng gần như ở mọi shader từ pha màu, hòa trộn texture cho tới tạo sương mù.

### 2. `clamp(x, minVal, maxVal)`: Khóa giá trị trong khoảng an toàn

Trong tính toán ánh sáng hay màu sắc, kết quả phép tính rất dễ vượt quá `1.0` hoặc tụt xuống số âm. `clamp(x, 0.0, 1.0)` giúp khóa chặt giá trị về `[0.0, 1.0]`.

> **Khác biệt với HLSL:** Bên HLSL có hàm `saturate(x)` để kẹp về `[0, 1]` cực gọn (và tốn 0 chu kỳ GPU trên nhiều kiến trúc). Trong GLSL **không có hàm `saturate` dựng sẵn**, anh em dùng `clamp(x, 0.0, 1.0)` hoặc tự viết macro `#define saturate(x) clamp(x, 0.0, 1.0)` nếu quen tay từ Unity.

### 3. `step(edge, x)` và `smoothstep(edge0, edge1, x)`

- `step(edge, x)` trả về `0.0` nếu `x < edge`, ngược lại trả về `1.0`. Đây là bản thay thế không phân nhánh kinh điển cho `if (x >= edge) ...`. Nhớ kỹ thứ tự tham số: **ngưỡng `edge` đứng trước, giá trị `x` đứng sau**.
- `smoothstep(edge0, edge1, x)` nâng cấp hơn: chuyển mượt theo đường cong Hermite từ `0.0` lên `1.0` khi `x` đi từ `edge0` tới `edge1`. Mép vẽ mượt, chống răng cưa cực tốt.

```glsl
// Đường cắt sắc tuyệt đối tại x = 0.5
float hardEdge = step(0.5, vUv.x);

// Đường chuyển mượt trong khoảng [0.4, 0.6]
float softEdge = smoothstep(0.4, 0.6, vUv.x);
```

Anh em thử kéo hai thanh trượt `_Edge` và `_Feather` ở demo bên dưới (đang bật sẵn chế độ `smoothstep`), rồi chuyển qua lại giữa tab `step` và `fract` để cảm nhận trực quan sự khác nhau:

<div class="glsl-embed" data-demo="hlsl-06-builtins" data-step="1"></div>

## Nhóm hàm lặp tuần hoàn: `fract` và `mod`

Muốn nhân bản một bông hoa, một viên gạch hay một vòng tròn thành cả lưới vô hạn mà không cần vòng lặp `for`, anh em chỉ cần hai hàm này:

- `fract(x)`: lấy phần thập phân `x - floor(x)`, luôn nằm trong `[0.0, 1.0)`. Chỉ cần nhân UV với `6.0` rồi bọc `fract(uv * 6.0)` là màn hình lập tức chia thành lưới 6x6 ô độc lập.
- `mod(x, y)`: chia lấy dư cho số thực (`x - y * floor(x / y)`). Rất tiện khi làm hiệu ứng lặp theo chu kỳ tùy ý, ví dụ `mod(uTime, 4.0)` để hiệu ứng chạy lặp lại mỗi 4 giây.

```glsl
// Chia không gian thành lưới 8x8 ô lặp lại
vec2 gridUv = fract(vUv * 8.0);

// Xác định chỉ số nguyên của từng ô để tạo màu ngẫu nhiên khác nhau
vec2 cellId = floor(vUv * 8.0);
```

## Nhóm hàm hình học Vector: `dot`, `cross`, `length`, `normalize`

Sang tới phần 3D và ánh sáng, đây là bốn hàm anh em sẽ gõ mỗi ngày:

- `length(v)`: độ dài vector (khoảng cách tới gốc tọa độ).
- `distance(a, b)`: khoảng cách giữa hai điểm, tương đương `length(a - b)`.
- `normalize(v)`: đưa vector về độ dài chuẩn bằng `1.0` (giữ nguyên hướng).
- `dot(a, b)`: tích vô hướng. Khi cả `a` và `b` đã chuẩn hóa, `dot(a, b)` chính là `cos` của góc giữa hai vector: `1.0` khi cùng hướng, `0.0` khi vuông góc, `-1.0` khi ngược chiều. Đây là trái tim của chiếu sáng Lambert, Fresnel và phản xạ.
- `cross(a, b)`: tích có hướng của hai `vec3`, tạo ra một vector mới vuông góc với cả `a` và `b` (hay dùng để dựng hệ trục TBN cho normal map hoặc tính pháp tuyến mặt phẳng).

## Bảng quy đổi nhanh GLSL và HLSL

Nếu anh em hay đọc tài liệu qua lại giữa ShaderToy/WebGL và [Các hàm có sẵn trong HLSL](/docs/hlsl/ham-co-san) của Unity, lưu ngay bảng này để khỏi nhầm tên:

| Mục đích | GLSL (WebGL / OpenGL) | HLSL (Unity / DirectX) |
| --- | --- | --- |
| Nội suy tuyến tính | `mix(a, b, t)` | `lerp(a, b, t)` |
| Lấy phần thập phân | `fract(x)` | `frac(x)` |
| Kẹp trong `[0, 1]` | `clamp(x, 0.0, 1.0)` | `saturate(x)` |
| Chia lấy dư số thực | `mod(x, y)` | `fmod(x, y)` (lưu ý khác dấu khi `x < 0`) |
| Nghịch đảo căn bậc 2 | `inversesqrt(x)` | `rsqrt(x)` |
| Đạo hàm màn hình | `dFdx(x)`, `dFdy(x)` | `ddx(x)`, `ddy(x)` |
| Góc cực 2 tham số | `atan(y, x)` | `atan2(y, x)` |

Chú ý nhỏ ở dòng `mod` và `fmod`: với số âm, `mod(-0.2, 1.0)` trong GLSL trả về `0.8` (luôn dương theo dấu của `y`), còn `fmod(-0.2, 1.0)` trong HLSL trả về `-0.2`. Khi port shader lặp tọa độ âm từ GLSL sang HLSL, anh em nhớ lưu tâm điểm này để họa tiết không bị lật ngược ở trục âm.

Nắm xong bộ hàm toán học cơ bản rồi, sang bài sau tụi mình áp dụng `mix` và `cos` để pha màu chuyên nghiệp với [Màu sắc, Gamma và Gradient trong GLSL](/docs/glsl/mau-sac-va-gradient)!
