---
title: "Cấu trúc một shader URP: ShaderLab, Pass và HLSLPROGRAM"
description: "Giải phẫu cấu trúc file .shader trong Unity 6 URP: ShaderLab, Properties, SubShader Tags, Pass, HLSLPROGRAM, CBUFFER và struct Attributes/Varyings."
section: "Bắt đầu"
order: 3
tags: ["shader", "shaderlab", "pass", "hlslprogram", "struct"]
---

Ở bài trước anh em đã gõ xong shader đầu tiên rồi, giờ tụi mình mổ xẻ xem bên trong một file `.shader` thực chất gồm những gì nhé. Nhìn có vẻ nhiều khối vậy thôi chứ thực ra nó chỉ là hai lớp ngôn ngữ lồng vào nhau:
- **Lớp ngoài (ShaderLab)**: khai báo tên shader, danh sách property hiện trên Inspector, trạng thái render (`Cull`, `ZWrite`, `Blend`) và các tag để URP biết vẽ lúc nào.
- **Lớp trong (HLSL)**: nằm gọn trong cặp `HLSLPROGRAM ... ENDHLSL`, chứa toàn bộ mã thực thi trên GPU.

## Khung tổng thể

```hlsl
Shader "Docs/SolidColor"          // Tên hiển thị trong menu Material
{
    Properties { ... }             // Khai báo tham số cho Inspector
    SubShader                      // Một cấu hình render cho pipeline mục tiêu
    {
        Tags { ... }               // Metadata cho URP
        Pass                       // Một lần draw call trên GPU
        {
            HLSLPROGRAM            // Bắt đầu mã HLSL
            ...
            ENDHLSL
        }
    }
}
```

## Tóm tắt từng khối ShaderLab

| Khối | Vai trò chính trong URP 17 |
| --- | --- |
| `Properties` | Khai báo UI trên Inspector và lưu giá trị vào file `.mat`. Chưa truyền được vào HLSL nếu thiếu khai báo tương ứng trong `CBUFFER`. |
| `SubShader` | Nhóm các Pass cho một pipeline hoặc mức phần cứng. Unity chọn `SubShader` đầu tiên phù hợp. |
| `Tags` | Truyền metadata cho URP: `"RenderPipeline"="UniversalPipeline"`, `"RenderType"="Opaque"` hoặc `"Transparent"`, `"Queue"="Geometry"`. |
| `Pass` | Đại diện cho một lần vẽ mesh. Có thể gắn tag riêng như `"LightMode"="UniversalForward"` (pass chính nhận ánh sáng) hoặc `"ShadowCaster"` (đổ bóng). |

### Properties và attribute đặc biệt

```hlsl
Properties
{
    [MainColor] _BaseColor ("Base Color", Color) = (1, 0.3, 0.3, 1)
}
```

Cú pháp chuẩn là `_TenBien ("Nhãn Inspector", Kiểu) = giá trị mặc định`. Attribute `[MainColor]` (và `[MainTexture]` cho texture) giúp Unity ánh xạ đúng khi script C# gọi `material.color` hay `material.mainTexture`. Chi tiết về toàn bộ kiểu property và cách đồng bộ `CBUFFER` mình gom kỹ ở trang [Properties](/docs/hlsl/properties).

### Pass và `LightMode` trong URP

Với shader Unlit đơn giản, một `Pass` không ghi `LightMode` vẫn được URP render bình thường (mặc định coi là `SRPDefaultUnlit`). Còn khi anh em muốn shader tham gia hệ thống ánh sáng forward của URP, nhớ thêm `Tags { "LightMode"="UniversalForward" }` vào trong `Pass`. Tương tự, các hiệu ứng trong suốt sẽ cần chỉnh lại `RenderType`, `Queue` và lệnh `Blend`, phần này mình sẽ nói rõ ở trang [Trong suốt](/docs/hlsl/trong-suot).

## Bên trong `HLSLPROGRAM`

```hlsl
HLSLPROGRAM
#pragma vertex vert
#pragma fragment frag
#include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
```

- `#pragma vertex vert` và `#pragma fragment frag`: khai báo tên hàm entry point cho từng giai đoạn.
- `#include ".../Core.hlsl"`: nạp lõi thư viện URP, cung cấp các hàm biến đổi tọa độ (`TransformObjectToHClip`, `TransformObjectToWorld`), biến hệ thống (`_Time`, `_WorldSpaceCameraPos`) và macro `CBUFFER_START`, `TEXTURE2D`.

## Hai struct `Attributes` và `Varyings`

Dữ liệu đi qua pipeline được đóng gói thành hai struct và gắn kết với phần cứng GPU bằng **semantic** (phần sau dấu `:`):

```hlsl
struct Attributes
{
    float4 positionOS : POSITION;
    float3 normalOS   : NORMAL;
    float2 uv         : TEXCOORD0;
};

struct Varyings
{
    float4 positionCS : SV_POSITION;
    float2 uv         : TEXCOORD0;
};
```

- **`Attributes`** (mesh -> vertex shader): semantic yêu cầu GPU kéo đúng kênh dữ liệu từ vertex buffer của mesh (`POSITION`, `NORMAL`, `TANGENT`, `COLOR`, `TEXCOORD0..7`). Tên biến đặt tùy ý, nhưng semantic phải chính xác.
- **`Varyings`** (vertex shader -> fragment shader): bắt buộc phải có một trường `float4` gắn `: SV_POSITION` cho vị trí Clip Space. Mọi dữ liệu tự định nghĩa muốn nội suy sang fragment (UV, world position, màu đỉnh, hệ số tùy chọn) đều có thể dùng slot `TEXCOORD0`, `TEXCOORD1`...

### Quy ước hậu tố không gian tọa độ của URP

Code mẫu của Unity URP luôn gắn hậu tố vào tên biến để tránh nhầm lẫn giữa các không gian tọa độ:

- `OS`: Object Space (tọa độ cục bộ quanh pivot của mesh)
- `WS`: World Space (tọa độ trong scene)
- `VS`: View Space (tọa độ tương đối so với camera)
- `CS`: Clip Space / Homogeneous Clip Space (đầu ra cho `SV_POSITION`)
- `TS`: Tangent Space (không gian tiếp tuyến cho normal map)

## Kết nối `vert` và `frag`

```hlsl
Varyings vert(Attributes input)
{
    Varyings output;
    output.positionCS = TransformObjectToHClip(input.positionOS.xyz);
    output.uv = input.uv;
    return output;
}

half4 frag(Varyings input) : SV_Target
{
    return half4(input.uv, 0, 1);
}
```

Hàm `frag` kết thúc bằng `: SV_Target` để báo GPU ghi thẳng giá trị trả về vào color buffer hiện tại. Đoạn code trên biến trực tiếp kênh UV thành màu đỏ (U) và xanh lá (V), rất tiện mỗi khi anh em muốn kiểm tra nhanh bộ UV của mesh.

## Vài lưu ý thực chiến trong URP

- **HLSL phân biệt hoa thường tuyệt đối**: nếu `#pragma fragment frag` nhưng lỡ viết tên hàm là `Frag`, trình biên dịch sẽ báo ngay `could not find entry point 'frag'`.
- **Giữ tương thích SRP Batcher**: mọi biến material non-texture (như `_BaseColor`, float, vector) phải nằm trong khối `CBUFFER_START(UnityPerMaterial) ... CBUFFER_END`, và nếu shader có nhiều Pass thì khối `CBUFFER` giữa các Pass phải khai báo giống hệt nhau.
- **Đừng truyền dữ liệu thừa qua `Varyings`**: mỗi trường trong `Varyings` đều tốn thanh ghi interpolator giữa vertex và fragment. Biến nào chưa dùng như `normalOS` hay `color` thì cứ bỏ ra cho nhẹ.

Nắm được bộ khung file `.shader` rồi thì mọi bài sau anh em đọc code sẽ thấy sáng rõ hơn hẳn. Giờ tụi mình sang phần cú pháp nền tảng với [Kiểu dữ liệu trong HLSL](/docs/hlsl/kieu-du-lieu) nhé!
