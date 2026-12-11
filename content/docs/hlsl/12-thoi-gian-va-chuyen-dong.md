---
title: "Thời gian trong shader: _Time, hit flash và mặt nước chảy"
description: "Dùng uniform _Time trong Unity 6 URP để tách logic hit flash giữa C# và HLSL, cùng kỹ thuật cuộn UV hai lớp cho bề mặt nước."
section: "Hiệu ứng"
order: 12
tags: ["shader", "_Time", "hit flash", "nước", "hiệu ứng"]
---

Một điểm rất khác khi làm chuyển động trong shader so với C#: GPU chạy shader như một hàm thuần trên từng frame, không giữ trạng thái từ frame trước. Vì vậy mọi hiệu ứng nhấp nháy, chảy hay dao động đều bám vào uniform `_Time` mà Unity tự cập nhật mỗi khung hình.

## Các biến thời gian có sẵn trong Core.hlsl

Chỉ cần include `Core.hlsl`, anh em có sẵn bộ vector thời gian này mà khỏi cần khai báo trong `Properties` hay `CBUFFER`:

| Biến | Thành phần `.x` | Thành phần `.y` | Thành phần `.z` | Thành phần `.w` |
|---|---|---|---|---|
| `_Time` | `t / 20` | `t` (giây) | `t * 2` | `t * 3` |
| `_SinTime` | `sin(t / 8)` | `sin(t / 4)` | `sin(t / 2)` | `sin(t)` |
| `_CosTime` | `cos(t / 8)` | `cos(t / 4)` | `cos(t / 2)` | `cos(t)` |

Làm dự án thật thì hầu hết mình chỉ lấy `_Time.y` rồi nhân với property tốc độ riêng (`_Time.y * _Speed`) để chỉnh cho trực quan trên Inspector. Ví dụ tạo nhịp sáng mềm trong dải `[0, 1]`:

```hlsl
half pulse = sin(_Time.y * 8.0) * 0.5 + 0.5;
```

Một chi tiết nhỏ hay làm anh em mới tưởng shader bị hỏng: ở Edit Mode, Scene View chỉ render lại khi camera di chuyển hoặc có dữ liệu đổi, nên mấy hiệu ứng dùng `_Time` nhìn cứ đứng im. Bật **Always Refresh** trong menu biểu tượng toggle effects trên thanh công cụ Scene View (hoặc nhấn Play) là thấy nó chạy mượt ngay.

Anh em kéo thử thanh `_Speed` trên bản render GLSL chạy trực tiếp bên dưới để xem nhịp sáng `sin(_Time.y * _Speed) * 0.5 + 0.5` hoạt động ngay trên trình duyệt:

<div class="glsl-embed" data-demo="hlsl-12-time-motion" data-step="0"></div>

## Pattern 1: Hit Flash tách rõ trách nhiệm C# và Shader

Kinh nghiệm làm game là đừng cố nhét timer hay logic gameplay vào shader. Cách chia việc chuẩn gọn trên production: **C# quản lý thời điểm trúng đòn** rồi đẩy một biến cường độ `_Hit` (0 hoặc 1) xuống material; **shader chỉ lo nhịp chớp** theo `_Time.y`.

```hlsl
Shader "Docs/HitBlink"
{
    Properties
    {
        [MainTexture] _MainTex ("Texture", 2D) = "white" {}
        [MainColor] _BaseColor ("Base Color", Color) = (1, 1, 1, 1)
        _FlashColor ("Flash Color", Color) = (1, 1, 1, 1)
        _BlinkSpeed ("Blinks Per Second", Float) = 12
        _Hit ("Hit", Range(0, 1)) = 0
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
                half4 _FlashColor;
                float _BlinkSpeed;
                half  _Hit;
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
                half4 col = SAMPLE_TEXTURE2D(_MainTex, sampler_MainTex, input.uv) * _BaseColor;

                // frac() lặp tuyến tính 0..1 mỗi chu kỳ, step() cắt thành xung vuông
                half blink = step(0.5, frac(_Time.y * _BlinkSpeed));
                col.rgb = lerp(col.rgb, _FlashColor.rgb, blink * _Hit);
                return col;
            }
            ENDHLSL
        }
    }
}
```

Đoạn `blink * _Hit` gọn ở chỗ bỏ sạch câu lệnh rẽ nhánh `if`: khi `_Hit = 0`, `lerp` trả thẳng về màu gốc.

Script C# đi kèm để kích hoạt hiệu ứng mỗi khi nhân vật dính đòn:

```csharp
using System.Collections;
using UnityEngine;

public class HitBlink : MonoBehaviour
{
    static readonly int HitId = Shader.PropertyToID("_Hit");

    [SerializeField] float duration = 0.3f;

    Material materialInstance;

    void Awake() => materialInstance = GetComponent<Renderer>().material;

    void OnDestroy()
    {
        if (materialInstance != null)
            Destroy(materialInstance);
    }

    public void Flash()
    {
        StopAllCoroutines();
        StartCoroutine(FlashRoutine());
    }

    IEnumerator FlashRoutine()
    {
        materialInstance.SetFloat(HitId, 1f);
        yield return new WaitForSeconds(duration);
        materialInstance.SetFloat(HitId, 0f);
    }
}
```

## Pattern 2: Dual-layer UV Flow cho bề mặt nước

Cuộn một texture gợn sóng theo đúng một hướng sẽ rất dễ lộ vết lặp giống băng chuyền. Cách xử lý mình hay dùng nhất là lấy mẫu **cùng một** texture hai lần với hai vector vận tốc khác hướng và hai tỉ lệ tiling không chia hết cho nhau (ví dụ `1.0` và `1.7`), rồi lấy trung bình:

```hlsl
// Khai báo thêm trong Properties
_WaterColor ("Water Color", Color) = (0.1, 0.45, 0.7, 1)
_FlowA ("Flow A (XY)", Vector) = (0.05, 0.02, 0, 0)
_FlowB ("Flow B (XY)", Vector) = (-0.03, 0.04, 0, 0)

// Khai báo thêm trong CBUFFER UnityPerMaterial
half4 _WaterColor;
float4 _FlowA;
float4 _FlowB;

// Trong frag
half4 frag(Varyings input) : SV_Target
{
    float2 uvA = input.uv + _FlowA.xy * _Time.y;
    float2 uvB = input.uv * 1.7 + _FlowB.xy * _Time.y;

    half rippleA = SAMPLE_TEXTURE2D(_MainTex, sampler_MainTex, uvA).r;
    half rippleB = SAMPLE_TEXTURE2D(_MainTex, sampler_MainTex, uvB).r;
    half ripple  = (rippleA + rippleB) * 0.5;

    half3 col = _WaterColor.rgb + ripple * 0.35;
    return half4(col, 1);
}
```

Anh em nhớ giữ biến `uvA`, `uvB` ở độ chính xác `float2` chứ đừng hạ xuống `half2` nhé. Khi game mở lâu vài tiếng, `_Time.y` tăng cao sẽ khiến `half` hụt độ chính xác thập phân, làm mặt nước giật cục theo từng nấc. Và nhớ chỉnh **Wrap Mode** của texture gợn sóng sang `Repeat` như đã nói ở bài [Texture và UV](/docs/hlsl/texture-va-uv).

Tương tự nguyên lý dùng `_Time.y` để dịch chuyển pha sóng, anh em thử kéo `_Speed` trên bản GLSL bên dưới để xem các vòng sóng đồng tâm lan tỏa liên tục từ tâm ra ngoài:

<div class="glsl-embed" data-demo="hlsl-12-time-motion" data-step="1"></div>

## Xem áp dụng trong production

Kỹ thuật cuộn UV hai lớp này chính là nền tảng cho mặt nước stylized. Anh em có thể xem bản hoàn chỉnh mình ghép thêm depth fade, bọt mép bờ (shoreline foam) và khúc xạ trong bài phân tích [Shader Stylized Water trong URP](/lab/shader-stylized-water-urp). Giờ thì chuẩn bị đưa đèn thật của URP vào shader ở bài [Ánh sáng Lambert](/docs/hlsl/anh-sang-lambert) nào!
