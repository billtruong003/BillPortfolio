---
title: "Kiểu dữ liệu trong HLSL: float, half, vector và ma trận"
description: "Tham chiếu kiểu dữ liệu HLSL trong Unity 6 URP: độ chính xác float vs half trên mobile, phép toán vector float2/3/4, ma trận float4x4 và cảnh báo truncation."
section: "Cơ bản"
order: 4
tags: ["hlsl", "kiểu dữ liệu", "float", "half", "vector"]
---

HLSL là ngôn ngữ định kiểu tĩnh giống C#, nhưng được thiết kế xoay quanh đại số tuyến tính cho GPU: số thực đa độ chính xác, vector 2-4 chiều và ma trận. Chọn đúng kiểu dữ liệu ảnh hưởng trực tiếp tới băng thông thanh ghi và hiệu năng trên GPU mobile.

## Bảng tra cứu kiểu dữ liệu cơ bản

| Kiểu | Độ chính xác / Kích thước | Dùng cho |
| --- | --- | --- |
| `float` | 32-bit IEEE 754 (FP32) | Vị trí đỉnh (`OS`/`WS`/`CS`), tọa độ UV, thời gian (`_Time.y`), depth |
| `half` | 16-bit trên mobile (FP16, tối đa ~65504); thường map sang FP32 trên desktop | Màu RGBA, hệ số `0..1`, normal đã chuẩn hóa, trọng số pha màu |
| `int` / `uint` | Số nguyên 32-bit có dấu / không dấu | Biến đếm vòng lặp, index buffer, thao tác bit |
| `bool` | Đúng / sai | Điều kiện cục bộ (thường thay bằng `step`/`lerp` để tránh phân nhánh) |
| `float2`, `float3`, `float4` | Vector 2, 3, 4 thành phần (tương tự cho `half2..4`, `int2..4`) | UV, vị trí, hướng, màu |
| `float4x4`, `float3x3` | Ma trận 4x4, 3x3 | Biến đổi không gian tọa độ, xoay normal/tangent |

## Chọn `float` hay `half` trên mobile

Trên PC, GPU thường xử lý `half` như `float` nên bạn khó thấy khác biệt về mặt hình ảnh. Tuy nhiên trên GPU mobile (Mali, Adreno, Apple GPU), dùng `half` giúp giảm áp lực thanh ghi và tăng tốc độ tính toán ALU đáng kể.

Dù vậy, FP16 chỉ có khoảng 3 chữ số thập phân có nghĩa và bước nhảy giữa các số sẽ thưa dần khi giá trị tăng cao. Ba trường hợp **không bao giờ được dùng `half`**:

1. **Thời gian tích lũy (`_Time.y`)**: sau vài phút chơi, `_Time.y` vượt qua vài trăm giây, `half` không còn phân biệt được `300.01` với `300.02`, khiến hiệu ứng cuộn texture hoặc sóng sin bắt đầu giật cục trên điện thoại.
2. **Vị trí World Space (`positionWS`)**: nếu object đứng xa gốc tọa độ (ví dụ `x = 1200`), tọa độ bị làm tròn mạnh gây rung hình hoặc sai lệch chiếu sáng.
3. **Tọa độ UV có tiling lớn**: texture lặp nhiều lần dễ xuất hiện đường răng cưa/nhòe pixel khi nội suy ở 16-bit.

```hlsl
float  elapsed   = _Time.y;              // tích lũy lớn -> bắt buộc float
float2 uv        = input.uv;             // tránh sai số khi tiling -> float
half   hpRatio   = 0.75;                 // dải 0..1 -> half đủ chính xác
half4  hitColor  = half4(1, 1, 1, 1);    // màu RGBA -> half
```

## Vector và phép toán theo thành phần

Mọi phép toán `+`, `-`, `*`, `/` giữa hai vector cùng kích thước trong HLSL đều thực hiện **component-wise** (từng thành phần tương ứng), không phải tích vô hướng hay tích có hướng.

```hlsl
float2 uv       = float2(0.5, 0.5);
float3 posWS    = float3(0, 1.8, 10);
half4  baseCol  = half4(0.2, 0.9, 0.3, 1);
half3  white    = 1;                              // scalar tự mở rộng thành (1, 1, 1)

half4  tinted   = baseCol * half4(1, 0.5, 0.5, 1); // giữ nguyên R và A, giảm G và B còn một nửa
```

Để truy xuất hoặc sắp xếp lại các thành phần (`.xyz`, `.rgb`, `.xz`), xem chi tiết ở trang [Swizzle](/docs/hlsl/swizzle).

## `int`, `bool` và vòng lặp

```hlsl
int  waveCount = 3;
bool isLowHp   = hpRatio < 0.3;

for (int i = 0; i < waveCount; i++)
{
    // vòng lặp cố định số bước giúp compiler có thể unroll
}
```

Trong fragment shader, tránh dùng `if (isLowHp)` khi chỉ cần chọn giữa hai màu hay hai hệ số. Các hàm branchless như `step` và `lerp` (xem trang [Hàm có sẵn](/docs/hlsl/ham-co-san)) vừa ngắn gọn vừa thân thiện với luồng thực thi SIMD của GPU hơn.

## Ma trận `float4x4`

Ma trận chủ yếu dùng để chuyển đổi giữa các không gian tọa độ thông qua hàm `mul(matrix, vector)`. Thực tế trong URP, bạn nên gọi các hàm wrapper có sẵn trong `Core.hlsl` thay vì nhân tay:

```hlsl
// Cách nhân ma trận thủ công:
float4x4 objectToWorld = GetObjectToWorldMatrix();
float3 positionWS = mul(objectToWorld, float4(input.positionOS.xyz, 1.0)).xyz;

// Cách chuẩn trong URP 17 (tương đương nhưng ngắn và đồng bộ với GPU Instancing):
float3 positionWS_URP = TransformObjectToWorld(input.positionOS.xyz);
```

Hiểu cách `mul` hoạt động vẫn rất cần thiết khi đọc source thư viện của Unity hoặc khi bạn cần tự xây ma trận xoay cục bộ (ví dụ `float2x2` để xoay UV 2D).

## Cảnh báo implicit truncation

HLSL cho phép gán vector lớn vào vector nhỏ hơn nhưng trình biên dịch sẽ báo cảnh báo `implicit truncation of vector type`:

```hlsl
float4 col4 = float4(1, 0, 0, 1);
float3 bad  = col4;       // cảnh báo compiler: ngầm cắt mất thành phần w
float3 good = col4.rgb;   // rõ ràng, sạch warning
```

Luôn chỉ rõ thành phần cần lấy (`.rgb`, `.xyz`, `.xy`) để giữ Console sạch warning và làm rõ ý đồ khi đọc lại code.
