---
title: "Chuyển động, Thời gian và Polar UV trong GLSL"
description: "Tạo chuyển động nhịp thở bằng sin/cos, hiệu ứng sóng đồng tâm, cuộn UV panning và biến đổi sang hệ tọa độ cực Polar UV với atan(p.y, p.x) trên WebGL."
section: "Toán học"
order: 8
tags: ["glsl", "animation", "uTime", "polar-uv", "sin", "cos"]
---

Shader tĩnh xem một lát là chán ngay, nhưng chỉ cần thả thêm biến `uniform float uTime;` (tính bằng giây) vào đúng chỗ là khung hình lập tức sống dậy. Điều hay nhất của chuyển động trên GPU là anh em không cần lưu trạng thái khung hình trước đó (như `x += speed * dt` bên CPU), mà viết mọi thứ dưới dạng **hàm thuần theo thời gian `f(uTime)`**.

## Nhịp thở và Pulsing Glow với `sin` / `cos`

Hàm `sin(uTime)` dao động cực mượt trong khoảng `[-1.0, 1.0]`. Để đưa nó về dải `[0.0, 1.0]` dùng làm độ sáng hay hệ số `mix`, công thức kinh điển anh em sẽ dùng đi dùng lại cả trăm lần là:

```glsl
float pulse = 0.5 + 0.5 * sin(uTime * 3.0);
```

Muốn nhịp thở có độ "nảy" hoặc dừng nhẹ ở đỉnh thay vì đều đều, chỉ cần nâng lũy thừa `pow(pulse, 3.0)` hoặc đưa qua `smoothstep(0.1, 0.9, pulse)`.

Từ đó, tạo một quả cầu phát sáng đập nhịp (pulsing glow) chỉ mất vài dòng:

```glsl
vec2 p = (gl_FragCoord.xy - 0.5 * uResolution.xy) / uResolution.y;
float d = length(p);

float pulse = 0.5 + 0.5 * sin(uTime * 3.0);
float radius = mix(0.18, 0.26, pulse);

// Lõi sáng mềm + quầng hào quang nghịch đảo theo khoảng cách
float core = 1.0 - smoothstep(radius - 0.02, radius + 0.02, d);
float glow = 0.03 / max(abs(d - radius), 0.015);
vec3 col = vec3(0.2, 0.85, 1.0) * (core + glow * 0.45);
```

## Sóng gợn đồng tâm (Concentric Ripples)

Chỉ cần thay biến thời gian thuần bằng `d * frequency - uTime * speed`, các vòng sóng sẽ lan tỏa từ tâm ra ngoài liên tục:

```glsl
float d = length(p);
float ripple = sin(d * 24.0 - uTime * 5.0);
ripple = smoothstep(0.6, 0.95, ripple);

// Tắt dần biên độ sóng khi đi xa tâm để trông tự nhiên hơn
float fade = exp(-d * 3.0);
float finalRipple = ripple * fade;
```

Nhớ một quy tắc dấu rất dễ nhớ:
- `d * freq - uTime * speed`: sóng lan **từ tâm ra ngoài**.
- `d * freq + uTime * speed`: sóng hút **từ ngoài vào tâm**.

Anh em thử nghịch thanh trượt tốc độ ở demo bên dưới để xem sóng đồng tâm phản ứng theo thời gian như thế nào (và bấm qua lại các bước để xem thêm hiệu ứng pulsing):

<div class="glsl-embed" data-demo="hlsl-12-time-motion" data-step="1"></div>

## Hệ tọa độ cực Polar UV: Xoáy ốc, tia sáng và cổng dịch chuyển

Tọa độ vuông góc `(x, y)` rất hợp vẽ lưới, sọc thẳng hay hình chữ nhật, nhưng đụng tới mấy thứ xoay tròn như radar, vòng xoáy năng lượng, hay cánh cổng portal thì dùng `(x, y)` cực kỳ vất vả. Lúc này tụi mình đổi sang **hệ tọa độ cực (Polar Coordinates)** gồm hai thành phần:

1. **Bán kính `r`**: khoảng cách từ tâm ra pixel, `float r = length(p);`.
2. **Góc quay `angle`**: góc của pixel quanh tâm tính bằng radian, `float angle = atan(p.y, p.x);` (trả về trong `[-PI, PI]`).

Để đưa góc `angle` về chuẩn UV `[0.0 .. 1.0]` gọn gàng, chỉ cần chia cho `2 * PI` và cộng `0.5`:

```glsl
const float PI = 3.14159265;

vec2 p = vUv - 0.5;
float r = length(p);
float angle = atan(p.y, p.x); // trong HLSL hàm này tên là atan2(p.y, p.x)

// Đưa về [0.0, 1.0]
float u = angle / (2.0 * PI) + 0.5;
float v = r;

// Tạo hiệu ứng xoáy ốc chạy theo thời gian
float spiral = sin((u * 6.0 + v * 8.0 - uTime * 0.8) * 2.0 * PI);
```

> **Lưu ý khi dùng `atan(p.y, p.x)` với texture hoặc mipmap:** Tại đường nối giữa góc `-PI` và `+PI` (trục X âm), giá trị `u` nhảy đột ngột từ `1.0` về `0.0`. Nếu dùng UV này để lấy mẫu `texture2D`, GPU có thể tính sai đạo hàm mipmap và xuất hiện một đường sọc mỏng ở mép trái. Với hiệu ứng procedural dùng `sin/cos` nhân bội số nguyên của `2 * PI`, đường nối này tự khớp kín hoàn hảo.

Xem thử Polar UV tạo vòng xoáy sống động ở Bước 3 bên dưới (anh em cũng có thể bấm về Bước 1 và Bước 2 để xem Tiling và Panning UV cơ bản, tương tự bài [Texture và UV trong HLSL](/docs/hlsl/texture-va-uv) và [Thời gian và chuyển động](/docs/hlsl/thoi-gian-va-chuyen-dong)):

<div class="glsl-embed" data-demo="hlsl-10-uv-tiling" data-step="2"></div>

## Một lưu ý thực chiến về `uTime` trên WebGL

Khi làm website để mở suốt nhiều tiếng đồng hồ, nếu anh em truyền thẳng `Date.now()` (hàng tỷ mili giây) vào `uniform float uTime`, số thực 32-bit (và đặc biệt là `mediump` trên mobile) sẽ mất độ chính xác ngay lập tức khiến chuyển động bị giật cục theo nấc.

Luôn truyền thời gian tương đối bắt đầu từ `0` (dùng `performance.now() * 0.001` hoặc `THREE.Clock`), hoặc nếu hiệu ứng tuần hoàn theo chu kỳ, anh em có thể `uTime % 1000.0` ngay ở phía JavaScript trước khi đẩy xuống GPU.

Thế là tụi mình đã đi hết chặng 2D và Toán học. Sang bài tiếp theo, tụi mình chính thức bước vào không gian 3D với [Vertex Shader và hệ ma trận MVP trong GLSL](/docs/glsl/vertex-shader-va-ma-tran)!
