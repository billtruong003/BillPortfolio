---
title: "Texture và UV trong shader URP"
description: "Đọc texture đa nền tảng trong Unity 6 URP bằng TEXTURE2D, SAMPLER và TRANSFORM_TEX, kiểm tra hệ tọa độ UV và kỹ thuật cuộn UV nhiều lớp."
section: "Texture"
order: 10
tags: ["shader", "texture", "uv", "tiling", "hlsl"]
---

Texture là mảng pixel lưu trên GPU, còn UV là bộ tọa độ 2D gắn trên từng đỉnh mesh để ánh xạ vị trí trên bề mặt 3D vào đúng điểm ảnh trên texture.

## Hệ tọa độ UV và cách kiểm tra nhanh

Mỗi đỉnh mesh mang theo cặp số `(u, v)` nằm trong kênh `TEXCOORD0`, thường thuộc miền `[0, 1]`. Trong Unity, gốc `(0, 0)` nằm ở góc dưới trái của texture và `(1, 1)` nằm ở góc trên phải. Giữa các đỉnh của một tam giác, rasterizer tự nội suy UV trước khi truyền vào fragment shader.

Khi cần xác nhận UV của mesh có bị lật, kéo giãn hay đánh số sai không, cách nhanh nhất là xuất thẳng `uv` ra kênh đỏ và xanh lá:

```hlsl
half4 frag(Varyings input) : SV_Target
{
    return half4(input.uv, 0, 1); // u -> Red, v -> Green
}
```

Trên một Quad chuẩn: góc dưới trái đen `(0, 0)`, góc dưới phải đỏ `(1, 0)`, góc trên trái xanh lá `(0, 1)`, góc trên phải vàng `(1, 1)`.

## Macro TEXTURE2D và SAMPLER trong URP

URP không dùng cú pháp `sampler2D` / `tex2D` kiểu cũ mà tách riêng tài nguyên ảnh (`TEXTURE2D`) và bộ lọc lấy mẫu (`SAMPLER`). Cách tách này giúp shader biên dịch thống nhất trên DirectX, Vulkan và Metal, đồng thời cho phép nhiều texture dùng chung một sampler để tiết kiệm sampler slot phần cứng.

```hlsl
// Luôn khai báo ngoài CBUFFER_START(UnityPerMaterial)
TEXTURE2D(_MainTex);
SAMPLER(sampler_MainTex);

// Lấy mẫu trong fragment shader (tự tính mipmap theo đạo hàm màn hình)
half4 tex = SAMPLE_TEXTURE2D(_MainTex, sampler_MainTex, input.uv);
```

Quy ước đặt tên `sampler` + tên texture (`sampler_MainTex`) để Unity tự động ánh xạ **Filter Mode** và **Wrap Mode** từ Import Settings của texture đó.

Nếu bạn cần đọc texture trong **vertex shader** (ví dụ lấy heightmap để đẩy đỉnh), GPU chưa có đạo hàm pixel để chọn mipmap nên không dùng được `SAMPLE_TEXTURE2D`. Thay vào đó, gọi `SAMPLE_TEXTURE2D_LOD` và truyền rõ mip level:

```hlsl
half height = SAMPLE_TEXTURE2D_LOD(_HeightMap, sampler_HeightMap, input.uv, 0).r;
```

## Tiling, Offset và TRANSFORM_TEX

Mọi property kiểu `2D` trong ShaderLab đều có sẵn hai ô **Tiling** và **Offset** trên Material Inspector (trừ khi gắn attribute `[NoScaleOffset]`). Unity truyền dữ liệu này vào shader qua biến tự động `<tên texture>_ST`:

- `.xy`: hệ số lặp (Tiling).
- `.zw`: độ dịch chuyển (Offset).

Khác với `TEXTURE2D`, biến `_ST` là một `float4` nên **bắt buộc** đặt trong `CBUFFER_START(UnityPerMaterial)` để không làm gãy SRP Batcher:

```hlsl
CBUFFER_START(UnityPerMaterial)
    float4 _MainTex_ST;
CBUFFER_END

// Thực hiện ở vertex shader để GPU tính theo đỉnh thay vì theo từng pixel
output.uv = TRANSFORM_TEX(input.uv, _MainTex); // tương đương input.uv * _MainTex_ST.xy + _MainTex_ST.zw
```

## Cuộn UV (UV Scrolling) trong thực tế

Thay vì dịch chuyển Transform của mesh để tạo phông nền chuyển động (mây trôi, nền vũ trụ, băng chuyền), chỉ cần cộng thêm offset theo `_Time.y` vào UV trong vertex shader:

```hlsl
Shader "Docs/ScrollingSpace"
{
    Properties
    {
        [MainTexture] _MainTex ("Texture", 2D) = "white" {}
        [MainColor] _BaseColor ("Tint", Color) = (1, 1, 1, 1)
        _ScrollSpeed ("Scroll Speed (XY)", Vector) = (0, 0.1, 0, 0)
    }

    SubShader
    {
        Tags { "RenderType"="Opaque" "RenderPipeline"="UniversalPipeline" }

        Pass
        {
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
                float4 _ScrollSpeed;
            CBUFFER_END

            Varyings vert(Attributes input)
            {
                Varyings output;
                output.positionCS = TransformObjectToHClip(input.positionOS.xyz);
                output.uv = TRANSFORM_TEX(input.uv, _MainTex);
                output.uv += _ScrollSpeed.xy * _Time.y;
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

Lưu ý hai chi tiết thực tế khi setup asset:

- **Chiều cuộn bị ngược dấu:** cộng giá trị dương vào `uv.y` nghĩa là đẩy cửa sổ lấy mẫu lên trên, nên hình ảnh trên màn hình sẽ trôi **xuống dưới**.
- **Wrap Mode phải là `Repeat`:** nếu để `Clamp`, ngay khi UV vượt ra khỏi khoảng `[0, 1]`, GPU sẽ kẹp vào hàng pixel ngoài cùng và kéo thành các vệt sọc dài. Mở Import Settings của texture, chuyển Wrap Mode sang `Repeat` rồi nhấn Apply.

## Mở rộng: Parallax hai lớp trong một Pass

Để tạo cảm giác chiều sâu mà không tốn thêm draw call, bạn chỉ cần thêm một texture sao gần (`_StarTex`) kèm bộ UV thứ hai (`TEXCOORD1`) cuộn nhanh hơn lớp nền, rồi cộng thẳng ở `frag`:

```hlsl
// Trong Varyings
float2 uvNear : TEXCOORD1;

// Trong vert
output.uvNear = TRANSFORM_TEX(input.uv, _StarTex) + _ScrollSpeed.xy * 3.0 * _Time.y;

// Trong frag
half4 farLayer  = SAMPLE_TEXTURE2D(_MainTex, sampler_MainTex, input.uv);
half4 nearLayer = SAMPLE_TEXTURE2D(_StarTex, sampler_StarTex, input.uvNear);
return half4(farLayer.rgb * _BaseColor.rgb + nearLayer.rgb, 1);
```

Cách gộp hai lớp vào cùng một shader giúp tránh overdraw so với việc xếp hai Quad trong suốt chồng lên nhau.
