---
title: "Normal Map và ma trận TBN trong Unity 6 URP"
description: "Hiểu bản chất Tangent Space vs World Space, khai báo TANGENT, dùng GetVertexNormalInputs, UnpackNormalScale và TransformTangentToWorld trong HLSL URP 17, cùng lý do phải đặt Texture Type là Normal Map."
section: "Ánh sáng & Bề mặt"
order: 18
tags: ["shader", "normal map", "tbn", "tangent space", "urp"]
---

Anh em để ý mấy bức tường gạch, thân cây hay bộ giáp trong game thường hiện lên từng vết xước, khe rãnh sắc nét tới từng milimet. Thế nhưng bật chế độ Wireframe lên soi lại thì cả mảng tường chỉ có đúng hai tam giác phẳng lì. Đứng sau ảo giác tiết kiệm hàng triệu polygon đó chính là **Normal Map** và hệ tọa độ **Tangent Space**.

Bắt đầu từ điểm xuất phát quen thuộc ở bước 1: khi chỉ dùng `normalWS` lấy từ đỉnh mesh, quả cầu trơn tuột hoàn toàn không có chi tiết vi mô nào ở cấp pixel.

<div class="glsl-embed" data-demo="hlsl-18-normal-tbn" data-step="0"></div>

## Tangent Space vs World Space: vì sao Normal Map có màu xanh tím?

Nếu lưu thẳng vector pháp tuyến bằng **World Space** vào texture, vật thể xoay sang hướng khác hoặc nhân vật gập cánh tay (skinning) là hướng pháp tuyến bị sai lệch ngay lập tức.

Giải pháp là lưu pháp tuyến trong hệ tọa độ riêng dính chặt lên từng điểm bề mặt, gọi là **Tangent Space** (không gian tiếp tuyến), dựng từ ba trục trực giao:

- **T (Tangent)**: trục ngang `X`, đi dọc theo chiều tăng của `UV.x` (hướng sang phải của texture).
- **B (Bitangent)**: trục dọc `Y`, đi dọc theo chiều tăng của `UV.y` (hướng đi lên của texture).
- **N (Normal)**: trục `Z`, đâm vuông góc ra ngoài bề mặt mesh.

Trên một bề mặt phẳng chưa bị gồ ghề, pháp tuyến trỏ thẳng dọc theo trục `Z`, tức là vector `(0, 0, 1)`. Khi đóng gói dải `[-1, 1]` vào ảnh màu `[0, 1]` bằng phép `n * 0.5 + 0.5`, vector `(0, 0, 1)` biến thành `(0.5, 0.5, 1.0)` (RGB `128, 128, 255`), chính là sắc **xanh tím hoa oải hương** đặc trưng anh em luôn thấy trên Normal Map. Các cạnh nghiêng sang trái/phải/trên/dưới sẽ hơi ngả sang hồng, lục hoặc xanh dương nhạt.

Chuyển sang bước 2 để nhìn trực tiếp bản đồ pháp tuyến Tangent Space và kéo `_NormalScale` xem độ nghiêng đậm nhạt ra sao:

<div class="glsl-embed" data-demo="hlsl-18-normal-tbn" data-step="1"></div>

## Dựng ma trận TBN bằng `GetVertexNormalInputs` trong URP 17

Muốn tính `dot(N, L)` với ánh sáng URP (vốn nằm ở World Space), tụi mình cần xoay vector `normalTS` đọc từ texture sang World Space bằng ma trận **TBN** (gồm 3 vector `tangentWS`, `bitangentWS`, `normalWS`).

Trước tiên, trong struct `Attributes`, anh em phải xin thêm dữ liệu `tangentOS` từ mesh:

```hlsl
struct Attributes
{
    float4 positionOS : POSITION;
    float3 normalOS   : NORMAL;
    float4 tangentOS  : TANGENT; // .xyz là hướng tiếp tuyến, .w là dấu (+1 hoặc -1) xử lý UV bị lật gương
    float2 uv         : TEXCOORD0;
};
```

Điểm đáng tiền của URP là anh em không cần tự nhân ma trận hay tự viết `cross(normal, tangent)` thủ công dễ nhầm dấu trái/phải. Hàm `GetVertexNormalInputs(input.normalOS, input.tangentOS)` trong `Core.hlsl` tính trọn gói cả ba trục World Space và xử lý luôn hệ số `tangentOS.w * GetOddNegativeScale()` (trường hợp object bị scale âm như `Scale X = -1`):

```hlsl
VertexNormalInputs normalInputs = GetVertexNormalInputs(input.normalOS, input.tangentOS);
output.normalWS    = normalInputs.normalWS;
output.tangentWS   = normalInputs.tangentWS;
output.bitangentWS = normalInputs.bitangentWS;
```

## Giải nén bằng `UnpackNormalScale` và biến đổi `TransformTangentToWorld`

Sang Fragment Shader, tụi mình lấy mẫu Normal Map, giải nén nó về lại miền `[-1, 1]` kèm cường độ `_BumpScale`, rồi biến đổi sang World Space:

```hlsl
half4 packedNormal = SAMPLE_TEXTURE2D(_BumpMap, sampler_BumpMap, input.uv);
half3 normalTS = UnpackNormalScale(packedNormal, _BumpScale);

half3x3 tbn = half3x3(
    normalize(input.tangentWS),
    normalize(input.bitangentWS),
    normalize(input.normalWS)
);
float3 normalWS = normalize(TransformTangentToWorld(normalTS, tbn));
```

Ghi nhớ nhỏ: `TransformTangentToWorld` nhận ma trận hàng `(tangentWS, bitangentWS, normalWS)` đúng thứ tự trên. Sau khi có `normalWS` mới, anh em đưa nó thẳng vào công thức Lambert và Blinn-Phong như bình thường.

Nhìn sang bước 3 để thấy kết quả khi nhân ma trận TBN: cùng quả cầu trơn ban đầu nhưng từng khối gạch đã nổi gân, đón nắng và lóe specular cực kỳ rõ rệt.

<div class="glsl-embed" data-demo="hlsl-18-normal-tbn" data-step="2"></div>

## Vì sao Texture Type bắt buộc phải chỉnh thành Normal Map?

Rất nhiều anh em kéo file ảnh normal màu xanh tím vào Unity rồi cắm thẳng vào shader mà quên đổi **Texture Type** từ `Default` sang **Normal Map** trong Inspector. Kết quả là bề mặt bị phẳng lỳ, bóng tối bị lệch góc hoặc nổi khối ngược rất kỳ cục.

Lý do nằm ở cách Unity nén texture cho GPU hiện đại:

1. **Tắt sRGB tự động**: Normal Map lưu dữ liệu hướng vector tuyến tính (linear data), không phải màu nhìn bằng mắt. Để `Default` khiến GPU áp dụng giải mã Gamma/sRGB làm cong lệch toàn bộ vector pháp tuyến.
2. **Nén chuyên dụng hai kênh (BC5 / DXT5nm / ASTC)**: Nén ảnh màu thông thường (BC1/BC7 RGB) thường gây vỡ khối vuông (blocking artifact) rất xấu trên ánh sáng bóng. Khi chọn Texture Type là **Normal Map**, Unity chỉ lưu hai thành phần `X` và `Y` ở độ chính xác cao (nén BC5 trên PC/Console, ASTC hoặc DXT5nm trên Mobile).
3. **Tái tạo trục Z bằng toán học**: vì pháp tuyến luôn có độ dài `1`, hàm `UnpackNormalScale` của URP tự đọc hai kênh `X, Y` đúng chuẩn nền tảng đang build, rồi tính lại thành phần `Z = sqrt(saturate(1.0 - x*x - y*y))`. Nếu anh em tự viết `tex.xyz * 2 - 1` thay vì dùng `UnpackNormalScale`, shader sẽ hỏng ngay lập tức trên nền tảng dùng DXT5nm hoặc BC5 vì kênh `Z` không nằm ở kênh Blue nữa!

## Shader Normal Map hoàn chỉnh trong URP 17

Lưu ý giá trị mặc định của property Normal Map trong khối `Properties`: luôn gán `"bump" {}` (không phải `"white" {}`). Khi artist chưa kéo ảnh vào slot `_BumpMap`, Unity tự cấp một texture phẳng `(0, 0, 1)` để bề mặt hiển thị bình thường thay vì lệch hướng.

```hlsl
Shader "Docs/NormalMapLit"
{
    Properties
    {
        [MainTexture] _BaseMap ("Albedo", 2D) = "white" {}
        [MainColor]   _BaseColor ("Base Color", Color) = (0.85, 0.68, 0.48, 1)
        [Normal]      _BumpMap ("Normal Map", 2D) = "bump" {}
        _BumpScale ("Normal Scale", Range(0, 2.5)) = 1.0
        _Gloss ("Gloss", Range(4, 128)) = 32
        _SpecStrength ("Specular Strength", Range(0, 1.5)) = 0.5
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
                float4 tangentOS  : TANGENT;
                float2 uv         : TEXCOORD0;
            };

            struct Varyings
            {
                float4 positionCS  : SV_POSITION;
                float2 uv          : TEXCOORD0;
                float3 positionWS  : TEXCOORD1;
                float3 normalWS    : TEXCOORD2;
                float3 tangentWS   : TEXCOORD3;
                float3 bitangentWS : TEXCOORD4;
            };

            TEXTURE2D(_BaseMap);
            SAMPLER(sampler_BaseMap);
            TEXTURE2D(_BumpMap);
            SAMPLER(sampler_BumpMap);

            CBUFFER_START(UnityPerMaterial)
                float4 _BaseMap_ST;
                half4  _BaseColor;
                half   _BumpScale;
                half   _Gloss;
                half   _SpecStrength;
            CBUFFER_END

            Varyings vert(Attributes input)
            {
                Varyings output;
                VertexPositionInputs posInputs = GetVertexPositionInputs(input.positionOS.xyz);
                VertexNormalInputs normInputs  = GetVertexNormalInputs(input.normalOS, input.tangentOS);

                output.positionCS  = posInputs.positionCS;
                output.positionWS  = posInputs.positionWS;
                output.normalWS    = normInputs.normalWS;
                output.tangentWS   = normInputs.tangentWS;
                output.bitangentWS = normInputs.bitangentWS;
                output.uv          = TRANSFORM_TEX(input.uv, _BaseMap);
                return output;
            }

            half4 frag(Varyings input) : SV_Target
            {
                half3 albedo = SAMPLE_TEXTURE2D(_BaseMap, sampler_BaseMap, input.uv).rgb * _BaseColor.rgb;

                half4 packedNormal = SAMPLE_TEXTURE2D(_BumpMap, sampler_BumpMap, input.uv);
                half3 normalTS = UnpackNormalScale(packedNormal, _BumpScale);

                half3x3 tbn = half3x3(
                    normalize(input.tangentWS),
                    normalize(input.bitangentWS),
                    normalize(input.normalWS)
                );
                float3 normalWS  = normalize(TransformTangentToWorld(normalTS, tbn));
                float3 viewDirWS = GetWorldSpaceNormalizeViewDir(input.positionWS);

                Light mainLight = GetMainLight();
                half rawNdotL = dot(normalWS, mainLight.direction);
                half ndotl    = saturate(rawNdotL);

                float3 halfDir = normalize(mainLight.direction + viewDirWS);
                half spec = pow(saturate(dot(normalWS, halfDir)), _Gloss) * step(0.0, rawNdotL);

                half3 col = albedo * (mainLight.color * ndotl + half3(0.15, 0.15, 0.18))
                          + mainLight.color * spec * _SpecStrength;

                return half4(col, 1.0);
            }
            ENDHLSL
        }
    }
}
```

Mẹo gọn để tối ưu số lượng interpolator (`TEXCOORD`) cho game mobile: anh em hoàn toàn có thể gửi `float4 tangentWS` (lưu dấu `sign` vào kênh `.w`) rồi tính `bitangentWS = cross(normalWS, tangentWS.xyz) * tangentWS.w` ngay trong fragment shader, tiết kiệm hẳn một thanh ghi `TEXCOORD` truyền từ vertex sang fragment.

Tới đây bề mặt vật thể đã cực kỳ chi tiết rồi, nhưng còn thiếu một yếu tố quyết định để vật thể "đứng vững" trên mặt đất: **bóng đổ**. Cùng qua bài [Shadow Caster và Nhận bóng trong URP 17](/docs/hlsl/shadow-caster-va-nhan-bong) nhé!
