---
title: "URP 17 Render Graph & Fullscreen Post-Process Shader trong Unity 6"
description: "Viết shader hậu kỳ toàn màn hình chuẩn Unity 6 URP 17 với Blit.hlsl, Vert/Varyings dựng sẵn và SAMPLE_TEXTURE2D_X(_BlitTexture) cho Vignette, Chromatic Aberration, Retro Pixelate và cách gắn vào Full Screen Pass Renderer Feature hoặc RecordRenderGraph."
section: "Production & Tối ưu"
order: 27
tags: ["shader", "post processing", "render graph", "fullscreen", "blit", "urp 17", "unity 6"]
---

Hello anh em, chào mừng mọi người tới bài số 27, chặng cuối cùng trong bộ tài liệu HLSL cho Unity 6 URP của Bill. Suốt 26 bài trước, tụi mình luôn gắn shader lên từng vật thể 3D cụ thể (nhân vật, mặt nước, thanh máu, viên đá). Bài cuối này mình mở rộng góc nhìn ra **toàn màn hình (Fullscreen Post-Processing)**: nhận bức ảnh hoàn chỉnh mà camera vừa render xong, chạy qua một fragment shader tùy chỉnh để tạo **Vignette**, **Chromatic Aberration** hay **Retro Pixelate**, rồi xuất ra màn hình.

Tin vui là từ Unity 6 (URP 17) với kiến trúc **Render Graph**, việc viết và gắn một shader hậu kỳ toàn màn hình gọn hơn thời URP cũ rất nhiều.

## Kiến trúc Fullscreen Shader chuẩn URP 17 với `Blit.hlsl`

Ở các bản Unity cũ, muốn làm post-processing người ta hay phải tự viết vertex shader vẽ một tấm Quad phủ màn hình, tự tính ma trận và đau đầu chuyện đảo trục Y giữa DirectX với OpenGL. Trong Unity 6 URP 17, toàn bộ phần đó đã được dọn sẵn trong file `Blit.hlsl` của gói Core RP:

```hlsl
#include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
#include "Packages/com.unity.render-pipelines.core/Runtime/Utilities/Blit.hlsl"
```

Khi include `Blit.hlsl`, anh em nhận miễn phí luôn ba thứ quan trọng nhất:

1. **Hàm vertex `Vert` dựng sẵn:** Chỉ cần khai báo `#pragma vertex Vert` (chữ `V` viết hoa!). Bên trong, URP vẽ một tam giác lớn phủ kín viewport bằng `SV_VertexID` (nhanh hơn vẽ Quad 2 tam giác vì không bị đường chéo gây thừa tính toán quad-pixel ở giữa màn hình).
2. **Struct `Varyings` dựng sẵn:** Đã chứa sẵn `positionCS` và `float2 texcoord` (tọa độ UV màn hình `[0, 1]` đã tự động chuẩn hóa và xử lý lật trục Y theo từng Graphics API).
3. **Texture nguồn `_BlitTexture`:** Là bức ảnh khung hình hiện tại mà URP truyền vào. Luôn đọc nó bằng macro `SAMPLE_TEXTURE2D_X(_BlitTexture, sampler_LinearClamp, uv)` (hậu tố `_X` đảm bảo shader không bị gãy khi chạy chế độ VR/XR Single-Pass Instanced).

Khung cơ bản chưa biến đổi màu (pass-through) chỉ ngắn chừng này:

```hlsl
ZWrite Off
Cull Off
ZTest Always

// Trong frag(Varyings input) : SV_Target
float2 uv = input.texcoord;
half4 col = SAMPLE_TEXTURE2D_X(_BlitTexture, sampler_LinearClamp, uv);
return col;
```

Đây là cảnh nguồn ban đầu trước khi áp bất kỳ bộ lọc hậu kỳ nào lên `_BlitTexture`:

<div class="glsl-embed" data-demo="hlsl-27-fullscreen-post" data-step="0"></div>

## Ba hiệu ứng Fullscreen kinh điển viết gọn trong vài dòng HLSL

### 1. Vignette (làm tối 4 góc khung hình)

Vignette giúp gom sự tập trung của người chơi vào giữa màn hình hoặc báo hiệu nhân vật sắp hết máu. Ta đo khoảng cách từ `uv` tới tâm màn hình `(0.5, 0.5)`, bình phương nó lên để vùng giữa gần như nguyên vẹn và 4 góc tối dần mượt mà:

```hlsl
half3 col = SAMPLE_TEXTURE2D_X(_BlitTexture, sampler_LinearClamp, uv).rgb;
float dist = length(uv - 0.5);
half vignette = saturate(1.0 - dist * dist * 2.2 * _VignetteStrength);
col *= vignette;
```

Kéo thanh trượt `_Vignette` để cảm nhận mức độ bo tối bốn góc:

<div class="glsl-embed" data-demo="hlsl-27-fullscreen-post" data-step="1"></div>

### 2. Chromatic Aberration (tán sắc ống kính RGB)

Hiệu ứng tách viền đỏ và xanh dương ở mép màn hình cực kỳ ăn khớp lúc nhân vật bị dính đòn, nổ bom, hoặc lướt tốc độ cao (dash). Thay vì đọc `_BlitTexture` 1 lần, ta đẩy lệch UV dọc theo vector hướng ra khỏi tâm `dir = (uv - 0.5) * _ChromaticOffset` để lấy mẫu riêng 3 kênh R, G, B:

```hlsl
float2 dir = (uv - 0.5) * _ChromaticOffset;
half r = SAMPLE_TEXTURE2D_X(_BlitTexture, sampler_LinearClamp, uv + dir).r;
half g = SAMPLE_TEXTURE2D_X(_BlitTexture, sampler_LinearClamp, uv).g;
half b = SAMPLE_TEXTURE2D_X(_BlitTexture, sampler_LinearClamp, uv - dir).b;
half3 col = half3(r, g, b);
```

Nhờ nhân với `(uv - 0.5)`, vùng tâm màn hình gần như sắc nét tuyệt đối (`dir ≈ 0`), càng ra sát 4 rìa thì ba kênh màu càng tách mạnh giống hệt thấu kính thật:

<div class="glsl-embed" data-demo="hlsl-27-fullscreen-post" data-step="2"></div>

### 3. Retro Pixelate (hạ độ phân giải kiểu máy game cổ)

Muốn biến cả thế giới 3D mượt mà thành phong cách pixel art / PS1 ngay trong một nốt nhạc, chỉ cần làm tròn bậc thang (quantize) tọa độ `uv` **trước khi** truyền vào `SAMPLE_TEXTURE2D_X`. Nhớ nhân theo tỉ lệ khung hình `_ScreenParams.x / _ScreenParams.y` để từng ô pixel luôn vuông vức chứ không bị kéo dẹt:

```hlsl
float aspect = _ScreenParams.x / _ScreenParams.y;
float2 grid = float2(_PixelBlocks * aspect, _PixelBlocks);
float2 pixelUV = (floor(uv * grid) + 0.5) / grid;
half3 col = SAMPLE_TEXTURE2D_X(_BlitTexture, sampler_PointClamp, pixelUV).rgb;
```

Cộng thêm `0.5` trước khi chia cho `grid` giúp lấy mẫu đúng tâm mỗi ô vuông, tránh hiện tượng viền bị lệch nửa pixel; và dùng `sampler_PointClamp` giúp ô pixel sắc cạnh không bị nhòe. Thử kéo `_PixelBlocks` xuống mức thấp ở bản demo dưới đây:

<div class="glsl-embed" data-demo="hlsl-27-fullscreen-post" data-step="3"></div>

## Shader Fullscreen tổng hợp chuẩn Unity 6 URP 17

Gộp cả ba hiệu ứng vào một file `.shader` duy nhất (có thể tắt từng hiệu ứng bằng cách kéo thanh trượt về `0` hoặc thêm keyword nếu muốn tối ưu mobile tối đa):

```hlsl
Shader "Docs/FullscreenPostURP17"
{
    Properties
    {
        _VignetteStrength ("Vignette Strength", Range(0, 2)) = 0.8
        _ChromaticOffset ("Chromatic Offset", Range(0, 0.04)) = 0.008
        _PixelBlocks ("Pixel Height (0 = Off)", Range(0, 240)) = 0
    }

    SubShader
    {
        Tags { "RenderType"="Opaque" "RenderPipeline"="UniversalPipeline" }
        ZWrite Off
        Cull Off
        ZTest Always

        Pass
        {
            Name "CustomFullscreenPost"

            HLSLPROGRAM
            #pragma vertex Vert
            #pragma fragment Frag

            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
            #include "Packages/com.unity.render-pipelines.core/Runtime/Utilities/Blit.hlsl"

            CBUFFER_START(UnityPerMaterial)
                half  _VignetteStrength;
                float _ChromaticOffset;
                float _PixelBlocks;
            CBUFFER_END

            half4 Frag(Varyings input) : SV_Target
            {
                UNITY_SETUP_STEREO_EYE_INDEX_POST_VERTEX(input);
                float2 uv = input.texcoord;

                // 1. Retro Pixelate (chỉ chạy khi _PixelBlocks >= 8)
                if (_PixelBlocks >= 8.0)
                {
                    float aspect = _ScreenParams.x / _ScreenParams.y;
                    float2 grid = float2(_PixelBlocks * aspect, _PixelBlocks);
                    uv = (floor(uv * grid) + 0.5) / grid;
                }

                // 2. Chromatic Aberration
                float2 dir = (uv - 0.5) * _ChromaticOffset;
                half r = SAMPLE_TEXTURE2D_X(_BlitTexture, sampler_LinearClamp, uv + dir).r;
                half g = SAMPLE_TEXTURE2D_X(_BlitTexture, sampler_LinearClamp, uv).g;
                half b = SAMPLE_TEXTURE2D_X(_BlitTexture, sampler_LinearClamp, uv - dir).b;
                half3 col = half3(r, g, b);

                // 3. Vignette
                float dist = length(input.texcoord - 0.5);
                half vig = saturate(1.0 - dist * dist * 2.2 * _VignetteStrength);
                col *= vig;

                return half4(col, 1.0h);
            }
            ENDHLSL
        }
    }
}
```

## Hai cách gắn Shader vào URP 17 (từ không cần 1 dòng C# tới Render Graph)

### Cách 1: Dùng Full Screen Pass Renderer Feature (0 dòng C#)

Với 90% nhu cầu hậu kỳ thông thường (Vignette, CRT, Hit Flash, Pixelate, Outline màn hình), anh em **không cần viết bất kỳ file C# nào cả**:

1. Tạo một Material mới dùng shader `Docs/FullscreenPostURP17`.
2. Mở file **URP Renderer Asset** (thường tên là `PC_Renderer` hoặc `UniversalRenderer`) trong dự án.
3. Nhấn **Add Renderer Feature > Full Screen Pass Renderer Feature**.
4. Thiết lập nhanh 3 dòng:
   - **Injection Point:** chọn `Before Rendering Post Processing` (nếu muốn Bloom/Tonemapping của URP chạy lên trên hiệu ứng của mình) hoặc `After Rendering Post Processing` (để hiệu ứng như Pixelate hay Vignette chạy cuối cùng).
   - **Fetch Color Buffer:** tích bật để URP tự copy ảnh camera hiện tại gán vào `_BlitTexture` mà không bị lỗi vừa đọc vừa ghi cùng một texture.
   - **Pass Material:** kéo Material vừa tạo vào.

Vậy là xong! Chỉnh thanh trượt trên Material là thấy ngay kết quả thời gian thực trên cả Game View lẫn Scene View.

### Cách 2: Viết `RecordRenderGraph` khi cần kiểm soát bằng C# hoặc Volume

Nếu anh em muốn kết hợp nhiều pass nối tiếp nhau (như Blur 2 chiều ngang + dọc), đọc thông số động từ **URP Volume Component**, hoặc chỉ bật pass khi nhân vật trúng đòn để tiết kiệm tài nguyên GPU, lúc đó mới cần viết một `ScriptableRenderPass` chuẩn Unity 6 dùng `RecordRenderGraph` (thay thế hoàn toàn hàm `Execute` cũ đã bị đánh dấu deprecated):

```csharp
using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.Rendering.RenderGraphModule;
using UnityEngine.Rendering.RenderGraphModule.Util;
using UnityEngine.Rendering.Universal;

public sealed class CustomFullscreenPass : ScriptableRenderPass
{
    private readonly Material _material;

    public CustomFullscreenPass(Material material)
    {
        _material = material;
        renderPassEvent = RenderPassEvent.AfterRenderingPostProcessing;
    }

    public override void RecordRenderGraph(RenderGraph renderGraph, ContextContainer frameData)
    {
        if (_material == null) return;

        var resourceData = frameData.Get<UniversalResourceData>();
        if (resourceData.isActiveTargetBackBuffer) return;

        TextureHandle source = resourceData.activeColorTexture;
        var desc = renderGraph.GetTextureDesc(source);
        desc.name = "_CustomPostTempColor";
        desc.clearBuffer = false;

        TextureHandle destination = renderGraph.CreateTexture(desc);

        // Chạy 1 lần Blit từ source sang destination bằng shader của tụi mình
        var blitParams = new RenderGraphUtils.BlitMaterialParameters(source, destination, _material, 0);
        renderGraph.AddBlitPass(blitParams, passName: "Custom Fullscreen Post Pass");

        // Hoán đổi con trỏ màu hiện tại sang destination (0 lần copy thừa!)
        resourceData.cameraColor = destination;
    }
}
```

Điểm tuyệt vời của **Render Graph** nằm ngay ở dòng cuối cùng `resourceData.cameraColor = destination;`. Thay vì phải Blit hai lần (từ Camera sang Temp rồi lại Blit ngược từ Temp về Camera như URP 14 trở về trước), Render Graph chỉ cần đổi con trỏ texture đầu ra, cắt bỏ hẳn một lượt full-screen copy tốn băng thông bộ nhớ, cực kỳ thân thiện với mobile.

---

## Khép lại hành trình 27 bài HLSL cho Unity 6 URP

Chúc mừng anh em đã đi trọn vẹn cả 27 bài từ những khái niệm cơ bản đầu tiên như ShaderLab, UV, ma trận không gian, tới ánh sáng PBR/Toon, Procedural Noise, Dissolve, SDF, Depth Texture, Stencil, tối ưu SRP Batcher/Instancing và chốt hạ bằng Render Graph Fullscreen Post-Processing của Unity 6.

Từ cột mốc này, anh em đã có đủ hành trang để tự tin đọc hiểu mã nguồn URP và tự chế ra gần như bất kỳ hiệu ứng hình ảnh nào cho game của mình. Hai bước đi tiếp theo Bill gợi ý để tay nghề lên cực nhanh:

- Khám phá mục [Shader Lab](/lab) để xem các bài phân tích thực chiến đầy đủ hơn (Toon hoàn chỉnh, Stylized Water, Dissolve Shapes, Vertex Dissolve) kèm live WebGL thử nghiệm ngay trên trình duyệt.
- Nếu muốn rèn thêm tư duy toán học shader thuần túy theo chuẩn WebGL / Shadertoy và đối chiếu cú pháp song song với HLSL, anh em có thể dạo thêm bên bộ tài liệu [GLSL](/docs/glsl).

Cảm ơn anh em đã đồng hành cùng Bill suốt series này. Cứ mạnh dạn mở Unity lên, vọc hỏng rồi debug sửa lại vài lần là shader tự ngấm vào máu ngay thôi. Chúc anh em làm ra thật nhiều khung hình đẹp và mượt nhé!
