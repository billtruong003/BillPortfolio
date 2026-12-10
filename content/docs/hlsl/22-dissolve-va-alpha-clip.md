---
title: "Hiệu ứng Dissolve trong URP: Alpha Clip, viền cháy HDR và tối ưu mobile"
description: "Xây dựng hiệu ứng tan biến Dissolve chuẩn production trên Unity 6 URP 17 từ bản đồ noise, lệnh clip(), dải viền cháy HDR dùng smoothstep và lưu ý Early-Z trên GPU mobile TBDR."
section: "Hiệu ứng & Procedural"
order: 22
tags: ["shader", "dissolve", "alpha clip", "hdr", "mobile", "urp"]
---

Chào anh em, lại là Bill đây. Ở phần trước tụi mình vừa tự tay sinh noise bằng toán thuần mà không cần tới texture, sang bài này ứng dụng ngay thứ đó vào một trong những hiệu ứng "quốc dân" của game 3D: **Dissolve** (tan biến vật thể). Từ quái vật chết bốc tro, cổng dịch chuyển biến mất, cho tới phép thuật triệu hồi vũ khí, đằng sau tất cả đều chỉ xoay quanh ba mảnh ghép rất gọn: một bản đồ noise, lệnh `clip()`, và một dải viền cháy phát sáng HDR.

## Bước 1: Dùng bản đồ Noise làm kịch bản tan biến

Thay vì cắt phăng cả vật thể cùng lúc, ta cần một giá trị thang xám nằm trong khoảng `[0, 1]` trải khắp bề mặt mesh. Giá trị này có thể đọc từ một texture `_NoiseTex` (Perlin, Simplex, Voronoi tùy phong cách art) hoặc tính trực tiếp bằng FBM procedural như bài trước.

Quy ước rất trực quan:

- Vùng có giá trị noise **thấp (tối)** sẽ biến mất trước.
- Vùng có giá trị noise **cao (sáng)** sẽ bám trụ tới cuối cùng.

```hlsl
half noise = SAMPLE_TEXTURE2D(_NoiseTex, sampler_NoiseTex, input.uv).r;
```

Nhìn trực tiếp bản đồ FBM noise dưới đây, anh em sẽ hình dung ra ngay thứ tự từng mảng bề mặt chuẩn bị tan đi:

<div class="glsl-embed" data-demo="hlsl-22-dissolve" data-step="0"></div>

## Bước 2: Cắt pixel theo ngưỡng với `clip(noise - _Dissolve)`

Trong HLSL, hàm `clip(x)` loại bỏ ngay pixel hiện tại nếu `x < 0`, không ghi vào color buffer và cũng không ghi vào depth buffer. Khi đặt ngưỡng `_Dissolve` chạy từ `0` đến `1`:

```hlsl
// Khung Tags dành cho shader cắt pixel (Alpha Test / Cutout)
Tags { "RenderType"="TransparentCutout" "Queue"="AlphaTest" "RenderPipeline"="UniversalPipeline" }
```

```hlsl
half noise = SAMPLE_TEXTURE2D(_NoiseTex, sampler_NoiseTex, input.uv).r;
clip(noise - _Dissolve);
```

Có một chi tiết nhỏ mà rất nhiều anh em hay dính khi kéo `_Dissolve` về hai cực:

- Lúc `_Dissolve = 0`: nếu texture noise có vài điểm đen tuyền (`noise == 0`), `clip(0)` không hủy pixel, nhưng nếu có sai số nén texture khiến giá trị hơi âm thì vẫn có nguy cơ thủng lỗ li ti.
- Lúc `_Dissolve = 1`: pixel nào có `noise == 1.0` sẽ cho `1.0 - 1.0 = 0`, nên `clip(0)` vẫn giữ lại vài chấm trắng lơ lửng cực kỳ khó chịu.

Mẹo xử lý dứt điểm là nới nhẹ khoảng ngưỡng hoặc trừ thêm một lượng epsilon nhỏ khi `_Dissolve > 0`:

```hlsl
// Remap _Dissolve sang khoảng [-0.001, 1.001] để 0 giữ nguyên vẹn và 1 sạch bóng
half threshold = lerp(-0.001h, 1.001h, _Dissolve);
clip(noise - threshold);
```

Kéo thanh trượt `_Dissolve` ở khung live preview bên dưới để thấy từng mảng pixel bị đục bỏ theo đúng độ sáng của bản đồ noise:

<div class="glsl-embed" data-demo="hlsl-22-dissolve" data-step="1"></div>

## Bước 3: Vẽ viền cháy phát sáng HDR bằng `smoothstep`

Chỉ `clip()` không thì bề mặt nhìn giống bị cắt giấy hơn là đang tan chảy hay bốc cháy. Điểm làm Dissolve trông "đắt tiền" nằm ở **dải ranh giới (burn edge)** ngay sát mép vừa bị cắt.

Bất kỳ pixel nào sống sót qua lệnh `clip()` đều thỏa mãn `noise >= threshold`. Những pixel nào nằm trong dải mỏng `[threshold, threshold + _EdgeWidth]` chính là phần viền đang cháy dở. Thay vì dùng `step` cho ra đường biên cứng ngắc, ta lấy một mặt nạ chuyển mượt:

```hlsl
half edge = 1.0h - smoothstep(threshold, threshold + _EdgeWidth, noise);

// Tắt sạch viền cháy khi _Dissolve = 0 để vật thể chưa tan không bị loang cam
half dissolveActive = step(0.001h, _Dissolve);
edge *= dissolveActive;
```

Ở đây `edge` đạt `1.0` ngay sát mép bị cắt và giảm mượt về `0.0` khi lùi sâu vào phần bề mặt lành lặn. Để viền rực sáng và kích hoạt hiệu ứng **Bloom** trong URP Post-Processing, anh em gắn attribute `[HDR]` cho property màu viền trong shader:

```hlsl
[HDR] _EdgeColor ("Edge Color", Color) = (4.0, 1.1, 0.15, 1)
```

Nhờ `[HDR]`, bảng Color Picker của Unity cho phép đẩy Intensity lên `2`, `4` hoặc cao hơn, vượt ngưỡng sáng `1.0` để Bloom tự tỏa quầng lửa quanh ranh giới tan biến.

Xem hiệu ứng đầy đủ khi ghép lớp viền cháy vào bản đồ noise (thử kéo cả `_Dissolve` lẫn `_EdgeWidth`):

<div class="glsl-embed" data-demo="hlsl-22-dissolve" data-step="2"></div>

## Shader Dissolve hoàn chỉnh cho Unity 6 URP 17

Dưới đây là một shader Unlit + Lambert gọn gàng, tương thích **SRP Batcher**, đã kèm xử lý `Cull Off` (để nhìn thấy mặt trong khi mesh bị đục thủng) và tắt viền tự động khi `_Dissolve = 0`:

```hlsl
Shader "Docs/DissolveBurnURP"
{
    Properties
    {
        [MainTexture] _BaseMap ("Base Map", 2D) = "white" {}
        [MainColor] _BaseColor ("Base Color", Color) = (0.85, 0.85, 0.9, 1)
        _NoiseTex ("Noise Texture", 2D) = "gray" {}
        _NoiseScale ("Noise Scale", Float) = 1.0
        _Dissolve ("Dissolve", Range(0, 1)) = 0.0
        _EdgeWidth ("Edge Width", Range(0.001, 0.25)) = 0.08
        [HDR] _EdgeColor ("Edge Color", Color) = (4.0, 1.2, 0.2, 1)
        [Toggle(_DISSOLVE_ON)] _UseDissolve ("Enable Dissolve Clip", Float) = 1
    }

    SubShader
    {
        Tags
        {
            "RenderType" = "TransparentCutout"
            "Queue" = "AlphaTest"
            "RenderPipeline" = "UniversalPipeline"
        }

        Pass
        {
            Name "ForwardLit"
            Tags { "LightMode" = "UniversalForward" }
            Cull Off

            HLSLPROGRAM
            #pragma vertex vert
            #pragma fragment frag
            #pragma shader_feature_local _DISSOLVE_ON

            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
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
                float3 normalWS   : TEXCOORD0;
                float2 uv         : TEXCOORD1;
            };

            TEXTURE2D(_BaseMap);
            SAMPLER(sampler_BaseMap);
            TEXTURE2D(_NoiseTex);
            SAMPLER(sampler_NoiseTex);

            CBUFFER_START(UnityPerMaterial)
                float4 _BaseMap_ST;
                half4  _BaseColor;
                half4  _EdgeColor;
                float  _NoiseScale;
                half   _Dissolve;
                half   _EdgeWidth;
            CBUFFER_END

            Varyings vert(Attributes input)
            {
                Varyings output;
                output.positionCS = TransformObjectToHClip(input.positionOS.xyz);
                output.normalWS = TransformObjectToWorldNormal(input.normalOS);
                output.uv = TRANSFORM_TEX(input.uv, _BaseMap);
                return output;
            }

            half4 frag(Varyings input, bool isFrontFace : SV_IsFrontFace) : SV_Target
            {
                half4 albedo = SAMPLE_TEXTURE2D(_BaseMap, sampler_BaseMap, input.uv) * _BaseColor;

                // Đảo ngược normal khi vẽ mặt trong nhờ Cull Off
                float3 normalWS = normalize(input.normalWS) * (isFrontFace ? 1.0 : -1.0);
                Light mainLight = GetMainLight();
                half ndotl = saturate(dot(normalWS, mainLight.direction));
                half3 litColor = albedo.rgb * (mainLight.color * ndotl + half3(0.18h, 0.20h, 0.24h));

                #ifdef _DISSOLVE_ON
                    half noise = SAMPLE_TEXTURE2D(_NoiseTex, sampler_NoiseTex, input.uv * _NoiseScale).r;
                    half threshold = lerp(-0.001h, 1.001h, _Dissolve);
                    clip(noise - threshold);

                    half edge = 1.0h - smoothstep(threshold, threshold + _EdgeWidth, noise);
                    edge *= step(0.001h, _Dissolve);

                    // Pha lõi viền hơi vàng trắng rồi đẩy cường độ HDR
                    litColor = lerp(litColor, _EdgeColor.rgb, edge);
                #endif

                return half4(litColor, 1.0h);
            }
            ENDHLSL
        }
    }
}
```

Để bóng đổ dưới đất cũng tan rã đồng bộ thay vì để lại cái bóng đặc nguyên si, anh em cần thêm một pass `ShadowCaster` lặp lại đúng đoạn đọc `_NoiseTex` và gọi `clip(noise - threshold)` ở trong đó.

## Cảnh báo hiệu năng: `clip()` và Early-Z trên GPU Mobile TBDR

Đây là kinh nghiệm production rất đáng nhớ nếu game của anh em nhắm tới Android hoặc iOS.

Các GPU di động (Mali, Adreno, Apple Silicon) dùng kiến trúc **TBDR (Tile-Based Deferred Rendering)** và phụ thuộc mạnh vào cơ chế **Early-Z / HSR (Hidden Surface Removal)**. Với vật thể Opaque bình thường, GPU kiểm tra độ sâu trước khi chạy fragment shader; pixel nào bị vật thể phía trước che khuất sẽ bị bỏ qua ngay lập tức mà không tốn một nhịp tính toán nào.

Khi fragment shader chứa lệnh `clip()` (hoặc `discard`):

1. GPU không thể biết trước pixel đó có bị vứt đi hay không cho đến khi chạy xong phần thân fragment shader.
2. Do đó nó buộc phải **tắt Early-Z** cho draw call đó, kéo theo các pixel phía sau cũng phải chờ quyết định độ sâu, làm đội chi phí bandwidth và fragment shading lên đáng kể.

Nếu anh em gắn shader Dissolve có `clip()` lên toàn bộ 50 con quái trong màn chơi ngay cả khi chúng vẫn đang khỏe mạnh (`_Dissolve == 0`), GPU mobile vẫn bị tắt Early-Z trên cả 50 con đó dù chẳng có pixel nào bị cắt cả.

Cách xử lý chuẩn trong dự án thật:

- **Cách 1 (khuyên dùng nhất):** Dùng material Opaque bình thường lúc nhân vật đang sống, chỉ hoán đổi sang material Dissolve (hoặc bật keyword `_DISSOLVE_ON` bằng `material.EnableKeyword("_DISSOLVE_ON")`) đúng lúc bắt đầu animation chết/tan biến.
- **Cách 2:** Nếu vẫn phải dùng chung một shader, tách nhánh bằng `#pragma shader_feature_local _DISSOLVE_ON` như đoạn code mẫu ở trên. Khi keyword tắt, biến thể shader được compile không hề chứa lệnh `clip()`, nên Early-Z hoạt động trọn vẹn 100%.

## Muốn đào sâu thêm về Dissolve?

Trong mục Lab của Bill có sẵn hai bài breakdown bản production đầy đủ hơn, gồm cả shadow caster đồng bộ, điều khiển dissolve bằng hình cầu/mặt phẳng/hộp không gian 3D:

- [Shader Dissolve trong URP](/lab/shader-dissolve-urp): bản hoàn chỉnh kèm bóng đổ và tối ưu thông số viền cháy.
- [Shader Dissolve theo hình học (Shapes) trong URP](/lab/shader-dissolve-shapes-urp): cắt tan biến theo mặt phẳng, bán kính cầu và khối hộp SDF thay vì chỉ cắt đều theo UV.

Hẹn gặp anh em ở bài kế tiếp để khám phá một công cụ toán học cực kỳ linh hoạt cho cả VFX lẫn UI sắc nét ở mọi độ phân giải: [SDF 2D cơ bản](/docs/hlsl/sdf-2d-co-ban).
