---
title: "Màu sắc, Gamma và Gradient trong GLSL"
description: "Hiểu không gian màu Linear và sRGB Gamma, cách sửa lỗi gradient bị đục ở giữa, pha màu đa điểm dừng (multi-stop) và tạo bảng màu Cosine Palette cực đẹp."
section: "Toán học"
order: 7
tags: ["glsl", "color", "gamma", "gradient", "cosine-palette"]
---

Đã bao giờ anh em dùng `mix(red, green, vUv.x)` để tạo dải chuyển màu từ đỏ sang xanh lá, rồi thấy khúc giữa nó bị xỉn đục thành màu nâu đất trông rất thiếu sức sống chưa? Hồi mới viết shader mình cũng tưởng do chọn sai mã màu, nhưng thật ra thủ phạm lại nằm ở **không gian màu Linear và sRGB**.

Bài này mình cùng anh em xử lý gọn gàng chuyện màu sắc trong GLSL, từ sửa lỗi gamma cho tới kỹ thuật pha bảng màu cầu vồng cực nghệ chỉ với một dòng `cos()`.

## Linear Space vs sRGB Gamma: Tại sao `0.5` không sáng bằng một nửa?

Mắt người nhạy với vùng tối hơn vùng sáng, nên hầu hết màn hình máy tính, điện thoại và file ảnh PNG/JPG đều lưu màu theo đường cong **sRGB (Gamma khoảng `2.2`)**. Nghĩa là giá trị `0.5` gửi ra màn hình thực tế chỉ phát ra khoảng `0.5^2.2 ≈ 21.8%` lượng ánh sáng vật lý, chứ không phải 50%.

Vì vậy, quy trình tính màu đúng chuẩn trong đồ họa hiện đại luôn gồm 3 bước:
1. Chuyển màu đầu vào (từ mã hex, color picker hoặc texture ảnh màu) sang **Linear Space**: `pow(col, vec3(2.2))`.
2. Thực hiện mọi phép cộng ánh sáng, nhân màu, `mix()` gradient trong **Linear Space**.
3. Cuối Fragment Shader, trước khi xuất ra `gl_FragColor`, nén ngược lại sang **sRGB** để hiển thị đúng trên màn hình:

```glsl
// Chuyển từ Linear sang sRGB ở cuối Fragment Shader
col = pow(max(col, vec3(0.0)), vec3(1.0 / 2.2));
gl_FragColor = vec4(col, 1.0);
```

> **Mẹo cực quan trọng:** Đừng bao giờ truyền số âm vào `pow(x, y)` trong GLSL vì kết quả không xác định (thường ra `NaN` làm pixel biến thành đốm đen chết cứng trên một số GPU). Cứ bọc `max(col, vec3(0.0))` trước khi `pow` cho chắc ăn!

Trong Three.js bản mới (`WebGLRenderer`), nếu anh em dùng `ShaderMaterial` viết tay, Three.js không tự động chèn đoạn đổi gamma trừ khi anh em include `#include <colorspace_fragment>` ở cuối hàm `main()`. Còn trong Unity URP (xem bài [Màu sắc và Gradient trong HLSL](/docs/hlsl/mau-va-gradient)), engine thường thiết lập sẵn project ở Linear Color Space nên GPU tự lo bước chuyển đổi cho anh em.

## Gradient nhiều điểm dừng (Multi-Stop Gradient)

`mix(a, b, t)` mặc định chỉ pha giữa 2 màu. Nếu anh em muốn làm dải màu hoàng hôn 3 tầng (tím đậm -> cam cháy -> vàng nhạt), chỉ cần ghép 2 lệnh `mix` với `smoothstep` chia khoảng:

```glsl
vec3 skyBottom = vec3(0.12, 0.08, 0.28);
vec3 skyMid    = vec3(0.92, 0.34, 0.22);
vec3 skyTop    = vec3(1.00, 0.85, 0.45);

// Nửa dưới pha từ Bottom lên Mid (0.0 -> 0.5)
vec3 col = mix(skyBottom, skyMid, smoothstep(0.0, 0.5, vUv.y));
// Nửa trên pha tiếp từ Mid lên Top (0.5 -> 1.0)
col = mix(col, skyTop, smoothstep(0.5, 1.0, vUv.y));
```

Cách viết này dễ đọc, chỉnh được vị trí từng điểm dừng thoải mái và mở rộng lên 4 hay 5 màu cũng không hề phức tạp.

## Cosine Palette: Vũ khí tạo màu procedural của dân ShaderToy

Nếu anh em muốn màu sắc chuyển động liên tục, không bao giờ lặp cứng mà không cần lưu cả mảng màu hay bảng tra cứu LUT, hãy thuộc lòng công thức **Cosine Palette** nổi tiếng của Inigo Quilez:

```glsl
vec3 cosinePalette(float t, vec3 a, vec3 b, vec3 c, vec3 d) {
    return a + b * cos(6.28318 * (c * t + d));
}
```

Nhìn công thức toán có vẻ ngắn, nhưng từng tham số `vec3` điều khiển một tính chất rất rõ ràng cho từng kênh R, G, B:
- `a`: độ sáng nền (bias / offset).
- `b`: biên độ dao động màu (amplitude).
- `c`: tần số lặp lại của sóng màu (thường để `vec3(1.0)`).
- `d`: độ lệch pha giữa ba kênh R, G, B (đây là thứ tạo ra sắc thái cầu vồng, cyberpunk hay hoàng hôn).

Một vài bộ thông số cực đẹp anh em có thể copy dùng ngay:

```glsl
// Bộ màu Neon / Cyberpunk
vec3 col = cosinePalette(
    vUv.x + uTime * 0.2,
    vec3(0.5, 0.5, 0.5),
    vec3(0.5, 0.5, 0.5),
    vec3(1.0, 1.0, 1.0),
    vec3(0.00, 0.33, 0.67)
);

// Bộ màu Hoàng hôn ấm áp
vec3 sunset = cosinePalette(
    vUv.x,
    vec3(0.5, 0.5, 0.5),
    vec3(0.5, 0.5, 0.5),
    vec3(1.0, 1.0, 0.5),
    vec3(0.80, 0.90, 0.30)
);
```

Xem thử Cosine Palette chạy trực tiếp ở Bước 3 ngay bên dưới, rồi thử chuyển về Bước 1 và Bước 2 để đối chiếu với gradient 2 màu và 3 màu cơ bản:

<div class="glsl-embed" data-demo="hlsl-11-color-gradient" data-step="2"></div>

## Một mẹo nhỏ cho màu bớt "nhựa"

Khi tự pha màu trong shader, nhiều lúc anh em sẽ thấy hình hơi gắt kiểu đồ họa lập trình. Chỉ cần thử giảm nhẹ độ bão hòa ở vùng tối và đẩy nhẹ độ tương phản bằng `smoothstep(0.0, 1.0, col)` (hoặc pha thêm một chút tone xanh lạnh vào vùng bóng), tổng thể khung hình lập tức có chiều sâu hơn hẳn.

Có màu sắc đẹp rồi nhưng màn hình vẫn đang đứng yên. Bài tiếp theo tụi mình thổi hồn vào shader bằng `uTime`, sóng lượng giác và hệ tọa độ cực trong [Chuyển động và thời gian trong GLSL](/docs/glsl/chuyen-dong-va-thoi-gian) nhé!
