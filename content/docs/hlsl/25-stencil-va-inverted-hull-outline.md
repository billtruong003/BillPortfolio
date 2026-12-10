---
title: "Stencil Buffer và Inverted Hull Outline trong Unity 6 URP"
description: "Tạo viền nhân vật 3D bằng kỹ thuật 2-pass Inverted Hull (Cull Front), xử lý lỗi tách cạnh hard-edge với smoothed normal, và dùng Stencil Buffer làm hiệu ứng X-Ray xuyên tường hoặc portal."
section: "Hiệu ứng & Procedural"
order: 25
tags: ["shader", "outline", "inverted hull", "stencil", "xray", "toon", "urp"]
---

Khi làm game phong cách anime, cel-shading hay cần đánh dấu mục tiêu đang được chọn, một đường viền sắc nét bao quanh nhân vật giúp tách chủ thể bật hẳn khỏi hậu cảnh rối mắt. Cùng trong bài này, tụi mình sẽ đi qua hai vũ khí cấp độ pipeline rất hay đi đôi với nhau trong Unity 6 URP: **Inverted Hull Outline** (vẽ viền bằng Pass lộn ngược mặt) và **Stencil Buffer** (mặt nạ đánh dấu pixel dùng cho X-Ray xuyên tường hoặc cổng không gian Portal).

Bắt đầu từ một mesh toon cơ bản chưa có viền gì cả. Anh em có thể kéo chuột xoay khối 3D dưới đây để quan sát rìa khối trên nền tối:

<div class="glsl-embed" data-demo="hlsl-25-stencil-outline" data-step="0"></div>

## Phần 1: 2-Pass Inverted Hull Outline (`Cull Front`)

Ý tưởng của Inverted Hull đơn giản đến bất ngờ: vẽ cùng một mesh **hai lần**:

1. **Pass 1 (vẽ thân chính):** Giữ `Cull Back` bình thường, tô màu toon/lit và ghi độ sâu vào Depth Buffer.
2. **Pass 2 (vẽ lớp vỏ viền):** Bật `Cull Front` (ẩn hết mặt trước, chỉ vẽ mặt lưng phía sau) và **đẩy các đỉnh phồng ra ngoài dọc theo hướng vector pháp tuyến** một đoạn `_OutlineWidth`.

Vì mặt lưng đã bị phồng to hơn thân gốc, phần rìa nhô ra ngoài mép thân sẽ lộ ra đúng thành một đường viền bao quanh mesh, còn phần nằm sau thân đã bị Depth Test loại bỏ tự động.

> **Lưu ý đặc trưng của URP khi viết 2 Pass trong cùng một Shader:**
> Khác với Built-in Pipeline tự động chạy mọi Pass không gắn `LightMode`, URP chỉ thực thi những Pass có tag `LightMode` nằm trong danh sách nó hỗ trợ ở Forward Renderer. Để cả 2 Pass cùng chạy trong một file `.shader` mà không cần thêm Renderer Feature, Pass chính gắn `"LightMode"="UniversalForward"` và Pass viền gắn `"LightMode"="SRPDefaultUnlit"`.

### Đẩy đỉnh trong Object Space so với Clip Space

Cách nhanh nhất là đẩy thẳng trong Object Space:

```hlsl
// Đơn giản, nhưng nhân vật càng đứng xa camera thì viền càng bé lại
float3 extrudedOS = input.positionOS.xyz + normalize(input.normalOS) * _OutlineWidth;
output.positionCS = TransformObjectToHClip(extrudedOS);
```

Nếu anh em muốn đường viền giữ độ dày **ổn định theo số pixel màn hình** (dù nhân vật chạy ra xa hay tiến sát camera), ta chuyển sang đẩy ngay trong **Clip Space** và nhân thêm `positionCS.w` để triệt tiêu phép chia phối cảnh:

```hlsl
Varyings vertOutline(Attributes input)
{
    Varyings output;
    float4 clipPos = TransformObjectToHClip(input.positionOS.xyz);

    // Chuyển normal sang Clip Space (bỏ thành phần tịnh tiến)
    float3 normalWS = TransformObjectToWorldNormal(input.normalOS);
    float3 normalCS = TransformWorldToHClipDir(normalWS, true);

    // Chỉnh theo tỉ lệ màn hình để viền ngang và dọc dày bằng nhau
    float2 screenOffset = normalize(normalCS.xy) / _ScreenParams.xy * _OutlinePixels * 2.0;

    // Nhân clipPos.w để độ dày tính theo pixel không bị nhỏ đi khi ra xa
    clipPos.xy += screenOffset * clipPos.w;
    output.positionCS = clipPos;
    return output;
}
```

Thử xoay mô hình và kéo thanh trượt `_OutlineWidth` ở bước 2 để thấy Pass `Cull Front` ôm trọn khối 3D như thế nào:

<div class="glsl-embed" data-demo="hlsl-25-stencil-outline" data-step="1"></div>

### Cái bẫy kinh điển: Mesh cạnh cứng (Hard Edge) bị hở khe

Hãy thử áp shader Inverted Hull lên một khối **Cube** mặc định của Unity, anh em sẽ thấy ngay một lỗi rất khó chịu: 6 mặt của hình lập phương tách rời nhau ra, để lộ khe hở trắng toác ở 8 góc cạnh!

Nguyên nhân là ở các cạnh cứng (hard edge), phần mềm 3D phải nhân bản đỉnh tại cùng một vị trí, mỗi đỉnh mang pháp tuyến vuông góc với một mặt riêng. Khi đẩy mỗi đỉnh theo `normalOS` riêng của nó, các mặt bị tách ra theo những hướng khác nhau thay vì phồng liền khối.

Cách xử lý chuẩn trong dây chuyền làm game anime (như Genshin Impact hay Guilty Gear):

1. Viết một script Editor nhỏ (hoặc plugin trong Blender) duyệt qua toàn bộ đỉnh trùng vị trí trên mesh và tính **vector pháp tuyến trung bình (Smoothed Normal)**.
2. Chuyển smoothed normal đó sang Tangent Space (hoặc giữ nguyên Object Space) rồi **bake vào kênh Vertex Color** (`COLOR`) hoặc một kênh UV trống (`TEXCOORD3`) của mesh.
3. Trong Pass Outline, thay vì đọc `input.normalOS`, ta giải mã `input.color.rgb * 2.0 - 1.0` để đẩy đỉnh. Kết quả là bề mặt vẫn giữ ánh sáng cạnh sắc ở Pass chính, còn lớp viền phồng ra liền mạch không hề rách một góc nào.

## Phần 2: Stencil Buffer cho X-Ray Silhouette và Portal Mask

Nếu Depth Buffer lưu khoảng cách xa gần của pixel, thì **Stencil Buffer** giống như một tờ giấy nháp 8-bit (lưu số nguyên từ `0` đến `255`) gắn kèm mỗi pixel trên màn hình. Shader có thể **ghi một mã số** vào ô đó, rồi Pass hoặc vật thể khác tới sau sẽ **đọc mã số để quyết định có được phép vẽ hay không**.

Cú pháp khối `Stencil` trong ShaderLab rất gọn, xoay quanh bốn dòng chính:

```hlsl
Stencil
{
    Ref 1           // Giá trị tham chiếu (0..255) để so sánh hoặc ghi
    Comp Always     // Điều kiện so sánh: Always, Equal, NotEqual, Greater, Less...
    Pass Replace    // Làm gì với Stencil khi cả Stencil Test và Depth Test đều qua
    ZFail Keep      // Làm gì khi qua Stencil Test nhưng trượt Depth Test (bị tường che!)
}
```

### Trường hợp 1: X-Ray nhìn xuyên tường khi nhân vật bị che khuất

Trong game bắn súng hoặc hành động góc nhìn thứ 3, khi nhân vật đi khuất sau bức tường, mình muốn hiển thị bóng dáng phát sáng (X-Ray Silhouette) nhưng **tuyệt đối không để bóng X-Ray vẽ đè lên phần cơ thể đang lộ ra ngoài**.

Sự kết hợp giữa `Stencil` và `ZTest Greater` giải quyết bài toán này cực kỳ sạch:

- **Pass 1 (Nhân vật bình thường):** Ghi `Ref 2`, `Comp Always`, `Pass Replace` cho những pixel không bị tường che.
- **Pass 2 (Lớp X-Ray):** Đặt `ZTest Greater` (chỉ vẽ những pixel **đang nằm sau** bức tường), `ZWrite Off`, và đặt `Stencil { Ref 2, Comp NotEqual }` để không bao giờ vẽ lấn sang phần thân đang hiện rõ. Trong `frag`, dùng hiệu ứng viền Fresnel cộng đường scanline chạy dọc để ra đúng chất hologram/X-Ray.

Nhìn thử hiệu ứng X-Ray Silhouette Fresnel + Scanline trên mô hình 3D:

<div class="glsl-embed" data-demo="hlsl-25-stencil-outline" data-step="2"></div>

### Trường hợp 2: Cửa sổ Portal (Thế giới bên trong cánh cổng)

Một ứng dụng cực hay khác của Stencil là làm cổng dịch chuyển hoặc gương thần kỳ:

1. **Shader mặt kính cổng (Portal Mask):** Tắt ghi màu (`ColorMask 0`), tắt ghi sâu (`ZWrite Off`), vẽ trước với `"Queue"="Geometry-1"`, và ghi dấu `Stencil { Ref 5, Comp Always, Pass Replace }`.
2. **Các vật thể nằm trong thế giới sau cổng:** Gắn `Stencil { Ref 5, Comp Equal }`. GPU sẽ tự động cắt gọt gọn gàng, chỉ cho phép chúng xuất hiện đúng trong khung hình chiếc cổng mang số `5`.

## Khung Shader hoàn chỉnh: Toon + Inverted Hull + Stencil đánh dấu

Dưới đây là file shader 2-Pass chạy thẳng trong Unity 6 URP 17 (tương thích SRP Batcher nhờ khai báo CBUFFER đồng nhất giữa hai Pass):

```hlsl
Shader "Docs/ToonOutlineStencilURP"
{
    Properties
    {
        [MainColor] _BaseColor ("Base Color", Color) = (0.94, 0.65, 0.32, 1)
        _ShadowColor ("Shadow Tint", Color) = (0.38, 0.30, 0.50, 1)
        _OutlineColor ("Outline Color", Color) = (0.08, 0.06, 0.12, 1)
        _OutlineWidth ("Outline Width", Range(0.0, 0.1)) = 0.03
        [IntRange] _StencilRef ("Stencil Ref ID", Range(0, 255)) = 2
    }

    SubShader
    {
        Tags { "RenderType"="Opaque" "RenderPipeline"="UniversalPipeline" }

        HLSLINCLUDE
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"

            // Khai báo CBUFFER chung cho cả 2 Pass để giữ SRP Batcher compatibility
            CBUFFER_START(UnityPerMaterial)
                half4 _BaseColor;
                half4 _ShadowColor;
                half4 _OutlineColor;
                float _OutlineWidth;
            CBUFFER_END
        ENDHLSL

        // Pass 1: Thân chính Toon + ghi mã Stencil
        Pass
        {
            Name "ToonForward"
            Tags { "LightMode"="UniversalForward" }
            Cull Back

            Stencil
            {
                Ref [_StencilRef]
                Comp Always
                Pass Replace
            }

            HLSLPROGRAM
            #pragma vertex vert
            #pragma fragment frag
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Lighting.hlsl"

            struct Attributes
            {
                float4 positionOS : POSITION;
                float3 normalOS   : NORMAL;
            };

            struct Varyings
            {
                float4 positionCS : SV_POSITION;
                float3 normalWS   : TEXCOORD0;
            };

            Varyings vert(Attributes input)
            {
                Varyings output;
                output.positionCS = TransformObjectToHClip(input.positionOS.xyz);
                output.normalWS = TransformObjectToWorldNormal(input.normalOS);
                return output;
            }

            half4 frag(Varyings input) : SV_Target
            {
                float3 n = normalize(input.normalWS);
                Light mainLight = GetMainLight();
                half ndotl = saturate(dot(n, mainLight.direction));
                half lit = smoothstep(0.28h, 0.33h, ndotl);
                half3 col = lerp(_BaseColor.rgb * _ShadowColor.rgb, _BaseColor.rgb, lit) * mainLight.color;
                return half4(col, 1.0h);
            }
            ENDHLSL
        }

        // Pass 2: Inverted Hull Outline (Cull Front)
        Pass
        {
            Name "InvertedHullOutline"
            Tags { "LightMode"="SRPDefaultUnlit" }
            Cull Front

            Stencil
            {
                Ref [_StencilRef]
                Comp NotEqual
                Pass Keep
            }

            HLSLPROGRAM
            #pragma vertex vertOutline
            #pragma fragment fragOutline

            struct Attributes
            {
                float4 positionOS : POSITION;
                float3 normalOS   : NORMAL;
            };

            struct Varyings
            {
                float4 positionCS : SV_POSITION;
            };

            Varyings vertOutline(Attributes input)
            {
                Varyings output;
                float3 extrudedOS = input.positionOS.xyz + normalize(input.normalOS) * _OutlineWidth;
                output.positionCS = TransformObjectToHClip(extrudedOS);
                return output;
            }

            half4 fragOutline(Varyings input) : SV_Target
            {
                return _OutlineColor;
            }
            ENDHLSL
        }
    }
}
```

Để làm thêm lớp X-Ray xuyên tường trong URP sạch sẽ nhất (không xung đột với thứ tự vẽ tường trong scene), cách chuyên nghiệp là tạo một **Render Objects Renderer Feature** trong URP Renderer Asset: lọc đúng Layer nhân vật, đặt `Override Material` bằng shader X-Ray (bật `ZTest Greater`, `ZWrite Off`, `Stencil { Ref 2, Comp NotEqual }`) chạy ở giai đoạn `After Rendering Opaques`.

Anh em muốn xem bản Toon shader đầy đủ có thêm Rim Light, Specular sắc nét kiểu anime, Shadow Receiving và Outline cấu hình gọn gàng thì xem thêm ở [Shader Toon URP](/lab/shader-toon-urp) nhé.

Hai bài cuối cùng của lộ trình này tụi mình sẽ bước vào lãnh địa **Production & Tối ưu**, bắt đầu bằng bài cực kỳ quan trọng cho hiệu năng FPS: [SRP Batcher, GPU Instancing và tối ưu Mobile](/docs/hlsl/srp-batcher-va-gpu-instancing).
