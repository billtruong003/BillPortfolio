---
title: "Procedural Noise, FBM và Voronoi trong GLSL"
description: "Tự viết hàm 2D Hash, Value Noise, chồng nhiều tầng sóng Fractal Brownian Motion (FBM) tạo mây khói và dùng Voronoi Cellular Noise tạo hiệu ứng vệt sáng đáy nước Caustics."
section: "Procedural"
order: 12
tags: ["glsl", "noise", "fbm", "voronoi", "procedural", "caustics"]
---

Trước giờ tụi mình toàn dùng `sin` và `cos`, nên họa tiết sinh ra nhìn rất đều và có quy luật kiểu máy móc. Muốn tạo ra thứ trông tự nhiên như mây trời, ngọn lửa, bề mặt đá gồ ghề hay ánh nắng loang lổ dưới đáy hồ bơi, tụi mình cần tới sự ngẫu nhiên có kiểm soát: **Procedural Noise**.

Trên GPU không có sẵn `Math.random()` (và kể cả có cũng không dùng được vì mỗi frame cần trả ra kết quả nhất quán cho cùng một tọa độ). Thay vào đó, dân shader dùng các hàm **Hash tất định (deterministic)** nhận vào tọa độ `vec2` và trả về một số giả ngẫu nhiên mượt mà.

## Bước 1: 2D Hash và Value Noise

Công thức Hash 2D quen thuộc nhất trên ShaderToy là lấy `dot` với một vector hằng số lệch pha, đưa qua `sin` rồi lấy phần thập phân bằng `fract`:

```glsl
float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
}
```

*Lưu ý nhỏ:* Cách viết dùng phép nhân đa thức như trên ổn định trên GPU mobile hơn hẳn kiểu `fract(sin(dot(p, ...)) * 43758.5453)` vốn rất dễ lộ sọc khi chạy `mediump float` trên điện thoại!

Từ `hash21`, để có **Value Noise** mượt mà thay vì nhiễu hạt TV, tụi mình chia mặt phẳng thành lưới ô vuông bằng `floor(p)` và `fract(p)`, lấy giá trị ngẫu nhiên ở 4 góc của ô hiện tại rồi nội suy song tuyến tính (bilinear) theo đường cong mượt:

```glsl
float valueNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);

    // Đường cong Hermite giúp đạo hàm bằng 0 ở biên ô, xóa vết gãy lưới
    vec2 u = f * f * (3.0 - 2.0 * f);

    float a = hash21(i + vec2(0.0, 0.0));
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));

    return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}
```

## Bước 2: FBM (Fractal Brownian Motion) - Chồng nhiều tầng chi tiết

Một lớp Value Noise đơn lẻ nhìn khá mờ giống sương mù loãng. Để tạo ra cụm mây bồng bềnh hay dãy núi đá có cả khối lớn lẫn chi tiết nhỏ li ti, tụi mình cộng dồn nhiều lớp noise (gọi là các **octave**): mỗi lớp sau có tần số gấp đôi (`p *= 2.0`) và biên độ giảm một nửa (`amp *= 0.5`):

```glsl
float fbm(vec2 p) {
    float value = 0.0;
    float amp = 0.5;

    for (int i = 0; i < 5; i++) {
        value += amp * valueNoise(p);
        p *= 2.02;     // nhân hơi lệch 2.0 giúp giảm lặp trục lưới
        amp *= 0.5;
    }
    return value;
}
```

Kỹ thuật nâng cao siêu hay từ FBM là **Domain Warping**: lấy chính kết quả `fbm(uv)` để làm méo tọa độ đầu vào của một lớp `fbm` khác (`fbm(uv + fbm(uv + uTime))`), ngay lập tức tạo ra dòng dung nham, khói ma thuật hoặc vân đá cẩm thạch cực kỳ ảo diệu.

Anh em xem trực tiếp FBM chạy trên WebGL ở Bước 3 ngay dưới đây (có thể bấm lùi về Bước 1 và Bước 2 để xem sự tiến hóa từ nhiễu Hash -> Value Noise -> FBM):

<div class="glsl-embed" data-demo="hlsl-21-noise-voronoi" data-step="2"></div>

## Bước 3: Voronoi Cellular Noise và hiệu ứng Caustics đáy nước

Nếu Value Noise và FBM tạo cảm giác mềm mại như mây khói, thì **Voronoi (Worley / Cellular Noise)** lại sinh ra cấu trúc tế bào, mạng lưới, vảy rồng và đặc biệt là ánh sáng phản xạ lung linh dưới đáy hồ bơi (water caustics).

Thuật toán Voronoi nghe thì sang nhưng ý tưởng cực kỳ đơn giản:
1. Chia mặt phẳng thành lưới ô vuông. Trong mỗi ô, đặt 1 điểm hạt giống (feature point) ở vị trí ngẫu nhiên (và cho nó lắc lư theo `uTime`).
2. Với pixel hiện tại, duyệt qua ô của chính nó và 8 ô lân cận xung quanh (vòng lặp 3x3).
3. Tìm **khoảng cách ngắn nhất `minDist`** từ pixel tới 9 điểm hạt giống đó.

```glsl
vec2 hash22(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.xx + p3.yz) * p3.zy);
}

float voronoi(vec2 p, float time) {
    vec2 n = floor(p);
    vec2 f = fract(p);

    float minDist = 1.0;

    for (int y = -1; y <= 1; y++) {
        for (int x = -1; x <= 1; x++) {
            vec2 neighbor = vec2(float(x), float(y));
            vec2 point = hash22(n + neighbor);

            // Cho điểm hạt giống dao động nhẹ để mạng tế bào chuyển động sống động
            point = 0.5 + 0.45 * sin(time + 6.2831 * point);

            vec2 diff = neighbor + point - f;
            float d = length(diff);
            minDist = min(minDist, d);
        }
    }
    return minDist;
}
```

Khi nâng lũy thừa `pow(minDist, 3.0)` và nhân màu xanh ngọc, các đường giao nhau sáng rực lên giống hệt ánh nắng khúc xạ qua mặt nước hồ bơi!

Xem thử hiệu ứng Voronoi Caustics chuyển động mượt mà ở Bước 4 bên dưới (và xem thêm bản so sánh viết bằng HLSL trong Unity tại [Noise, FBM và Voronoi trong HLSL](/docs/hlsl/noise-fbm-va-voronoi)):

<div class="glsl-embed" data-demo="hlsl-21-noise-voronoi" data-step="3"></div>

## Lưu ý hiệu năng trên WebGL

- **WebGL 1 yêu cầu số vòng lặp `for` phải là hằng số lúc biên dịch** (`for (int i = 0; i < 5; i++)`). Không được dùng biến `uniform int uOctaves` làm điều kiện dừng vòng lặp ở WebGL 1, compiler sẽ từ chối ngay.
- Vòng lặp 3x3 của Voronoi thực hiện 9 lần tính khoảng cách cho mỗi pixel, nên rất nhẹ trên desktop nhưng trên mobile nhớ tiết chế đừng chồng 3 lớp Voronoi lồng nhau nếu không muốn tụt FPS.

Tự sinh được chất liệu tự nhiên bằng Noise rồi, bài tiếp theo tụi mình quay lại mảng hình học chuẩn xác nhưng cực kỳ nghệ thuật: [SDF 2D, Smooth Union và hiệu ứng Metaball](/docs/glsl/sdf-2d-va-metaball)!
