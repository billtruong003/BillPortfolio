---
title: "Depth Texture và Soft Edge trong URP: khói mềm và bọt sóng chạm bờ"
description: "Cách bật và đọc _CameraDepthTexture trong Unity 6 URP 17 bằng DeclareDepthTexture.hlsl, GetNormalizedScreenSpaceUV, SampleSceneDepth và LinearEyeDepth để làm soft particles và bọt nước ven bờ."
section: "Hiệu ứng & Procedural"
order: 24
tags: ["shader", "depth texture", "soft particles", "water", "foam", "urp"]
---

Có một lỗi thị giác nhìn phát là nhận ra ngay game còn non tay: thả một đám khói VFX bay sát mặt đất hoặc đặt một mặt hồ nước cắt qua tảng đá, chỗ giao nhau hiện lên một đường cắt thẳng băng, cứng đơ như bị dao lam rạch ngang.

Nhìn trực quan ở bản mô phỏng dưới đây để thấy rõ cảm giác giả tạo của giao cắt cứng khi shader mặt nước hoàn toàn "mù" về khoảng cách tới tảng đá phía sau:

<div class="glsl-embed" data-demo="hlsl-24-depth-soft-edge" data-step="0"></div>

Để làm mờ mép khói (**Soft Particles**) hay vẽ dải bọt trắng vỗ quanh hòn đá (**Shoreline Foam**), shader trong suốt cần biết một thông tin duy nhất: *từ bề mặt nước/khói đang vẽ, còn cách vật thể đặc nằm ngay phía sau nó bao nhiêu mét nữa?* Câu trả lời nằm trong **Camera Depth Texture**.

## Bước 1: Bật Depth Texture trong cấu hình URP

URP không tự động xuất `_CameraDepthTexture` nếu anh em chưa yêu cầu, vì việc copy depth buffer tốn thêm băng thông trên mobile. Trước khi viết một dòng HLSL nào, hãy bật nó ở đúng hai chỗ sau:

1. Chọn file **Universal Render Pipeline Asset** đang dùng trong `Project Settings > Graphics` (hoặc `Quality`), tích vào mục **Depth Texture**.
2. Kiểm tra trên **Main Camera**: mục `Rendering > Depth Texture` để mặc định là **Use Pipeline Settings** (hoặc bật **On** nếu chỉ muốn kích hoạt riêng cho camera đó).

Một nguyên tắc sống còn cần nhớ: **vật thể đọc Depth Texture bắt buộc phải là Transparent (`"Queue"="Transparent"`, `ZWrite Off`)**. Lý do rất đơn giản: URP chụp `_CameraDepthTexture` ngay sau khi vẽ xong toàn bộ nhóm `Opaque` và `AlphaTest`, trước khi bước vào hàng đợi `Transparent`. Nếu anh em đặt shader ở queue `Geometry` (Opaque), nó sẽ không đọc được độ sâu hợp lệ của chính khung cảnh phía sau đâu.

## Bước 2: Lấy Screen UV và tính hiệu độ sâu `depthDiff`

Trong Unity 6 URP 17, toàn bộ khai báo `_CameraDepthTexture` và hàm lấy mẫu đa nền tảng (kể cả VR/XR Single-Pass Instanced) đã được đóng gói sẵn trong `DeclareDepthTexture.hlsl`. Anh em không cần tự khai báo `TEXTURE2D(_CameraDepthTexture)` bằng tay nữa.

```hlsl
#include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
#include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/DeclareDepthTexture.hlsl"
```

### Chọn `GetNormalizedScreenSpaceUV` hay `ComputeScreenPos`?

Có hai cách quen thuộc để lấy tọa độ UV màn hình `[0, 1]` của pixel đang vẽ:

- **Cách gọn nhất trong URP (khuyên dùng):** Gọi trực tiếp `GetNormalizedScreenSpaceUV(input.positionCS)` ngay trong fragment shader. Bởi `SV_POSITION` khi vào tới `frag` đã là tọa độ pixel màn hình rồi, URP tự chia cho `_ScaledScreenParams.xy` và xử lý luôn tỉ lệ Dynamic Resolution.
- **Cách truyền thống qua Vertex Shader:** Tính `output.screenPos = ComputeScreenPos(output.positionCS)` trong `vert`, sang `frag` thì chia phối cảnh `float2 screenUV = input.screenPos.xy / input.screenPos.w`. Cách này tiện nếu anh em đã sẵn cần `screenPos.w` (chính là độ sâu tuyến tính của bề mặt theo trục nhìn camera).

### Đổi Raw Depth sang đơn vị mét với `LinearEyeDepth`

Giá trị đọc ra từ `SampleSceneDepth(screenUV)` là độ sâu phi tuyến tính (nén cực dày ở gần camera, thưa dần ra xa) và còn bị đảo chiều `1 -> 0` trên DirectX/Metal/Vulkan (Reversed-Z). Anh em tuyệt đối đừng lấy số raw đó đi trừ trực tiếp.

Hãy quy cả hai độ sâu về cùng một thước đo tuyến tính tính bằng **mét tính từ mặt phẳng camera** (Eye Space Depth):

```hlsl
// 1. Lấy UV màn hình chuẩn hóa [0, 1]
float2 screenUV = GetNormalizedScreenSpaceUV(input.positionCS);

// 2. Đọc độ sâu của vật thể Opaque nằm phía sau (đơn vị: mét)
float rawSceneDepth = SampleSceneDepth(screenUV);
float sceneEyeDepth = LinearEyeDepth(rawSceneDepth, _ZBufferParams);

// 3. Độ sâu của chính pixel mặt nước/khói đang vẽ (đơn vị: mét)
// input.positionCS.w trong frag chính là linear eye depth ở camera Perspective
float surfaceEyeDepth = input.positionCS.w;
// Nếu cần hỗ trợ cả Camera Orthographic, dùng:
// float surfaceEyeDepth = LinearEyeDepth(input.positionCS.z, _ZBufferParams);

// 4. Khoảng cách thực giữa bề mặt đang vẽ và vật cản phía sau
float depthDiff = sceneEyeDepth - surfaceEyeDepth;
```

Sau khi chia `depthDiff` cho độ rộng mong muốn `_FoamDepth` và kẹp bằng `saturate`:

- Ngay vạch giao nhau với đá/tường: `depthDiff ≈ 0` (màu đen).
- Càng đi ra vùng nước sâu hoặc xa mặt đất: giá trị tăng mượt lên `1` (màu trắng).

Kéo thanh trượt `_FoamDepth` ở khung dưới để quan sát dải hiệu độ sâu (Depth Delta) giãn rộng ra xung quanh tảng đá:

<div class="glsl-embed" data-demo="hlsl-24-depth-soft-edge" data-step="1"></div>

## Bước 3: Rẽ hai nhánh ứng dụng: Soft Particles và Stylized Water Foam

Có trong tay `float depthFade = saturate(depthDiff / _SoftDistance);`, anh em mở khóa ngay hai hiệu ứng cực hay:

### 1. Soft Particles (khói, lửa, sương mù không bị cắt góc)

Chỉ cần nhân thêm `depthFade` vào kênh `alpha` cuối cùng của particle:

```hlsl
half4 col = SAMPLE_TEXTURE2D(_BaseMap, sampler_BaseMap, input.uv) * _BaseColor;
half softFade = saturate(depthDiff / max(_SoftDistance, 0.001));
col.a *= softFade;
return col;
```

Khi hạt khói tiến gần mặt đất hay bức tường, `depthDiff` tiến về `0`, alpha mờ dần đi êm ái thay vì cắt một đường sắc lẹm.

### 2. Stylized Water Shoreline Foam (nước nông/sâu + bọt sóng chạm bờ)

Cũng đúng con số `depthDiff` đó, nhưng thay vì làm mờ alpha đơn thuần, tụi mình dùng nó để pha màu nước nông xanh ngọc sang nước sâu xanh thẳm, đồng thời đẩy các vòng sóng bọt trắng dao động theo `_Time.y` quanh đường tiếp giáp:

<div class="glsl-embed" data-demo="hlsl-24-depth-soft-edge" data-step="2"></div>

Dưới đây là shader mặt nước đọc Depth Texture đầy đủ cho Unity 6 URP 17 (chạy mượt với SRP Batcher):

```hlsl
Shader "Docs/DepthWaterFoamURP"
{
    Properties
    {
        _ShallowColor ("Shallow Color", Color) = (0.14, 0.65, 0.70, 0.80)
        _DeepColor ("Deep Color", Color) = (0.03, 0.16, 0.32, 0.96)
        _FoamColor ("Foam Color", Color) = (0.94, 0.99, 1.0, 1.0)
        _ColorDepth ("Color Fade Depth (m)", Range(0.1, 8.0)) = 2.5
        _FoamDepth ("Foam Width (m)", Range(0.05, 2.0)) = 0.65
        _EdgeFade ("Soft Edge Distance (m)", Range(0.01, 0.5)) = 0.08
        _FoamSpeed ("Foam Wave Speed", Float) = 3.0
    }

    SubShader
    {
        Tags
        {
            "RenderType" = "Transparent"
            "Queue" = "Transparent"
            "RenderPipeline" = "UniversalPipeline"
        }

        Pass
        {
            Name "WaterDepthForward"
            Tags { "LightMode" = "UniversalForward" }
            Blend SrcAlpha OneMinusSrcAlpha
            ZWrite Off

            HLSLPROGRAM
            #pragma vertex vert
            #pragma fragment frag
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/DeclareDepthTexture.hlsl"

            struct Attributes
            {
                float4 positionOS : POSITION;
            };

            struct Varyings
            {
                float4 positionCS : SV_POSITION;
                float4 screenPos  : TEXCOORD0;
            };

            CBUFFER_START(UnityPerMaterial)
                half4 _ShallowColor;
                half4 _DeepColor;
                half4 _FoamColor;
                float _ColorDepth;
                float _FoamDepth;
                float _EdgeFade;
                float _FoamSpeed;
            CBUFFER_END

            Varyings vert(Attributes input)
            {
                Varyings output;
                output.positionCS = TransformObjectToHClip(input.positionOS.xyz);
                output.screenPos = ComputeScreenPos(output.positionCS);
                return output;
            }

            half4 frag(Varyings input) : SV_Target
            {
                // Lấy UV màn hình và độ sâu vật thể Opaque phía sau
                float2 screenUV = GetNormalizedScreenSpaceUV(input.positionCS);
                float rawDepth = SampleSceneDepth(screenUV);
                float sceneDepth = LinearEyeDepth(rawDepth, _ZBufferParams);

                // screenPos.w là độ sâu tuyến tính của mặt nước (Perspective camera)
                float surfaceDepth = input.screenPos.w;
                float depthDiff = max(sceneDepth - surfaceDepth, 0.0);

                // Pha màu từ vùng nước nông sang vùng nước sâu
                half colorFactor = saturate(depthDiff / max(_ColorDepth, 0.001));
                half4 waterCol = lerp(_ShallowColor, _DeepColor, colorFactor);

                // Tính dải bọt sóng vỗ gần bờ
                half foamRatio = saturate(depthDiff / max(_FoamDepth, 0.001));
                half wave = sin(foamRatio * 16.0 - _Time.y * _FoamSpeed) * 0.5h + 0.5h;
                half rippleFoam = smoothstep(0.62h, 0.78h, wave * (1.0h - foamRatio));
                half contactFoam = 1.0h - smoothstep(0.0h, 0.18h, foamRatio);
                half foamMask = saturate(rippleFoam + contactFoam);

                half3 finalRgb = lerp(waterCol.rgb, _FoamColor.rgb, foamMask);

                // Làm mềm cực nhẹ ngay rìa tiếp xúc để tránh răng cưa giao cắt
                half softAlpha = saturate(depthDiff / max(_EdgeFade, 0.001));
                half finalAlpha = lerp(waterCol.a, 1.0h, foamMask) * softAlpha;

                return half4(finalRgb, finalAlpha);
            }
            ENDHLSL
        }
    }
}
```

## Ba điều hay bị bỏ quên khi làm việc với Depth Texture

1. **Camera Orthographic (game 2.5D / isometric):** Ở camera Orthographic, `LinearEyeDepth` chỉ đúng với Perspective. Nếu game dùng Orthographic, anh em cần kiểm tra nhánh `unity_OrthoParams.w > 0.5` và nội suy tuyến tính trực tiếp theo `_ProjectionParams.y` (Near) và `_ProjectionParams.z` (Far), nhớ lật ngược `rawDepth = 1.0 - rawDepth` khi `UNITY_REVERSED_Z` được bật.
2. **Độ sâu tính theo tia nhìn camera (View Z), không phải khoảng cách thẳng đứng (World Y):** Khi camera nhìn là là sát mặt nước, `sceneDepth - surfaceDepth` sẽ lớn hơn thực tế chiều sâu nước, khiến dải bọt bị co hẹp lại. Trong bản nước hoàn chỉnh, người ta hay khôi phục tọa độ `WorldPosition` từ Depth (bằng `ComputeWorldSpacePosition`) rồi trừ trực tiếp `waterPosWS.y - scenePosWS.y` để chiều sâu chuẩn xác ở mọi góc quay camera.
3. **Vật cản bán trong suốt không nằm trong Depth Texture:** Nếu tảng đá dưới nước lại đang dùng material Transparent (`ZWrite Off`), mặt nước sẽ không "thấy" nó để vẽ bọt đâu. Luôn đảm bảo địa hình và đá dùng Opaque hoặc AlphaTest (`ZWrite On`).

Nếu anh em muốn xem cách nâng cấp khung này lên mặt nước hoàn chỉnh có sóng đỉnh vertex, khúc xạ đáy nước bằng `_CameraOpaqueTexture` và Voronoi Caustics lấp lánh, hãy ghé qua bài [Shader Stylized Water trong URP](/lab/shader-stylized-water-urp).

Còn trong lộ trình HLSL, tụi mình sang ngay một kỹ thuật cực kỳ được anh em làm game anime và hành động săn đón: [Stencil Buffer và Inverted Hull Outline](/docs/hlsl/stencil-va-inverted-hull-outline).
