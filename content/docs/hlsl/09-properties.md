---
title: "Properties trong shader Unity: CBUFFER và SRP Batcher"
description: "Khai báo Properties trong shader Unity 6 URP, đồng bộ CBUFFER UnityPerMaterial để giữ tương thích SRP Batcher, và cập nhật tham số material từ C#."
section: "Cơ bản"
order: 9
tags: ["shader", "properties", "cbuffer", "srp batcher", "material"]
---

Viết xong một file shader mà mỗi lần muốn đổi màu hay chỉnh thông số lại phải mở code ra sửa thì khá bất tiện. Nhờ khối `Properties`, một file shader duy nhất có thể dùng chung cho hàng chục material khác nhau, chỉnh trực tiếp trên Inspector và mở cổng để code C# cập nhật ngoại hình vật thể ngay lúc chạy game.

## Khối Properties và các kiểu dữ liệu

```hlsl
Properties
{
    [MainColor] _BaseColor ("Base Color", Color) = (0.3, 0.9, 0.4, 1)
    [HDR] _RageColor ("Rage Color", Color) = (1, 0.1, 0.1, 1)
    _Rage ("Rage", Range(0, 1)) = 0
    _BounceHeight ("Bounce Height", Float) = 0.2
    _WindDir ("Wind Direction", Vector) = (1, 0, 0, 0)
    [MainTexture] _MainTex ("Texture", 2D) = "white" {}
}
```

Bảng ánh xạ từ khai báo trong ShaderLab sang kiểu biến trong HLSL:

| Kiểu trong Properties | Kiểu biến trong HLSL | Ghi chú sử dụng |
|---|---|---|
| `Color` | `half4` hoặc `float4` | Hiển thị color picker; thêm `[HDR]` nếu cần cường độ > 1 cho Bloom |
| `Float` | `float` hoặc `half` | Số thực tự do |
| `Range(min, max)` | `float` hoặc `half` | Số thực kèm thanh trượt trong Inspector |
| `Integer` | `int` hoặc `float` | Số nguyên (dùng cho enum, stencil ref, mode switch) |
| `Vector` | `float4` | Bốn thành phần `(x, y, z, w)` |
| `2D` | `TEXTURE2D` + `SAMPLER` | Tài nguyên ảnh 2D, khai báo ngoài CBUFFER |

Hai attribute `[MainColor]` và `[MainTexture]` cho Unity biết đâu là màu và texture chính của material khi các API cũ (như `material.color`, `material.mainTexture`) hoặc công cụ bake lightmap truy vấn tới.

## Ánh xạ vào HLSL qua CBUFFER UnityPerMaterial

Khối `Properties` mới chỉ tạo giao diện cho Material Inspector thôi. Muốn code HLSL đọc được giá trị đó, anh em bắt buộc khai báo lại biến **trùng tên chính xác** bên trong `HLSLPROGRAM`, thiếu một ký tự là compiler báo `undeclared identifier` ngay.

Trong URP, toàn bộ biến số của material cần gom vào một Constant Buffer duy nhất mang tên `UnityPerMaterial`:

```hlsl
TEXTURE2D(_MainTex);
SAMPLER(sampler_MainTex);

CBUFFER_START(UnityPerMaterial)
    half4 _BaseColor;
    half4 _RageColor;
    half  _Rage;
    float _BounceHeight;
    float4 _WindDir;
    float4 _MainTex_ST;
CBUFFER_END
```

`TEXTURE2D` và `SAMPLER` là tài nguyên GPU chứ không phải dữ liệu hằng số, nên luôn đặt bên ngoài CBUFFER. Chỉ có biến `_MainTex_ST` (chứa Tiling ở `.xy` và Offset ở `.zw`, mình sẽ nói kỹ ở trang [Texture và UV](/docs/hlsl/texture-va-uv)) nằm trong CBUFFER.

## Quy tắc giữ tương thích SRP Batcher

SRP Batcher là cơ chế tối ưu CPU mặc định của URP. Thay vì đẩy lại toàn bộ dữ liệu material từ CPU lên GPU ở mỗi draw call, URP giữ sẵn khối `UnityPerMaterial` của từng material trong bộ nhớ GPU và chỉ cập nhật phần nào thực sự đổi.

Để shader giữ được SRP Batcher, anh em nhớ hai quy tắc này:

1. Mọi property dạng số (scalar, vector, color, `*_ST`) đều phải nằm trong `CBUFFER_START(UnityPerMaterial)`.
2. Nếu shader có nhiều Pass (ví dụ `UniversalForward`, `ShadowCaster`, `DepthOnly`), nội dung bên trong `UnityPerMaterial` ở tất cả các Pass phải **giống hệt nhau** về tên, kiểu và thứ tự. Cách gọn nhất mình hay làm là gom khối `CBUFFER` vào `HLSLINCLUDE` ở đầu `SubShader`.

Cứ chọn file `.shader` trong cửa sổ Project rồi liếc mục **SRP Batcher** trên Inspector. Nếu hiện `not compatible`, Unity sẽ chỉ rõ dòng biến nào đang làm gãy batching để sửa ngay.

> **Lỗi hay gặp:** khai báo một biến như `half _Rage;` bên ngoài `CBUFFER_START(UnityPerMaterial)`. Cái bẫy ở đây là shader vẫn compile sạch và lên màu đúng bình thường nên rất dễ lọt qua khâu test. Nhưng thực tế shader đã mất SRP Batcher, làm tăng chi phí SetPass/CPU trên scene đông vật thể. Ngoài ra trong URP, gắn `MaterialPropertyBlock` lên renderer cũng khiến object đó bị loại khỏi SRP Batcher, nên chỉ dùng khi anh em thực sự cần GPU Instancing thay cho SRP Batcher nhé.

## Shader hoàn chỉnh: Slime đổi trạng thái

```hlsl
Shader "Docs/RageSlime"
{
    Properties
    {
        [MainColor] _BaseColor ("Base Color", Color) = (0.3, 0.9, 0.4, 1)
        _RageColor ("Rage Color", Color) = (1, 0.1, 0.1, 1)
        _Rage ("Rage", Range(0, 1)) = 0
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
            };

            struct Varyings
            {
                float4 positionCS : SV_POSITION;
            };

            CBUFFER_START(UnityPerMaterial)
                half4 _BaseColor;
                half4 _RageColor;
                half  _Rage;
            CBUFFER_END

            Varyings vert(Attributes input)
            {
                Varyings output;
                output.positionCS = TransformObjectToHClip(input.positionOS.xyz);
                return output;
            }

            half4 frag(Varyings input) : SV_Target
            {
                return lerp(_BaseColor, _RageColor, _Rage);
            }
            ENDHLSL
        }
    }
}
```

## Cập nhật Property từ C#

Khi đổi tham số lúc runtime, anh em nhớ cache ID bằng `Shader.PropertyToID` ở mức `static readonly` thay vì truyền chuỗi string mỗi frame nhé:

```csharp
using UnityEngine;

public class SlimeRage : MonoBehaviour
{
    static readonly int RageId = Shader.PropertyToID("_Rage");
    static readonly int RageColorId = Shader.PropertyToID("_RageColor");

    [SerializeField] Color rageColor = new Color(1f, 0.1f, 0.1f);

    Material materialInstance;

    void Awake()
    {
        // Tạo bản sao material riêng cho renderer này
        materialInstance = GetComponent<Renderer>().material;
        materialInstance.SetColor(RageColorId, rageColor);
    }

    void OnDestroy()
    {
        // Giải phóng bản sao material để tránh rò rỉ bộ nhớ
        if (materialInstance != null)
            Destroy(materialInstance);
    }

    public void SetRage(float hpLostRatio)
    {
        materialInstance.SetFloat(RageId, Mathf.Clamp01(hpLostRatio));
    }
}
```

Ba lưu ý thực tế khi đụng tới material từ C#:

- `renderer.material` sẽ tự clone một bản sao material riêng cho object hiện tại, tránh làm đổi màu cả bầy object đang dùng chung asset gốc. Bù lại, anh em nhớ chủ động `Destroy` bản sao đó trong `OnDestroy` để khỏi leak RAM.
- `renderer.sharedMaterial` sửa thẳng vào asset gốc, ảnh hưởng tất cả object đang dùng material đó (và lưu luôn thay đổi lên asset nếu chạy trong Editor).
- Nếu gọi `SetFloat("Rage", 1f)` thiếu dấu `_` hoặc gõ lệch chính tả, Unity sẽ lờ đi âm thầm chứ không ném exception đâu. Thấy material đứng im không phản hồi thì cứ kiểm tra lại tên biến trong `Properties` và đối chiếu giá trị thực tế bằng Frame Debugger nhé.

Ok, quản lý được tham số material ngon lành rồi, sang bài sau tụi mình đưa ảnh lên bề mặt mesh với [Texture và UV](/docs/hlsl/texture-va-uv) nào!
