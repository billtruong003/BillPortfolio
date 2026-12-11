---
title: "SDF 2D, Smooth Union và Metaball trong GLSL"
description: "Vẽ hình học 2D sắc nét bằng Signed Distance Field (sdCircle, sdRoundedBox), trộn hình tan chảy như giọt thủy ngân với Smooth Union (smin), thêm viền chống răng cưa và phát sáng Neon Glow."
section: "Procedural"
order: 13
tags: ["glsl", "sdf", "metaball", "smin", "neon", "procedural"]
---

Ở bài UV trước, tụi mình từng dùng `length(p) - radius` để vẽ một hình tròn. Hóa ra phép trừ bé nhỏ đó lại là cánh cửa bước vào một trong những kỹ thuật quyền lực nhất của giới lập trình shader: **Signed Distance Field (SDF)** - Trường khoảng cách có dấu.

Với SDF, anh em có thể vẽ giao diện UI sắc nét ở mọi độ phân giải, làm chữ không bao giờ vỡ hạt, tạo hiệu ứng giọt chất lỏng nhập vào nhau kiểu Metaball, thậm chí là dựng cả cảnh 3D hoàn chỉnh bằng Raymarching.

## Signed Distance Field hoạt động như thế nào?

Một hàm SDF nhận vào tọa độ điểm `p` và trả về một con số `d` biểu thị **khoảng cách ngắn nhất từ `p` tới bề mặt hình học**:

- **`d < 0.0`**: điểm `p` nằm **bên trong** hình.
- **`d == 0.0`**: điểm `p` nằm **ngay trên đường biên** của hình.
- **`d > 0.0`**: điểm `p` nằm **bên ngoài** hình.

Hai công thức SDF 2D kinh điển (chuẩn Inigo Quilez) mà anh em sẽ dùng thường xuyên nhất là hình tròn và hình chữ nhật bo góc:

```glsl
// Hình tròn tâm gốc tọa độ, bán kính r
float sdCircle(vec2 p, float r) {
    return length(p) - r;
}

// Hình chữ nhật bo góc: b là nửa kích thước (half-size), r là bán kính bo góc
float sdRoundedBox(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
```

Để dịch chuyển hình sang vị trí bất kỳ `center`, anh em chỉ việc trừ tọa độ đầu vào: `sdCircle(p - center, 0.2)`. (Chú ý dấu trừ: muốn hình chạy sang phải `+0.3`, thì truyền `p - vec2(0.3, 0.0)`!).

## Phép toán tập hợp và Smooth Union `smin` (Metaball)

Cái sướng nhất của SDF là kết hợp nhiều hình lại với nhau bằng những phép toán cực kỳ đơn giản:

- **Hợp (Union)**: `min(d1, d2)` - ghép cả hai hình.
- **Giao (Intersection)**: `max(d1, d2)` - chỉ giữ phần chồng lên nhau.
- **Hiệu (Subtraction)**: `max(d1, -d2)` - đục lỗ hình 2 ra khỏi hình 1.

Còn nếu muốn hai hình khi lại gần nhau sẽ **kéo màng và hòa tan mềm mại như giọt thủy ngân (Metaball)**, tụi mình thay `min(d1, d2)` bằng hàm **Polynomial Smooth Min (`smin`)**:

```glsl
float smin(float a, float b, float k) {
    float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
    return mix(b, a, h) - k * h * (1.0 - h);
}
```

Tham số `k` kiểm soát độ dẻo (ví dụ `0.08 .. 0.2`): `k` càng lớn thì hai giọt kéo màng dính vào nhau càng sớm và càng mượt.

## Vẽ hình chống răng cưa, đường viền và Neon Glow từ cùng một giá trị `d`

Vì `d` là khoảng cách thật sự tính theo đơn vị không gian màn hình, chỉ từ đúng một biến `float d` duy nhất, anh em trích xuất ra được đủ mọi lớp hiển thị:

```glsl
// 1. Tính độ rộng 1 pixel để khử răng cưa chuẩn ở mọi màn hình
float aa = 0.005; // hoặc dùng fwidth(d) trong WebGL 2 / khi bật OES_standard_derivatives

// 2. Lớp tô đặc bên trong hình (d < 0)
float fill = 1.0 - smoothstep(-aa, aa, d);

// 3. Đường viền sắc nét dày 0.012 bám sát mép hình (d quanh 0)
float outline = 1.0 - smoothstep(0.012 - aa, 0.012 + aa, abs(d));

// 4. Hào quang Neon phát sáng lan tỏa ra bên ngoài (chỉ mạnh khi d gần 0)
float glow = exp(-12.0 * max(d, 0.0));
// Hoặc kiểu ánh sáng nghịch đảo: float glow = 0.015 / (abs(d) + 0.015);

vec3 col = vec3(0.05, 0.07, 0.12);
col = mix(col, vec3(0.12, 0.28, 0.45), fill);
col += vec3(0.15, 0.90, 1.00) * glow * 0.65;
col = mix(col, vec3(0.95, 0.98, 1.00), outline);
```

Lưu ý nhỏ khi dùng `fwidth(d)` ở WebGL 1: hàm đạo hàm `fwidth` đòi hỏi extension `#extension GL_OES_standard_derivatives : enable` ở đầu file Fragment Shader (trong WebGL 2 thì hỗ trợ sẵn không cần khai báo). Nếu muốn an toàn tuyệt đối trên mọi trình duyệt WebGL 1, truyền `float aa = 1.5 / uResolution.y;` là vừa chuẩn đúng 1.5 pixel vừa không cần extension!

Anh em kéo thử thanh `_SmoothK` ở Bước 3 bên dưới để thấy khối tròn và hình hộp bo góc hút dính lấy nhau tạo thành Metaball mượt cỡ nào (và bấm qua Bước 1, Bước 2 để xem từng hình SDF gốc, hoặc đối chiếu với bản Unity ở bài [SDF 2D cơ bản trong HLSL](/docs/hlsl/sdf-2d-co-ban)):

<div class="glsl-embed" data-demo="hlsl-23-sdf-2d" data-step="2"></div>

## Một ý tưởng ứng dụng cực thực tế trên web

Trên portfolio hoặc landing page tương tác, thay vì dùng SVG filter blur rất nặng trình duyệt để làm hiệu ứng nút bấm dạng lỏng (gooey liquid buttons) hay con trỏ chuột dính hút theo khối nền, anh em hoàn toàn có thể nhét 4 đến 6 hình `sdCircle` kết hợp `smin` vào một Fragment Shader toàn màn hình chạy 60 FPS nhẹ tênh.

Đã nắm trọn bộ procedural từ Noise tới SDF rồi, bài sau tụi mình làm tới khâu "hậu kỳ" cực kỳ bắt mắt: [Post-Processing toàn màn hình và hiệu ứng Dissolve](/docs/glsl/post-process-va-hieu-ung-man-hinh)!
