---
title: "Vertex shader trong HLSL: đẩy đỉnh và làm lá cờ bay"
description: "Cách biến đổi tọa độ đỉnh trong Unity 6 URP bằng TransformObjectToHClip, ví dụ đầy đủ làm lá cờ bay bằng sóng sin và lưu ý về culling bounds."
section: "Cơ bản"
order: 7
tags: ["hlsl", "vertex shader", "sin", "hiệu ứng"]
---

Bill đây, chào mừng anh em tới phần thú vị hơn nhiều của bộ tài liệu: điều khiển trực tiếp hình dạng mesh bằng **vertex shader** nhé. Mấy bài trước tụi mình chủ yếu khởi động với cú pháp và toán cơ bản, còn từ đây code của anh em bắt đầu làm vật thể chuyển động thật trên màn hình.

Vertex shader chạy một lần cho mỗi đỉnh của mesh. Nhiệm vụ tối thiểu của nó là chuyển vị trí đỉnh từ Object Space lên Clip Space (`SV_POSITION`). Trước khi chuyển không gian, anh em có thể dịch chuyển thẳng vị trí đỉnh (vertex displacement) để làm cờ bay, cỏ đung đưa hay sóng nước ngay trên GPU mà không cần đụng tới Animator hay skinned mesh.

## Từ Object Space lên Clip Space

Tọa độ trong `Attributes` (`positionOS`) được tính tương đối quanh pivot của mesh. Để GPU biết đỉnh đó nằm đâu trên màn hình, nó phải đi qua ba phép biến đổi: Object -> World -> View -> Clip. May mắn là URP gom gọn chuỗi này trong một lời gọi duy nhất:

```hlsl
Varyings vert(Attributes input)
{
    Varyings output;
    output.positionCS = TransformObjectToHClip(input.positionOS.xyz);
    return output;
}
```

Nhớ đừng bao giờ gán trực tiếp `input.positionOS` vào `SV_POSITION` nhé: bỏ qua ma trận chiếu thì mesh sẽ không đi theo camera hay transform trong scene mà dán cứng lên không gian clip chuẩn hóa `[-1, 1]`.

Nếu anh em cần dùng cả `positionWS` lẫn `positionCS` (như lúc tính chiếu sáng hoặc hiệu ứng theo tọa độ thế giới), gọi helper `GetVertexPositionInputs(input.positionOS.xyz)` của `Core.hlsl` cho gọn và tránh nhân ma trận hai lần.

## Đẩy đỉnh theo sóng `sin`: shader lá cờ bay

Để mặt cờ lượn sóng, mỗi đỉnh cần độ lệch khác nhau theo vị trí `x` và trôi dần theo `_Time.y`.

Có một chi tiết về mật độ lưới mà người mới hay vướng: nhớ gán shader này cho **Plane** mặc định của Unity (**GameObject > 3D Object > Plane**, lưới 11x11 đỉnh trải từ `x = -5` đến `5`). Đừng dùng Quad vì Quad chỉ có đúng 4 đỉnh ở 4 góc nên không có đỉnh ở giữa để uốn thành sóng được đâu.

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

Tạo Material dùng `Docs/WavingFlag`, gắn lên Plane rồi xoay `Rotation X = 90` để dựng lá cờ đứng dậy. Trong Scene View, nhớ bật **Always Refresh** (biểu tượng toggle hiệu ứng trên thanh công cụ Scene) nếu anh em muốn nhìn sóng chạy ngay cả khi chưa bấm Play.

Anh em kéo chuột xoay thử mặt lưới 3D và chỉnh `_Amplitude` ngay trên bản render GLSL bên dưới (logic đẩy đỉnh theo `sin` tương đương đoạn HLSL trên):

<div class="glsl-embed" data-demo="hlsl-07-vertex-wave" data-step="1"></div>

### Giải thích vài điểm kỹ thuật chính

- **Mask cố định gốc (`pinned`)**: chuẩn hóa `pos.x` từ `[-5, 5]` về `[0, 1]`. Mọi hiệu ứng đẩy đỉnh có điểm neo (cờ, cỏ, tóc, áo choàng) đều cần một trọng số dạng này, thường lưu sẵn trong UV hoặc kênh Red của Vertex Color.
- **Chiều truyền sóng**: dấu trừ `- _Time.y * _Speed` làm đỉnh sóng chạy theo chiều dương của trục `x` (từ cột cờ ra ngoài mép bay).
- **`Cull Off`**: mặc định GPU bỏ qua mặt sau của tam giác (backface culling). Lá cờ mỏng cần nhìn được cả hai mặt nên phải tắt cull.
- **Tận dụng dữ liệu từ `vert`**: truyền `wave` qua `Varyings` giúp `frag` giả lập bóng nếp gấp mà khỏi phải tính lại `sin` cho hàng trăm nghìn pixel.

## Lưu ý khi đem Vertex Displacement lên production

1. **Frustum culling và Bounds**: GPU chỉ đẩy đỉnh lúc render, không tự cập nhật bounding box hay Collider của mesh trên CPU. Nếu `_Amplitude` lớn, khi bounding box gốc vừa khuất mép màn hình là cả mesh biến mất đột ngột (pop-out). Gặp ca này anh em cần nới rộng `mesh.bounds` từ C#.
2. **Normal bị lệch**: ví dụ lá cờ trên là shader Unlit nên chưa đụng tới normal. Nếu áp dụng vertex displacement cho shader có ánh sáng (Lit), normal gốc không tự xoay theo độ cong mới nên anh em phải tính lại normal (bằng đạo hàm giải tích hoặc lấy mẫu lân cận).
3. **Ứng dụng nâng cao**: anh em có thể xem cách mình kết hợp vertex displacement với dissolve mask trong bài phân tích thực tế [Shader Dissolve + Vertex Displacement trong URP](/lab/shader-dissolve-vertex-urp).

## Bài tập

Thử sửa hàm `vert` của `WavingFlag` để biến Plane thành một cụm cỏ đung đưa nhé: phần chân cỏ ở `uv.y = 0` đứng yên, càng lên ngọn (`uv.y = 1`) càng nghiêng mạnh, và dao động theo trục `x` thay vì trục `y`.

<details>
<summary>Xem đáp án</summary>

Thay phần tính dịch chuyển trong `vert`:

```hlsl
float3 pos  = input.positionOS.xyz;
float  sway = sin(_Time.y * _Speed + pos.z * _Frequency);
pos.x += sway * _Amplitude * input.uv.y; // uv.y = 0 ở gốc, 1 ở ngọn
output.positionCS = TransformObjectToHClip(pos);
```

Dùng `input.uv.y` làm trọng số neo gốc giúp shader áp dụng được cho mọi mesh cỏ có bộ UV trải từ dưới lên, không còn phụ thuộc cứng vào kích thước `[-5, 5]` của Plane nữa.

</details>

Xong phần đẩy đỉnh rồi, tụi mình sang chặng kế tiếp để tô màu từng pixel với [Fragment shader](/docs/hlsl/fragment-shader) nhé!
