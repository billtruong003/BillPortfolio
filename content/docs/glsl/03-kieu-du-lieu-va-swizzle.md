---
title: "Kiểu dữ liệu và Swizzle trong GLSL"
description: "Làm chủ float, vec2, vec3, vec4, mat3, mat4 trong GLSL, quy tắc ép kiểu số thực chặt chẽ và kỹ thuật Swizzle .rgb, .bgr, .xxx giúp code shader ngắn gọn hơn hẳn."
section: "Cơ bản"
order: 3
tags: ["glsl", "vec3", "mat4", "swizzle", "kieu-du-lieu"]
---

Chào anh em, hôm nay mình xử lý một chủ đề nghe hơi cơ bản nhưng lại là nguồn cơn của hơn nửa số lỗi compile hồi mới học GLSL: **kiểu dữ liệu và Swizzle**. Hiểu chắc phần này thì đọc mấy đoạn shader ngắn ngủn trên ShaderToy mà làm ra cả bầu trời sao anh em sẽ thấy không còn gì là ma thuật nữa.

## Các kiểu dữ liệu nền tảng trong GLSL

Vì GLSL sinh ra cho đồ họa, ngoài các kiểu vô hướng quen thuộc thì nó hỗ trợ trực tiếp vector và ma trận ngay ở mức ngôn ngữ:

| Nhóm | Kiểu GLSL | Ý nghĩa thực tế hay dùng |
| --- | --- | --- |
| Vô hướng | `float`, `int`, `bool` | Thời gian, độ sáng, biến đếm vòng lặp, cờ bật/tắt |
| Vector số thực | `vec2`, `vec3`, `vec4` | UV (`vec2`), vị trí/normal/màu RGB (`vec3`), màu RGBA/tọa độ Clip (`vec4`) |
| Vector nguyên/bool | `ivec2..4`, `bvec2..4` | Chỉ số ô lưới, mặt nạ điều kiện |
| Ma trận | `mat2`, `mat3`, `mat4` | Xoay 2D (`mat2`), biến đổi normal (`mat3`), Model/View/Projection (`mat4`) |
| Texture Sampler | `sampler2D`, `samplerCube` | Ảnh 2D thông thường và Cubemap phản xạ môi trường |

Một điểm khác biệt nhỏ so với HLSL trong bài [Kiểu dữ liệu HLSL](/docs/hlsl/kieu-du-lieu): bên Unity anh em hay phân tách rõ `float3` (32-bit) và `half3` (16-bit), còn ở GLSL chỉ có một tên duy nhất là `vec3`, độ chính xác bao nhiêu bit sẽ phụ thuộc vào từ khóa `lowp`, `mediump` hay `highp` đi kèm.

## Luật sắt trong GLSL: Không tự ép kiểu ngầm giữa `int` và `float`

Đây là cái bẫy số một khiến anh em mới chuyển từ JavaScript, C# hay HLSL qua GLSL dính lỗi liên tục. Trong GLSL, số `1` là kiểu `int`, còn `1.0` (hoặc `1.`) mới là kiểu `float`. Hai kiểu này **không tự động cộng, trừ, nhân, chia hay gán cho nhau**.

```glsl
// SAI - WebGL sẽ báo lỗi compile ngay lập tức
float a = 1;
float b = a + 2;
vec2 uv = vec2(0.5, 0.5) * 2;

// ĐÚNG - luôn thêm dấu chấm thập phân cho số thực
float a = 1.0;
float b = a + 2.0;
vec2 uv = vec2(0.5, 0.5) * 2.0;

// Hoặc ép kiểu tường minh khi cần dùng biến int từ vòng lặp
int i = 3;
float fi = float(i);
```

Lời khuyên của mình: cứ hễ đụng tới số thực trong GLSL, tập phản xạ gõ `.0` (như `0.0`, `1.0`, `2.0`). Sau tầm hai buổi code là tay anh em tự quen, không bao giờ dính lỗi lặt vặt kiểu `no matching overloaded function` nữa.

## Khởi tạo Vector linh hoạt kiểu GLSL

Constructor của vector trong GLSL rất thông minh, anh em có thể ghép nhiều thành phần nhỏ lại thành vector lớn miễn tổng số phần tử khớp:

```glsl
vec3 white = vec3(1.0);                  // tự điền (1.0, 1.0, 1.0)
vec2 uv = vec2(0.25, 0.75);
vec3 pos = vec3(uv, 0.0);                // ghép vec2 + float -> vec3
vec4 color = vec4(pos, 1.0);             // ghép vec3 + float -> vec4
vec4 pair = vec4(uv, vec2(1.0, 0.0));    // ghép vec2 + vec2 -> vec4
```

Với ma trận cũng tương tự, ví dụ tạo nhanh ma trận xoay 2D `mat2`:

```glsl
float c = cos(angle);
float s = sin(angle);
mat2 rot = mat2(c, -s, s, c);
vec2 rotatedUv = rot * centeredUv;
```

Lưu ý nhỏ cho anh em làm toán 3D: ma trận trong GLSL lưu theo **thứ tự cột trước (column-major)**, và phép nhân ma trận với vector dùng thẳng toán tử `*` (`mat4 * vec4`), ngắn gọn hơn kiểu gọi hàm `mul(...)` bên HLSL.

## Swizzle: Trò chơi ghép kênh siêu tiện

Swizzle cho phép anh em trích xuất, nhân bản hoặc đảo thứ tự các thành phần của vector chỉ bằng dấu chấm. GLSL hỗ trợ ba bộ tên hoàn toàn tương đương nhau, tùy ngữ cảnh mà chọn cho dễ đọc:

- Tọa độ hình học: `.x`, `.y`, `.z`, `.w`
- Màu sắc: `.r`, `.g`, `.b`, `.a`
- Tọa độ texture: `.s`, `.t`, `.p`, `.q`

Anh em có thể viết những dòng cực kỳ ngắn như thế này:

```glsl
vec4 tex = vec4(0.95, 0.45, 0.20, 1.0);

vec3 original = tex.rgb;   // lấy 3 kênh màu gốc
vec3 swapped  = tex.bgr;   // đảo kênh Đỏ và Xanh dương
vec3 gray     = tex.rrr;   // lấy mỗi kênh Đỏ nhân bản ra cả 3 kênh -> ảnh xám
vec2 flipped  = tex.yx;    // hoán đổi trục x và y
```

Thậm chí anh em có thể dùng Swizzle ngay ở vế trái phép gán (miễn là không lặp lại cùng một kênh):

```glsl
vec3 col = vec3(0.2, 0.5, 0.9);
col.rb = vec2(1.0, 0.0); // chỉ cập nhật kênh đỏ và xanh dương, giữ nguyên kênh xanh lá
```

Cơ chế Swizzle trong GLSL hoạt động y hệt như trong bài [Swizzle trong HLSL](/docs/hlsl/swizzle), và gần như **miễn phí trên phần cứng GPU** vì ALU hỗ trợ đánh địa chỉ thanh ghi trực tiếp.

Một quy tắc nhớ nhanh: không được trộn hai bộ ký tự trong cùng một lần swizzle (ví dụ `tex.rgz` sẽ báo lỗi, phải dùng `tex.rgb` hoặc `tex.xyz`).

Xem thử live demo bên dưới ở Bước 2 để thấy chỉ một thao tác đổi `.rgb` sang `.bgr` làm thay đổi bảng màu thế nào, rồi anh em bấm sang Bước 1 và Bước 3 (`.xxx`) để so sánh trực tiếp:

<div class="glsl-embed" data-demo="hlsl-05-swizzle" data-step="1"></div>

## Thực hành nhanh

Giả sử anh em có một màu `vec4 base = vec4(0.2, 0.6, 0.9, 1.0);` và muốn tạo ra một `vec4` mới giữ nguyên kênh xanh lá `g`, hoán đổi kênh `r` với `b`, còn alpha thì gán cứng bằng `0.5`. Viết trong đúng 1 dòng GLSL thế nào?

<details>
<summary>Xem gợi ý</summary>

```glsl
vec4 swapped = vec4(base.bgr, 0.5);
```

Gọn, sạch và không cần khai báo thêm biến trung gian nào cả.

</details>

Nắm chắc kiểu dữ liệu và Swizzle rồi, bài tiếp theo tụi mình sẽ giải quyết cầu nối quan trọng nhất giữa JavaScript và GPU: [Uniform, Attribute và Varying trong WebGL](/docs/glsl/uniform-attribute-varying).
