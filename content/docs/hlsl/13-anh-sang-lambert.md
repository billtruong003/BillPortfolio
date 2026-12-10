---
title: "Ánh sáng Lambert trong shader URP và toon hai bậc"
description: "Tính ánh sáng khuếch tán Lambert trong Unity 6 URP bằng TransformObjectToWorldNormal, GetMainLight và dot(N, L), rồi chuyển sang cel-shading bằng step và smoothstep."
section: "Hiệu ứng"
order: 13
tags: ["shader", "lambert", "ánh sáng", "toon", "normal"]
---

Hello anh em, Bill trở lại rồi nhé. Từ đầu series tới giờ tụi mình toàn làm việc với Unlit shader, tức là tô thẳng màu ra màn hình mà không tương tác gì với hệ thống đèn trong scene cả. Bài này sẽ là bước ngoặt khá thú vị: tụi mình đưa ánh sáng thật của URP vào shader bằng mô hình **Lambert**, rồi biến tấu nhanh sang phong cách **toon hai bậc** cực kỳ quen thuộc trong game.

## Chuyển Normal sang World Space và chuẩn hóa lại

Mỗi đỉnh mesh lưu sẵn một vector pháp tuyến `normalOS : NORMAL` có độ dài `1` trong Object Space, trong khi dữ liệu đèn URP trả về lại nằm ở World Space. Muốn so sánh hai vector này, bước bắt buộc đầu tiên là biến đổi normal sang World Space ngay trong vertex shader:

```hlsl
// Trong vert
output.normalWS = TransformObjectToWorldNormal(input.normalOS);
```

Nếu quên bước này mà tính thẳng bằng `normalOS`, vùng sáng sẽ bị dán cứng vào mesh: xoay nhân vật đi hướng khác nhưng mảng sáng tối vẫn xoay theo nhân vật thay vì giữ cố định theo đèn.

Thêm một chi tiết nhỏ: sau khi đi qua bước nội suy tam giác của rasterizer, độ dài `input.normalWS` ở từng pixel sẽ bị ngắn hơn `1` (rất dễ thấy trên mesh low-poly). Anh em cứ gọi `normalize(input.normalWS)` đầu hàm `frag` trước khi tính `dot` để bề mặt không bị loang độ sáng.

## Đọc Main Light trong URP và công thức Lambert

URP dọn sẵn hàm `GetMainLight()` trong `Lighting.hlsl`. Struct `Light` trả về có hai trường tụi mình cần nhất cho ánh sáng khuếch tán (diffuse) cơ bản:

- `mainLight.direction`: vector đơn vị chỉ hướng **từ bề mặt về phía đèn** (Directional Light chính của scene).
- `mainLight.color`: màu đèn đã nhân sẵn cường độ (Intensity).

Tích vô hướng `dot(N, L)` trả về `1` khi bề mặt vuông góc hướng thẳng về đèn, `0` khi tia sáng lướt song song mặt phẳng, và giá trị âm khi quay lưng lại. Kẹp phần âm về `0` bằng `saturate`:

```hlsl
Light mainLight = GetMainLight();
half ndotl = saturate(dot(normalWS, mainLight.direction));
```

## Shader hoàn chỉnh: Simple Lambert

```hlsl
Shader "Docs/SimpleLambert"
{
    Properties
    {
        [MainColor] _BaseColor ("Base Color", Color) = (0.9, 0.6, 0.3, 1)
        _AmbientColor ("Ambient Color", Color) = (0.15, 0.15, 0.2, 1)
    }

    SubShader
    {
        Tags { "RenderType"="Opaque" "RenderPipeline"="UniversalPipeline" }

        Pass
        {
            Name "ForwardLit"
            Tags { "LightMode"="UniversalForward" }

            HLSLPROGRAM
            #pragma vertex vert
            #pragma fragment frag
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Lighting.hlsl"

            struct Attributes
            {
                float4 positionOS : POSITION;
                float3 normalOS   : NORMAL;
            };

            struct Varyings
            {
                float4 positionCS : SV_POSITION;
                float3 normalWS   : TEXCOORD0;
            };

            CBUFFER_START(UnityPerMaterial)
                half4 _BaseColor;
                half4 _AmbientColor;
            CBUFFER_END

            Varyings vert(Attributes input)
            {
                Varyings output;
                output.positionCS = TransformObjectToHClip(input.positionOS.xyz);
                output.normalWS = TransformObjectToWorldNormal(input.normalOS);
                return output;
            }

            half4 frag(Varyings input) : SV_Target
            {
                float3 normalWS = normalize(input.normalWS);
                Light mainLight = GetMainLight();

                half ndotl = saturate(dot(normalWS, mainLight.direction));
                half3 diffuse = _BaseColor.rgb * mainLight.color * ndotl;
                half3 ambient = _BaseColor.rgb * _AmbientColor.rgb;

                return half4(diffuse + ambient, 1);
            }
            ENDHLSL
        }
    }
}
```

Có ba điều kiện anh em cần giữ chuẩn để shader Lit chạy êm trong URP 17:

1. Include `Lighting.hlsl` **sau** `Core.hlsl`, vì `Lighting.hlsl` dựa vào các macro và ma trận đã khai báo sẵn trong `Core.hlsl`.
2. Pass phải gắn `Tags { "LightMode"="UniversalForward" }` để URP nhận diện đây là Forward Lit pass và nạp đúng buffer ánh sáng.
3. `_AmbientColor` đang tạm thay cho ánh sáng môi trường (nếu muốn lấy thẳng Spherical Harmonics từ Skybox/Environment Lighting của scene, anh em có thể đổi sang gọi `SampleSH(normalWS)`).

Lưu ý nhỏ là bản gọn này chưa nhận bóng đổ (Shadow Map) và chưa duyệt đèn phụ (Point/Spot Light), mấy phần đó sẽ cần bổ sung `#pragma multi_compile` cho shadow cascade và vòng lặp `GetAdditionalLight`.

Anh em kéo chuột xoay thử quả cầu 3D chạy GLSL ngay bên dưới (logic `dot(N, L)` y hệt `SimpleLambert` ở trên) để quan sát dải ánh sáng khuếch tán chuyển mượt từ vùng sáng sang tối:

<div class="glsl-embed" data-demo="hlsl-13-lambert-toon" data-step="1"></div>

## Chuyển sang Toon / Cel-Shading

Thay vì để `ndotl` chuyển mượt từ `0` đến `1`, cel-shading cắt dải sáng thành hai bậc rõ rệt. Dùng `step` sẽ cho đường cắt sắc tuyệt đối nhưng dễ lộ răng cưa ở góc nghiêng; đổi qua `smoothstep` với một khoảng chuyển rất hẹp (`_Smoothness` tầm `0.01` đến `0.03`) sẽ giữ được chất anime mà mép bóng vẫn mịn mắt:

```hlsl
// Properties thêm
_ShadowColor ("Shadow Color", Color) = (0.45, 0.35, 0.5, 1)
_Threshold ("Threshold", Range(0, 1)) = 0.3
_Smoothness ("Edge Smoothness", Range(0.001, 0.1)) = 0.02

// CBUFFER thêm
half4 _ShadowColor;
half  _Threshold;
half  _Smoothness;

// Trong frag
half4 frag(Varyings input) : SV_Target
{
    float3 normalWS = normalize(input.normalWS);
    Light mainLight = GetMainLight();

    half ndotl = saturate(dot(normalWS, mainLight.direction));
    half lit = smoothstep(_Threshold - _Smoothness, _Threshold + _Smoothness, ndotl);

    half3 shadowTint = _BaseColor.rgb * _ShadowColor.rgb;
    half3 col = lerp(shadowTint, _BaseColor.rgb, lit) * mainLight.color;
    return half4(col, 1);
}
```

Nhân vùng tối với một `_ShadowColor` hơi ngả tím hoặc xanh lạnh thay vì chỉ nhân hệ số xám giúp bề mặt toon giữ được độ trong trẻo giống tranh vẽ hơn nhiều.

Kéo chuột xoay quả cầu 3D và thử chỉnh `_Threshold` cùng `_Smoothness` trên bản render GLSL bên dưới để cảm nhận ngay sự khác biệt khi cắt bậc cel-shading:

<div class="glsl-embed" data-demo="hlsl-13-lambert-toon" data-step="2"></div>

## Xem bản Toon production đầy đủ

Nếu anh em muốn xem cách nâng cấp từ khung Lambert gọn này lên một shader nhân vật hoàn chỉnh (có shadow receiving, additional lights, rim light, specular sắc nét và outline), cứ mở bài breakdown [Shader Toon URP](/lab/shader-toon-urp) xem kỹ nhé. Còn trong bộ nhập môn này, tụi mình sang tiếp phần [Shader trong suốt](/docs/hlsl/trong-suot)!
