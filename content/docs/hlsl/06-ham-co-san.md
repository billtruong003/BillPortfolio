---
title: "Hàm có sẵn trong HLSL: lerp, step, smoothstep và các hàm hay dùng"
description: "Bảng tra cứu các intrinsic function cốt lõi của HLSL trên GPU: lerp, saturate, clamp, step, smoothstep, frac, abs, sin, dot, length, normalize và SafeNormalize."
section: "Cơ bản"
order: 6
tags: ["hlsl", "lerp", "step", "smoothstep", "hàm"]
---

Các hàm nội tại (intrinsic functions) của HLSL ánh xạ thẳng xuống tập lệnh phần cứng GPU, chạy rất nhanh và hoạt động đồng thời trên cả scalar lẫn vector (`float2`, `float3`, `float4`). Viết shader thực chất là kết hợp nhóm hàm này để thay cho logic rẽ nhánh kiểu CPU.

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

`lerp` dùng cho hầu hết các phép trộn màu, blend giữa trạng thái cũ và mới, hoặc trộn hai layer texture. Khi cần kẹp giá trị về `0..1`, luôn ưu tiên `saturate(x)` thay vì `clamp(x, 0, 1)` vì hầu hết GPU hỗ trợ modifier saturate ngay trên lệnh ALU trước đó mà không tốn thêm chu kỳ.

```hlsl
half3 lowHp  = half3(0.9, 0.1, 0.1);
half3 fullHp = half3(0.2, 0.9, 0.2);

half  t      = saturate(_HpRatio);
half3 barCol = lerp(lowHp, fullHp, t);
float zoom   = clamp(_Zoom, 0.5, 3.0);
```

## Tạo mask không cần `if`: `step` và `smoothstep`

Thay vì rẽ nhánh `if (uv.x < _HpRatio)`, shader tạo một hệ số `0` hoặc `1` rồi đưa vào `lerp`:

```hlsl
// Thanh máu cắt sắc nét trên một quad
half3 fillCol  = lerp(half3(0.9, 0.1, 0.1), half3(0.2, 0.9, 0.2), saturate(_HpRatio));
half3 emptyCol = half3(0.15, 0.15, 0.15);
half  mask     = step(input.uv.x, _HpRatio); // 1 khi uv.x <= _HpRatio, ngược lại 0
half3 col      = lerp(emptyCol, fillCol, mask);
```

Khi cần viền chuyển mềm (ví dụ vòng tròn năng lượng, mask mờ viền) thay vì cạnh sắc, dùng `smoothstep`:

```hlsl
float dist   = length(input.uv - 0.5);
half  circle = 1.0 - smoothstep(0.45, 0.5, dist); // 1 bên trong, mờ dần từ 0.45 tới 0.5
```

> **Lỗi hay gặp:** đảo ngược thứ tự tham số của `step(edge, x)` thành `step(x, edge)`. Trình biên dịch không báo lỗi vì cả hai đều là số thực, nhưng vùng mask bị đảo trắng thành đen. Quy tắc nhớ: **ngưỡng (`edge`) đứng trước, biến kiểm tra (`x`) đứng sau** (`x >= edge` thì trả `1`).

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

## Làm việc với hướng: `dot`, `length`, `normalize`

Với hai vector đã chuẩn hóa về độ dài `1`, `dot(a, b)` cho ra `1` khi cùng hướng, `0` khi vuông góc và `-1` khi ngược chiều. Đây là phép toán nền tảng của mọi mô hình chiếu sáng (Lambert, Specular, Fresnel), xem chi tiết ở trang [Ánh sáng Lambert](/docs/hlsl/anh-sang-lambert).

```hlsl
float3 toTarget = SafeNormalize(_TargetPosWS.xyz - input.positionWS);
float3 normalWS = SafeNormalize(input.normalWS);
half   facing   = saturate(dot(normalWS, toTarget));
```

Lưu ý khi chuẩn hóa vector: gọi `normalize(float3(0, 0, 0))` sẽ chia cho `0` và sinh ra `NaN`. Trên màn hình, pixel dính `NaN` thường thành chấm đen vĩnh viễn hoặc làm nổ cả vùng Bloom xung quanh. Trong Unity URP, `Core.hlsl` cung cấp sẵn `SafeNormalize(v)` giúp chặn chia cho `0` khi hai điểm trùng nhau (hoặc khi biến vị trí từ C# chưa được gán).
