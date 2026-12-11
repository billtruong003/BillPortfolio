---
title: "Toon shader cho Unity URP: từ một quả cầu tới cả một map"
date: "2026-09-27"
lang: vi
translationKey: shader-toon-urp
series: "shader"
order: 1
excerpt: "Hello anh em, lại là Bill đây. Bài này chúng ta sẽ cùng làm toon shader cho Unity 6 URP từ con số 0: ramp, bóng đổ, specular, rim tới viền inverted hull, có ảnh chụp từng bước để anh em so trực tiếp."
coverImage: "/images/lab/shaders/toon-map-still.webp"
category: "shader"
tags: ["Unity", "Unity 6", "URP", "Shader", "HLSL", "Toon"]
published: true
featured: true
---

![Toon shader trên map prototype: Burrow nhảy, Cacti đung đưa, mọi vật thể cùng một shader](/images/lab/shaders/toon-map.webp)

Hello anh em, lại là Bill đây. Ở bài viết này, chúng ta sẽ cùng nhau đi qua về toon shader nhé, đây là một trong những shader mà mình rất thích từ những ngày đầu làm game. Ở trên là hình ảnh các bạn sẽ đạt được sau khi hoàn thành bài blog này: nguyên cái map từ sàn, tường, cục đá, cái cây tới hai con quái đều chạy đúng một con shader duy nhất luôn.

Mình sẽ bắt đầu từ một quả cầu trước rồi mới đưa lên cả map, tại trên quả cầu ánh sáng sai chỗ nào là nhìn thấy liền. Mỗi bước mình có chụp sẵn ảnh render thật trong Unity, anh em code tới đâu cứ so ảnh tới đó cho dễ nhé.

**Môi trường mình dùng:** Unity 6 (6000.3), URP 17.3, Forward+. Anh em nhớ bật **Depth Texture** trên URP Asset nếu sau này định dùng chung với mấy hiệu ứng đọc depth như nước hay fog nha.

**Tải mã nguồn:** [bill-toon-urp.zip](/downloads/shaders/bill-toon-urp.zip), mình gói sẵn bản hoàn chỉnh, bản từng bước, texture, material với script bake normal luôn rồi. Chi tiết các file mình để ở [cuối bài](#file-và-texture-trong-bài).

Ok rồi không chần chừ nữa, let's gooo!

## Chuẩn bị: gom hết biến vào một file input dùng chung

Một con shader URP thường sẽ có nhiều pass: pass vẽ màu, pass đổ bóng, pass ghi depth. Hồi mới tập viết, mình hay tiện tay khai báo biến riêng lẻ ở từng pass, xong mở Frame Debugger lên thấy SRP Batcher không chịu chạy luôn. Lý do là SRP Batcher chỉ gộp draw call khi **mọi pass** đều nhìn thấy cùng một khối `UnityPerMaterial` y hệt nhau.

Nên ngay từ đầu mình tách hết property ra một file input chung, pass nào cần thì chỉ việc `#include` vào thôi cho gọn.

**Shaders/Toon/BillToonInput.hlsl**

```hlsl
#ifndef BILL_TOON_INPUT_INCLUDED
#define BILL_TOON_INPUT_INCLUDED

#include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"

TEXTURE2D(_BaseMap);        SAMPLER(sampler_BaseMap);
TEXTURE2D(_RampMap);        SAMPLER(sampler_RampMap);
TEXTURE2D(_EmissionMap);    SAMPLER(sampler_EmissionMap);

CBUFFER_START(UnityPerMaterial)
    float4 _BaseMap_ST;
    half4  _BaseColor;
    half   _Cutoff;
    half   _RampOffset;
    half4  _SpecularColor;
    half   _Glossiness;
    half   _SpecularSoftness;
    half4  _RimColor;
    half   _RimSize;
    half   _RimLightAlign;
    half4  _EmissionColor;
    half4  _OutlineColor;
    half   _OutlineWidth;
CBUFFER_END

half4 SampleBaseColor(float2 uv)
{
    return SAMPLE_TEXTURE2D(_BaseMap, sampler_BaseMap, uv) * _BaseColor;
}

#endif
```

Anh em nhớ nhanh: texture để ngoài `CBUFFER`, còn mấy biến số với màu (kể cả `_BaseMap_ST` để tiling/offset) cho hết vào trong nha. Vài biến như `_EmissionColor` hay `_OutlineWidth` tới cuối bài mới xài, nhưng cứ khai báo sẵn từ giờ để lát khỏi phải sửa tới sửa lui cái khối này.

## Bước 1: màu phẳng trước cho nó lên hình đã

Mình bắt đầu từ cái đơn giản nhất: lấy màu texture nhân với màu tint rồi trả thẳng ra màn hình, chưa đèn đóm gì hết.

**Shaders/Toon/BillToon.shader** (khung ban đầu)

```hlsl
Shader "Bill/Toon"
{
    Properties
    {
        [MainTexture] _BaseMap ("Base Map", 2D) = "white" {}
        [MainColor] _BaseColor ("Base Color", Color) = (1, 1, 1, 1)
    }

    SubShader
    {
        Tags { "RenderType" = "Opaque" "RenderPipeline" = "UniversalPipeline" "Queue" = "Geometry" }

        HLSLINCLUDE
        #include "BillToonInput.hlsl"
        ENDHLSL

        Pass
        {
            Name "ToonForward"
            Tags { "LightMode" = "UniversalForward" }

            HLSLPROGRAM
            #pragma vertex ToonVertex
            #pragma fragment ToonFragment
            #include "BillToonForwardPass.hlsl"
            ENDHLSL
        }
    }
}
```

**Shaders/Toon/BillToonForwardPass.hlsl**

```hlsl
#include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Lighting.hlsl"

struct Attributes
{
    float4 positionOS : POSITION;
    float3 normalOS   : NORMAL;
    float2 uv         : TEXCOORD0;
};

struct Varyings
{
    float4 positionCS : SV_POSITION;
    float2 uv         : TEXCOORD0;
    float3 positionWS : TEXCOORD1;
    half3  normalWS   : TEXCOORD2;
};

Varyings ToonVertex(Attributes input)
{
    Varyings output;
    VertexPositionInputs positionInputs = GetVertexPositionInputs(input.positionOS.xyz);
    output.positionCS = positionInputs.positionCS;
    output.positionWS = positionInputs.positionWS;
    output.normalWS = TransformObjectToWorldNormal(input.normalOS);
    output.uv = TRANSFORM_TEX(input.uv, _BaseMap);
    return output;
}

half4 ToonFragment(Varyings input) : SV_Target
{
    half3 albedo = SampleBaseColor(input.uv).rgb;
    return half4(albedo, 1);
}
```

Ở `ToonVertex`, mình tính sẵn luôn `positionWS` và `normalWS` cho mấy bước sau xài luôn. URP có sẵn hàm `GetVertexPositionInputs` tính gọn một lượt tọa độ object, world, view, clip nên đỡ phải tự nhân ma trận bằng tay.

![Bước 1: quả cầu tô một màu, trông như hình tròn dán lên màn hình](/images/lab/toon/toon-01-unlit.webp)

Khúc này nhìn quả cầu hơi phèn tí, giống y chang hình tròn cắt dán lên màn hình vậy đó. Tại chưa có sáng tối nên mắt mình chưa thấy khối 3D gì hết. Giờ thêm đèn vô nè.

## Bước 2: thêm Lambert cho có sáng tối

Cách cơ bản nhất để có sáng tối là Lambert: mặt nào quay thẳng về phía đèn thì sáng nhất, quay ngang thì tối dần, quay lưng thì khỏi thấy sáng luôn. Mình dùng tích vô hướng `dot(N, L)` giữa normal và hướng tới đèn: ra 1 là nhìn thẳng đèn, 0 là vuông góc, còn số âm là quay lưng.

```hlsl
half4 ToonFragment(Varyings input) : SV_Target
{
    half3 albedo = SampleBaseColor(input.uv).rgb;
    half3 normalWS = normalize(input.normalWS);
    Light light = GetMainLight();
    half nDotL = dot(normalWS, light.direction);

    half3 color = albedo * saturate(nDotL) * light.color;
    return half4(color, 1);
}
```

Anh em nhớ `normalize` lại `normalWS` trong fragment nhé, vì lúc nội suy giữa ba đỉnh tam giác độ dài vector bị ngắn đi chút. `saturate` thì dùng để kẹp mấy số âm về 0.

![Bước 2: Lambert, nửa quay lưng với đèn đen kịt](/images/lab/toon/toon-02-lambert.webp)

Ổn hơn rồi, đã thấy khối 3D! Nhưng nửa sau quả cầu đen kịt luôn vì đây là kiểu ánh sáng vật lý mềm. Còn toon thì ngược lại: phải tách mảng sáng tối rõ ràng, mà vùng tối nhìn vẫn phải có màu chứ không đen thui như vậy được.

Anh em kéo chuột xoay thử bản render GLSL 3D chạy trực tiếp ngay bên dưới (logic toán Lambert y hệt đoạn HLSL trên):

<div class="glsl-embed" data-demo="lab-toon-urp" data-step="0"></div>

## Bước 3: tách mảng hai tông

Muốn ra mảng màu thì mình cắt giá trị ánh sáng theo ngưỡng thôi. Trước khi cắt, mình đổi sang **half-Lambert**: `nDotL * 0.5 + 0.5`. Mẹo này Valve dùng từ hồi Half-Life, kéo dải sáng trải đều từ 0 tới 1 trên cả quả cầu thay vì bị kẹp bẹt về 0 nguyên nửa sau, lát nữa chỉnh ngưỡng cắt dễ hơn nhiều.

```hlsl
half halfLambert = nDotL * 0.5h + 0.5h;
half lit = smoothstep(0.49h, 0.51h, halfLambert);
half3 color = albedo * lerp(0.35h, 1.0h, lit) * light.color;
```

Nhiều bạn dùng `step(0.5, halfLambert)` cũng tách được hai tông, nhưng đường biên hay bị răng cưa vì `step` nhảy cái bụp từ 0 lên 1 trong đúng một pixel. Dùng `smoothstep(0.49, 0.51, ...)` tạo một dải chuyển siêu hẹp là vừa sắc vừa hết răng cưa liền.

![Bước 3: hai tông rõ ràng, nhưng vùng tối chỉ là màu gốc bị làm đục](/images/lab/toon/toon-03-twotone.webp)

Nhìn ra dáng toon rồi đó anh em! Cơ mà để ý vùng tối sẽ thấy hơi bị đục, tại mình đang lấy màu cam nhân thẳng với `0.35`. Trong mấy game cel-shaded đẹp thì vùng tối thường ngả qua màu khác như tím, xanh hay đỏ gạch nhìn sẽ tươi hơn nhiều. Mà màu vùng tối nên để artist tự chọn chứ hardcode cứng trong shader thì bất tiện lắm, nên qua bước 4 mình dùng ramp texture nha.

## Bước 4: dùng ramp texture để kiểm soát màu vùng tối

Ramp là một tấm texture nằm ngang siêu mỏng. Trục U là lượng ánh sáng: bên trái là tối nhất, bên phải là sáng nhất. Shader chỉ việc lấy giá trị half-Lambert đi tra màu trên tấm ramp là xong.

```hlsl
half lightAmount = nDotL * 0.5h + 0.5h;
half3 ramp = SAMPLE_TEXTURE2D_LOD(_RampMap, sampler_RampMap, half2(saturate(lightAmount + _RampOffset), 0.5h), 0).rgb;
half3 color = albedo * ramp * light.color;
```

Thêm hai dòng này vào `Properties`:

```hlsl
[NoScaleOffset] _RampMap ("Ramp (U = light amount)", 2D) = "white" {}
_RampOffset ("Ramp Offset", Range(-0.5, 0.5)) = 0
```

Có thêm `_RampOffset` thì anh em kéo thanh trượt trong Inspector là đẩy được vùng sáng tối rộng hẹp tùy thích, khỏi mất công vẽ lại ramp.

Tấm ramp của mình chỉ có 256x4 pixel: nửa trái tím nhạt, nửa phải trắng, ở giữa chuyển mềm 3 pixel. Lúc import tấm ramp này vào Unity có ba thứ anh em nhớ chỉnh đúng nha:

- **Wrap Mode: Clamp.** Để Repeat là chỗ sáng nhất (gần 1.0) bị vòng qua lấy nhầm màu tối ở mép trái, thế là ngay chỗ sáng nhất tự dưng dính một chấm đen xì luôn đó.
- **Generate Mipmaps: tắt.** Để bật thì đứng xa tí mipmap nó trộn hai tông thành màu xám xịt, mất hết chất toon.
- **Compression: None.** Nén ảnh làm lem cái mép chuyển giữa hai tông. Ảnh bé xíu nên tắt nén cũng chẳng tốn bao nhiêu bộ nhớ đâu.

Vì tắt mipmap rồi nên mình đọc bằng `SAMPLE_TEXTURE2D_LOD` mức 0 thay cho `SAMPLE_TEXTURE2D`. Làm vậy vừa nhẹ GPU vừa tránh bị compiler báo lỗi khi đem hàm ánh sáng bỏ vào vòng lặp đèn Forward+ (nhất là mấy shader có `clip` như dissolve ở các bài sau).

![Bước 4: vùng tối giờ là màu tím đỏ do ramp quyết định](/images/lab/toon/toon-04-ramp.webp)

Nhìn xịn hẳn lên đúng không! Đổi tấm ramp là đổi cả phong cách game luôn: ramp ba bậc ra kiểu anime, ramp ấm ra ánh chiều. Mình để sẵn cả ba tấm trong gói ZIP cho anh em test thoải mái.

Kéo chuột xoay quả cầu và thử chỉnh `_Threshold` cùng `_Smoothness` trên bản GLSL bên dưới để thấy vùng bóng ngả sắc tím lạnh tách bậc rõ rệt như thế nào:

<div class="glsl-embed" data-demo="lab-toon-urp" data-step="1"></div>

## Bước 5: thêm bóng đổ (Shadow)

Giờ quả cầu vẫn chưa đổ bóng xuống sàn, cũng chưa nhận bóng từ đồ vật khác. Để nó đổ và nhận bóng chuẩn URP thì mình làm hai phần: thêm pass `ShadowCaster` để **ghi** vào shadow map, và sửa pass màu để **đọc** shadow map.

Trước tiên, nhớ thêm các `#pragma` shadow của URP nha. Quên khúc này là `GetMainLight` cứ báo không có bóng nào hết luôn:

```hlsl
#pragma multi_compile _ _MAIN_LIGHT_SHADOWS _MAIN_LIGHT_SHADOWS_CASCADE _MAIN_LIGHT_SHADOWS_SCREEN
#pragma multi_compile_fragment _ _SHADOWS_SOFT _SHADOWS_SOFT_LOW _SHADOWS_SOFT_MEDIUM _SHADOWS_SOFT_HIGH
```

Trong fragment, mình truyền shadow coord vào `GetMainLight` rồi nhân `shadowAttenuation` **trước khi** tra ramp:

```hlsl
Light light = GetMainLight(TransformWorldToShadowCoord(input.positionWS));
half nDotL = dot(normalWS, light.direction);
half lightAmount = (nDotL * 0.5h + 0.5h) * light.shadowAttenuation;
half3 ramp = SAMPLE_TEXTURE2D_LOD(_RampMap, sampler_RampMap, half2(saturate(lightAmount + _RampOffset), 0.5h), 0).rgb;
```

Chỗ này có một lỗi hay gặp: nhiều bạn nhân bóng vào **sau** khi tra ramp (`color *= shadowAttenuation`). Làm vậy thì bóng đổ bị đen thui, còn vùng tối thân vật lại màu tím, nhìn hai màu chỏi nhau lắm. Đưa bóng vào trước khi tra ramp thì vùng tối hay vùng bóng đổ đều ăn chung một màu tím trong ramp, nhìn êm liền.

Còn phần ghi bóng là pass `ShadowCaster`. Mình tách nó ra file dùng chung để qua mấy bài shader sau khỏi phải viết lại từ đầu.

**Shaders/Common/BillUtilityPasses.hlsl** (trích phần shadow)

```hlsl
#include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Shadows.hlsl"

float3 _LightDirection;
float3 _LightPosition;

UtilityVaryings ShadowCasterVertex(UtilityAttributes input)
{
    UtilityVaryings output = (UtilityVaryings)0;
    float3 positionWS = TransformObjectToWorld(input.positionOS.xyz);
    float3 normalWS = TransformObjectToWorldNormal(input.normalOS);

#if defined(_CASTING_PUNCTUAL_LIGHT_SHADOW)
    float3 lightDirectionWS = normalize(_LightPosition - positionWS);
#else
    float3 lightDirectionWS = _LightDirection;
#endif

    float4 positionCS = TransformWorldToHClip(ApplyShadowBias(positionWS, normalWS, lightDirectionWS));
#if UNITY_REVERSED_Z
    positionCS.z = min(positionCS.z, UNITY_NEAR_CLIP_VALUE);
#else
    positionCS.z = max(positionCS.z, UNITY_NEAR_CLIP_VALUE);
#endif

    output.positionCS = positionCS;
    output.uv = TRANSFORM_TEX(input.uv, _BaseMap);
    return output;
}
```

`_LightDirection` và `_LightPosition` là URP tự truyền vào lúc vẽ shadow map, mình chỉ khai báo đúng tên là dùng được. `ApplyShadowBias` đẩy đỉnh lùi nhẹ để vật không tự đổ bóng lên chính mình, còn hai dòng kẹp `z` giúp giữ bóng của mấy vật đứng sau near plane của đèn.

![Bước 5: quả cầu đổ bóng xuống sàn, mép vùng tối sạch](/images/lab/toon/toon-05-shadows.webp)

Lưu ý nhỏ cho anh em: nếu thấy mép bóng bị răng cưa lởm chởm thì là **shadow acne** đó nha. Do ramp toon cắt gắt nên acne lộ rõ hơn shader thường rất nhiều. Anh em bấm vào Directional Light, đổi **Bias** sang Custom rồi tăng Depth với Normal lên tầm `1` là sạch bong liền.

## Bước 6: thêm ánh sáng môi trường

Nhìn lại ảnh bước 5 sẽ thấy vùng tối đang bị phẳng đúng một màu. Thực tế thì mặt quay lên trời sẽ ăn nhẹ ánh sáng bầu trời, mặt hướng xuống đất ăn ánh sáng dội từ sàn. URP gom phần này thành Spherical Harmonics (SH), mình gọi đúng một dòng là có:

```hlsl
color += SampleSH(normalWS) * albedo;
```

![Bước 6: vùng tối sáng lên và đổi sắc nhẹ theo hướng mặt](/images/lab/toon/toon-06-ambient.webp)

Trên quả cầu nhìn đổi nhẹ thôi, nhưng đưa vô map là khác rõ: trời xanh thì vùng tối ngả xanh nhẹ, nhìn vật thể ăn nhập với môi trường hơn hẳn.

## Bước 7: thêm chấm sáng Specular

Mình dùng Blinn-Phong lấy tích vô hướng giữa normal và `halfDir` (hướng kẹp giữa hướng đèn và hướng camera).

```hlsl
half3 viewDirWS = GetWorldSpaceNormalizeViewDir(input.positionWS);
half3 halfDir = SafeNormalize(light.direction + viewDirWS);
half specular = pow(saturate(dot(normalWS, halfDir)), _Glossiness);
specular = smoothstep(0.5h - _SpecularSoftness, 0.5h + _SpecularSoftness, specular) * step(0.0h, nDotL) * light.shadowAttenuation;
color += _SpecularColor.rgb * specular * light.color;
```

Thay vì để bóng mềm kiểu tả thực, mình dùng `smoothstep` quanh `0.5` để tạo một chấm sáng sắc gọn kiểu hoạt hình. `_Glossiness` chỉnh độ to nhỏ của chấm, còn hai điều kiện cuối để chấm sáng không bị hiện lố ở mặt khuất đèn hoặc trong bóng đổ.

![Bước 7: một chấm sáng mép rõ phía trên bên trái](/images/lab/toon/toon-07-specular.webp)

## Bước 8: thêm Rim Light cho nổi bật

Rim light là cái viền sáng ở rìa vật thể giúp nhân vật tách hẳn khỏi nền. Ở phần rìa thì mặt mesh gần vuông góc với hướng nhìn, nên `1 - dot(V, N)` sẽ lớn nhất ngay đó.

```hlsl
half rimDot = 1.0h - saturate(dot(viewDirWS, normalWS));
half rim = rimDot * pow(saturate(nDotL), _RimLightAlign);
rim = smoothstep(_RimSize - 0.01h, _RimSize + 0.01h, rim) * light.shadowAttenuation;
color += _RimColor.rgb * rim * light.color;
```

Nếu để mỗi `rimDot` thì viền sáng chạy kín vòng tròn luôn, nhìn hơi giống nhân vật tự phát sáng. Nhân thêm với `nDotL` (có mũ `_RimLightAlign` chỉnh độ lan) thì rim chỉ hiện ở mép có đèn chiếu tới, trông tự nhiên hơn nhiều. Khúc này mình học từ bài toon shader rất nổi tiếng của [Roystan](https://roystan.net/articles/toon-shader/).

![Bước 8: viền sáng mảnh ở rìa trái, phía có đèn](/images/lab/toon/toon-08-rim.webp)

Anh em xoay thử quả cầu 3D và kéo `_RimPower` ngay trên bản render GLSL bên dưới để quan sát đốm specular sắc nét cùng viền rim bám phía đón đèn:

<div class="glsl-embed" data-demo="lab-toon-urp" data-step="2"></div>

## Bước 9: vẽ viền đen bằng Inverted Hull

Làm viền toon thường có hai cách: hậu kỳ (quét depth + normal toàn màn hình) hoặc **inverted hull** (vẽ thêm một lớp vỏ phình to hơn vật, lật mặt rồi tô màu tối). Mình chọn inverted hull vì chỉnh được riêng cho từng vật: nhân vật viền đen, boss viền đỏ, còn sàn nhà tắt viền đi cho đỡ rối mắt, rất tiện.

Pass viền bật `Cull Front` để chỉ vẽ mặt sau của lớp vỏ. Phần mặt sau nằm khuất sau vật bị che mất, chỉ còn đúng mép lòi ra xung quanh tạo thành đường viền.

```hlsl
Pass
{
    Name "Outline"
    Tags { "LightMode" = "SRPDefaultUnlit" }
    Cull Front

    HLSLPROGRAM
    #pragma vertex OutlineVertex
    #pragma fragment OutlineFragment
    #include "BillToonOutlinePass.hlsl"
    ENDHLSL
}
```

Đặt `LightMode` là `SRPDefaultUnlit` thì URP tự vẽ thêm pass này ngay sau pass chính luôn, không cần viết thêm Renderer Feature gì cả.

Lần đầu làm outline, anh em rất dễ đẩy đỉnh theo normal trong object space: `positionOS + normalOS * width`. Nhưng chạy lên sẽ thấy lại gần thì viền siêu dày, đi xa thì viền biến mất. Để viền giữ đúng độ dày theo pixel ở mọi khoảng cách, ta đẩy nó trong clip space nha:

```hlsl
float4 OutlineVertex(OutlineAttributes input) : SV_POSITION
{
    float4 positionCS = TransformObjectToHClip(input.positionOS.xyz);
    float3 normalCS = TransformWorldToHClipDir(TransformObjectToWorldNormal(input.normalOS));

    // Clip space rộng 2 đơn vị trên toàn màn hình: 1 pixel = 2 / độ phân giải.
    float2 offset = normalize(normalCS.xy) * _OutlineWidth * 2.0 / _ScaledScreenParams.xy;
    positionCS.xy += offset * positionCS.w;
    return positionCS;
}
```

Nhân thêm `positionCS.w` để triệt tiêu phép chia cho `w` ở bước chiếu lên màn hình, nhờ đó viền giữ nguyên độ dày pixel ở mọi khoảng cách.

Trên quả cầu thì mượt rồi, nhưng anh em đặt thử cục Cube kế bên là thấy có biến liền nè:

![Trái: viền theo normal của mesh, hở ở các góc. Phải: viền theo normal đã làm mượt, liền một vòng](/images/lab/toon/toon-outline-compare.webp)

Cục Cube có cạnh sắc nên mỗi góc thực ra là ba đỉnh chồng lên nhau, mỗi đỉnh mang normal của một mặt. Đẩy ra ba hướng khác nhau là cái viền bị hở toác ở góc ngay (ảnh trái). Cách xử lý là tính normal trung bình (làm mượt) cho các đỉnh trùng vị trí, lưu vào kênh UV3, rồi cho pass viền đọc kênh đó.

Mình viết sẵn một script `AssetPostprocessor` để Unity tự bake mỗi lần import model luôn cho nhàn:

**Editor/SmoothNormalBaker.cs**

```csharp
using System.Collections.Generic;
using UnityEditor;
using UnityEngine;

public class SmoothNormalBaker : AssetPostprocessor
{
    void OnPostprocessModel(GameObject root)
    {
        foreach (var filter in root.GetComponentsInChildren<MeshFilter>())
            Bake(filter.sharedMesh);
        foreach (var skinned in root.GetComponentsInChildren<SkinnedMeshRenderer>())
            Bake(skinned.sharedMesh);
    }

    public static void Bake(Mesh mesh)
    {
        if (mesh == null) return;
        var vertices = mesh.vertices;
        var normals = mesh.normals;
        if (normals == null || normals.Length != vertices.Length) return;

        var sums = new Dictionary<Vector3Int, Vector3>();
        Vector3Int Key(Vector3 v) => Vector3Int.RoundToInt(v * 10000f);
        for (int i = 0; i < vertices.Length; i++)
        {
            sums.TryGetValue(Key(vertices[i]), out var sum);
            sums[Key(vertices[i])] = sum + normals[i];
        }

        var smooth = new Vector3[vertices.Length];
        for (int i = 0; i < vertices.Length; i++)
            smooth[i] = sums[Key(vertices[i])].normalized;
        mesh.SetUVs(3, smooth);
    }
}
```

Trong shader, pass viền ưu tiên đọc UV3, nếu kênh này trống mới quay về normal gốc:

```hlsl
struct OutlineAttributes
{
    float4 positionOS     : POSITION;
    float3 normalOS       : NORMAL;
    float3 smoothNormalOS : TEXCOORD3;
};

float3 normalOS = dot(input.smoothNormalOS, input.smoothNormalOS) > 0.01 ? input.smoothNormalOS : input.normalOS;
```

Nhắc nhẹ anh em một cú lừa mình dính hồi làm bài này: mấy cục Sphere hay Cube có sẵn của Unity **không có UV3**, nên shader đọc ra có thể bị rác chứ không chắc là 0 đâu. Hôm đó mình ngồi nhìn quả cầu bị đứt viền từng khúc hơi bị lú, tới lúc chạy `SmoothNormalBaker.Bake` cho nó luôn mới hết. Nên mấy mesh primitive hay mesh tạo bằng code cũng nhớ bake nha.

![Bước 9: quả cầu và khối lập phương cùng có viền liền](/images/lab/toon/toon-09b-outlinesmoothnormals.webp)

Bản render GLSL 3D hoàn chỉnh có đủ pass Inverted Hull Outline chạy ngay bên dưới, anh em kéo chuột xoay và chỉnh độ dày `_OutlineWidth` thử xem nhé:

<div class="glsl-embed" data-demo="lab-toon-urp" data-step="3"></div>

## Hai pass hay bị quên: DepthOnly và DepthNormals

Tới bước 9 là nhìn ngon lành rồi, nhưng còn hai pass không làm đổi màu gì trên màn hình nên rất dễ quên. Khi dự án bật SSAO hoặc mấy shader đọc depth (như shader nước), URP sẽ gọi pass `DepthNormals` trước để dựng depth texture. Thiếu pass này là vật thể tàng hình luôn trong depth texture.

Hồi trước mình từng mất cả buổi chiều debug shader nước chỉ vì mấy tảng đá dưới nước dùng bản toon cũ quên viết `DepthNormals`, làm nước đo kiểu gì cũng thấy sâu y như nhau. Thêm đoạn này vào là giải quyết gọn:

```hlsl
Pass
{
    Name "DepthNormals"
    Tags { "LightMode" = "DepthNormals" }
    ZWrite On

    HLSLPROGRAM
    #pragma vertex DepthVertex
    #pragma fragment DepthNormalsFragment
    #pragma multi_compile_fragment _ _GBUFFER_NORMALS_OCT
    #include "../Common/BillUtilityPasses.hlsl"
    ENDHLSL
}
```

Pass `DepthOnly` cũng tương tự nhưng chỉ ghi depth thôi. Cả hai hàm fragment mình để sẵn trong `BillUtilityPasses.hlsl` ở gói ZIP rồi nhé.

## Đưa lên cả map thôi!

Ở bản hoàn chỉnh, mình gom phần tính ánh sáng thành một hàm `ToonLighting(light, ...)` rồi gọi cho đèn chính và lặp qua các đèn phụ. Do Forward+ duyệt đèn phụ theo cluster nên vòng lặp trông như thế này:

```hlsl
#if defined(_ADDITIONAL_LIGHTS)
    InputData inputData = (InputData)0;
    inputData.positionWS = input.positionWS;
    inputData.normalizedScreenSpaceUV = screenUV;
    uint lightCount = GetAdditionalLightsCount();

    #if USE_CLUSTER_LIGHT_LOOP
    for (uint lightIndex = 0; lightIndex < min(URP_FP_DIRECTIONAL_LIGHTS_COUNT, MAX_VISIBLE_LIGHTS); lightIndex++)
    {
        Light light = GetAdditionalLight(lightIndex, input.positionWS, half4(1, 1, 1, 1));
        color += ToonLighting(light, baseColor.rgb, normalWS, viewDirWS);
    }
    #endif

    LIGHT_LOOP_BEGIN(lightCount)
        Light light = GetAdditionalLight(lightIndex, input.positionWS, half4(1, 1, 1, 1));
        color += ToonLighting(light, baseColor.rgb, normalWS, viewDirWS);
    LIGHT_LOOP_END
#endif
```

`LIGHT_LOOP_BEGIN` là macro của URP, chạy Forward+ thì nó tự duyệt theo cluster, chạy Forward thường thì nó thành vòng `for` bình thường. Nhớ gán `positionWS` và `normalizedScreenSpaceUV` vào `inputData` để macro tìm cluster nha.

Ngoài ra bản hoàn chỉnh trong file tải về có thêm alpha clip cho lá cây, emission map, SSAO và fog. Mỗi cái có vài dòng thôi, anh em tải về mở lên xem là hiểu liền.

![Toon shader trên map prototype](/images/lab/shaders/toon-map-still.webp)

Map mẫu dùng texture lưới prototype, mỗi ô lớn đúng 1 mét. UV của từng khối được tính theo mét lúc dựng mesh nên không bị kéo dãn khi đổi kích thước. Đá, xương rồng, cây cối đều dùng chung một shader này đổi base map thôi; riêng lá cây thì bật alpha clip, tắt viền và render hai mặt.

Ok vậy là xong bài toon shader rồi đó anh em! Tải gói ZIP bên dưới về nghịch thử mấy tấm ramp xem thích kiểu nào nha, hẹn anh em ở bài shader nước tiếp theo!

## File và texture trong bài

**[bill-toon-urp.zip](/downloads/shaders/bill-toon-urp.zip)** (49 KB). Giải nén rồi copy nguyên thư mục `BillShaderLab` vào `Assets`. Có sẵn hết `.meta` rồi nên mở lên là material với texture tự nối luôn, không phải chỉnh lại gì đâu.

| Thư mục | Nội dung |
| --- | --- |
| `Shaders/Toon` | Shader `Bill/Toon` hoàn chỉnh cùng 3 file HLSL: input, forward pass, outline pass |
| `Shaders/Common` | Pass ShadowCaster, DepthOnly, DepthNormals dùng chung |
| `Shaders/Tutorial/Toon` | Mỗi bước trong bài là một shader riêng từ `01 Unlit` tới `09b Outline Smooth Normals` để anh em gán thử so sánh |
| `Editor` | `SmoothNormalBaker.cs`, tự bake normal mượt vào UV3 lúc import model |
| `Materials` | `Toon_Studio` của quả cầu và 5 material prototype của map |

Nếu cần tải file lẻ thì ở dưới nhé. Đường dẫn trong ngoặc đơn là thư mục cần đặt file (tính từ `BillShaderLab`), đặt đúng thư mục để các lệnh `#include` tìm thấy nhau:

- **Shader hoàn chỉnh** (`Shaders/Toon`): [BillToon.shader](/downloads/shaders/files/toon/BillToon.shader) (5 KB), [BillToonInput.hlsl](/downloads/shaders/files/toon/BillToonInput.hlsl) (1 KB), [BillToonForwardPass.hlsl](/downloads/shaders/files/toon/BillToonForwardPass.hlsl) (4 KB), [BillToonOutlinePass.hlsl](/downloads/shaders/files/toon/BillToonOutlinePass.hlsl) (2 KB)
- **Pass dùng chung** (`Shaders/Common`): [BillUtilityPasses.hlsl](/downloads/shaders/files/toon/BillUtilityPasses.hlsl) (3 KB)
- **Script editor** (`Editor`): [SmoothNormalBaker.cs](/downloads/shaders/files/toon/SmoothNormalBaker.cs) (1 KB)
- **Shader từng bước** (`Shaders/Tutorial/Toon`): [ToonTutorialPass.hlsl](/downloads/shaders/files/toon/ToonTutorialPass.hlsl) (3 KB), [ToonTutorialOutline.hlsl](/downloads/shaders/files/toon/ToonTutorialOutline.hlsl) (1 KB), [Toon_01_Unlit.shader](/downloads/shaders/files/toon/Toon_01_Unlit.shader) (2 KB), [Toon_02_Lambert.shader](/downloads/shaders/files/toon/Toon_02_Lambert.shader) (2 KB), [Toon_03_TwoTone.shader](/downloads/shaders/files/toon/Toon_03_TwoTone.shader) (2 KB), [Toon_04_Ramp.shader](/downloads/shaders/files/toon/Toon_04_Ramp.shader) (2 KB), [Toon_05_Shadows.shader](/downloads/shaders/files/toon/Toon_05_Shadows.shader) (3 KB), [Toon_06_Ambient.shader](/downloads/shaders/files/toon/Toon_06_Ambient.shader) (3 KB), [Toon_07_Specular.shader](/downloads/shaders/files/toon/Toon_07_Specular.shader) (3 KB), [Toon_08_Rim.shader](/downloads/shaders/files/toon/Toon_08_Rim.shader) (3 KB), [Toon_09a_OutlineMeshNormals.shader](/downloads/shaders/files/toon/Toon_09a_OutlineMeshNormals.shader) (3 KB), [Toon_09b_OutlineSmoothNormals.shader](/downloads/shaders/files/toon/Toon_09b_OutlineSmoothNormals.shader) (3 KB)

Texture dùng trong bài (bấm vào tên để tải ảnh gốc):

| Preview | Texture | Mô tả |
| --- | --- | --- |
| ![Ramp hai tông](/downloads/shaders/textures/toon/Ramp_TwoTone.png) | [Ramp_TwoTone](/downloads/shaders/textures/toon/Ramp_TwoTone.png) | Ramp của quả cầu và map: vùng tối tím nhạt, vùng sáng trắng |
| ![Ramp ba tông](/downloads/shaders/textures/toon/Ramp_ThreeTone.png) | [Ramp_ThreeTone](/downloads/shaders/textures/toon/Ramp_ThreeTone.png) | Thêm một dải trung gian giữa tối và sáng |
| ![Ramp tông ấm](/downloads/shaders/textures/toon/Ramp_Warm.png) | [Ramp_Warm](/downloads/shaders/textures/toon/Ramp_Warm.png) | Vùng tối hồng đất, vùng sáng kem ấm |
| ![Prototype tối](/downloads/shaders/textures/toon/Proto_Dark.png) | [Proto_Dark](/downloads/shaders/textures/toon/Proto_Dark.png) | Tường sau và tường bên |
| ![Prototype sáng](/downloads/shaders/textures/toon/Proto_Light.png) | [Proto_Light](/downloads/shaders/textures/toon/Proto_Light.png) | Sàn map |
| ![Prototype cam](/downloads/shaders/textures/toon/Proto_Orange.png) | [Proto_Orange](/downloads/shaders/textures/toon/Proto_Orange.png) | Bậc thang và hai thùng gỗ |
| ![Prototype xanh ngọc](/downloads/shaders/textures/toon/Proto_Teal.png) | [Proto_Teal](/downloads/shaders/textures/toon/Proto_Teal.png) | Bệ đứng và dốc |
| ![Prototype tím](/downloads/shaders/textures/toon/Proto_Purple.png) | [Proto_Purple](/downloads/shaders/textures/toon/Proto_Purple.png) | Cột |

Nhớ chỉnh import cho chuẩn nha: Ramp để **Wrap Mode: Clamp**, tắt **Generate Mip Maps**, **Compression: None**; còn Prototype thì để **Wrap Mode: Repeat** cho lưới nối nhau liền mạch.

## Tham khảo

- [Roystan: Toon Shader](https://roystan.net/articles/toon-shader/), ý tưởng rim theo hướng đèn và specular mép cứng.
- [Catlike Coding: Rendering, phần 4](https://catlikecoding.com/unity/tutorials/rendering/part-4/), nền tảng Lambert và Blinn-Phong.
- [Alexander Ameye: 5 ways to draw an outline](https://alexanderameye.github.io/notes/rendering-outlines/), so sánh các cách vẽ viền.
- [Minions Art](https://minionsart.github.io/tutorials/), nguồn cảm hứng cho phong cách và rất nhiều mẹo toon.
- [Unity: cấu trúc shader URP](https://docs.unity3d.com/6000.0/Documentation/Manual/urp/writing-shaders-urp-basic-unlit-structure.html).

Nhân vật, cây và đá trong ảnh là asset từ Asset Store (Monsters Ultimate Pack, Stylized Vegetation của LuxArt, Low Poly Desert), mình dùng để minh họa thôi nên không kèm trong gói ZIP nhé.
