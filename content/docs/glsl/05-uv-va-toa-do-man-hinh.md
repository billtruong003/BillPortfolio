---
title: "UV và tọa độ màn hình trong GLSL"
description: "Chuẩn hóa gl_FragCoord.xy với uResolution, sửa lỗi hình tròn bị méo bằng tỷ lệ khung hình aspect ratio và vẽ hình học mượt bằng hàm length() trong Fragment Shader."
section: "Cơ bản"
order: 5
tags: ["glsl", "uv", "gl_FragCoord", "aspect-ratio", "length"]
---

Muốn vẽ được bất kỳ thứ gì trên màn hình bằng Fragment Shader, từ một chấm tròn đơn giản tới hiệu ứng sóng nước hay khung cảnh 3D raymarching, bước đầu tiên luôn là trả lời đúng một câu hỏi: **"Pixel mình đang đứng nằm ở đâu?"**

Trong GLSL, anh em có hai nguồn tọa độ phổ biến nhất: `vUv` truyền từ Vertex Shader (rất quen với mesh 3D trong Three.js) và `gl_FragCoord` có sẵn của GPU (dùng cực nhiều trong ShaderToy và các pass toàn màn hình).

## Từ `gl_FragCoord` sang UV chuẩn hóa `[0.0 .. 1.0]`

Biến dựng sẵn `gl_FragCoord.xy` trả về vị trí thực tế của pixel hiện tại tính bằng **đơn vị pixel** trên canvas. Ví dụ canvas rộng `800 x 450`, thì `gl_FragCoord.xy` sẽ chạy từ `(0.5, 0.5)` ở góc dưới-trái tới `(799.5, 449.5)` ở góc trên-phải.

Nếu viết công thức theo số pixel cứng, đổi sang màn hình điện thoại hay resize cửa sổ là bố cục vỡ hết. Vì vậy dòng đầu tiên kinh điển của mọi Fragment Shader toàn màn hình là chia cho `uResolution`:

```glsl
precision mediump float;
uniform vec2 uResolution;

void main() {
    vec2 uv = gl_FragCoord.xy / uResolution;
    gl_FragColor = vec4(uv.x, uv.y, 0.0, 1.0);
}
```

Khi in thẳng `uv.x` ra kênh Đỏ và `uv.y` ra kênh Xanh lá, anh em sẽ thu được tấm bản đồ màu kinh điển của dân shader:
- Góc dưới-trái `(0.0, 0.0)`: màu đen.
- Góc dưới-phải `(1.0, 0.0)`: màu đỏ.
- Góc trên-trái `(0.0, 1.0)`: màu xanh lá.
- Góc trên-phải `(1.0, 1.0)`: màu vàng (đỏ + xanh lá).

> **Lưu ý hệ trục Y:** Trong OpenGL và WebGL, gốc tọa độ `(0, 0)` nằm ở **góc dưới-trái**, trục Y hướng lên trên. Khác với Canvas 2D hay CSS đặt `(0, 0)` ở góc trên-trái. (Bên Unity HLSL cũng đặt UV gốc ở dưới-trái, trừ vài trường hợp render texture trên DirectX cần xử lý lật trục).

Anh em xem trực tiếp bản đồ UV ngay ở demo dưới đây (Bước 1 đang in thẳng tọa độ `uv` ra kênh màu):

<div class="glsl-embed" data-demo="hlsl-08-fragment-uv" data-step="0"></div>

## Đưa tâm về giữa và sửa lỗi méo tỷ lệ (Aspect Ratio)

Thử vẽ một hình tròn nằm chính giữa màn hình. Trước hết, anh em dịch gốc tọa độ từ góc dưới-trái vào giữa bằng cách trừ đi `0.5` (hoặc đưa dải tọa độ về `[-1.0 .. 1.0]`):

```glsl
vec2 p = uv - 0.5;
// Hoặc chuẩn kiểu ShaderToy đưa về [-1, 1] luôn:
// vec2 p = (gl_FragCoord.xy * 2.0 - uResolution) / uResolution.y;
```

Nếu dừng lại ở `vec2 p = uv - 0.5;` trên một khung hình chữ nhật rộng 16:9 rồi vẽ hình tròn bằng `length(p)`, kết quả sẽ ra **hình bầu dục nằm ngang** chứ không tròn đều. Lý do đơn giản: cả chiều ngang dài ngoằng lẫn chiều dọc ngắn hơn đều bị ép chung vào khoảng `0.0 .. 1.0`, nên 1 đơn vị theo trục X bị kéo giãn dài hơn 1 đơn vị theo trục Y.

Cách khắc phục chỉ tốn đúng một dòng nhân tỷ lệ khung hình:

```glsl
vec2 p = uv - 0.5;
p.x *= uResolution.x / uResolution.y;
```

Hoặc cách viết một dòng siêu gọn mà dân ShaderToy cực thích dùng vì vừa căn tâm, vừa chuẩn hóa chiều cao `[-1, 1]`, vừa tự bù aspect ratio luôn:

```glsl
vec2 p = (gl_FragCoord.xy - 0.5 * uResolution.xy) / uResolution.y;
```

## Vẽ hình tròn sắc nét bằng `length()` và `smoothstep()`

Sau khi có tọa độ `p` đã căn tâm và đúng tỷ lệ vuông, khoảng cách từ pixel hiện tại tới tâm màn hình chính là `float d = length(p);`.

- Điểm nằm ngay tâm có `d = 0.0`.
- Điểm nằm trên đường tròn bán kính `r` có `d = r`.
- Điểm nằm ngoài đường tròn có `d > r`.

Bây giờ chỉ cần đảo ngưỡng bằng `smoothstep` với một khoảng chuyển rất nhỏ (tầm `0.005` hoặc tốt hơn là `fwidth(d)`) là anh em có ngay hình tròn mép mượt không hề răng cưa:

```glsl
precision mediump float;
uniform vec2 uResolution;

void main() {
    vec2 p = (gl_FragCoord.xy - 0.5 * uResolution.xy) / uResolution.y;

    float d = length(p);
    float radius = 0.3;

    // Bên trong hình tròn (d < radius) -> mask = 1.0, bên ngoài -> 0.0
    float mask = 1.0 - smoothstep(radius - 0.008, radius + 0.008, d);

    vec3 bg = vec3(0.06, 0.09, 0.16);
    vec3 circleCol = vec3(0.22, 0.78, 0.95);
    vec3 col = mix(bg, circleCol, mask);

    gl_FragColor = vec4(col, 1.0);
}
```

Đây là lúc kỹ thuật vẽ hình bằng toán phát huy sức mạnh: dù anh em phóng to canvas lên màn hình 4K, đường viền hình tròn vẫn sắc lẹm như đồ họa vector mà không cần tải bất kỳ tấm ảnh PNG nào. Nếu muốn đối chiếu cách viết tương tự bên Unity, anh em có thể xem thêm bài [Fragment Shader và UV trong HLSL](/docs/hlsl/fragment-shader).

Kéo thử thanh trượt `_Radius` ở Bước 3 bên dưới để thấy hình tròn phản hồi tức thì, hoặc bấm về Bước 2 để quan sát trường khoảng cách `length(p)` trước khi cắt ngưỡng:

<div class="glsl-embed" data-demo="hlsl-08-fragment-uv" data-step="2"></div>

## Biến tấu nhanh: Vẽ vòng tròn rỗng (Ring)

Chỉ cần thay `d` bằng `abs(d - radius)` là hình tròn đặc biến thành chiếc nhẫn phát sáng:

```glsl
float ringDist = abs(length(p) - 0.3);
float ring = 1.0 - smoothstep(0.015, 0.022, ringDist);
```

Khái niệm dùng hàm khoảng cách như `length(p) - radius` này chính là viên gạch đầu tiên của **Signed Distance Field (SDF)** mà tụi mình sẽ đào sâu ở các bài Procedural phía sau. Trước khi tới đó, sang bài tiếp theo để nắm trọn bộ [Các hàm toán học có sẵn trong GLSL](/docs/glsl/ham-toan-hoc-co-san) nhé!
