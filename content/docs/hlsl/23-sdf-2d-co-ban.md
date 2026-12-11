---
title: "SDF 2D cơ bản: vẽ hình sắc nét mọi độ phân giải bằng toán học"
description: "Học Signed Distance Field (SDF) 2D trong HLSL cho Unity 6 URP: sdCircle, sdRoundedBox, gộp hình mượt smin (metaball), chống răng cưa bằng fwidth, viền và hiệu ứng phát sáng không cần texture."
section: "Hiệu ứng & Procedural"
order: 23
tags: ["shader", "sdf", "2d", "ui", "smoothstep", "fwidth", "procedural"]
---

Anh em làm UI hay VFX trong Unity chắc từng gặp cảnh này: vẽ một thanh máu bo góc, một vòng ngắm (crosshair) hay icon kỹ năng bằng file PNG, phóng to ra màn hình 4K thì vỡ hạt, mà xuất texture lớn thì tốn bộ nhớ VRAM, lại còn không chỉnh động được độ dày viền hay bán kính bo góc lúc runtime.

Lời giải gọn nhất trong thế giới shader là **SDF (Signed Distance Field)**, hay còn gọi là trường khoảng cách có dấu. Thay vì lưu từng điểm ảnh trong texture, mình mô tả cả hình khối chỉ bằng một hàm toán học ngắn vài dòng, cho ra biên cực sắc ở bất kỳ độ phóng đại nào.

## Bản chất của Signed Distance Field

Với mỗi tọa độ `p` trên mặt phẳng 2D, hàm SDF trả về đúng một con số thực `d` là **khoảng cách ngắn nhất từ điểm `p` tới đường biên của hình**, kèm theo dấu âm dương:

- `d < 0`: điểm `p` đang nằm **bên trong** hình.
- `d == 0`: điểm `p` nằm **chính xác trên đường biên**.
- `d > 0`: điểm `p` nằm **bên ngoài** hình.

Trước khi tính SDF, tụi mình đưa UV từ `[0, 1]` về gốc tọa độ giữa tâm `[-0.5, 0.5]` và nhân trục X theo tỉ lệ khung hình (aspect ratio) để hình tròn không bị méo thành hình bầu dục trên khung chữ nhật:

```hlsl
float2 p = input.uv - 0.5;
p.x *= _AspectRatio; // bằng Width / Height của quad hoặc RectTransform
```

### 1. Hình tròn: `sdCircle`

Đây là công thức SDF đơn giản nhất mà cũng dễ kiểm chứng nhất bằng trực giác. Khoảng cách từ điểm `p` tới tâm `(0, 0)` là `length(p)`, trừ đi bán kính `r` là xong:

```hlsl
float sdCircle(float2 p, float r)
{
    return length(p) - r;
}
```

Khi `length(p) < r`, kết quả âm (bên trong hình tròn). Khi `length(p) > r`, kết quả dương đúng bằng quãng đường từ điểm đó ra tới mép vòng tròn. Anh em nhìn khung preview dưới đây sẽ thấy rõ cả vùng trong, đường biên `d = 0` trắng sáng và các đường đồng mức khoảng cách tỏa ra xung quanh:

<div class="glsl-embed" data-demo="hlsl-23-sdf-2d" data-step="0"></div>

### 2. Hình chữ nhật bo góc: `sdRoundedBox`

Làm khung hội thoại, nút bấm, hay thanh máu UI bo tròn 4 góc bằng SDF cực kỳ tiện vì chỉnh được chiều rộng, chiều cao và độ bo góc ngay trong Material Inspector hoặc từ C# script.

Nhờ tính đối xứng qua 4 góc phần tư, ta chỉ cần gập tọa độ bằng `abs(p)`, trừ đi nửa kích thước `b = (halfWidth, halfHeight)` rồi bù bán kính bo `r`:

```hlsl
float sdRoundedBox(float2 p, float2 b, float r)
{
    float2 q = abs(p) - b + r;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
```

Nhìn kỹ hai vế cộng lại sẽ thấy sự thông minh của công thức (nổi tiếng từ thư viện SDF của Inigo Quilez):

- `length(max(q, 0.0))`: xử lý chính xác khoảng cách ở vùng **ngoài** hình (nhất là 4 góc bo tròn).
- `min(max(q.x, q.y), 0.0)`: xử lý khoảng cách âm ở vùng **trong** hình.
- Cuối cùng `- r` mở rộng đường biên đều ra mọi phía đúng bằng bán kính `r`, tự động biến góc vuông nhọn thành cung tròn hoàn hảo.

Thử kéo thanh `_Roundness` trong bản demo bên dưới từ `0` lên `0.15` để xem hình chữ nhật tự bo thành viên thuốc (pill shape) mượt mà không hề rạn nét:

<div class="glsl-embed" data-demo="hlsl-23-sdf-2d" data-step="1"></div>

## Gộp hai hình mềm như giọt thủy ngân: `smin` (Metaball)

Với hai trường khoảng cách `d1` và `d2`, các phép toán tập hợp cơ bản chỉ mất đúng một hàm:

- **Hợp (Union):** `min(d1, d2)`
- **Giao (Intersection):** `max(d1, d2)`
- **Trừ (Subtraction):** `max(d1, -d2)`

Tuy nhiên `min(d1, d2)` tạo ra đường nối gãy khúc. Nếu anh em muốn làm giọt nước hòa vào nhau, bong bóng UI đàn hồi, hoặc vòng aura kiểu **metaball**, hãy thay `min` bằng hàm **Polynomial Smooth Minimum (`smin`)**:

```hlsl
float smin(float a, float b, float k)
{
    float h = saturate(0.5 + 0.5 * (b - a) / k);
    return lerp(b, a, h) - k * h * (1.0 - h);
}
```

Tham số `k` (nhớ giữ `k > 0.0001` để tránh chia cho `0`) kiểm soát bán kính vùng tan chảy. `k` càng nhỏ, hai hình càng sát nhau mới bắt đầu dính; `k` lớn thì chúng kéo sợi hòa quyện từ xa.

## Biến số `d` thành Fill, Outline, Glow và Anti-Aliasing chuẩn DPI

Điểm sướng nhất của SDF là chỉ cần tính `d` **một lần duy nhất**, sau đó anh em rút ra bao nhiêu lớp hình ảnh cũng được:

### Anti-aliasing tự động với `fwidth(d)`

Nếu dùng `step(d, 0.0)`, đường viền sẽ răng cưa ngay lập tức. Dùng `smoothstep(-0.005, 0.005, d)` thì đẹp ở kích thước cố định, nhưng phóng to ra lại bị mờ còn thu nhỏ lại thì vẫn lởm chởm.

GPU có sẵn hàm đạo hàm màn hình `fwidth(d)` (bằng `abs(ddx(d)) + abs(ddy(d))`), trả về đúng mức thay đổi của `d` trên kích thước **1 pixel màn hình**. Truyền thẳng nó vào `smoothstep`:

```hlsl
float aa = max(fwidth(d), 1e-4);

// 1. Tô ruột sắc nét, chống răng cưa ở mọi độ phân giải
float fill = 1.0 - smoothstep(-aa, aa, d);

// 2. Đường viền (Outline) bám quanh d == 0 với độ dày _BorderWidth
float outline = 1.0 - smoothstep(_BorderWidth - aa, _BorderWidth + aa, abs(d));

// 3. Quầng sáng ngoài (Outer Glow) tắt dần theo hàm mũ
float glow = exp(-max(d, 0.0) * _GlowFalloff);
```

Công thức `exp(-max(d, 0.0) * k)` cực kỳ hợp để làm hào quang nút bấm, thanh năng lượng neon hoặc vòng tròn phép thuật dưới đất: bên trong hình `max(d, 0.0) == 0`, ra ngoài biên độ sáng giảm mượt theo đường cong mũ tự nhiên thay vì bị khựng cứng ở bán kính cắt.

Xem trực tiếp hai hình tròn chuyển động gộp lại bằng `smin` kèm lớp outer glow `exp(-max(d, 0) * 14.0)`:

<div class="glsl-embed" data-demo="hlsl-23-sdf-2d" data-step="2"></div>

## Ứng dụng thực tế: Thanh máu bo góc (SDF Health Bar) trong URP

Đây là một shader UI/World-Space hoàn chỉnh cho Unity 6 URP. Anh em chỉ cần gắn lên một Quad hoặc UI Image, không cần bất kỳ sprite nào, vẫn có đủ bo góc, thanh tiến độ `_FillAmount`, viền sáng và glow ngoài:

```hlsl
Shader "Docs/SDFHealthBarURP"
{
    Properties
    {
        _Aspect ("Width / Height", Float) = 4.0
        _FillAmount ("Fill Amount", Range(0, 1)) = 0.72
        _Roundness ("Corner Radius", Range(0.0, 0.45)) = 0.22
        _BorderWidth ("Border Width", Range(0.005, 0.1)) = 0.03
        _BgColor ("Background Color", Color) = (0.08, 0.10, 0.14, 0.92)
        _FillColor ("Fill Color", Color) = (0.95, 0.30, 0.22, 1)
        _BorderColor ("Border Color", Color) = (1.0, 0.88, 0.65, 1)
        _GlowColor ("Glow Color", Color) = (1.0, 0.45, 0.15, 0.6)
        _GlowFalloff ("Glow Falloff", Range(4, 30)) = 14.0
    }

    SubShader
    {
        Tags { "RenderType"="Transparent" "Queue"="Transparent" "RenderPipeline"="UniversalPipeline" }

        Pass
        {
            Blend SrcAlpha OneMinusSrcAlpha
            ZWrite Off
            Cull Off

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

            CBUFFER_START(UnityPerMaterial)
                float _Aspect;
                half  _FillAmount;
                float _Roundness;
                float _BorderWidth;
                half4 _BgColor;
                half4 _FillColor;
                half4 _BorderColor;
                half4 _GlowColor;
                float _GlowFalloff;
            CBUFFER_END

            float sdRoundedBox(float2 p, float2 b, float r)
            {
                float2 q = abs(p) - b + r;
                return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
            }

            Varyings vert(Attributes input)
            {
                Varyings output;
                output.positionCS = TransformObjectToHClip(input.positionOS.xyz);
                output.uv = input.uv;
                return output;
            }

            half4 frag(Varyings input) : SV_Target
            {
                // Chừa một chút lề xung quanh để outer glow có chỗ tỏa ra
                float2 p = (input.uv - 0.5) * float2(_Aspect, 1.0);
                float2 halfSize = float2(_Aspect * 0.44, 0.34);
                float r = min(_Roundness, min(halfSize.x, halfSize.y));

                float d = sdRoundedBox(p, halfSize, r);
                float aa = max(fwidth(d), 1e-4);

                float bodyMask = 1.0 - smoothstep(-aa, aa, d);
                float borderMask = 1.0 - smoothstep(_BorderWidth - aa, _BorderWidth + aa, abs(d));
                float glowMask = exp(-max(d, 0.0) * _GlowFalloff) * (1.0 - bodyMask);

                // Tính mặt nạ phần máu còn lại dọc theo trục X của thanh
                float barU = saturate((p.x + halfSize.x) / (halfSize.x * 2.0));
                float barAA = max(fwidth(barU), 1e-4);
                float hpMask = 1.0 - smoothstep(_FillAmount - barAA, _FillAmount + barAA, barU);

                half3 insideCol = lerp(_BgColor.rgb, _FillColor.rgb, hpMask);
                half3 col = lerp(insideCol, _BorderColor.rgb, borderMask);
                half alpha = saturate(max(bodyMask * _BgColor.a, borderMask));

                // Cộng quầng glow bên ngoài thanh
                col = lerp(_GlowColor.rgb, col, alpha);
                alpha = saturate(alpha + glowMask * _GlowColor.a);

                return half4(col, alpha);
            }
            ENDHLSL
        }
    }
}
```

### Vài lưu ý nhỏ khi đưa SDF vào UI Unity

- Nếu đặt shader lên `UnityEngine.UI.Image`, đừng quên cập nhật `_Aspect = rect.width / rect.height` mỗi khi đổi kích thước layout (hoặc truyền kích thước vào UV/Vertex Color).
- Chừa khoảng trống ở mép Quad (như `0.44` và `0.34` trong code trên) khi dùng outer glow; nếu vẽ sát mép `0.5`, quầng sáng sẽ bị cắt ngang ngay biên của lưới chữ nhật.
- Không nhất thiết phải dùng `fwidth` cho mọi phép tính bên trong SDF, chỉ cần gọi nó ở bước chuyển `d` sang mask hiển thị để giữ chi phí tính toán tối thiểu.

Thế là anh em đã nắm trọn nền tảng SDF 2D rồi. Sang bài tiếp theo, tụi mình sẽ bước vào một kỹ thuật "ăn tiền" của đồ họa 3D trong URP: đọc bộ đệm độ sâu của camera để làm khói mềm và bọt sóng chạm bờ cực tự nhiên ở bài [Depth Texture và Soft Edge](/docs/hlsl/depth-texture-va-soft-edge).
