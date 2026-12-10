---
title: "Màu và gradient trong shader: lerp theo UV và tint"
description: "Các phép toán pha màu trong không gian Linear của URP, tạo gradient theo UV bằng lerp và pow, và kỹ thuật nhân tint lên texture."
section: "Texture"
order: 11
tags: ["shader", "gradient", "lerp", "tint", "màu"]
---

Trong fragment shader, màu sắc thực chất chỉ là một vector ba hoặc bốn số thực (`half3` / `half4`). Với dự án Unity URP tiêu chuẩn (Color Space = Linear), các kênh RGB nằm trong dải `[0, 1]` cho màu bình thường và có thể lớn hơn `1.0` nếu anh em muốn tạo vùng HDR phát sáng cho Bloom.

## Các phép toán màu cơ bản

| Phép toán | Công thức HLSL | Hiệu quả hình ảnh | Lưu ý |
|---|---|---|---|
| Cộng (Add) | `a + b` | Tăng độ sáng, hiệu ứng phát sáng hoặc mây phản quang | Dễ vượt quá `1.0` gây cháy trắng (clipping) nếu cộng nhiều lớp |
| Nhân (Multiply) | `a * b` | Nhuộm màu (tint) hoặc làm tối bề mặt | Nhân `(1, 1, 1)` giữ nguyên, nhân `0` ra đen |
| Nội suy (Lerp) | `lerp(a, b, t)` | Chuyển mượt từ màu `a` sang màu `b` theo trọng số `t` | Luôn đảm bảo `t` nằm trong `[0, 1]` (dùng `saturate` nếu cần) |
| Bẻ cong (Power) | `pow(saturate(t), p)` | Dồn dải chuyển màu về một phía | `p > 1` dồn về đầu `0`, `0 < p < 1` kéo rộng đầu `1` |

Muốn pha đều đỏ với xanh lam thành tím mà không bị cháy sáng, anh em dùng `lerp(red, blue, 0.5)` thay vì cộng thẳng `red + blue` nhé.

## Gradient theo UV và cách điều khiển đường cong

Ghép `lerp(a, b, t)` với `input.uv.y` là có ngay gradient dọc từ đáy lên đỉnh mesh (đổi sang `uv.x` là thành gradient ngang):

```hlsl
half t = pow(saturate(input.uv.y), _GradientPower);
half3 col = lerp(_BottomColor.rgb, _TopColor.rgb, t);
```

Có một mẹo an toàn rất đáng nhớ: trước khi đưa vào `pow(t, _GradientPower)`, nhớ bọc `saturate(input.uv.y)` lại. Nếu UV lỡ mang giá trị âm (do nội suy gần mép mesh hoặc lỗi UV authoring), `pow` với cơ số âm có thể sinh ra `NaN` và để lại mấy đốm đen lì lợm trên màn hình.

Anh em xem nhanh bản render GLSL chạy trực tiếp bên dưới để quan sát dải gradient 2 màu bằng `lerp` (GLSL gọi là `mix`) và thử bấm sang tab Sunset 3 điểm ngay trên widget:

<div class="glsl-embed" data-demo="hlsl-11-color-gradient" data-step="0"></div>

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

Điểm tinh tế trong shader trên là mình tách riêng `output.uv` và `output.uvClouds`. Nếu dùng chung UV đã qua `TRANSFORM_TEX`, mỗi lần tăng Tiling cho texture mây là gradient bầu trời cũng bị lặp sọc theo luôn. Ngoài ra, đặt giá trị mặc định `"black"` trên `_MainTex` giúp shader vẫn hiển thị sạch gradient nền ngay cả khi anh em chưa kéo texture mây vào.

## Tint để tái sử dụng asset

Kỹ thuật tint dùng một texture xám trắng (grayscale mask hoặc albedo trung tính) rồi nhân với màu đại diện ngay trong shader. Nhờ vậy, chỉ cần một bộ texture áo giáp hay VFX duy nhất là anh em tái sử dụng được cho đủ loại phe phái, cấp độ hiếm hay hệ nguyên tố mà không phải nhân bản tốn bộ nhớ texture.

```hlsl
half4 tex = SAMPLE_TEXTURE2D(_MainTex, sampler_MainTex, input.uv);

// Nhân cả 4 kênh (alpha của _TeamColor cũng ảnh hưởng độ mờ)
half4 col = tex * _TeamColor;

// Chỉ nhuộm RGB, bảo toàn kênh alpha gốc của texture
tex.rgb *= _TeamColor.rgb;
```

## Bài tập

Thử viết nhanh đoạn code trong `frag` tạo gradient ba màu cho thanh năng lượng theo trục ngang `uv.x`: từ `0` đến `0.5` chuyển từ đỏ sang vàng, từ `0.5` đến `1.0` chuyển từ vàng sang xanh lá. Dùng hai lần `lerp` kết hợp `saturate`, không dùng `if` nhé.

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

Ngoài cách nối nhiều lượt `lerp`, anh em có thể xem thêm kỹ thuật Cosine Palette tạo dải đa sắc mượt mà chỉ bằng một dòng toán `cos` trong khung GLSL chạy trực tiếp bên dưới:

<div class="glsl-embed" data-demo="hlsl-11-color-gradient" data-step="2"></div>

Làm chủ màu sắc với texture xong rồi, tụi mình sang nhóm hiệu ứng động với bài [Thời gian và chuyển động](/docs/hlsl/thoi-gian-va-chuyen-dong) nhé!
