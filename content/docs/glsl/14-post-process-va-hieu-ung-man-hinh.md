---
title: "Post-Processing toàn màn hình và hiệu ứng Dissolve trong GLSL"
description: "Xây dựng Fullscreen Quad Pass trên WebGL để làm Vignette, Chromatic Aberration, Pixelation kiểu retro và kỹ thuật tan biến Dissolve bằng câu lệnh discard."
section: "Procedural"
order: 14
tags: ["glsl", "post-process", "vignette", "chromatic-aberration", "pixelate", "dissolve", "discard"]
---

Một scene 3D hay 2D dù đã đổ bóng khá ổn, nhưng khi thêm một bước xử lý hậu kỳ (**Post-Processing**) ở cuối cùng thì cảm giác điện ảnh sẽ khác hẳn một trời một vực. Thay vì sửa từng material riêng lẻ trong scene, tụi mình vẽ toàn bộ khung hình hiện tại vào một texture tạm (Framebuffer / RenderTarget), rồi phủ một **Fullscreen Quad** lên toàn màn hình để chạy một Fragment Shader xử lý màu cuối cùng.

Trong Three.js, bước này được gói gọn qua `EffectComposer` + `ShaderPass`, còn ở WebGL thuần anh em chỉ cần vẽ đúng một hình chữ nhật (hoặc 1 tam giác lớn phủ kín màn hình) có đầu vào là `uniform sampler2D uSceneTex;`.

## 1. Vignette: Làm tối nhẹ 4 góc khung hình

Vignette là hiệu ứng rẻ nhất nhưng tăng độ tập trung vào trung tâm khung hình cực hiệu quả:

```glsl
vec3 col = texture2D(uSceneTex, vUv).rgb;

vec2 centered = vUv - 0.5;
float dist = length(centered);

// Càng xa tâm (dist lớn), hệ số vignette càng giảm xuống
float vignette = 1.0 - smoothstep(0.35, 0.85, dist * uStrength);
col *= mix(0.25, 1.0, vignette);
```

## 2. Chromatic Aberration: Tách sắc ống kính điện ảnh

Khi nhân vật dính đòn, nổ bom hoặc lướt nhanh (dash), tách nhẹ 3 kênh màu R, G, B ra lệch nhau một chút theo hướng tỏa ra từ tâm màn hình sẽ tạo cảm giác va chạm rất phê:

```glsl
vec2 dir = vUv - 0.5;
vec2 offset = dir * uOffset; // uOffset nhỏ thôi, tầm 0.005 đến 0.025

float r = texture2D(uSceneTex, vUv + offset).r;
float g = texture2D(uSceneTex, vUv).g;
float b = texture2D(uSceneTex, vUv - offset).b;

vec3 col = vec3(r, g, b);
```

Đừng kéo `uOffset` quá tay trên màn hình chơi game bình thường vì dễ làm người xem mỏi mắt; giữ nó nhẹ ở 4 góc (nhân thêm `length(dir)`) hoặc chỉ giật mạnh trong 0.15 giây lúc trúng đòn là đẹp nhất.

## 3. Retro Pixelation: Giảm độ phân giải bằng `floor()`

Muốn tạo hiệu ứng game 8-bit / PS1 hoặc hiệu ứng chuyển cảnh vỡ hạt, chỉ cần lượng tử hóa tọa độ UV trước khi đọc texture:

```glsl
// uBlocks: số ô pixel theo chiều dọc (ví dụ 40.0 hoặc 64.0)
vec2 grid = vec2(uBlocks * (uResolution.x / uResolution.y), uBlocks);
vec2 pixelUv = (floor(vUv * grid) + 0.5) / grid;

vec3 col = texture2D(uSceneTex, pixelUv).rgb;
```

Cộng thêm `+ 0.5` trước khi chia `grid` để lấy mẫu đúng **chính giữa từng ô pixel**, tránh bị lệch hình về góc dưới-trái.

Anh em thử nghịch trực tiếp live demo Post-Process bên dưới (đang bật Bước 3: Chromatic Aberration), bấm chuyển qua lại cả 4 bước từ Cảnh gốc -> Vignette -> Chromatic Aberration -> Retro Pixelate để so sánh sự khác biệt rõ rệt:

<div class="glsl-embed" data-demo="hlsl-27-fullscreen-post" data-step="2"></div>

Nếu anh em muốn xem cách đóng gói Fullscreen Pass chuẩn mới nhất trên Unity 6 URP 17, có thể đọc thêm bài [URP Render Graph Fullscreen Pass trong HLSL](/docs/hlsl/urp-render-graph-fullscreen-pass).

## 4. Hiệu ứng Dissolve (tan biến) với câu lệnh `discard`

Ngoài hậu kỳ toàn màn hình, một hiệu ứng siêu hay dùng trên từng vật thể hoặc chuyển cảnh UI là **Dissolve**: vật thể bị đốt cháy dần và tan biến vào không khí.

Công thức cốt lõi dựa trên 2 thứ tụi mình vừa học ở bài trước: một bản đồ **Noise** (từ 0.0 đến 1.0) và câu lệnh **`discard`** của GLSL (tương đương hàm `clip()` trong HLSL ở bài [Dissolve và Alpha Clip trong HLSL](/docs/hlsl/dissolve-va-alpha-clip)):

```glsl
precision mediump float;

uniform float uCutoff;    // chạy từ 0.0 (nguyên vẹn) tới 1.0 (tan biến hết)
uniform float uEdgeWidth; // độ dày viền cháy (ví dụ 0.08)
uniform vec3 uEdgeColor;  // màu lửa cháy rực (ví dụ vec3(1.8, 0.45, 0.1))

varying vec2 vUv;

void main() {
    float n = fbm(vUv * 5.0); // hoặc đọc từ texture noise

    // Hủy hoàn toàn pixel nếu noise nhỏ hơn ngưỡng uCutoff
    if (n < uCutoff) {
        discard;
    }

    vec3 baseCol = vec3(0.18, 0.25, 0.36);

    // Tạo dải viền cháy rực nằm ngay sát mép bị cắt
    float edgeMask = 1.0 - smoothstep(uCutoff, uCutoff + uEdgeWidth, n);
    // Tắt viền cháy khi uCutoff bằng 0 để vật thể lúc bình thường không bị phát sáng
    edgeMask *= step(0.001, uCutoff);

    vec3 finalCol = mix(baseCol, uEdgeColor, edgeMask);
    gl_FragColor = vec4(finalCol, 1.0);
}
```

Kéo thử thanh trượt `_Cutoff` ở Bước 3 ngay bên dưới để xem viền lửa bén theo đường Noise và ăn mòn bề mặt trực tiếp:

<div class="glsl-embed" data-demo="hlsl-22-dissolve" data-step="2"></div>

> **Cảnh báo nhỏ về `discard` trên GPU Mobile:** Câu lệnh `discard` làm vô hiệu hóa tính năng tối ưu **Early-Z** của GPU (phần cứng không thể loại bỏ sớm các pixel bị che khuất trước khi chạy Fragment Shader). Vì vậy chỉ bật shader có `discard` trên những vật thể thực sự đang trong lúc tan biến (ví dụ đổi Material lúc quái chết), đừng gắn đại trà lên toàn bộ cảnh vật tĩnh.

Tụi mình đã đi qua gần hết hành trình từ những dòng màu đầu tiên tới hậu kỳ và hiệu ứng tan biến. Còn đúng một bài chốt hạ nữa thôi: [Tối ưu WebGL cho Production và bảng quy đổi sang HLSL](/docs/glsl/toi-uu-webgl-va-chuyen-sang-hlsl)!
