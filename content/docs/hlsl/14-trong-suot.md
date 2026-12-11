---
title: "Shader trong suốt trong Unity URP: Blend, ZWrite và clip"
description: "Phân biệt Alpha Blending và Alpha Clip trong Unity 6 URP, cấu hình Render Queue, Blend mode, ZWrite và ứng dụng clip() cho hiệu ứng dissolve."
section: "Hiệu ứng"
order: 14
tags: ["shader", "trong suốt", "blend", "alpha", "clip"]
---

Một tình huống rất hay làm anh em mới viết shader bị bất ngờ: trả về `half4(col, 0.5)` trong fragment shader nhưng chạy lên vẫn thấy vật thể đặc nguyên si. Lý do là GPU sẽ ghi đè thẳng kênh màu lên frame buffer nếu Pass chưa cấu hình phép trộn (Blending) hoặc lệnh loại bỏ pixel (`clip`). Trong đồ họa thời gian thực, "trong suốt" thực ra chia thành hai kỹ thuật hoàn toàn khác nhau: **Alpha Blending** (bán trong suốt) và **Alpha Clip / Cutout** (đục lỗ dứt khoát).

## So sánh nhanh 3 chế độ render trong URP

| Chế độ | `RenderType` / `Queue` | `Blend` | `ZWrite` | Dùng cho |
|---|---|---|---|---|
| **Opaque** | `Opaque` / `Geometry` (2000) | Tắt | `On` | Tường, nhân vật, vật thể đặc |
| **Alpha Clip (Cutout)** | `TransparentCutout` / `AlphaTest` (2450) | Tắt | `On` | Lá cây, hàng rào, tóc cứng, dissolve |
| **Transparent (Blend)** | `Transparent` / `Transparent` (3000) | Bật | `Off` | Kính, nước, khiên năng lượng, khói VFX |

## Alpha Blending: cấu hình và công thức

Để pha màu của vật thể mới (`Src`) lên màu đã vẽ sẵn phía sau (`Dst`), cần ba dòng cấu hình ở ShaderLab:

```hlsl
Tags { "RenderType"="Transparent" "Queue"="Transparent" "RenderPipeline"="UniversalPipeline" }
Blend SrcAlpha OneMinusSrcAlpha
ZWrite Off
```

- `"Queue"="Transparent"`: đẩy vật thể sang vẽ sau toàn bộ nhóm Opaque và AlphaTest, đảm bảo background phía sau đã có sẵn trong color buffer.
- `ZWrite Off`: tắt ghi độ sâu vào Depth Buffer để vật thể bán trong suốt phía trước không chặn mất các vật thể trong suốt vẽ phía sau nó.
- `Blend SrcAlpha OneMinusSrcAlpha`: công thức chuẩn `Final = Src.rgb * Src.a + Dst.rgb * (1 - Src.a)`.

Ngoài alpha blend chuẩn, VFX thường dùng hai chế độ blend phổ biến khác:

- `Blend One One` (**Additive**): cộng thẳng màu mới lên nền, không cần alpha, chuyên dùng cho tia lửa, phép thuật, hào quang phát sáng.
- `Blend One OneMinusSrcAlpha` (**Premultiplied Alpha**): dùng cho kính hoặc hạt khói vừa có vùng đục vừa có vùng phát sáng phản chiếu.

### Shader hoàn chỉnh: Khiên năng lượng

```hlsl
Shader "Docs/EnergyShield"
{
    Properties
    {
        [MainTexture] _MainTex ("Pattern", 2D) = "white" {}
        [MainColor] _BaseColor ("Shield Color", Color) = (0.3, 0.8, 1, 0.35)
    }

    SubShader
    {
        Tags { "RenderType"="Transparent" "Queue"="Transparent" "RenderPipeline"="UniversalPipeline" }

        Pass
        {
            Blend SrcAlpha OneMinusSrcAlpha
            ZWrite Off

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
            };

            TEXTURE2D(_MainTex);
            SAMPLER(sampler_MainTex);

            CBUFFER_START(UnityPerMaterial)
                float4 _MainTex_ST;
                half4 _BaseColor;
            CBUFFER_END

            Varyings vert(Attributes input)
            {
                Varyings output;
                output.positionCS = TransformObjectToHClip(input.positionOS.xyz);
                output.uv = TRANSFORM_TEX(input.uv, _MainTex);
                return output;
            }

            half4 frag(Varyings input) : SV_Target
            {
                half4 tex = SAMPLE_TEXTURE2D(_MainTex, sampler_MainTex, input.uv);
                return tex * _BaseColor;
            }
            ENDHLSL
        }
    }
}
```

> **Lỗi hay gặp:** hai mesh trong suốt lồng vào nhau hoặc đứng sát nhau bị đảo thứ tự hiển thị lúc xoay camera (cái ở xa đè lên cái ở gần). Vì `ZWrite Off`, GPU không dùng Depth Buffer để phân xử từng pixel nữa; URP chỉ sắp xếp các object trong suốt theo khoảng cách từ tâm bounds/pivot đến camera. Đây là giới hạn cố hữu của rasterizer khi vẽ Alpha Blend. Cách xử lý thực chiến anh em hay dùng: tránh lồng hai mesh transparent lớn vào nhau, tách riêng Render Queue (ví dụ `"Queue"="Transparent+1"` cho lớp luôn nằm ngoài), hoặc chuyển sang Alpha Clip nếu không thực sự cần độ mờ trung gian.

Anh em kéo thử thanh `_Alpha` trên bản GLSL chạy trực tiếp bên dưới để xem cơ chế Alpha Blend pha mượt màu foreground lên nền caro phía sau:

<div class="glsl-embed" data-demo="hlsl-14-transparency" data-step="0"></div>

## Alpha Clip bằng `clip()` và hiệu ứng Dissolve

Với lá cây, lưới sắt hay hiệu ứng tan biến (dissolve), mỗi pixel chỉ cần chọn một trong hai: giữ lại hoặc biến mất hẳn. Gọi `clip(x)` trong `frag` sẽ hủy ngay pixel hiện tại nếu `x < 0`:

```hlsl
// Tags đổi sang Cutout, bỏ Blend và giữ nguyên ZWrite On
Tags { "RenderType"="TransparentCutout" "Queue"="AlphaTest" "RenderPipeline"="UniversalPipeline" }
```

```hlsl
// Trong frag
half4 tex = SAMPLE_TEXTURE2D(_MainTex, sampler_MainTex, input.uv) * _BaseColor;
clip(tex.a - _Cutoff);
return half4(tex.rgb, 1);
```

Vì những pixel giữ lại vẫn ghi vào Depth Buffer bình thường (`ZWrite On`), Alpha Clip không bị lỗi sorting như Alpha Blend và đổ bóng chuẩn qua `ShadowCaster` pass. (Một lưu ý hiệu năng cho mobile: trên GPU kiến trúc TBDR, gọi `clip()` sẽ tắt Early-Z rejection của pixel đó, nên anh em chỉ bật trên những vật thể thực sự cần đục lỗ nhé.)

Giờ thay kênh alpha của texture chính bằng một grayscale noise texture (`_NoiseTex`) kèm tham số `_Dissolve` chạy từ `0` đến `1`, tụi mình có ngay cơ chế tan biến bề mặt:

```hlsl
half noise = SAMPLE_TEXTURE2D(_NoiseTex, sampler_NoiseTex, input.uv).r;
clip(noise - _Dissolve);

half4 col = SAMPLE_TEXTURE2D(_MainTex, sampler_MainTex, input.uv) * _BaseColor;
return half4(col.rgb, 1);
```

Khi `_Dissolve` tăng từ `0` lên `1`, các vùng noise tối bị cắt bỏ dần. Ở mức `1.0`, anh em có thể cộng thêm một biên nhỏ (`noise - _Dissolve * 1.01`) để chắc chắn những pixel trắng tuyệt đối (`noise = 1.0`) cũng sạch bong không sót đốm nào.

Thử kéo `_Cutoff` ngay trên khung GLSL bên dưới (tương đương lệnh `clip(mask - _Cutoff)` trong HLSL) để so trực tiếp ranh giới cắt dứt khoát của Alpha Clip với Alpha Blend ở trên:

<div class="glsl-embed" data-demo="hlsl-14-transparency" data-step="1"></div>

## Xem triển khai Dissolve hoàn chỉnh

Muốn nâng cấp đoạn `clip()` nền tảng này lên hiệu ứng có viền cháy HDR phát sáng và điều khiển hình khối tan biến bằng trường khoảng cách (SDF), anh em ghé đọc thêm hai bài phân tích chi tiết của mình:

- [Shader Dissolve trong URP](/lab/shader-dissolve-urp): thêm burn edge HDR quanh ranh giới cắt và shadow caster đồng bộ.
- [Shader Dissolve Transition trong URP](/lab/shader-dissolve-transition-urp): điều khiển vùng chuyển cảnh theo hình học không gian bằng SDF.

Còn đúng một bài cuối cực kỳ quan trọng nữa thôi: sang [Debug shader trong Unity](/docs/hlsl/debug-shader) để biết cách tự bắt bệnh mỗi khi shader dở chứng nhé!
