---
title: "Màu và gradient trong shader: lerp theo UV và tint"
description: "Các phép toán pha màu trong không gian Linear của URP, tạo gradient theo UV bằng lerp và pow, và kỹ thuật nhân tint lên texture."
section: "Texture"
order: 11
tags: ["shader", "gradient", "lerp", "tint", "màu"]
---

Trong fragment shader, màu sắc là một vector 3 hoặc 4 số thực (`half3` / `half4`). Với dự án Unity URP tiêu chuẩn (Color Space = Linear), các kênh RGB nằm trong miền `[0, 1]` cho màu thường và có thể lớn hơn `1.0` cho vùng HDR phát sáng (Bloom).

## Các phép toán màu cơ bản

| Phép toán | Công thức HLSL | Hiệu quả hình ảnh | Lưu ý |
|---|---|---|---|
| Cộng (Add) | `a + b` | Tăng độ sáng, hiệu ứng phát sáng hoặc mây phản quang | Dễ vượt quá `1.0` gây cháy trắng (clipping) nếu cộng nhiều lớp |
| Nhân (Multiply) | `a * b` | Nhuộm màu (tint) hoặc làm tối bề mặt | Nhân `(1, 1, 1)` giữ nguyên, nhân `0` ra đen |
| Nội suy (Lerp) | `lerp(a, b, t)` | Chuyển mượt từ màu `a` sang màu `b` theo trọng số `t` | Luôn đảm bảo `t` nằm trong `[0, 1]` (dùng `saturate` nếu cần) |
| Bẻ cong (Power) | `pow(saturate(t), p)` | Dồn dải chuyển màu về một phía | `p > 1` dồn về đầu `0`, `0 < p < 1` kéo rộng đầu `1` |

Muốn trộn đều hai màu đỏ và xanh lam thành tím mà không bị cháy sáng, dùng `lerp(red, blue, 0.5)` thay vì cộng thẳng `red + blue`.

## Gradient theo UV và cách điều khiển đường cong

`lerp(a, b, t)` khi ghép với `input.uv.y` tạo ngay gradient dọc từ đáy lên đỉnh mesh (đổi sang `uv.x` cho gradient ngang):

```hlsl
half t = pow(saturate(input.uv.y), _GradientPower);
half3 col = lerp(_BottomColor.rgb, _TopColor.rgb, t);
```

Nếu dùng `pow(t, _GradientPower)`, nhớ bọc `saturate(input.uv.y)` trước khi đưa vào `pow`. Khi UV có giá trị âm (do nội suy gần mép mesh hoặc lỗi UV authoring), `pow` với cơ số âm có thể sinh ra `NaN` và để lại đốm đen trên màn hình.

## Shader hoàn chỉnh: Phông nền hoàng hôn có lớp mây tint

```hlsl
Shader "Docs/SunsetSky"
{
    Properties
    {
        _BottomColor ("Bottom Color", Color) = (1, 0.55, 0.2, 1)
        _TopColor ("Top Color", Color) = (0.3, 0.15, 0.5, 1)
        _GradientPower ("Gradient Power", Range(0.2, 4)) = 1
        [MainTexture] _MainTex ("Clouds", 2D) = "black" {}
        _CloudTint ("Cloud Tint", Color) = (1, 0.8, 0.9, 1)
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
                float2 uv         : TEXCOORD0;
            };

            struct Varyings
            {
                float4 positionCS : SV_POSITION;
                float2 uv         : TEXCOORD0;
                float2 uvClouds   : TEXCOORD1;
            };

            TEXTURE2D(_MainTex);
            SAMPLER(sampler_MainTex);

            CBUFFER_START(UnityPerMaterial)
                half4 _BottomColor;
                half4 _TopColor;
                half  _GradientPower;
                float4 _MainTex_ST;
                half4 _CloudTint;
            CBUFFER_END

            Varyings vert(Attributes input)
            {
                Varyings output;
                output.positionCS = TransformObjectToHClip(input.positionOS.xyz);
                output.uv = input.uv;                                // giữ UV gốc 0..1 cho gradient
                output.uvClouds = TRANSFORM_TEX(input.uv, _MainTex); // tiling riêng cho texture mây
                return output;
            }

            half4 frag(Varyings input) : SV_Target
            {
                half t = pow(saturate(input.uv.y), _GradientPower);
                half3 sky = lerp(_BottomColor.rgb, _TopColor.rgb, t);

                half3 clouds = SAMPLE_TEXTURE2D(_MainTex, sampler_MainTex, input.uvClouds).rgb;
                sky += clouds * _CloudTint.rgb;

                return half4(sky, 1);
            }
            ENDHLSL
        }
    }
}
```

Điểm quan trọng trong shader trên là tách `output.uv` và `output.uvClouds`. Nếu dùng chung UV đã qua `TRANSFORM_TEX`, mỗi lần tăng Tiling cho texture mây sẽ làm gradient bầu trời bị lặp sọc theo. Ngoài ra, giá trị mặc định `"black"` trên `_MainTex` giúp shader vẫn hiển thị sạch gradient nền ngay cả khi chưa gán texture mây.

## Tint để tái sử dụng asset

Kỹ thuật tint dùng một texture xám trắng (grayscale mask hoặc albedo trung tính) rồi nhân với màu đại diện trong shader. Nhờ đó một bộ texture áo giáp hoặc VFX duy nhất có thể tái sử dụng cho nhiều phe, cấp độ hiếm, hay thuộc tính nguyên tố mà không nhân bản bộ nhớ texture.

```hlsl
half4 tex = SAMPLE_TEXTURE2D(_MainTex, sampler_MainTex, input.uv);

// Nhân cả 4 kênh (alpha của _TeamColor cũng ảnh hưởng độ mờ)
half4 col = tex * _TeamColor;

// Chỉ nhuộm RGB, bảo toàn kênh alpha gốc của texture
tex.rgb *= _TeamColor.rgb;
```

## Bài tập

Viết đoạn code trong `frag` tạo gradient ba màu cho thanh năng lượng theo trục ngang `uv.x`: từ `0` đến `0.5` chuyển từ đỏ sang vàng, từ `0.5` đến `1.0` chuyển từ vàng sang xanh lá. Dùng hai lần `lerp` kết hợp `saturate`, không dùng `if`.

<details>
<summary>Xem đáp án</summary>

```hlsl
half3 red    = half3(0.9, 0.1, 0.1);
half3 yellow = half3(1.0, 0.85, 0.1);
half3 green  = half3(0.2, 0.9, 0.2);

half tFirst  = saturate(input.uv.x * 2.0);        // 0..1 trên nửa trái
half tSecond = saturate(input.uv.x * 2.0 - 1.0);  // 0..1 trên nửa phải

half3 col = lerp(red, yellow, tFirst);
col = lerp(col, green, tSecond);
return half4(col, 1);
```

Trên nửa trái (`uv.x <= 0.5`), `tSecond` bị kẹp về `0` nên lượt `lerp` thứ hai giữ nguyên kết quả của lượt đầu. Sang nửa phải (`uv.x > 0.5`), `tFirst` đã bão hòa ở `1` (màu vàng) và lượt thứ hai pha tiếp từ vàng sang xanh lá.

</details>
