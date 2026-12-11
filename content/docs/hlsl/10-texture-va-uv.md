---
title: "Texture và UV trong shader URP"
description: "Đọc texture đa nền tảng trong Unity 6 URP bằng TEXTURE2D, SAMPLER và TRANSFORM_TEX, kiểm tra hệ tọa độ UV và kỹ thuật cuộn UV nhiều lớp."
section: "Texture"
order: 10
tags: ["shader", "texture", "uv", "tiling", "hlsl"]
---

Tô màu phẳng mãi thì cũng tới lúc tụi mình dán ảnh lên bề mặt mesh rồi. Để làm việc đó trong shader, anh em cần nắm hai thứ luôn đi kèm nhau: **Texture** (mảng pixel lưu trên GPU) và **UV** (bộ tọa độ 2D gắn trên từng đỉnh mesh để chỉ cho GPU biết lấy đúng điểm ảnh nào dán lên bề mặt 3D).

## Hệ tọa độ UV và cách kiểm tra nhanh

Mỗi đỉnh mesh mang theo cặp số `(u, v)` nằm trong kênh `TEXCOORD0`, thường thuộc miền `[0, 1]`. Trong Unity, gốc `(0, 0)` nằm ở góc dưới trái của texture và `(1, 1)` ở góc trên phải. Giữa các đỉnh của một tam giác, rasterizer tự nội suy UV trước khi đưa vào fragment shader.

Mỗi khi nghi ngờ UV của mesh bị lật, kéo giãn hay đánh số sai, mẹo nhanh nhất mình hay làm là xuất thẳng `uv` ra kênh đỏ và xanh lá:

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

Nếu anh em cần đọc texture ngay trong **vertex shader** (ví dụ lấy heightmap để đẩy đỉnh), GPU lúc này chưa có đạo hàm pixel để chọn mipmap nên không gọi được `SAMPLE_TEXTURE2D`. Thay vào đó, mình dùng `SAMPLE_TEXTURE2D_LOD` và truyền rõ mip level:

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

Anh em kéo thử thanh trượt `_Tiling` ở khung GLSL chạy trực tiếp bên dưới để thấy rõ cách nhân UV rồi lấy phần thập phân giúp lặp hoa văn đều tăm tắp:

<div class="glsl-embed" data-demo="hlsl-10-uv-tiling" data-step="0"></div>

## Cuộn UV (UV Scrolling) trong thực tế

Thay vì dịch chuyển Transform của mesh để làm phông nền chuyển động (mây trôi, nền vũ trụ, băng chuyền), anh em chỉ cần cộng thêm offset theo `_Time.y` vào UV trong vertex shader là mượt ngay:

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

Hai chi tiết nhỏ nhưng rất hay vướng lúc setup asset:

- **Chiều cuộn bị ngược dấu:** cộng giá trị dương vào `uv.y` nghĩa là đẩy cửa sổ lấy mẫu lên trên, nên hình ảnh nhìn trên màn hình lại trôi **xuống dưới**.
- **Wrap Mode phải là `Repeat`:** nếu để `Clamp`, ngay khi UV vượt khỏi `[0, 1]`, GPU sẽ kẹp vào hàng pixel ngoài cùng và kéo thành mấy vệt sọc dài rất xấu. Anh em mở Import Settings của texture, chuyển Wrap Mode sang `Repeat` rồi nhấn Apply là xong.

Thử kéo `_ScrollSpeed` trên bản GLSL bên dưới để xem UV panning chạy liên tục theo thời gian (anh em cũng có thể bấm sang Bước 3 để ngó thêm kiểu xoay Polar UV):

<div class="glsl-embed" data-demo="hlsl-10-uv-tiling" data-step="1"></div>

## Mở rộng: Parallax hai lớp trong một Pass

Muốn tạo cảm giác chiều sâu mà không tốn thêm draw call, anh em chỉ cần thêm một texture sao gần (`_StarTex`) kèm bộ UV thứ hai (`TEXCOORD1`) cuộn nhanh hơn lớp nền, rồi cộng thẳng ở `frag`:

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

Gộp hai lớp vào cùng một shader kiểu này giúp tránh overdraw ngon lành so với việc xếp hai Quad trong suốt chồng lên nhau. Tiếp theo tụi mình cùng chơi với pha màu và gradient ở bài [Màu và gradient](/docs/hlsl/mau-va-gradient) nhé!
