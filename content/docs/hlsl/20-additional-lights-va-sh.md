---
title: "Additional Lights, Forward+ và SampleSH Ambient trong URP 17"
description: "Duyệt toàn bộ Point Light và Spot Light trong Unity 6 URP 17 bằng GetAdditionalLightsCount, GetAdditionalLight, LIGHT_LOOP_BEGIN cho Forward+ và thay màu ambient cứng bằng SampleSH(normalWS)."
section: "Ánh sáng & Bề mặt"
order: 20
tags: ["shader", "additional lights", "forward+", "spherical harmonics", "urp"]
---

Hello anh em! Đến thời điểm này shader tự viết của tụi mình đã có đủ Lambert, Fresnel, Specular, Normal Map và bóng đổ cho đèn mặt trời chính. Nhưng thử đặt nhân vật vào một căn phòng tối rồi thắp thêm vài ngọn đuốc Point Light hay đèn pin Spot Light xem: mặt tối của khối vẫn đen kịt như chưa hề có ngọn đèn phụ nào xung quanh.

Nhìn demo bước 1 bên dưới là thấy ngay vấn đề: khi chỉ có duy nhất `GetMainLight()` và chưa có ánh sáng môi trường, toàn bộ nửa khuất nắng chìm nghỉm vào màu đen tuyệt đối.

<div class="glsl-embed" data-demo="hlsl-20-additional-lights" data-step="0"></div>

Bài này tụi mình giải quyết gọn cả hai mảnh ghép cuối cùng của khối chiếu sáng trong Unity 6 URP 17: **duyệt hệ thống đèn phụ (Additional Lights)** và **đọc ánh sáng bầu trời/môi trường thật từ Skybox bằng `SampleSH`**.

## Bật Additional Lights và duyệt đèn phụ trong URP

Trong URP, `GetMainLight()` chỉ trả về **duy nhất một Directional Light** sáng nhất scene. Mọi Point Light, Spot Light và các Directional Light phụ còn lại đều nằm trong danh sách **Additional Lights**.

Để shader biên dịch nhánh hỗ trợ đèn phụ (cả đổ bóng đèn phụ nếu cần), anh em thêm bộ `#pragma` này vào Pass `ForwardLit`:

```hlsl
#pragma multi_compile _ _ADDITIONAL_LIGHTS_VERTEX _ADDITIONAL_LIGHTS
#pragma multi_compile_fragment _ _ADDITIONAL_LIGHT_SHADOWS
#pragma multi_compile _ _FORWARD_PLUS
```

Sau đó, trong Fragment Shader, tụi mình bọc vòng lặp bên trong `#if defined(_ADDITIONAL_LIGHTS)` để GPU không phải chạy code dư thừa ở những scene không bật đèn phụ. Với Forward Rendering truyền thống, hai hàm cốt lõi là:

- `GetAdditionalLightsCount()`: trả về số lượng đèn phụ ảnh hưởng lên object hiện tại (tối đa 8 đèn per-object trong Forward).
- `GetAdditionalLight(lightIndex, positionWS, shadowMask)`: trả về struct `Light` đầy đủ gồm `direction`, `color`, `distanceAttenuation` (suy giảm theo khoảng cách và góc nón Spot Light) và `shadowAttenuation`.

```hlsl
half3 addLightsDiffuse = 0;
#if defined(_ADDITIONAL_LIGHTS)
    uint lightCount = GetAdditionalLightsCount();
    half4 shadowMask = half4(1, 1, 1, 1); // Dùng unity_ProbesOcclusion nếu có Shadowmask baked

    for (uint i = 0u; i < lightCount; ++i)
    {
        Light light = GetAdditionalLight(i, input.positionWS, shadowMask);
        half ndotl = saturate(dot(normalWS, light.direction));
        half atten = light.distanceAttenuation * light.shadowAttenuation;
        addLightsDiffuse += light.color * (ndotl * atten);
    }
#endif
```

Điểm sướng nhất khi viết trên URP là anh em không cần tự viết công thức khoảng cách nghịch đảo hay góc cắt hình nón của Spot Light. Mọi thứ đã được URP tính sạch và gói gọn trong `light.distanceAttenuation`.

## Lưu ý cực quan trọng cho Unity 6 URP 17: hỗ trợ Forward+

Từ Unity 6, rất nhiều dự án mới chọn **Forward+** làm Rendering Path mặc định thay cho Forward truyền thống, vì Forward+ bỏ giới hạn 8 đèn mỗi object bằng cách chia màn hình thành các cụm (clustered lighting).

Nếu anh em viết vòng `for (uint i = 0; i < GetAdditionalLightsCount(); ++i)` theo kiểu cũ thì **khi bật Forward+, đèn phụ sẽ không sáng hoặc bị thiếu đèn**!

Cách viết chuẩn mực nhất trong URP 17 để chạy trơn tru trên **cả Forward lẫn Forward+** là chuẩn bị một biến `InputData` gọn (chỉ cần điền `positionWS` và `normalizedScreenSpaceUV`) rồi dùng bộ macro **`LIGHT_LOOP_BEGIN` / `LIGHT_LOOP_END`** có sẵn của URP:

```hlsl
half3 addLightsDiffuse = 0;
#if defined(_ADDITIONAL_LIGHTS)
    InputData inputData = (InputData)0;
    inputData.positionWS = input.positionWS;
    inputData.normalizedScreenSpaceUV = GetNormalizedScreenSpaceUV(input.positionCS);

    uint pixelLightCount = GetAdditionalLightsCount();
    half4 shadowMask = half4(1, 1, 1, 1);

    LIGHT_LOOP_BEGIN(pixelLightCount)
        Light light = GetAdditionalLight(lightIndex, input.positionWS, shadowMask);
        half ndotl = saturate(dot(normalWS, light.direction));
        half atten = light.distanceAttenuation * light.shadowAttenuation;
        addLightsDiffuse += light.color * (ndotl * atten);
    LIGHT_LOOP_END
#endif
```

Anh em để ý tên biến `lightIndex` bên trong khối `LIGHT_LOOP_BEGIN` / `LIGHT_LOOP_END`: đây là biến chỉ số do chính macro tự khai báo, nên ta truyền thẳng `lightIndex` vào `GetAdditionalLight`. Khi project dùng Forward, macro bung ra thành vòng `for` thông thường; khi đổi sang Forward+, nó tự động duyệt đúng danh sách đèn trong cluster của pixel hiện tại. Một đoạn code, chạy mượt cả hai pipeline!

Xem thử hiệu ứng bước 2 khi cộng thêm một Point Light xanh lam xoay quanh quả cầu: mặt tối lập tức có chiều sâu và phản ứng linh hoạt theo khoảng cách đèn.

<div class="glsl-embed" data-demo="hlsl-20-additional-lights" data-step="1"></div>

## Thay màu Ambient cứng bằng `SampleSH(normalWS)`

Ở các bài trước, tụi mình hay cộng tạm một biến `_AmbientColor` cố định vào vùng tối để mesh đỡ đen kịt. Cách đó nhanh, nhưng chỉ cần artist đổi Skybox từ buổi trưa xanh trong sang hoàng hôn cam rực, vật thể tự viết sẽ lệch tông liền vì `_AmbientColor` đứng yên.

Unity đã nén sẵn toàn bộ ánh sáng môi trường của Skybox (hoặc Light Probe tại vị trí object) thành các hệ số toán học gọn nhẹ gọi là **Spherical Harmonics (SH)**. Để đọc nó trong HLSL URP, anh em chỉ tốn đúng một dòng lệnh:

```hlsl
half3 ambientSH = SampleSH(normalWS);
```

- Các bề mặt hướng lên trời (`normalWS.y > 0`) tự động hứng tông xanh da trời hoặc màu đỉnh Skybox.
- Các bề mặt hướng xuống đất (`normalWS.y < 0`) tự động ăn ánh sáng phản xạ trầm ấm từ mặt đất.
- Khi đi qua khu vực có đặt **Light Probe Group**, `SampleSH` tự nội suy luôn màu ánh sáng gián tiếp của căn phòng đó.

Bật bước 3 ở demo dưới đây để thấy khi kết hợp đủ cả ba lớp (**Main Light + Point Light + SH Ambient**), hình khối trông tròn trịa và sống động hơn hẳn:

<div class="glsl-embed" data-demo="hlsl-20-additional-lights" data-step="2"></div>

## Shader hoàn chỉnh: Multi-Light Forward+ & Spherical Harmonics

```hlsl
Shader "Docs/AdditionalLightsAndSH"
{
    Properties
    {
        [MainColor] _BaseColor ("Base Color", Color) = (0.88, 0.64, 0.38, 1)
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

            #pragma multi_compile _ _MAIN_LIGHT_SHADOWS _MAIN_LIGHT_SHADOWS_CASCADE _MAIN_LIGHT_SHADOWS_SCREEN
            #pragma multi_compile _ _ADDITIONAL_LIGHTS_VERTEX _ADDITIONAL_LIGHTS
            #pragma multi_compile_fragment _ _ADDITIONAL_LIGHT_SHADOWS
            #pragma multi_compile_fragment _ _SHADOWS_SOFT
            #pragma multi_compile _ _FORWARD_PLUS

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
                float3 positionWS : TEXCOORD0;
                float3 normalWS   : TEXCOORD1;
            };

            CBUFFER_START(UnityPerMaterial)
                half4 _BaseColor;
            CBUFFER_END

            Varyings vert(Attributes input)
            {
                Varyings output;
                VertexPositionInputs posInputs = GetVertexPositionInputs(input.positionOS.xyz);
                output.positionCS = posInputs.positionCS;
                output.positionWS = posInputs.positionWS;
                output.normalWS   = TransformObjectToWorldNormal(input.normalOS);
                return output;
            }

            half4 frag(Varyings input) : SV_Target
            {
                float3 normalWS = normalize(input.normalWS);

                // 1. Main Light + Shadow
                float4 shadowCoord = TransformWorldToShadowCoord(input.positionWS);
                Light mainLight = GetMainLight(shadowCoord);
                half mainNdotL = saturate(dot(normalWS, mainLight.direction));
                half3 lighting = mainLight.color * (mainNdotL * mainLight.shadowAttenuation);

                // 2. Additional Lights (chạy tốt cả Forward lẫn Forward+)
                #if defined(_ADDITIONAL_LIGHTS)
                    InputData inputData = (InputData)0;
                    inputData.positionWS = input.positionWS;
                    inputData.normalizedScreenSpaceUV = GetNormalizedScreenSpaceUV(input.positionCS);

                    uint pixelLightCount = GetAdditionalLightsCount();
                    half4 shadowMask = half4(1, 1, 1, 1);

                    LIGHT_LOOP_BEGIN(pixelLightCount)
                        Light addLight = GetAdditionalLight(lightIndex, input.positionWS, shadowMask);
                        half addNdotL = saturate(dot(normalWS, addLight.direction));
                        half addAtten = addLight.distanceAttenuation * addLight.shadowAttenuation;
                        lighting += addLight.color * (addNdotL * addAtten);
                    LIGHT_LOOP_END
                #endif

                // 3. Spherical Harmonics Ambient từ Skybox / Light Probe
                half3 ambient = SampleSH(normalWS);

                half3 finalColor = _BaseColor.rgb * (lighting + ambient);
                return half4(finalColor, 1.0);
            }
            ENDHLSL
        }

        UsePass "Universal Render Pipeline/Lit/ShadowCaster"
    }
}
```

Mẹo tối ưu cho các project mobile: nếu nhân vật hay prop dùng phong cách low-poly, anh em hoàn toàn có thể gọi `SampleSHVertex(normalWS)` ngay trong **Vertex Shader** rồi nội suy màu SH sang Fragment (URP Lit cũng có nhánh làm như vậy khi không dùng Normal Map), giảm được kha khá phép tính nhân ma trận đa thức trên mỗi pixel.

Vậy là tụi mình đã hoàn thành trọn vẹn chặng **Ánh sáng & Bề mặt** trong Unity 6 URP 17! Từ bài tiếp theo, tụi mình sẽ bước sang thế giới sáng tạo cực kỳ thú vị của **Hiệu ứng & Procedural**, mở màn bằng kỹ thuật tự tạo vân mây, khói và sóng nước không cần đến một tấm ảnh nào trong [Noise, FBM và Voronoi trong HLSL](/docs/hlsl/noise-fbm-va-voronoi)!
