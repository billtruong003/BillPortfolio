---
title: "Kiểu dữ liệu trong HLSL: float, half, vector và ma trận"
description: "Tham chiếu kiểu dữ liệu HLSL trong Unity 6 URP: độ chính xác float và half trên mobile, phép toán vector float2/3/4, ma trận float4x4 và cảnh báo truncation."
section: "Cơ bản"
order: 4
tags: ["hlsl", "kiểu dữ liệu", "float", "half", "vector"]
---

Bước sang phần nền tảng của HLSL nhé. Nếu anh em quen C# rồi thì nhìn kiểu dữ liệu trong HLSL sẽ thấy khá thân thuộc, chỉ khác là nó được thiết kế xoay quanh đại số tuyến tính cho GPU: số thực đa độ chính xác, vector 2 đến 4 chiều và ma trận. Chọn đúng kiểu dữ liệu ảnh hưởng thẳng tới băng thông thanh ghi và hiệu năng trên GPU mobile luôn đấy.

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

Trên PC, GPU thường xử lý `half` như `float` nên nhìn mắt thường anh em sẽ khó thấy khác biệt. Nhưng xuống tới GPU mobile (Mali, Adreno, Apple GPU), dùng `half` đúng chỗ giúp giảm áp lực thanh ghi và tăng tốc độ tính toán ALU rõ rệt.

Dù vậy, FP16 chỉ giữ được khoảng 3 chữ số thập phân có nghĩa và bước nhảy giữa các số sẽ thưa dần khi giá trị tăng cao. Có ba trường hợp **tuyệt đối không nên dùng `half`**:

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

Muốn lấy riêng hay sắp xếp lại các thành phần (`.xyz`, `.rgb`, `.xz`), anh em xem thêm ở bài kế tiếp về [Swizzle](/docs/hlsl/swizzle) nhé.

## `int`, `bool` và vòng lặp

```hlsl
int  waveCount = 3;
bool isLowHp   = hpRatio < 0.3;

for (int i = 0; i < waveCount; i++)
{
    // vòng lặp cố định số bước giúp compiler có thể unroll
}
```

Trong fragment shader, tụi mình hạn chế dùng `if (isLowHp)` khi chỉ cần chọn giữa hai màu hay hai hệ số. Các hàm branchless như `step` và `lerp` (ở bài [Hàm có sẵn](/docs/hlsl/ham-co-san)) vừa gọn vừa thân thiện với luồng thực thi SIMD của GPU hơn nhiều.

## Ma trận `float4x4`

Ma trận chủ yếu dùng để chuyển đổi giữa các không gian tọa độ qua hàm `mul(matrix, vector)`. Thực tế làm URP, anh em cứ gọi các hàm wrapper có sẵn trong `Core.hlsl` cho gọn và an toàn thay vì tự nhân tay:

```hlsl
// Cách nhân ma trận thủ công:
float4x4 objectToWorld = GetObjectToWorldMatrix();
float3 positionWS = mul(objectToWorld, float4(input.positionOS.xyz, 1.0)).xyz;

// Cách chuẩn trong URP 17 (tương đương nhưng ngắn và đồng bộ với GPU Instancing):
float3 positionWS_URP = TransformObjectToWorld(input.positionOS.xyz);
```

Dù vậy, hiểu cách `mul` chạy vẫn rất đáng giá lúc anh em mở source thư viện của Unity ra đọc, hoặc khi cần tự dựng ma trận xoay cục bộ (như `float2x2` để xoay UV 2D).

## Cảnh báo implicit truncation

HLSL cho phép gán vector lớn vào vector nhỏ hơn, nhưng trình biên dịch sẽ nhả cảnh báo `implicit truncation of vector type`:

```hlsl
float4 col4 = float4(1, 0, 0, 1);
float3 bad  = col4;       // cảnh báo compiler: ngầm cắt mất thành phần w
float3 good = col4.rgb;   // rõ ràng, sạch warning
```

Cứ chỉ rõ thành phần muốn lấy (`.rgb`, `.xyz`, `.xy`) để giữ Console sạch warning, mà sau này đọc lại code cũng biết ngay ý đồ của mình. Tiếp theo tụi mình xem qua cú pháp [Swizzle](/docs/hlsl/swizzle) để thao tác với đám vector này cho mượt tay hơn nhé!
