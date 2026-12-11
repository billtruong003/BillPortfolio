---
title: "Swizzle trong HLSL: .xyzw và .rgba"
description: "Cú pháp swizzle trong HLSL để trích xuất, đảo kênh, lặp thành phần, gán từng phần và đóng gói vector khi viết shader Unity 6 URP."
section: "Cơ bản"
order: 5
tags: ["hlsl", "swizzle", "vector"]
---

Có một cú pháp trong HLSL mà lúc mới viết mình thấy cực kỳ đã tay, đó là **swizzle**. Nói gọn thì đây là cách lấy ra, đảo thứ tự, nhân bản hoặc ghi đè từng thành phần của vector ngay trên cùng một biểu thức. Điểm ăn tiền là trên GPU, swizzle được xử lý thẳng ở mức thanh ghi nên gần như không phát sinh thêm chi phí lệnh nào.

## Quy ước `.xyzw` và `.rgba`

Bốn thành phần của một vector 4 chiều có hai bộ bí danh tương đương nhau:

- `x`, `y`, `z`, `w`: dùng cho vị trí, hướng, tọa độ UV, ma trận.
- `r`, `g`, `b`, `a`: dùng cho màu sắc và mask kênh texture.

```hlsl
half4 col = half4(0.2, 0.9, 0.3, 1.0);

half  red   = col.r;    // 0.2 (tương đương col.x)
half  alpha = col.a;    // 1.0 (tương đương col.w)
half3 rgb   = col.rgb;  // (0.2, 0.9, 0.3)
```

Trình biên dịch không cho trộn hai bộ ký hiệu trong cùng một lần swizzle đâu nhé. Viết kiểu `col.xg` hay `col.ry` sẽ ăn lỗi `invalid subscript` ngay, nên anh em cứ giữ thống nhất một bộ trên mỗi biểu thức (`col.xy` hoặc `col.rg`).

## Các pattern swizzle hay dùng trong sản xuất

| Biểu thức | Kết quả | Ứng dụng thực tế trong Unity |
| --- | --- | --- |
| `posWS.xz` | `float2(x, z)` | Chiếu xuống mặt phẳng đất (vòng AoE, khoảng cách minimap, fog theo bán kính) |
| `uv.yx` | `float2(v, u)` | Xoay/lật trục UV 90 độ mà không cần ma trận |
| `mask.rrr` | `half3(r, r, r)` | Đọc texture grayscale 1 kênh thành màu RGB để nhân tint |
| `col.bgr` | `half3(b, g, r)` | Đảo kênh màu nhanh (ví dụ đổi tông hiệu ứng đỏ sang xanh) |
| `v.xxx` | `half3(v, v, v)` | Mở rộng một scalar `v` thành vector 3 thành phần |

Ví dụ chiếu vị trí sang mặt phẳng ngang `XZ` để tính khoảng cách trên bản đồ:

```hlsl
float3 playerPosWS = float3(4.0, 1.5, -2.0);
float2 groundPos   = playerPosWS.xz;         // bỏ độ cao y
float  distToOrigin = length(groundPos);
```

Anh em bấm chuyển giữa `.rgb`, `.bgr` và `.xxx` ngay trên bản render GLSL bên dưới để thấy rõ sức mạnh đảo kênh của swizzle mà không tốn thêm phép tính nào:

<div class="glsl-embed" data-demo="hlsl-05-swizzle" data-step="1"></div>

## Ghi đè cục bộ (Write Masking)

Swizzle có thể đứng ở vế trái phép gán để sửa đúng những kênh cần thiết và giữ nguyên các kênh còn lại:

```hlsl
half4 col = half4(0.8, 0.2, 0.2, 1.0);

col.a    = 0.5;          // chỉ đổi alpha, giữ nguyên RGB
col.rgb *= 0.6;          // làm tối màu, giữ nguyên alpha = 0.5
col.gb   = half2(0, 0);  // triệt tiêu kênh xanh lá và xanh dương
```

Một điểm cần để ý khi viết ở vế trái: mỗi thành phần chỉ được xuất hiện **tối đa một lần**. Viết `col.rr = half2(1, 0);` sẽ lỗi biên dịch vì một kênh không thể nhận hai giá trị cùng lúc. Việc lặp kênh (`col.rrr`) chỉ hợp lệ ở vế phải thôi nhé.

## Ghép vector và tối ưu interpolator trong `Varyings`

Constructor của vector trong HLSL rất linh hoạt, nhận đủ mọi tổ hợp scalar và vector nhỏ miễn tổng số thành phần khớp nhau:

```hlsl
half3 tint   = half3(1.0, 0.4, 0.4);
half  fade   = 0.7;
half4 output = half4(tint, fade);             // half3 + half -> half4
```

Trong shader URP thực tế, mình rất hay dùng mẹo này để **đóng gói (pack) dữ liệu vào một `float4`** trong struct `Varyings` nhằm tiết kiệm số lượng `TEXCOORD` interpolator (nhất là khi làm game mobile):

```hlsl
struct Varyings
{
    float4 positionCS : SV_POSITION;
    float4 uvMainDetail : TEXCOORD0; // .xy = UV texture chính, .zw = UV detail/noise
};

// Trong vert:
output.uvMainDetail = float4(input.uv, input.uv * 4.0);

// Trong frag:
float2 mainUV   = input.uvMainDetail.xy;
float2 detailUV = input.uvMainDetail.zw;
```

Thay vì tốn hai thanh ghi `TEXCOORD0` và `TEXCOORD1` riêng lẻ, cả hai bộ UV nằm gọn trong một `float4` rồi tách lại nhẹ nhàng bằng `.xy` và `.zw`. Quen tay với swizzle rồi thì sang bài tiếp theo để điểm danh bộ [Hàm có sẵn trong HLSL](/docs/hlsl/ham-co-san) nhé!
