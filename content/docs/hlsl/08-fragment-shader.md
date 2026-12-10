---
title: "Fragment shader trong HLSL: tô màu theo tọa độ thế giới"
description: "Cách fragment shader nhận dữ liệu nội suy và xuất màu qua SV_Target. Ví dụ shader sàn dung nham có sọc cảnh báo theo World Space trong Unity 6 URP."
section: "Cơ bản"
order: 8
tags: ["hlsl", "fragment shader", "sv_target", "world space"]
---

Fragment shader chạy cho từng pixel mà hình chiếu tam giác phủ lên màn hình. Nó nhận các trường đã được phần cứng nội suy từ struct `Varyings` và xuất ra màu cuối cùng qua semantic `SV_Target`.

## Đầu ra `SV_Target`

```hlsl
half4 frag(Varyings input) : SV_Target
{
    return half4(1.0, 0.6, 0.1, 1.0);
}
```

Semantic `: SV_Target` báo với GPU ghi giá trị `half4` (RGBA) vào color render target chính (màn hình hoặc RenderTexture đang active). Nếu thiếu `: SV_Target` ở khai báo hàm, shader sẽ lỗi biên dịch ngay và vật thể hiện màu magenta.

## Truyền tọa độ World Space sang fragment

Fragment shader không tự có sẵn vị trí trong thế giới của pixel đang xử lý. Vertex shader phải tính `positionWS` cho từng đỉnh rồi nhét vào `Varyings`; rasterizer sẽ tự nội suy mượt giá trị đó cho mọi pixel nằm trong tam giác:

```hlsl
struct Varyings
{
    float4 positionCS : SV_POSITION;
    float3 positionWS : TEXCOORD0;
};

Varyings vert(Attributes input)
{
    Varyings output;
    output.positionWS = TransformObjectToWorld(input.positionOS.xyz);
    output.positionCS = TransformWorldToHClip(output.positionWS);
    return output;
}
```

Khi đã gọi `TransformObjectToWorld`, nối tiếp bằng `TransformWorldToHClip` sẽ tái sử dụng ngay kết quả `positionWS` thay vì nhân lại từ Object Space như `TransformObjectToHClip`.

## Ví dụ thực tế: sàn dung nham và sọc cảnh báo theo World Space

Shader dưới đây phối hai lớp hiệu ứng hoàn toàn procedural trên tọa độ thế giới:
- Pha màu theo độ cao `positionWS.y`: sát mặt sàn (`y = 0`) rực màu dung nham, càng lên cao càng chuyển sang màu đá.
- Vẽ dải sọc chéo vàng-đen cảnh báo chỉ xuất hiện trên bề mặt sàn thấp (`y <= 0.1`).

```hlsl
Shader "Docs/LavaHazardFloor"
{
    Properties
    {
        _LavaColor ("Lava Color", Color) = (1, 0.35, 0.05, 1)
        _RockColor ("Rock Color", Color) = (0.3, 0.28, 0.26, 1)
        _FadeHeight ("Fade Height", Float) = 2
        _StripeDensity ("Stripe Density", Float) = 1.5
    }

    SubShader
    {
        Tags { "RenderType"="Opaque" "RenderPipeline"="UniversalPipeline" }

        Pass
        {
            HLSLPROGRAM
            #pragma vertex vert
            #pragma fragment frag
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"

            struct Attributes
            {
                float4 positionOS : POSITION;
            };

            struct Varyings
            {
                float4 positionCS : SV_POSITION;
                float3 positionWS : TEXCOORD0;
            };

            CBUFFER_START(UnityPerMaterial)
                half4 _LavaColor;
                half4 _RockColor;
                float _FadeHeight;
                float _StripeDensity;
            CBUFFER_END

            Varyings vert(Attributes input)
            {
                Varyings output;
                output.positionWS = TransformObjectToWorld(input.positionOS.xyz);
                output.positionCS = TransformWorldToHClip(output.positionWS);
                return output;
            }

            half4 frag(Varyings input) : SV_Target
            {
                // Chuyển độ cao y từ [0, _FadeHeight] về [0, 1]
                half  heightT = saturate((half)(input.positionWS.y / max(_FadeHeight, 0.0001)));
                half3 col     = lerp(_LavaColor.rgb, _RockColor.rgb, heightT);

                // Tạo sọc chéo 45 độ trên mặt phẳng XZ
                float diag    = (input.positionWS.x + input.positionWS.z) * _StripeDensity;
                half  stripe  = step(0.5, frac(diag));
                half3 hazard  = lerp(half3(0.05, 0.05, 0.05), half3(1.0, 0.8, 0.0), stripe);

                // Chỉ phủ sọc cảnh báo cho khu vực sát mặt sàn (y <= 0.1m)
                half onFloor  = step(input.positionWS.y, 0.1);
                col = lerp(col, hazard, onFloor * 0.8);

                return half4(col, 1);
            }
            ENDHLSL
        }
    }
}
```

Gán Material này cho một Plane đặt tại `y = 0` và vài khối Cube cao thấp quanh đó. Khi kéo một Cube lên cao trong Scene View, màu chân khối tự động chuyển dần từ dung nham sang đá mà không cần đổi Material hay tạo instance mới. Phép `max(_FadeHeight, 0.0001)` đảm bảo shader không bao giờ chia cho `0` nếu artist vô tình kéo `_FadeHeight` về `0` trong Inspector.

## Chọn không gian tọa độ nào trong `frag`?

| Không gian | Đặc tính khi di chuyển / xoay object | Phù hợp cho |
| --- | --- | --- |
| **World Space (`positionWS`)** | Họa tiết cố định theo bản đồ; vật thể đi xuyên qua vùng hiệu ứng | Mực nước, sương mù theo độ cao, vòng cảnh báo AoE, triplanar địa hình |
| **Object Space (`positionOS`)** | Họa tiết dính chặt vào mesh, xoay/dời theo Transform | Gradient dọc thân nhân vật, cắt mặt cắt cục bộ không phụ thuộc UV |
| **UV Space (`uv`)** | Bám theo bản trải 2D của artist | Texture map, decal, thanh UI, chi tiết bám đúng bề mặt phức tạp |

## Lưu ý về hiệu năng và răng cưa trong Fragment Shader

- **Chi phí tỉ lệ với số pixel (overdraw)**: một phép tính đặt trong `vert` chỉ chạy vài trăm đến vài nghìn lần, nhưng đặt trong `frag` có thể chạy hàng triệu lần. Những gì tính được ở đỉnh và chấp nhận nội suy tuyến tính thì nên đẩy ngược lên `vert`.
- **Răng cưa từ `step`**: hàm `step(0.5, frac(...))` cắt cứng 0/1 nên khi nhìn ở góc nghiêng hoặc từ xa sẽ xuất hiện aliasing (nhấp nháy đường sọc). Trong shader production, ta thường thay `step` bằng `smoothstep` có độ rộng viền dựa trên đạo hàm màn hình `fwidth(diag)` để giữ cạnh sắc mà vẫn mịn ở xa.

Nếu muốn xem cách tổ chức một fragment shader hoàn chỉnh cho shading cách điệu (nhiều bậc bóng, specular, rim light) trong URP, xem thêm bài breakdown [Shader Toon trong URP](/lab/shader-toon-urp). Trang tiếp theo trong series: [Properties và CBUFFER](/docs/hlsl/properties) hoặc tìm hiểu tọa độ 2D ở [Texture và UV](/docs/hlsl/texture-va-uv).
