---
title: "Thời gian trong shader: _Time, hit flash và mặt nước chảy"
description: "Dùng uniform _Time trong Unity 6 URP để tách logic hit flash giữa C# và HLSL, cùng kỹ thuật cuộn UV hai lớp cho bề mặt nước."
section: "Hiệu ứng"
order: 12
tags: ["shader", "_Time", "hit flash", "nước", "hiệu ứng"]
---

GPU chạy shader như một hàm thuần trên từng frame, không giữ trạng thái từ frame trước. Mọi chuyển động theo thời gian trong shader đều dựa trên uniform `_Time` mà Unity tự cập nhật mỗi khung hình.

## Các biến thời gian có sẵn trong Core.hlsl

Khi include `Core.hlsl`, bạn có sẵn các vector thời gian mà không cần khai báo trong `Properties` hay `CBUFFER`:

| Biến | Thành phần `.x` | Thành phần `.y` | Thành phần `.z` | Thành phần `.w` |
|---|---|---|---|---|
| `_Time` | `t / 20` | `t` (giây) | `t * 2` | `t * 3` |
| `_SinTime` | `sin(t / 8)` | `sin(t / 4)` | `sin(t / 2)` | `sin(t)` |
| `_CosTime` | `cos(t / 8)` | `cos(t / 4)` | `cos(t / 2)` | `cos(t)` |

Trong thực tế, hầu hết shader chỉ dùng `_Time.y` rồi nhân với property tốc độ riêng (`_Time.y * _Speed`) để dễ kiểm soát trên Inspector. Ví dụ dao động mềm trong miền `[0, 1]`:

```hlsl
half pulse = sin(_Time.y * 8.0) * 0.5 + 0.5;
```

Một chi tiết hay làm người mới tưởng shader bị hỏng: ở chế độ Edit Mode, Scene View chỉ render lại khi camera di chuyển hoặc có dữ liệu thay đổi, nên các hiệu ứng dùng `_Time` sẽ đứng im. Bật **Always Refresh** trong menu biểu tượng toggle effects trên thanh công cụ Scene View (hoặc nhấn Play) để xem chuyển động thời gian thực.

## Pattern 1: Hit Flash tách rõ trách nhiệm C# và Shader

Đừng cố đưa timer hay logic gameplay vào shader. Cách phân chia chuẩn trong production: **C# quản lý thời điểm trúng đòn** và đẩy một biến cường độ `_Hit` (0 hoặc 1) xuống material; **shader chỉ lo nhịp chớp** theo `_Time.y`.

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

Đoạn `blink * _Hit` giúp loại bỏ hoàn toàn câu lệnh rẽ nhánh `if`: khi `_Hit = 0`, `lerp` trả về nguyên màu gốc.

Script C# đi kèm để kích hoạt hiệu ứng khi nhân vật nhận sát thương:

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

Cuộn một texture gợn sóng theo một hướng duy nhất sẽ lộ rõ vết lặp giống băng chuyền. Cách xử lý tiêu chuẩn là lấy mẫu **cùng một** texture hai lần với hai vector vận tốc khác nhau và hai tỉ lệ tiling không chia hết cho nhau (ví dụ `1.0` và `1.7`), sau đó lấy trung bình:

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

Lưu ý giữ biến `uvA`, `uvB` ở độ chính xác `float2` (không hạ xuống `half2`). Khi game chạy nhiều giờ, `_Time.y` tăng lớn sẽ làm `half` mất độ chính xác thập phân, khiến texture nước bị giật cục theo từng nấc. Nhớ đặt **Wrap Mode** của texture gợn sóng thành `Repeat` như hướng dẫn ở trang [Texture và UV](/docs/hlsl/texture-va-uv).

## Xem áp dụng trong production

Kỹ thuật cuộn UV hai lớp ở trên chính là nền tảng cho mặt nước stylized. Bạn có thể xem bản triển khai đầy đủ kết hợp thêm depth fade, bọt mép bờ (shoreline foam) và khúc xạ trong bài phân tích [Shader Stylized Water trong URP](/lab/shader-stylized-water-urp).
