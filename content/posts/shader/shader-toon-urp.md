---
title: "Toon shader cho Unity URP: từ một quả cầu tới cả một map"
date: "2026-09-27"
lang: vi
series: "shader"
order: 1
excerpt: "Hello anh em, mình là Bill. Bài này ta cùng code một con toon shader Unity 6 URP từ số 0: ramp, shadow, specular, rim tới viền inverted hull, có ảnh render thật từng bước để so ngay trên máy."
coverImage: "/images/lab/shaders/toon-map-still.webp"
category: "shader"
tags: ["Unity", "Unity 6", "URP", "Shader", "HLSL", "Toon"]
published: true
featured: true
---

![Toon shader trên map prototype: Burrow nhảy, Cacti đung đưa, mọi vật thể cùng một shader](/images/lab/shaders/toon-map.webp)

Hello anh em, lại là Bill đây. Nhìn cái cảnh phía trên thấy đủ thứ từ sàn, tường, khối hộp, cục đá, cái cây tới hai con quái nhảy nhót đúng không? Nghe hơi khó tin nhưng toàn bộ cái map đó đang chạy đúng **một con shader duy nhất**.

Hôm nay mình với bạn sẽ tự tay gõ lại nó từ con số 0. Đừng vội ném lên cả map ngay kẻo lỗi tùm lum không biết đường lần, ta cứ hành hạ một quả cầu trước. Quả cầu có đủ mọi góc cong, ánh sáng sai chỗ nào là lộ nguyên hình chỗ đó. Xong xuôi ngon lành rồi mới thả lên cả map.

Mỗi bước mình chỉ thêm đúng một thứ, kèm ảnh chụp trực tiếp từ Unity. Bạn gõ tới đâu cứ liếc ảnh tới đó. Nếu màn hình của bạn ra màu hồng cánh sen huyền thoại hay bóng đổ nhìn hơi sai sai, thì 99% lỗi nằm đúng ở đoạn vừa gõ chứ không phải do máy bị ám đâu.

**Đồ nghề mình dùng:** Unity 6 (6000.3), URP 17.3, Forward+. Nhớ tick bật **Depth Texture** trên URP Asset nếu sau này bạn định ghép chung với mấy hiệu ứng đọc depth như nước hay fog.

**Tải mã nguồn:** [bill-toon-urp.zip](/downloads/shaders/bill-toon-urp.zip), mình gói sẵn từ bản hoàn chỉnh, bản từng bước, texture, material tới script bake normal cho phần viền. Danh sách chi tiết mình để ở [cuối bài](#file-và-texture-trong-bài) cho gọn.

## Chuẩn bị: gom hết biến vào một file input dùng chung

Một con shader URP tử tế không chỉ có mỗi pass vẽ màu, nó còn có pass đổ bóng, pass ghi depth đủ kiểu. Hồi mới tập viết shader, mình hay tiện tay khai báo biến riêng trong từng pass, xong mở Frame Debugger lên thấy SRP Batcher không thèm chạy, draw call nhảy loạn xạ. Hóa ra SRP Batcher khá khó tính: nó chỉ chịu gộp draw call khi **tất cả các pass** nhìn thấy y hệt một khối `UnityPerMaterial`.

Vậy nên ngay từ đầu mình tống hết property vào một file input chung, pass nào cần thì cứ `#include` vào cho khỏe thân.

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

Quy tắc nhớ nhanh: texture đứng ngoài `CBUFFER`, còn mọi con số và màu mè (kể cả `_BaseMap_ST` dùng để tiling/offset) nhét hết vào trong. Vài biến như `_EmissionColor` hay `_OutlineWidth` tận cuối bài mới đụng tới, nhưng cứ khai báo sẵn từ giờ để lát nữa khỏi sửa đi sửa lại cái CBUFFER.

## Bước 1: màu phẳng (cho nó hiện hình cái đã)

Bắt đầu từ thứ đơn giản nhất đời: đọc texture, nhân với màu tint rồi ném thẳng ra màn hình, chưa đèn đóm gì hết.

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

Trong `ToonVertex`, mình tiện tay tính sẵn luôn vị trí world và normal world để mấy bước sau xài. `GetVertexPositionInputs` là hàng URP làm sẵn, gọi một phát ra đủ tọa độ object, world, view, clip, khỏi phải ngồi nhân ma trận bằng cơm.

![Bước 1: quả cầu tô một màu, trông như hình tròn dán lên màn hình](/images/lab/toon/toon-01-unlit.webp)

Quả cầu lúc này nhìn y chang miếng sticker cắt dán lên màn hình. Mắt người nhận ra khối 3D nhờ chỗ sáng chỗ tối, còn giờ nó phẳng lì như... kế hoạch làm game xong trong cuối tuần của anh em vậy. Giờ ta thêm đèn cho nó có hồn.

## Bước 2: Lambert (cho biết đâu là mặt sáng)

Cách cổ điển nhất để có sáng tối là định luật Lambert: mặt nào quay thẳng về phía đèn thì sáng rực, quay ngang thì tối dần, quay lưng thì khỏi thấy mặt trời. Tích vô hướng `dot(N, L)` giữa normal và hướng tới đèn tính đúng chuyện này: 1 là đối mặt trực tiếp, 0 là vuông góc, âm là quay lưng bỏ đi.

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

Nhớ `normalize` lại `normalWS` trong fragment nhé: lúc GPU nội suy normal giữa ba đỉnh của tam giác, độ dài vector bị co ngắn lại một chút. Còn `saturate` dùng để kẹp đám số âm về 0 cho đỡ ra màu kỳ dị.

![Bước 2: Lambert, nửa quay lưng với đèn đen kịt](/images/lab/toon/toon-02-lambert.webp)

Khối 3D hiện ra rồi đó, nhưng nhìn nửa quay lưng với đèn đen kịt như bị cúp điện. Mình đang làm game toon dễ thương chứ có làm game kinh dị sinh tồn đâu mà tối om vậy? Toon shading cần hai thứ ngược hẳn lại: ranh giới sáng tối phải sắc thành mảng, và vùng tối vẫn phải có màu đàng hoàng.

## Bước 3: chặt ánh sáng thành hai tông

Muốn ra mảng màu thì cứ chặt thẳng giá trị ánh sáng theo ngưỡng. Nhưng trước khi chặt, mình đổi Lambert sang **half-Lambert**: `nDotL * 0.5 + 0.5`. Công thức này Valve nghĩ ra từ thời Half-Life, kéo dải giá trị từ `[-1, 1]` về `[0, 1]` trải đều cả quả cầu, thay vì kẹp bẹt dí về 0 nguyên nửa sau. Có cả dải đều tay thì chọn ngưỡng cắt sướng hơn hẳn.

```hlsl
half halfLambert = nDotL * 0.5h + 0.5h;
half lit = smoothstep(0.49h, 0.51h, halfLambert);
half3 color = albedo * lerp(0.35h, 1.0h, lit) * light.color;
```

Nhiều bài trên mạng dùng `step(0.5, halfLambert)` cho lẹ. Đúng là ra hai tông thật, nhưng mép cắt bị răng cưa nhìn hơi đau mắt vì `step` nhảy từ 0 lên 1 trong đúng một pixel. Đổi sang `smoothstep(0.49, 0.51, ...)` là có ngay một dải chuyển siêu mỏng khử răng cưa mà nhìn vẫn sắc lẹm.

![Bước 3: hai tông rõ ràng, nhưng vùng tối chỉ là màu gốc bị làm đục](/images/lab/toon/toon-03-twotone.webp)

Ra dáng toon rồi đó! Nhưng nhìn kỹ phần tối đi: màu cam nhân với 0.35 trông cứ đục đục bùn bùn kiểu gì. Ngó qua mấy game cel-shaded đẹp như Zelda hay anime, vùng tối người ta ngả hẳn sang tím, xanh hoặc đỏ gạch nhìn sang hơn hẳn. Mà gu chọn màu vùng tối là sân chơi của họa sĩ, đừng cứng đầu hardcode số `0.35` trong shader kẻo artist qua gõ đầu đấy.

## Bước 4: giao quyền chọn màu cho ramp texture

Ramp thực chất là một tấm texture nằm ngang siêu mỏng. Trục U đại diện cho độ sáng: mép trái là chỗ tối nhất, mép phải là chỗ sáng nhất. Thay vì tự nhân màu tối bằng code, shader chỉ việc cầm giá trị half-Lambert chạy qua tấm ramp mà tra màu.

```hlsl
half lightAmount = nDotL * 0.5h + 0.5h;
half3 ramp = SAMPLE_TEXTURE2D_LOD(_RampMap, sampler_RampMap, half2(saturate(lightAmount + _RampOffset), 0.5h), 0).rgb;
half3 color = albedo * ramp * light.color;
```

Thêm hai dòng này vào khối `Properties`:

```hlsl
[NoScaleOffset] _RampMap ("Ramp (U = light amount)", 2D) = "white" {}
_RampOffset ("Ramp Offset", Range(-0.5, 0.5)) = 0
```

Thanh trượt `_RampOffset` để đẩy ranh giới sáng tối qua trái hoặc phải trực tiếp trong Inspector, khỏi mất công mở Photoshop vẽ lại ramp mỗi lần muốn chỉnh nắng gắt hay nắng dịu.

Tấm ramp mình dùng kích thước 256x4 pixel: nửa trái tím nhạt, nửa phải trắng tinh, giữa có đúng 3 pixel chuyển mềm. Lúc import ramp vào Unity có ba thứ **bắt buộc** phải chỉnh nếu không muốn ăn hành:

- **Wrap Mode: Clamp.** Để Repeat là chỗ sáng nhất (gần 1.0) vòng đầu lấy nhầm màu tối ở mép trái, thế là ngay giữa mặt nhân vật tự dưng mọc lên một nốt ruồi đen xì, trông khá là vô duyên.
- **Generate Mipmaps: tắt.** Để bật thì nhân vật đứng xa một tí là mipmap trộn hai tông thành một cục xám xịt, mất hết chất toon.
- **Compression: None.** Nén texture theo block 4x4 làm lem nhem ranh giới giữa hai tông màu. Tấm ảnh có 256x4 pixel, bỏ nén chẳng tốn bao nhiêu RAM đâu.

Vì tắt mipmap rồi nên trong code mình đọc ramp bằng `SAMPLE_TEXTURE2D_LOD` mức 0 thay vì `SAMPLE_TEXTURE2D`. Nhìn thì giống nhau, nhưng GPU đỡ phải tính đạo hàm để chọn mip. Cái mẹo nhỏ này cứu mạng mình ở cuối bài: lúc hàm lighting chạy trong vòng lặp đèn Forward+ mà shader có `clip` ở trên (như mấy bài dissolve sau), compiler sẽ nổi cáu nếu thấy lệnh cần đạo hàm nằm trong vòng lặp động.

![Bước 4: vùng tối giờ là màu tím đỏ do ramp quyết định](/images/lab/toon/toon-04-ramp.webp)

Ngon lành! Đổi tấm ramp là đổi luôn cả không khí game: ramp 3 bậc ra kiểu anime có vùng bán tối, ramp ấm ra kiểu hoàng hôn chiều tà. Mình nhét sẵn cả ba tấm trong gói ZIP cho anh em đổi qua đổi lại chơi.

## Bước 5: bóng đổ (đừng để bóng với vùng tối đánh nhau)

Nhìn kỹ bước 4 sẽ thấy quả cầu đang lơ lửng giả trân vì chẳng đổ bóng xuống sàn, cũng chẳng nhận bóng từ vật khác. Muốn có bóng chuẩn URP thì làm hai việc: viết thêm một pass để quả cầu **ghi** hình mình vào shadow map, và sửa pass màu để **đọc** shadow map.

Đầu tiên, khai báo keyword shadow của URP. Quên mấy dòng `#pragma` này là `GetMainLight` cứ tỉnh bơ báo không có bóng nào hết, ngồi debug mỏi mắt luôn:

```hlsl
#pragma multi_compile _ _MAIN_LIGHT_SHADOWS _MAIN_LIGHT_SHADOWS_CASCADE _MAIN_LIGHT_SHADOWS_SCREEN
#pragma multi_compile_fragment _ _SHADOWS_SOFT _SHADOWS_SOFT_LOW _SHADOWS_SOFT_MEDIUM _SHADOWS_SOFT_HIGH
```

Trong fragment, truyền tọa độ shadow vào `GetMainLight`, rồi nhét `shadowAttenuation` vào **trước khi** tra ramp:

```hlsl
Light light = GetMainLight(TransformWorldToShadowCoord(input.positionWS));
half nDotL = dot(normalWS, light.direction);
half lightAmount = (nDotL * 0.5h + 0.5h) * light.shadowAttenuation;
half3 ramp = SAMPLE_TEXTURE2D_LOD(_RampMap, sampler_RampMap, half2(saturate(lightAmount + _RampOffset), 0.5h), 0).rgb;
```

Chỗ này nhiều bạn mới làm hay lấy `color *= shadowAttenuation` nhân thẳng sau khi tra ramp. Kết quả là bóng đổ đen thui một nẻo, còn vùng tối trên thân vật tím mộng mơ một nẻo, hai đứa nhìn chẳng liên quan gì nhau. Đưa bóng vào trục U trước khi tra ramp thì dù tối vì quay lưng với nắng hay tối vì bị cây che, tất cả đều ăn chung một màu tím êm ru.

Phần ghi bóng là pass `ShadowCaster`. Mình tách nó ra file dùng chung để qua bài shader nước hay dissolve khỏi phải copy-paste lại.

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

`_LightDirection` và `_LightPosition` là hàng URP tự bơm vào trước khi vẽ shadow map, mình chỉ cần khai báo đúng tên. `ApplyShadowBias` đẩy đỉnh lùi nhẹ một tí để vật không tự đổ bóng lên chính mặt mình. Hai dòng kẹp `z` ở cuối giúp giữ lại bóng của mấy vật đứng sau near plane của đèn, bỏ đi là bóng tụi nó bốc hơi không dấu vết.

![Bước 5: quả cầu đổ bóng xuống sàn, mép vùng tối sạch](/images/lab/toon/toon-05-shadows.webp)

Nhỡ chạy lên mà thấy mép vùng tối bị lởm chởm từng mảng như... bị ghẻ, thì chúc mừng, bạn vừa gặp **shadow acne**. Với shader thường nó chỉ lấm tấm mờ mờ, còn với toon, cái ramp phóng đại nó lên nhìn cực kỳ thảm họa. Cách trị cực lẹ: bấm vào Directional Light, đổi **Bias** sang Custom rồi kéo Depth và Normal lên tầm `1`. Toon cần bias mạnh tay hơn Lit bình thường.

## Bước 6: ánh sáng môi trường (cho vật ăn nhập vào map)

Soi kỹ ảnh bước 5 sẽ thấy nguyên phần tối có đúng một màu phẳng lì. Ngoài đời thì mặt hướng lên trời vẫn ăn chút ánh sáng bầu trời, mặt úp xuống đất ăn chút ánh sáng dội từ sàn. URP gói gọn cả bầu trời lẫn mặt đất vào Spherical Harmonics (SH), lấy ra bằng đúng một dòng:

```hlsl
color += SampleSH(normalWS) * albedo;
```

![Bước 6: vùng tối sáng lên và đổi sắc nhẹ theo hướng mặt](/images/lab/toon/toon-06-ambient.webp)

Nhìn riêng trên quả cầu thì thấy đổi nhẹ thôi, nhưng thả vào map là khác liền: bầu trời xanh thì vùng tối tự ngả xanh nhẹ, vật thể trông như đang đứng thật trong cảnh chứ không bị cảm giác cắt ghép Photoshop.

## Bước 7: specular (chấm bóng cho đỡ khô)

Specular kiểu Blinn-Phong lấy góc giữa normal và `halfDir` (hướng nằm giữa đèn và mắt mình). Càng gần 1 thì mặt đó càng hắt đèn thẳng vào mắt.

```hlsl
half3 viewDirWS = GetWorldSpaceNormalizeViewDir(input.positionWS);
half3 halfDir = SafeNormalize(light.direction + viewDirWS);
half specular = pow(saturate(dot(normalWS, halfDir)), _Glossiness);
specular = smoothstep(0.5h - _SpecularSoftness, 0.5h + _SpecularSoftness, specular) * step(0.0h, nDotL) * light.shadowAttenuation;
color += _SpecularColor.rgb * specular * light.color;
```

Blinn-Phong gốc mờ dần ra ngoài, còn toon mình cần một chấm sáng gọn gàng kiểu hoạt hình, nên lại móc `smoothstep` ra chặt quanh ngưỡng `0.5`. `_Glossiness` chỉnh độ to nhỏ của chấm. Hai phép nhân `step(0.0h, nDotL)` và `shadowAttenuation` ở cuối để chặn cảnh trớ trêu: mặt đang nằm trong bóng tối mà vẫn có chấm bóng sáng loáng.

![Bước 7: một chấm sáng mép rõ phía trên bên trái](/images/lab/toon/toon-07-specular.webp)

## Bước 8: rim light (viền sáng tách nền)

Rim light là vệt sáng chạy dọc rìa vật thể, món vũ khí ruột giúp nhân vật nổi bần bật khỏi nền trong game cel-shaded. Ở rìa thì bề mặt gần vuông góc với hướng mắt nhìn, nên `1 - dot(V, N)` đạt đỉnh ngay đó.

```hlsl
half rimDot = 1.0h - saturate(dot(viewDirWS, normalWS));
half rim = rimDot * pow(saturate(nDotL), _RimLightAlign);
rim = smoothstep(_RimSize - 0.01h, _RimSize + 0.01h, rim) * light.shadowAttenuation;
color += _RimColor.rgb * rim * light.color;
```

Nếu dùng mỗi `rimDot`, viền sáng sẽ ôm tròn 360 độ quanh vật, nhìn nhân vật cứ như vừa mới hóa siêu Saiyan tự phát sáng. Nhân thêm với `nDotL` (kèm mũ `_RimLightAlign` chỉnh độ lan) thì rim chỉ hiện ở mép có đèn chiếu tới, tự nhiên hơn nhiều. Mẹo này mình học lỏm từ bài toon shader kinh điển của [Roystan](https://roystan.net/articles/toon-shader/).

![Bước 8: viền sáng mảnh ở rìa trái, phía có đèn](/images/lab/toon/toon-08-rim.webp)

## Bước 9: viền đen bằng inverted hull

Vẽ viền toon có hai trường phái lớn: một là post-process quét depth + normal toàn màn hình, hai là **inverted hull** vẽ thêm một lớp vỏ phình to hơn vật một chút, lật mặt trong ra ngoài rồi tô màu tối. Bài này mình chọn inverted hull vì nó cực kỳ linh hoạt theo từng material: muốn nhân vật viền đen, boss viền đỏ, còn sàn nhà tắt viền cho đỡ rối mắt thì cứ chỉnh thẳng trên Inspector là xong.

Pass viền bật `Cull Front` để chỉ vẽ mặt sau của lớp vỏ. Phần mặt sau nằm khuất sau thân vật bị depth test che hết, chỉ còn đúng phần mép lòi ra xung quanh tạo thành viền.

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

Đặt `LightMode = SRPDefaultUnlit` là một mẹo hay trong URP: nó tự vẽ thêm ngay sau pass chính mà chẳng cần viết thêm Renderer Feature nào cho cồng kềnh.

Lần đầu code outline, gần như 10 ông thì 9 ông đẩy đỉnh theo normal trong object space: `positionOS + normalOS * width`. Chạy lên thấy camera lại gần thì viền dày cộm như vẽ bằng bút lông bảng, lùi ra xa thì viền mất tăm luôn. Muốn viền giữ đúng độ dày theo pixel ở mọi khoảng cách, ta đẩy nó trong clip space:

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

Chỗ nhân với `positionCS.w` nhìn hơi lạ nhưng cực kỳ hợp lý: bước tiếp theo GPU sẽ lấy `xy` chia cho `w` để chiếu lên màn hình. Mình nhân `w` trước để triệt tiêu phép chia đó, thế là độ dày viền giữ nguyên đúng số pixel dù nhân vật đứng sát mặt camera hay tít đằng xa.

Trên quả cầu thì viền chạy mượt rồi đó. Nhưng thử thả cục Cube kế bên xem chuyện gì xảy ra:

![Trái: viền theo normal của mesh, hở ở các góc. Phải: viền theo normal đã làm mượt, liền một vòng](/images/lab/toon/toon-outline-compare.webp)

Lộ nguyên hình ngay! Khối lập phương có cạnh sắc, nên mỗi góc thực chất là ba đỉnh chồng khít lên nhau, mỗi đỉnh mang normal chỉa về một mặt. Lúc đẩy ra theo ba hướng khác nhau, lớp vỏ bị xé toạc ở các góc nhìn tàn tạ luôn (ảnh trái).

Cách trị dứt điểm: tính cho mỗi vị trí đỉnh một vector normal trung bình (làm mượt), cất vào một kênh UV còn trống (mình dùng UV3), rồi bảo pass viền đẩy theo kênh đó thay vì normal gốc.

Mình viết một `AssetPostprocessor` nhỏ để Unity tự bake mỗi khi import model, làm một lần xài cả đời:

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

Đỉnh nào trùng tọa độ (làm tròn tới 0.1 mm) thì gom chung một nhóm, cộng dồn normal rồi chuẩn hóa. Bên shader, pass viền đọc UV3 trước, không có thì mới lùi về normal thường:

```hlsl
struct OutlineAttributes
{
    float4 positionOS     : POSITION;
    float3 normalOS       : NORMAL;
    float3 smoothNormalOS : TEXCOORD3;
};

float3 normalOS = dot(input.smoothNormalOS, input.smoothNormalOS) > 0.01 ? input.smoothNormalOS : input.normalOS;
```

Kể anh em nghe cú lừa mình dính ngay lúc viết bài này: mấy cục Sphere, Cube primitive có sẵn trong Unity **không có** UV3, và khi thiếu kênh UV thì dữ liệu shader đọc được đôi khi là rác chứ không chắc bằng 0 đâu. Hôm đó mình ngồi nhìn cái viền quả cầu đứt từng khúc muốn đập phím, tới lúc chạy `SmoothNormalBaker.Bake` cho cả primitive mới êm ru. Nên nhớ: mesh tạo bằng code hay đồ có sẵn của Unity cũng phải bake luôn nhé.

![Bước 9: quả cầu và khối lập phương cùng có viền liền](/images/lab/toon/toon-09b-outlinesmoothnormals.webp)

## Hai pass ít ai nhắc: DepthOnly và DepthNormals

Tới đây nhìn quả cầu đã đẹp trai sáng láng rồi, nhưng vẫn còn thiếu hai pass âm thầm không đổi màu gì trên màn hình, và chính vì vậy nên rất dễ bị bỏ quên. Khi dự án bật SSAO hoặc bất kỳ hiệu ứng nào cần đọc depth/normal của cảnh, URP sẽ chạy một lượt vẽ trước chỉ gọi pass `DepthNormals`. Vật nào dùng shader thiếu pass này coi như tàng hình hoàn toàn trong mắt depth texture.

Mình nhớ vụ này rất sâu vì từng mất nguyên một buổi chiều ngồi chửi thầm. Lúc làm bài shader nước tiếp theo, nước đọc depth để tính độ sâu mà soi kiểu gì cũng thấy nước sâu bằng nhau từ bờ ra khơi. Hóa ra mấy tảng đá dưới hồ dùng bản toon cũ thiếu pass `DepthNormals`, nên trong mắt cái hồ thì dưới đáy chẳng có cục đá nào tồn tại hết, ảo thật đấy.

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

Pass `DepthOnly` cũng y chang vậy nhưng chỉ ghi depth. Hai hàm fragment nằm sẵn trong `BillUtilityPasses.hlsl` ở gói ZIP bên dưới rồi.

## Đưa lên cả map

Bản hoàn chỉnh mình gom toàn bộ logic ánh sáng phía trên vào một hàm `ToonLighting(light, ...)`, rồi gọi cho đèn chính và lặp qua hết đám đèn phụ. Với Forward+, URP chia đèn phụ theo cluster nên vòng lặp nhìn hơi hai tầng một chút:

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

`LIGHT_LOOP_BEGIN` là macro URP làm sẵn: chạy Forward+ thì nó duyệt đèn theo cluster của pixel, còn chạy Forward thường thì nó tự hóa thành vòng `for` bình thường. Nhớ nạp đủ `positionWS` và `normalizedScreenSpaceUV` vào `inputData` để macro biết đường tìm cluster. Vòng `for` ở trên xử lý riêng đám đèn directional phụ vì Forward+ không nhét directional light vào cluster.

Bản full trong gói ZIP mình có gắn thêm mấy món gia vị quen thuộc: alpha clip cho lá cây, emission map, SSAO nhân vào ambient, và fog. Mỗi món chỉ vài dòng, mở file ra liếc phát là hiểu liền.

![Toon shader trên map prototype](/images/lab/shaders/toon-map-still.webp)

Tiện khoe nhẹ cách dựng map: texture prototype dạng lưới mình để mỗi ô lớn đúng 1 mét. Để ô lưới không bị kéo dãn méo mó trên mấy khối hộp dài ngắn khác nhau, UV của từng khối được tính theo mét ngay lúc tạo mesh, chứ không lấy cục Cube kéo scale bừa bãi. Đá, xương rồng, cây cối mỗi thứ chỉ là một material toon đổi base map; riêng lá cây bật alpha clip, tắt viền và render hai mặt.

Xong xuôi rồi đó! Anh em tải gói ZIP bên dưới về vọc thử, đổi qua đổi lại mấy tấm ramp xem thích vibe nào. Gặp pha hồng cánh sen hay lỗi viền nào dị dị cứ nhắn Bill nhé.

## File và texture trong bài

**[bill-toon-urp.zip](/downloads/shaders/bill-toon-urp.zip)** (49 KB). Giải nén rồi quăng nguyên thư mục `BillShaderLab` vào `Assets`. Mình giữ sẵn đủ file `.meta` nên mở lên là import settings, material, texture khớp hết luôn, khỏi phải ngồi nối lại bằng tay.

| Thư mục | Nội dung |
| --- | --- |
| `Shaders/Toon` | Shader `Bill/Toon` hoàn chỉnh cùng ba file HLSL: input, forward pass, outline pass |
| `Shaders/Common` | Pass ShadowCaster, DepthOnly, DepthNormals dùng chung |
| `Shaders/Tutorial/Toon` | Mỗi bước trong bài là một shader riêng, từ `01 Unlit` tới `09b Outline Smooth Normals`, gán lên quả cầu so sánh trực tiếp |
| `Editor` | `SmoothNormalBaker.cs`, tự bake normal mượt vào UV3 lúc import model |
| `Materials` | `Toon_Studio` của quả cầu và năm material prototype của map |

Nếu thích tải từng file lẻ thì ở ngay dưới. Đường dẫn trong ngoặc đơn là thư mục phải đặt file vào (tính từ `BillShaderLab`): mấy file shader include nhau theo đường dẫn tương đối, đặt sai chỗ là Unity báo không tìm thấy file ngay.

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

Nhớ set import cho chuẩn: Ramp để **Wrap Mode: Clamp**, tắt **Generate Mip Maps**, **Compression: None**; còn đám Prototype để **Wrap Mode: Repeat** cho ô lưới nối nhau liền mạch.

## Tham khảo

- [Roystan: Toon Shader](https://roystan.net/articles/toon-shader/), ý tưởng rim theo hướng đèn và specular mép cứng.
- [Catlike Coding: Rendering, phần 4](https://catlikecoding.com/unity/tutorials/rendering/part-4/), nền tảng Lambert và Blinn-Phong.
- [Alexander Ameye: 5 ways to draw an outline](https://alexanderameye.github.io/notes/rendering-outlines/), so sánh các cách vẽ viền.
- [Minions Art](https://minionsart.github.io/tutorials/), nguồn cảm hứng cho phong cách và rất nhiều mẹo toon.
- [Unity: cấu trúc shader URP](https://docs.unity3d.com/6000.0/Documentation/Manual/urp/writing-shaders-urp-basic-unlit-structure.html).

Nhân vật, cây và đá trong ảnh là asset từ Asset Store (Monsters Ultimate Pack, Stylized Vegetation của LuxArt, Low Poly Desert), mình mượn làm người mẫu minh họa thôi chứ không bỏ vào gói ZIP nhé.
