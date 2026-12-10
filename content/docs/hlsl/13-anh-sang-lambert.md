---
title: "Ánh sáng Lambert trong shader URP và toon hai bậc"
description: "Tính ánh sáng khuếch tán Lambert trong Unity 6 URP bằng TransformObjectToWorldNormal, GetMainLight và dot(N, L), rồi chuyển sang cel-shading bằng step và smoothstep."
section: "Hiệu ứng"
order: 13
tags: ["shader", "lambert", "ánh sáng", "toon", "normal"]
---

Các shader trước đây đều là Unlit: xuất màu trực tiếp mà không tương tác với hệ thống đèn của scene. Để bề mặt phản hồi theo hướng sáng trong URP, bước đầu tiên là đưa vector pháp tuyến (normal) về World Space và tính tích vô hướng với đèn chính (mô hình Lambert).

## Chuyển Normal sang World Space và chuẩn hóa lại

Mỗi đỉnh mesh lưu một vector `normalOS : NORMAL` có độ dài `1` trong Object Space. Trong khi đó, dữ liệu đèn URP trả về nằm trong World Space. Muốn so sánh hai vector này, bắt buộc phải biến đổi normal sang World Space ở vertex shader:

```hlsl
// Trong vert
output.normalWS = TransformObjectToWorldNormal(input.normalOS);
```

Nếu tính trực tiếp bằng `normalOS` mà bỏ qua bước này, vùng sáng sẽ bị khóa cứng vào mesh: xoay nhân vật đi hướng khác nhưng bóng sáng vẫn xoay theo nhân vật thay vì giữ cố định theo đèn.

Sau khi qua bước nội suy tam giác của rasterizer, độ dài `input.normalWS` ở mỗi pixel sẽ ngắn hơn `1` (đặc biệt rõ trên mesh low-poly). Luôn gọi `normalize(input.normalWS)` đầu hàm `frag` trước khi tính `dot` để tránh bề mặt bị loang độ sáng.

## Đọc Main Light trong URP và công thức Lambert

URP cung cấp sẵn hàm `GetMainLight()` trong `Lighting.hlsl`. Struct `Light` trả về chứa hai trường quan trọng nhất cho diffuse cơ bản:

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

Ba điều kiện cần giữ đúng để shader Lit hoạt động ổn định trong URP 17:

1. Include `Lighting.hlsl` **sau** `Core.hlsl`, vì `Lighting.hlsl` phụ thuộc các macro và ma trận đã định nghĩa trong `Core.hlsl`.
2. Pass phải có `Tags { "LightMode"="UniversalForward" }` để URP nhận diện đây là Forward Lit pass và gắn đúng buffer ánh sáng.
3. `_AmbientColor` tạm thay cho ánh sáng môi trường (hoặc dùng `SampleSH(normalWS)` nếu muốn lấy thẳng Spherical Harmonics từ Skybox/Environment Lighting của scene).

Lưu ý shader gọn trên chưa nhận bóng đổ (Shadow Map) và chưa duyệt đèn phụ (Point/Spot Light), vốn cần bổ sung `#pragma multi_compile` cho shadow cascade và vòng lặp `GetAdditionalLight`.

## Chuyển sang Toon / Cel-Shading

Thay vì để `ndotl` chuyển mượt từ `0` đến `1`, cel-shading cắt dải sáng thành hai bậc rõ rệt. Dùng `step` sẽ cho ranh giới sắc tuyệt đối nhưng dễ bị răng cưa trên góc nghiêng; thay bằng `smoothstep` với một khoảng chuyển rất hẹp (`_Smoothness` khoảng `0.01` đến `0.03`) sẽ giữ được cảm giác anime mà mép bóng vẫn mịn:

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

Nhân vùng tối với một `_ShadowColor` hơi ngả tím/xanh lạnh thay vì chỉ nhân hệ số xám giúp bề mặt toon giữ được độ trong màu giống tranh vẽ.

## Xem bản Toon production đầy đủ

Để xem cách mở rộng từ khung Lambert này lên một shader nhân vật hoàn chỉnh (có shadow receiving, additional lights, rim light, specular sắc nét và outline), tham khảo bài breakdown [Shader Toon URP](/lab/shader-toon-urp).
