---
title: "Vertex shader trong HLSL: đẩy đỉnh và làm lá cờ bay"
description: "Cách biến đổi tọa độ đỉnh trong Unity 6 URP bằng TransformObjectToHClip, ví dụ đầy đủ làm lá cờ bay bằng sóng sin và lưu ý về culling bounds."
section: "Cơ bản"
order: 7
tags: ["hlsl", "vertex shader", "sin", "hiệu ứng"]
---

Vertex shader chạy một lần cho mỗi đỉnh của mesh. Nhiệm vụ tối thiểu của nó là chuyển vị trí đỉnh từ Object Space lên Clip Space (`SV_POSITION`). Trước khi chuyển không gian, bạn có thể dịch chuyển trực tiếp vị trí đỉnh (vertex displacement) để tạo cờ bay, cỏ đung đưa hoặc sóng nước ngay trên GPU mà không cần Animator hay skinned mesh.

## Từ Object Space lên Clip Space

Tọa độ trong `Attributes` (`positionOS`) tính tương đối quanh pivot của mesh. Để GPU biết đỉnh đó nằm ở đâu trên màn hình, cần đi qua ba phép biến đổi: Object -> World -> View -> Clip. URP gói gọn chuỗi này trong một lời gọi:

```hlsl
Varyings vert(Attributes input)
{
    Varyings output;
    output.positionCS = TransformObjectToHClip(input.positionOS.xyz);
    return output;
}
```

Không bao giờ gán trực tiếp `input.positionOS` vào `SV_POSITION`: nếu bỏ qua ma trận chiếu, mesh sẽ không theo camera hay transform trong scene mà dán cứng lên không gian clip chuẩn hóa `[-1, 1]`.

Nếu bạn cần đồng thời cả `positionWS` lẫn `positionCS` (như khi tính chiếu sáng hoặc hiệu ứng theo tọa độ thế giới), có thể dùng helper `GetVertexPositionInputs(input.positionOS.xyz)` của `Core.hlsl` để tránh nhân ma trận hai lần.

## Đẩy đỉnh theo sóng `sin`: shader lá cờ bay

Để tạo sóng, mỗi đỉnh cần một độ lệch khác nhau theo vị trí `x` và trôi dần theo `_Time.y`.

Quan trọng về mật độ lưới: hãy gán shader này cho **Plane** mặc định của Unity (**GameObject > 3D Object > Plane**, lưới 11x11 đỉnh trải từ `x = -5` đến `5`). Không dùng Quad vì Quad chỉ có 4 đỉnh ở 4 góc nên không thể uốn cong thành sóng được.

```hlsl
Shader "Docs/WavingFlag"
{
    Properties
    {
        _TopColor ("Top Color", Color) = (0.9, 0.15, 0.15, 1)
        _BottomColor ("Bottom Color", Color) = (1, 1, 1, 1)
        _Amplitude ("Amplitude", Float) = 0.4
        _Frequency ("Frequency", Float) = 1.2
        _Speed ("Speed", Float) = 4
    }

    SubShader
    {
        Tags { "RenderType"="Opaque" "RenderPipeline"="UniversalPipeline" }
        Cull Off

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
                half   wave       : TEXCOORD1;
            };

            CBUFFER_START(UnityPerMaterial)
                half4 _TopColor;
                half4 _BottomColor;
                float _Amplitude;
                float _Frequency;
                float _Speed;
            CBUFFER_END

            Varyings vert(Attributes input)
            {
                Varyings output;
                float3 pos = input.positionOS.xyz;

                // Mép x = -5 gắn vào cột cờ (pinned = 0), mép x = 5 tự do (pinned = 1)
                float pinned = saturate((pos.x + 5.0) / 10.0);
                float wave   = sin(pos.x * _Frequency - _Time.y * _Speed);
                pos.y += wave * _Amplitude * pinned;

                output.positionCS = TransformObjectToHClip(pos);
                output.uv         = input.uv;
                output.wave       = (half)wave;
                return output;
            }

            half4 frag(Varyings input) : SV_Target
            {
                half3 col = lerp(_BottomColor.rgb, _TopColor.rgb, step(0.5, input.uv.y));
                // Giả lập độ sâu nếp gấp bằng chính giá trị sóng nội suy từ vertex
                col *= 0.8 + 0.2 * input.wave;
                return half4(col, 1);
            }
            ENDHLSL
        }
    }
}
```

Tạo Material dùng `Docs/WavingFlag`, gắn vào Plane và xoay `Rotation X = 90` để dựng lá cờ lên. Trong Scene View, bật **Always Refresh** (biểu tượng toggle hiệu ứng trên thanh công cụ Scene) nếu muốn thấy sóng chạy ngay cả khi chưa bấm Play.

### Giải thích các điểm kỹ thuật chính

- **Mask cố định gốc (`pinned`)**: chuẩn hóa `pos.x` từ `[-5, 5]` về `[0, 1]`. Mọi hiệu ứng đẩy đỉnh gắn vào điểm neo (cờ, cỏ, tóc, áo choàng) đều cần một trọng số dạng này (thường lưu sẵn trong UV hoặc kênh Red của Vertex Color).
- **Chiều truyền sóng**: dấu trừ `- _Time.y * _Speed` làm đỉnh sóng chạy theo chiều dương của trục `x` (từ cột cờ ra ngoài mép bay).
- **`Cull Off`**: mặc định GPU bỏ qua mặt sau của tam giác (backface culling). Lá cờ mỏng cần nhìn thấy cả hai mặt nên phải tắt cull.
- **Tận dụng dữ liệu từ `vert`**: truyền `wave` qua `Varyings` giúp `frag` tạo bóng nếp gấp mà không phải tính lại `sin` cho hàng trăm nghìn pixel.

## Lưu ý sản xuất khi dùng Vertex Displacement

1. **Frustum culling và Bounds**: GPU chỉ đẩy đỉnh lúc render, không cập nhật bounding box hay Collider của mesh trên CPU. Nếu `_Amplitude` lớn, khi bounding box gốc vừa khuất mép màn hình thì toàn bộ mesh sẽ đột ngột biến mất (pop-out). Cần nới rộng `mesh.bounds` từ C# nếu biên độ dịch chuyển lớn.
2. **Normal bị lệch**: ví dụ trên là shader Unlit nên không cần normal. Nếu áp dụng vertex displacement cho shader có ánh sáng (Lit), normal gốc không tự xoay theo độ cong mới; bạn phải tính lại normal (bằng đạo hàm giải tích hoặc lấy mẫu lân cận).
3. **Ứng dụng nâng cao**: bạn có thể xem cách kết hợp vertex displacement với dissolve mask trong bài phân tích thực tế [Shader Dissolve + Vertex Displacement trong URP](/lab/shader-dissolve-vertex-urp).

## Bài tập

Chỉnh sửa hàm `vert` của `WavingFlag` để biến Plane thành một cụm cỏ đung đưa: phần chân cỏ ở `uv.y = 0` đứng yên, càng lên ngọn (`uv.y = 1`) càng nghiêng mạnh, và dao động theo trục `x` thay vì trục `y`.

<details>
<summary>Xem đáp án</summary>

Thay phần tính dịch chuyển trong `vert`:

```hlsl
float3 pos  = input.positionOS.xyz;
float  sway = sin(_Time.y * _Speed + pos.z * _Frequency);
pos.x += sway * _Amplitude * input.uv.y; // uv.y = 0 ở gốc, 1 ở ngọn
output.positionCS = TransformObjectToHClip(pos);
```

Dùng `input.uv.y` làm trọng số neo gốc giúp shader áp dụng được cho mọi mesh cỏ có bộ UV trải từ dưới lên, không bị phụ thuộc cứng vào kích thước `[-5, 5]` của Plane.

</details>
