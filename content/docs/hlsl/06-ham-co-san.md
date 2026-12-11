---
title: "Hàm có sẵn trong HLSL: lerp, step, smoothstep và các hàm hay dùng"
description: "Bảng tra cứu các intrinsic function cốt lõi của HLSL trên GPU: lerp, saturate, clamp, step, smoothstep, frac, abs, sin, dot, length, normalize và SafeNormalize."
section: "Cơ bản"
order: 6
tags: ["hlsl", "lerp", "step", "smoothstep", "hàm"]
---

Viết shader một hồi anh em sẽ thấy tụi mình ít dùng `if / else` như bên C#. Thay vào đó, HLSL cho sẵn một bộ hàm nội tại (intrinsic functions) ánh xạ thẳng xuống tập lệnh phần cứng GPU, chạy rất nhanh và xử lý đồng thời trên cả scalar lẫn vector (`float2`, `float3`, `float4`). Có thể nói viết shader thực chất là phối nhóm hàm này để thay cho logic rẽ nhánh kiểu CPU.

## Bảng tra cứu nhanh

| Nhóm | Hàm | Công dụng ngắn gọn |
| --- | --- | --- |
| Pha trộn & giới hạn | `lerp(a, b, t)` | Nội suy tuyến tính từ `a` sang `b` theo `t` |
| | `saturate(x)` | Ép `x` về đoạn `[0, 1]` (gần như miễn phí trên GPU) |
| | `clamp(x, lo, hi)` | Ép `x` về đoạn `[lo, hi]` |
| Mask không cần `if` | `step(edge, x)` | Trả `0` nếu `x < edge`, trả `1` nếu `x >= edge` |
| | `smoothstep(e0, e1, x)` | Chuyển mượt (Hermite) từ `0` lên `1` trong `[e0, e1]` |
| Lặp & dao động | `frac(x)` | Lấy phần thập phân (`frac(2.7) = 0.7`), tạo răng cưa `0..1` |
| | `abs(x)` | Trị tuyệt đối, hay dùng tạo đối xứng qua tâm UV |
| | `sin(x)` / `cos(x)` | Dao động tuần hoàn trong `[-1, 1]` |
| Hình học & ánh sáng | `length(v)` / `distance(a, b)` | Độ dài vector / khoảng cách giữa hai điểm |
| | `normalize(v)` | Đưa độ dài vector về `1` (trong URP nên ưu tiên `SafeNormalize`) |
| | `dot(a, b)` | Tích vô hướng; với vector đơn vị trả về `cos(góc)` trong `[-1, 1]` |

## Pha trộn và giới hạn dải giá trị

`lerp` là hàm anh em sẽ gõ nhiều nhất: trộn màu, blend giữa trạng thái cũ và mới, hay trộn hai lớp texture. Khi cần kẹp giá trị về `0..1`, nhớ ưu tiên `saturate(x)` thay cho `clamp(x, 0, 1)` vì hầu hết GPU hỗ trợ modifier saturate ngay trên lệnh ALU trước đó mà không tốn thêm chu kỳ.

```hlsl
half3 lowHp  = half3(0.9, 0.1, 0.1);
half3 fullHp = half3(0.2, 0.9, 0.2);

half  t      = saturate(_HpRatio);
half3 barCol = lerp(lowHp, fullHp, t);
float zoom   = clamp(_Zoom, 0.5, 3.0);
```

## Tạo mask không cần `if`: `step` và `smoothstep`

Thay vì rẽ nhánh `if (uv.x < _HpRatio)`, trong shader mình tạo một hệ số `0` hoặc `1` rồi đẩy thẳng vào `lerp`:

```hlsl
// Thanh máu cắt sắc nét trên một quad
half3 fillCol  = lerp(half3(0.9, 0.1, 0.1), half3(0.2, 0.9, 0.2), saturate(_HpRatio));
half3 emptyCol = half3(0.15, 0.15, 0.15);
half  mask     = step(input.uv.x, _HpRatio); // 1 khi uv.x <= _HpRatio, ngược lại 0
half3 col      = lerp(emptyCol, fillCol, mask);
```

Còn khi cần viền chuyển mềm (ví dụ vòng tròn năng lượng, mask mờ viền) thay vì cạnh cắt gắt, chuyển sang `smoothstep` là đẹp ngay:

```hlsl
float dist   = length(input.uv - 0.5);
half  circle = 1.0 - smoothstep(0.45, 0.5, dist); // 1 bên trong, mờ dần từ 0.45 tới 0.5
```

> **Lỗi hay gặp:** đảo ngược thứ tự tham số của `step(edge, x)` thành `step(x, edge)`. Hồi mới viết mình cũng dính hoài, vì compiler không báo lỗi gì cả do cả hai đều là số thực, chỉ thấy vùng mask bị đảo trắng thành đen. Mẹo nhớ nhanh: **ngưỡng (`edge`) đứng trước, biến kiểm tra (`x`) đứng sau** (`x >= edge` thì trả `1`).

Anh em kéo thử thanh trượt `_Edge` và chuyển qua tab `smoothstep` ngay trên khung GLSL chạy trực tiếp bên dưới để so độ sắc của hai hàm này:

<div class="glsl-embed" data-demo="hlsl-06-builtins" data-step="0"></div>

## Lặp mẫu và dao động: `frac`, `abs`, `sin`

- `frac` biến một giá trị tăng liên tục thành chuỗi lặp `0..1`, rất tiện để vẽ lưới, sọc cảnh báo hoặc tiling UV thủ công.
- `abs` gập nửa âm sang dương để tạo trục đối xứng.
- `sin` chạy trong `[-1, 1]`; nhân `0.5` rồi cộng `0.5` để đưa về dải `[0, 1]` cho màu hoặc độ sáng.

```hlsl
half  stripes    = step(0.5, frac(input.uv.x * 10.0));    // 10 sọc lặp dọc trục U
float edgeFactor = abs(input.uv.x - 0.5) * 2.0;           // 0 ở tâm, 1 ở hai mép
half  pulse      = sin(_Time.y * 6.0) * 0.5 + 0.5;        // nhịp sáng 0..1
half3 col        = lerp(_BaseColor.rgb, half3(1, 1, 1), pulse * 0.3);
```

Thử kéo thanh trượt `_Repeat` ở bản GLSL bên dưới (hàm `fract` trong GLSL tương đương `frac` trong HLSL) để xem chuỗi sọc lặp được tạo ra chỉ bằng một dòng toán:

<div class="glsl-embed" data-demo="hlsl-06-builtins" data-step="2"></div>

## Làm việc với hướng: `dot`, `length`, `normalize`

Với hai vector đã chuẩn hóa về độ dài `1`, `dot(a, b)` cho ra `1` khi cùng hướng, `0` khi vuông góc và `-1` khi ngược chiều. Đây là phép toán nền tảng của mọi mô hình chiếu sáng (Lambert, Specular, Fresnel), xem chi tiết ở trang [Ánh sáng Lambert](/docs/hlsl/anh-sang-lambert).

```hlsl
float3 toTarget = SafeNormalize(_TargetPosWS.xyz - input.positionWS);
float3 normalWS = SafeNormalize(input.normalWS);
half   facing   = saturate(dot(normalWS, toTarget));
```

Một lưu ý cực kỳ quan trọng khi chuẩn hóa vector: gọi `normalize(float3(0, 0, 0))` sẽ chia cho `0` và đẻ ra `NaN`. Lên màn hình, pixel dính `NaN` thường hóa thành chấm đen vĩnh viễn hoặc làm nổ cả vùng Bloom xung quanh. Trong Unity URP, `Core.hlsl` có sẵn `SafeNormalize(v)` giúp chặn chia cho `0` mỗi khi hai điểm lỡ trùng nhau (hoặc khi biến vị trí từ C# chưa được gán).

Gom đủ bộ đồ nghề hàm có sẵn rồi, sang bài sau tụi mình mang vào thực chiến để làm lá cờ bay trong [Vertex shader](/docs/hlsl/vertex-shader) nhé!
