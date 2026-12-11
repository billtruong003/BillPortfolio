---
title: "Shader GLSL đầu tiên trên WebGL"
description: "Viết Fragment Shader GLSL đầu tiên với precision mediump float, gl_FragColor và vec4 RGBA, kèm demo WebGL chạy trực tiếp để kiểm chứng từng dòng code."
section: "Nhập môn"
order: 2
tags: ["glsl", "webgl", "fragment-shader", "gl_FragColor", "precision"]
---

Mở màn lý thuyết thế là đủ rồi, giờ tụi mình bắt tay vào chạy dòng code GLSL đầu tiên ngay nhé. Khác với lúc học C# hay JavaScript thường in ra chữ `Hello World` trên console, trong thế giới shader, bài `Hello World` kinh điển nhất là tô kín khung hình bằng một màu đặc.

Đoạn Fragment Shader tối giản nhất có thể chạy được trên WebGL trông chỉ vỏn vẹn 6 dòng như thế này:

```glsl
precision mediump float;

void main() {
    gl_FragColor = vec4(1.0, 0.35, 0.25, 1.0);
}
```

Nhìn ngắn vậy thôi chứ trong 6 dòng này có tới ba khái niệm cốt lõi mà gần như file GLSL nào anh em cũng sẽ gặp lại.

## Dòng `precision mediump float;` để làm gì?

Ở WebGL 1 (GLSL ES 1.00), Vertex Shader mặc định đã có độ chính xác `highp` cho số thực, nhưng **Fragment Shader thì không có giá trị mặc định**. Nếu anh em quên khai báo `precision` ở đầu file fragment, trình biên dịch WebGL sẽ báo lỗi ngay lập tức và khung canvas đen thui.

GLSL ES cung cấp ba mức độ chính xác:

- `lowp`: khoảng 8-bit đến 10-bit, đủ cho màu sắc đơn giản trên thiết bị cũ, nhưng rất dễ bị vạch màu (banding) khi làm gradient.
- `mediump`: tương đương khoảng 16-bit half-float (khá giống kiểu `half` trong HLSL). Đây là lựa chọn cân bằng tốt nhất cho đa số shader hiệu ứng và màu sắc, đặc biệt trên mobile.
- `highp`: chuẩn 32-bit float. Anh em nên dùng `highp` khi tính toán tọa độ thế giới, thời gian `uTime` chạy lâu, hoặc công thức noise/raymarching nhạy với sai số.

> **Mẹo khi dùng Three.js:** Nếu anh em viết trong `THREE.ShaderMaterial`, Three.js đã tự động chèn sẵn dòng `precision highp float;` ở phần đầu shader trước khi compile. Vì vậy khi dán code từ demo WebGL thuần vào `ShaderMaterial`, nhớ bỏ dòng `precision` bị trùng để khỏi gặp lỗi biên dịch `redefinition`.

## Giải phẫu `gl_FragColor` và hệ màu `vec4(r, g, b, a)`

Hàm `void main()` là điểm bắt đầu của mọi shader GLSL (không nhận tham số và không có `return`). Trong WebGL 1, kết quả màu của pixel hiện tại được gán thẳng vào biến toàn cục có sẵn tên là `gl_FragColor`.

Giá trị gán vào phải là một `vec4` gồm 4 kênh:

1. `r` (Red - Đỏ): từ `0.0` đến `1.0`
2. `g` (Green - Xanh lá): từ `0.0` đến `1.0`
3. `b` (Blue - Xanh dương): từ `0.0` đến `1.0`
4. `a` (Alpha - Độ đục): `1.0` là đục hoàn toàn, `0.0` là trong suốt (chỉ có tác dụng khi bật blending ở phía WebGL)

Anh em hay làm CSS quen viết màu từ `0` đến `255` như `rgb(255, 89, 64)`, nhưng trên GPU mọi kênh màu đều được chuẩn hóa về dải `0.0 .. 1.0`. Muốn đổi màu CSS sang GLSL, anh em chỉ việc chia cho `255.0`.

Xem thử kết quả tô màu đặc chạy trực tiếp ngay bên dưới (anh em có thể bấm chuyển giữa Bước 1, Bước 2 và Bước 3 để đối chiếu):

<div class="glsl-embed" data-demo="hlsl-02-first-shader" data-step="0"></div>

## Từ màu đặc sang màu biến thiên theo tọa độ

Tô cả màn hình một màu đỏ thì nhìn hơi chán. Điểm hay của Fragment Shader là nó chạy cho từng pixel một, nên chỉ cần dựa vào tọa độ UV `vUv` (chạy từ `0.0` ở cạnh trái sang `1.0` ở cạnh phải) là anh em đã tạo ra được dải chuyển sắc mượt mà chỉ với một phép toán:

```glsl
precision mediump float;
varying vec2 vUv;

void main() {
    vec3 leftColor = vec3(0.08, 0.14, 0.28);
    vec3 rightColor = vec3(0.95, 0.45, 0.25);
    vec3 col = mix(leftColor, rightColor, vUv.x);
    gl_FragColor = vec4(col, 1.0);
}
```

Còn đây là khi đoạn shader trên chạy ở Bước 3, pha màu trực tiếp theo trục ngang `vUv.x`:

<div class="glsl-embed" data-demo="hlsl-02-first-shader" data-step="2"></div>

## Đối chiếu nhanh với WebGL 2, ShaderToy và HLSL

Khi anh em đọc code trên mạng, có thể thấy vài cách viết hơi khác nhau nhưng bản chất hoàn toàn là một:

- **WebGL 2 (`#version 300 es`)**: biến `gl_FragColor` bị bỏ đi, thay bằng biến output tự khai báo `out vec4 fragColor;` ở đầu file rồi gán `fragColor = vec4(...);`.
- **ShaderToy**: không dùng `void main()`, thay vào đó anh em viết trong `void mainImage(out vec4 fragColor, in vec2 fragCoord)` và gán màu vào `fragColor`.
- **HLSL trong Unity**: nếu so với bài [Shader đầu tiên trong Unity 6 URP](/docs/hlsl/shader-dau-tien), thay vì gán `gl_FragColor`, hàm `frag` sẽ trả về `return half4(1.0, 0.35, 0.25, 1.0);` với semantic `: SV_Target`.

## Lỗi đen màn hình kinh điển của người mới

Khác với Unity gặp lỗi compile là hiện ngay màu hồng chói, WebGL khi biên dịch GLSL bị lỗi thường im lặng và để canvas trống trơn. Khi thấy màn hình đen, anh em kiểm tra ngay 3 chỗ này trong Console trình duyệt:

1. Thiếu dấu chấm phẩy `;` ở cuối dòng lệnh.
2. Viết số nguyên thay cho số thực, ví dụ `vec4(1, 0, 0, 1)` thay vì `vec4(1.0, 0.0, 0.0, 1.0)`.
3. Khai báo sai tên biến `varying` giữa Vertex Shader và Fragment Shader (lệch hoa thường như `vUv` và `vUV` là đứt liên kết ngay).

Chạy ngon lành được màu đầu tiên rồi thì bài kế tiếp tụi mình sẽ mổ xẻ toàn bộ hệ thống [Kiểu dữ liệu và Swizzle trong GLSL](/docs/glsl/kieu-du-lieu-va-swizzle), kèm mẹo viết vector cực gọn trên GPU.
