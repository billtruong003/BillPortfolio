---
title: "SRP Batcher, GPU Instancing và tối ưu Shader trên Mobile TBDR"
description: "Làm chủ luật tương thích SRP Batcher, viết GPU Instancing chuẩn với UNITY_INSTANCING_BUFFER, chọn đúng giữa SRP Batcher và Instancing, tránh Overdraw trên GPU TBDR và dùng half/float hợp lý trong Unity 6 URP."
section: "Production & Tối ưu"
order: 26
tags: ["shader", "srp batcher", "gpu instancing", "optimization", "mobile", "overdraw", "half"]
---

Viết ra một shader đẹp lung linh trên máy bàn RTX chạy 240 FPS khá dễ, nhưng đem build lên điện thoại tầm trung mà vẫn giữ vững 60 FPS mới thực sự là bài kiểm tra của một lập trình viên đồ họa. Ở hai bài cuối thuộc nhóm **Production & Tối ưu**, Bill sẽ chia sẻ thẳng những nguyên tắc tối ưu sống còn nhất trong Unity 6 URP 17 mà dự án thật nào cũng phải đụng tới: **SRP Batcher**, **GPU Instancing**, **Overdraw trên mobile TBDR**, và **độ chính xác `half` vs `float`**.

## 1. SRP Batcher: giữ khung CBUFFER đồng nhất tuyệt đối

Trong URP, **SRP Batcher** được bật mặc định để cắt giảm mạnh chi phí CPU mỗi khi gửi dữ liệu material xuống GPU (giảm các lần gọi `SetPass` và upload constant buffer lại từ đầu mỗi frame). SRP Batcher vẫn phát ra từng draw call riêng cho mỗi mesh, nhưng toàn bộ dữ liệu material được lưu sẵn trên bộ nhớ GPU nên CPU chạy nhẹ hơn gấp nhiều lần.

Để shader của anh em được Unity công nhận hợp lệ, chỉ cần tuân thủ đúng 3 quy tắc vàng:

1. **Mọi property không phải texture** (float, half, int, vector, color, `*_ST`, `*_TexelSize`) phải khai báo bên trong khối `CBUFFER_START(UnityPerMaterial)` ... `CBUFFER_END`.
2. **Texture và Sampler để bên ngoài CBUFFER** (dùng macro `TEXTURE2D(_BaseMap); SAMPLER(sampler_BaseMap);`).
3. **Mọi Pass trong cùng một file `.shader`** (như `UniversalForward`, `ShadowCaster`, `DepthOnly`, `Outline`) phải có khối `CBUFFER_START(UnityPerMaterial)` **giống hệt nhau từng biến và đúng thứ tự**. Cách sạch nhất là đặt `CBUFFER` vào một khối `HLSLINCLUDE ... ENDHLSL` chung ngay bên dưới `SubShader` (như cách mình đã làm ở bài Outline trước).

### Cách kiểm tra trong 2 giây

Bấm chọn file `.shader` trong cửa sổ Project rồi nhìn lên **Inspector**:

- Nếu hiện `SRP Batcher: compatible`, mọi thứ đang hoạt động chuẩn chỉ.
- Nếu hiện `SRP Batcher: not compatible`, Unity sẽ ghi rõ ngay bên dưới dòng nào làm vỡ batch (phổ biến nhất là quên bỏ một biến `_MainTex_ST` vào `UnityPerMaterial`, hoặc hai Pass có CBUFFER lệch nhau một biến).

> Một chi tiết rất dễ dính trong code C#: nếu anh em gắn `MaterialPropertyBlock` lên một `MeshRenderer` đang dùng shader tương thích SRP Batcher, **object đó sẽ bị đẩy ra khỏi SRP Batcher** vì `MaterialPropertyBlock` không nằm trong luồng bộ nhớ persistent của SRP Batcher.

## 2. GPU Instancing: gộp hàng nghìn bản sao vào 1 Draw Call

Khi nào **GPU Instancing** đánh bại SRP Batcher? Hãy so sánh nhanh bản chất hai cơ chế để khỏi chọn nhầm:

| Tiêu chí | SRP Batcher | GPU Instancing |
|---|---|---|
| **Gộp được gì?** | Nhiều mesh khác nhau, nhiều material khác nhau miễn dùng chung 1 biến thể shader | Nhiều bản sao của **cùng 1 Mesh + cùng 1 Material** |
| **Số lượng Draw Call** | Không giảm số draw call, nhưng giảm cực mạnh CPU overhead giữa các draw call | Gộp hàng trăm / hàng nghìn object thành **1 Draw Call duy nhất** |
| **Dùng khi nào?** | Nhân vật, kiến trúc, đạo cụ màn chơi đa dạng mesh và texture | Bãi cỏ 5.000 bụi, rừng cây, đá rải, đạn bay, mảnh vỡ giống hệt nhau |

Lưu ý quan trọng: trong URP, **SRP Batcher có độ ưu tiên cao hơn GPU Instancing**. Nếu shader tương thích SRP Batcher, các `MeshRenderer` thường sẽ đi theo đường SRP Batcher trừ khi anh em vẽ chúng qua `Graphics.RenderMeshInstanced` / `DrawMeshInstancedIndirect`, hoặc gắn `MaterialPropertyBlock` để truyền biến riêng theo từng instance (ví dụ mỗi viên đá một màu khác nhau).

### Khung HLSL chuẩn cho GPU Instancing trong URP

Để mỗi bản sao trong cùng 1 draw call vẫn có thể nhận một giá trị riêng (màu sắc, pha gió thổi, mức độ rỉ sét), anh em khai báo theo đúng bộ 5 macro của Unity:

```hlsl
Shader "Docs/InstancedPropsURP"
{
    Properties
    {
        [MainColor] _BaseColor ("Base Color", Color) = (0.3, 0.7, 0.9, 1)
    }

    SubShader
    {
        Tags { "RenderType"="Opaque" "RenderPipeline"="UniversalPipeline" }

        Pass
        {
            Name "InstancedForward"
            Tags { "LightMode"="UniversalForward" }

            HLSLPROGRAM
            #pragma vertex vert
            #pragma fragment frag
            // 1. Sinh biến thể shader hỗ trợ GPU Instancing
            #pragma multi_compile_instancing

            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"

            struct Attributes
            {
                float4 positionOS : POSITION;
                // 2. Nhận ID của instance ở đầu vào Vertex
                UNITY_VERTEX_INPUT_INSTANCE_ID
            };

            struct Varyings
            {
                float4 positionCS : SV_POSITION;
                // 3. Nếu Fragment cần đọc biến per-instance, truyền ID sang Varyings
                UNITY_VERTEX_OUTPUT_INSTANCE_ID
            };

            // 4. Khai báo mảng biến riêng cho từng instance
            UNITY_INSTANCING_BUFFER_START(Props)
                UNITY_DEFINE_INSTANCED_PROP(half4, _BaseColor)
            UNITY_INSTANCING_BUFFER_END(Props)

            Varyings vert(Attributes input)
            {
                Varyings output;
                UNITY_SETUP_INSTANCE_ID(input);
                UNITY_TRANSFER_INSTANCE_ID(input, output);

                output.positionCS = TransformObjectToHClip(input.positionOS.xyz);
                return output;
            }

            half4 frag(Varyings input) : SV_Target
            {
                UNITY_SETUP_INSTANCE_ID(input);
                // 5. Truy xuất đúng màu riêng của instance hiện tại
                half4 col = UNITY_ACCESS_INSTANCED_PROP(Props, _BaseColor);
                return col;
            }
            ENDHLSL
        }
    }
}
```

Hình dung trực quan bên dưới: 32 ô vuông dùng chung đúng một Material và vẽ gọn trong một nhịp, nhưng mỗi ô vẫn giữ màu sắc và nhịp đổi pha độc lập nhờ thuộc tính per-instance:

<div class="glsl-embed" data-demo="hlsl-26-instancing-overdraw" data-step="0"></div>

Đừng quên tích vào ô **Enable GPU Instancing** ở cuối Material Inspector khi dùng với `MeshRenderer` + `MaterialPropertyBlock` nhé.

## 3. Overdraw trên GPU Mobile TBDR: sát thủ thầm lặng của FPS

Rất nhiều game mobile số lượng đa giác (triangles) rất thấp, draw call cũng ít, nhưng máy vẫn nóng ran và tụt xuống 30 FPS ngay khi đứng gần bụi cỏ hay hiệu ứng khói. Thủ phạm gần như luôn là **Overdraw** (vẽ chồng lặp quá nhiều lần lên cùng một pixel màn hình).

Trên kiến trúc **TBDR (Tile-Based Deferred Rendering)** của chip di động (Adreno, Mali, Apple GPU):

- Các vật thể **Opaque** được sắp xếp vẽ từ gần ra xa kết hợp **Early-Z**, nên một pixel thường chỉ phải chạy fragment shader đúng **1 lần**.
- Các vật thể **Transparent** (`ZWrite Off`) bắt buộc phải vẽ từ xa tới gần và **không thể bỏ qua pixel bị che phía sau**. Nếu một vụ nổ gồm 6 lớp particle bán trong suốt chồng lên nhau phủ kín nửa màn hình, GPU phải chạy fragment shader **6 lần liên tiếp** cho mỗi pixel đó, đồng thời liên tục đọc ghi bộ nhớ tile để thực hiện phép Blend.

Kéo thanh `_OverlapLayers` từ `1` lên `6` trong bản đồ nhiệt (heatmap) mô phỏng dưới đây để thấy vùng tâm chồng lớp chuyển sang đỏ rực và cháy trắng (vùng tụt khung hình nặng nhất):

<div class="glsl-embed" data-demo="hlsl-26-instancing-overdraw" data-step="1"></div>

### Cách cắt giảm Overdraw thực chiến cho VFX và UI

- **Cắt gọn mesh quanh hình ảnh (Tight Mesh):** Thay vì vẽ một chiếc lá hay vệt tia sét trên hình vuông Quad có tới 70% diện tích là alpha `0` trong suốt (GPU vẫn chạy fragment shader cho mấy pixel alpha `0` đó!), hãy chuyển Sprite sang Mesh Type **Tight** hoặc cắt lưới 6 đến 8 đỉnh ôm sát phần có màu.
- **Giảm số lớp Particle chồng kín màn hình:** Ưu tiên giảm kích thước hoặc fade out sớm khi hạt khói lại gần ống kính camera.
- **Tránh `clip()` tràn lan trên Opaque lớn:** Như đã bàn ở bài Dissolve, chỉ bật Alpha Clip khi thật sự cần thiết.
- **Kiểm tra bằng Scene View Rendering Debugger:** Trong Unity 6 URP, mở **Window > Analysis > Rendering Debugger > Rendering > Map Overdraw** để soi thẳng vùng nào trên màn hình đang đỏ rực.

## 4. Độ chính xác `half` (16-bit) so với `float` (32-bit)

Trên PC (DirectX/Vulkan desktop), GPU thường nâng phần lớn tính toán lên 32-bit `float` nên anh em ít thấy khác biệt. Nhưng trên GPU mobile (Mali, Adreno, Apple), thanh ghi 16-bit `half` có tốc độ xử lý nhanh gấp đôi và chiếm một nửa dung lượng register, giúp GPU chạy được nhiều luồng pixel song song hơn hẳn.

Tuy nhiên, không phải cứ thay hết `float` thành `half` là tốt, vì `half` chỉ có dải giá trị khoảng `[-65504, 65504]` và độ chính xác rất kém khi con số vượt quá vài trăm. Cứ thuộc lòng bảng phân vai ngắn gọn này là an toàn 100%:

- **Bắt buộc dùng `float` (32-bit):**
  - Tọa độ không gian: `positionOS`, `positionWS`, `positionCS`, ma trận biến đổi.
  - **UV texture** (dùng `half2` cho UV trên texture cuộn vô hạn hoặc texture atlas lớn sẽ gây hiện tượng giật hình, răng cưa theo từng bậc pixel cực kỳ khó chịu).
  - Giá trị Depth (`rawDepth`, `LinearEyeDepth`) và biến thời gian `_Time.y` (chạy game vài chục phút là `_Time.y` lên hàng nghìn, ép về `half` sẽ làm chuyển động giật cục ngay).
- **Thoải mái dùng `half` (16-bit):**
  - Màu sắc (`half3`, `half4`), giá trị albedo, emission, alpha.
  - Vector đơn vị (đã chuẩn hóa trong khoảng `[-1, 1]`): `normalWS`, `viewDirWS`, `lightDir`.
  - Kết quả chiếu sáng (`ndotl`, `fresnel`, `smoothstep`, mặt nạ mask `0..1`).

Một mẹo nhỏ khi cuộn UV vô hạn theo thời gian: dùng `frac(_Time.y * _Speed)` trong `float` trước khi cộng vào UV để giá trị không bao giờ phình to ra quá `1.0`, vừa giữ chuẩn xác tuyệt đối vừa cứu được cả những máy mobile cũ.

Tới đây anh em đã nắm trọn các kỹ thuật tối ưu cốt lõi cho shader vật thể 3D rồi. Chỉ còn đúng một bài cuối cùng khép lại chặng đường 27 bài HLSL: bước ra khỏi từng mesh riêng lẻ để xử lý toàn bộ khung hình camera với [URP 17 Render Graph và Fullscreen Post-Process Shader](/docs/hlsl/urp-render-graph-fullscreen-pass).
