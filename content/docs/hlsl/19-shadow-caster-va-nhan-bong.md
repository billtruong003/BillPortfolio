---
title: "Shadow Caster và nhận bóng đổ (Shadow Map) trong Unity 6 URP 17"
description: "Cách đổ bóng bằng UsePass hoặc custom ShadowCaster pass với ApplyShadowBias, cùng quy trình nhận bóng URP 17 qua multi_compile, TransformWorldToShadowCoord và mainLight.shadowAttenuation."
section: "Ánh sáng & Bề mặt"
order: 19
tags: ["shader", "shadow", "shadow caster", "shadow map", "urp"]
---

Có bao giờ anh em tự viết xong một shader Lit nhìn trên Sphere rất đẹp, đặt nhân vật lên mặt sàn trong scene rồi thấy nó cứ trôi lơ lửng kiểu cắt ghép không? Thủ phạm nằm ở việc vật thể **chưa đổ bóng** xuống môi trường, và bản thân nó cũng **chưa biết đọc Shadow Map** để nhận bóng từ các vật thể khác che nắng.

Nhìn thử khung cảnh bước 1 bên dưới: quả cầu vẫn có ánh sáng Lambert đàng hoàng, nhưng vì không có bóng đổ xuống mặt sàn nên mắt người không đoán được nó đang chạm đất hay đang bay cách đất cả mét.

<div class="glsl-embed" data-demo="hlsl-19-shadows" data-step="0"></div>

Trong URP, bóng đổ được tách thành hai phần hoàn toàn độc lập: **Đổ bóng (Cast Shadows)** và **Nhận bóng (Receive Shadows)**. Anh em cần xử lý đủ cả hai thì shader mới hòa vào hệ thống ánh sáng của scene.

## Phần 1: Đổ bóng (Shadow Caster Pass)

Trước khi vẽ màu ra màn hình, URP đặt một "camera ẩn" ngay tại vị trí Directional Light để vẽ bản đồ độ sâu (**Shadow Map**). Một vật thể chỉ xuất hiện trong bản đồ độ sâu này nếu shader của nó có một Pass mang tag `"LightMode"="ShadowCaster"`.

Anh em có hai cách triển khai tùy độ phức tạp của shader:

### Cách 1: Tái sử dụng nhanh bằng `UsePass`

Nếu vật thể của anh em là khối đặc (Opaque) thông thường, **không** biến dạng đỉnh trong vertex shader (như gió thổi cỏ, sóng nước) và **không** cắt lỗ bằng `clip()` (Alpha Clip / Dissolve), anh em chỉ cần thêm đúng một dòng ngay trong `SubShader` sau Pass `ForwardLit`:

```hlsl
UsePass "Universal Render Pipeline/Lit/ShadowCaster"
```

Cách này siêu gọn, giữ nguyên chuẩn SRP Batcher của URP Lit và tự cập nhật theo các phiên bản URP mới mà anh em không phải viết lại toán học Shadow Bias.

### Cách 2: Tự viết Pass `ShadowCaster` với `ApplyShadowBias`

Khi shader của anh em có **Vertex Displacement** (ví dụ cờ bay, thân cây lắc) hoặc **Alpha Clip** (tán lá, dissolve tan biến), `UsePass` của URP Lit sẽ không biết logic biến dạng hay cắt lỗ riêng của anh em, dẫn tới bóng đổ đứng yên hoặc bị vuông đét. Lúc đó tụi mình phải tự viết một Pass `"LightMode"="ShadowCaster"` ngay trong file shader:

```hlsl
Pass
{
    Name "ShadowCaster"
    Tags { "LightMode"="ShadowCaster" }

    ZWrite On
    ZTest LEqual
    ColorMask 0

    HLSLPROGRAM
    #pragma vertex ShadowVert
    #pragma fragment ShadowFrag

    #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
    #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Shadows.hlsl"

    // Biến global do URP tự truyền vào trong ShadowCaster pass
    float3 _LightDirection;

    struct Attributes
    {
        float4 positionOS : POSITION;
        float3 normalOS   : NORMAL;
    };

    struct Varyings
    {
        float4 positionCS : SV_POSITION;
    };

    Varyings ShadowVert(Attributes input)
    {
        Varyings output;
        float3 positionWS = TransformObjectToWorld(input.positionOS.xyz);
        float3 normalWS   = TransformObjectToWorldNormal(input.normalOS);

        // Đẩy nhẹ điểm theo hướng đèn và pháp tuyến để chống lỗi Shadow Acne (sọc đen loang)
        float4 positionCS = TransformWorldToHClip(ApplyShadowBias(positionWS, normalWS, _LightDirection));

        #if UNITY_REVERSED_Z
            positionCS.z = min(positionCS.z, UNITY_NEAR_CLIP_VALUE);
        #else
            positionCS.z = max(positionCS.z, UNITY_NEAR_CLIP_VALUE);
        #endif

        output.positionCS = positionCS;
        return output;
    }

    half4 ShadowFrag(Varyings input) : SV_Target
    {
        // Nếu có Alpha Clip / Dissolve thì đặt lệnh clip(...) ngay tại đây
        return 0;
    }
    ENDHLSL
}
```

Chi tiết quan trọng nhất ở Pass này là lệnh `ColorMask 0` (chỉ ghi Depth, không tốn băng thông ghi màu) và hàm `ApplyShadowBias(positionWS, normalWS, _LightDirection)`. Hàm này đọc đúng thông số **Depth Bias** và **Normal Bias** anh em chỉnh trên URP Asset để triệt tiêu sọc nhiễu tự đổ bóng lên chính mình (**Shadow Acne**).

## Phần 2: Nhận bóng đổ trong `ForwardLit` (URP 17)

Để bề mặt nhận biết được điểm nào đang bị vật khác che nắng, ta cần khai báo đủ các keyword `#pragma multi_compile` cho URP 17 biết khi nào bật Shadow Map, Cascade Shadow (nhiều tầng bóng gần/xa), Screen Space Shadows và Soft Shadow (lọc mượt PCF):

```hlsl
#pragma multi_compile _ _MAIN_LIGHT_SHADOWS _MAIN_LIGHT_SHADOWS_CASCADE _MAIN_LIGHT_SHADOWS_SCREEN
#pragma multi_compile_fragment _ _SHADOWS_SOFT
```

> Lưu ý ở Unity 6 / URP 17: nếu dự án bật chất lượng Soft Shadow dạng Low/Medium/High, URP dùng tập keyword `_SHADOWS_SOFT` (hoặc thêm `_SHADOWS_SOFT_LOW _SHADOWS_SOFT_MEDIUM _SHADOWS_SOFT_HIGH` nếu muốn hỗ trợ riêng từng mức chất lượng từ URP Asset). Với đa số shader custom tầm trung, giữ `#pragma multi_compile_fragment _ _SHADOWS_SOFT` đã rất gọn về số lượng shader variant.

Sau khi có đủ `#pragma`, quy trình lấy độ bóng trong Fragment Shader chỉ gồm đúng 3 bước:

1. Đổi `positionWS` sang tọa độ mẫu Shadow Map bằng `TransformWorldToShadowCoord(input.positionWS)`.
2. Truyền `shadowCoord` vào `GetMainLight(shadowCoord)` thay vì gọi `GetMainLight()` trống như các bài trước.
3. Nhân cường độ ánh sáng trực tiếp với `mainLight.shadowAttenuation` (`0` = nằm hoàn toàn trong bóng râm, `1` = đón nắng trọn vẹn).

```hlsl
float4 shadowCoord = TransformWorldToShadowCoord(input.positionWS);
Light mainLight = GetMainLight(shadowCoord);

half ndotl = saturate(dot(normalWS, mainLight.direction));
half atten = ndotl * mainLight.shadowAttenuation;
```

Một mẹo nhỏ nhưng cực đáng giá về chất lượng: tính `TransformWorldToShadowCoord` ngay trong **Fragment Shader** (từ `input.positionWS`) thay vì tính trong Vertex Shader rồi nội suy sang Fragment. Khi scene bật **Shadow Cascades** (2 hoặc 4 tầng bóng), tính ở Fragment Shader đảm bảo mỗi pixel chọn đúng tầng cascade chính xác ở đường ranh chuyển giao, không bị lỗi rách bóng khi kéo camera.

Xem trực quan sự khác biệt giữa **Hard Shadow** (lấy 1 mẫu, biên bóng sắc lạnh) và **Soft PCF Shadow** (lấy trung bình nhiều mẫu quanh biên bóng khi bật `_SHADOWS_SOFT`):

<div class="glsl-embed" data-demo="hlsl-19-shadows" data-step="1"></div>

<div class="glsl-embed" data-demo="hlsl-19-shadows" data-step="2"></div>

## Shader URP 17 hoàn chỉnh: vừa đổ bóng, vừa nhận bóng

```hlsl
Shader "Docs/ShadowsURP17"
{
    Properties
    {
        [MainColor] _BaseColor ("Base Color", Color) = (0.92, 0.66, 0.34, 1)
        _ShadowTint ("Shadow Ambient Tint", Color) = (0.14, 0.14, 0.22, 1)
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
            #pragma multi_compile_fragment _ _SHADOWS_SOFT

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
                half4 _ShadowTint;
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

                float4 shadowCoord = TransformWorldToShadowCoord(input.positionWS);
                Light mainLight = GetMainLight(shadowCoord);

                half ndotl = saturate(dot(normalWS, mainLight.direction));
                half shadow = mainLight.shadowAttenuation;

                half3 direct  = _BaseColor.rgb * mainLight.color * (ndotl * shadow);
                half3 ambient = _BaseColor.rgb * _ShadowTint.rgb;

                return half4(direct + ambient, 1.0);
            }
            ENDHLSL
        }

        // Tái sử dụng ShadowCaster chuẩn của URP Lit (đổi sang Pass tự viết nếu có vertex displacement hoặc clip)
        UsePass "Universal Render Pipeline/Lit/ShadowCaster"
    }
}
```

## Mẹo soi nhanh khi bóng đổ nhìn sai trên Scene

- **Mặt sàn xuất hiện sọc vằn đen (Shadow Acne)**: vào URP Asset tăng nhẹ **Normal Bias** (thường tầm `1.0` đến `1.5`) trước khi tăng Depth Bias.
- **Bóng bị tách rời khỏi chân nhân vật (Peter Panning)**: do Depth Bias hoặc Normal Bias kéo quá tay. Giảm nhẹ bias và kiểm tra độ dày mesh (tránh dùng một mặt phẳng đơn quá mỏng làm tường chắn nắng).
- **Vật thể hoàn toàn không nhận bóng dù code đúng**: kiểm tra lại xem Directional Light đã bật **Shadow Type = Soft Shadows / Hard Shadows** chưa, URP Asset đã tick **Cast Shadows** chưa, và cự ly **Max Distance** của bóng có đủ lớn để bao tới vị trí camera hiện tại không.

Cảnh game có bóng đổ của đèn chính rồi, nhưng nếu bước vào hang động hay con hẻm ban đêm có hàng loạt đèn đường Point Light, Spot Light và bầu trời Skybox thì sao? Sang ngay bài [Additional Lights và Spherical Harmonics Ambient](/docs/hlsl/additional-lights-va-sh) để hoàn thiện nốt hệ thống chiếu sáng URP 17 nhé!
