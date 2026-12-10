---
title: "Fresnel và Rim Light trong URP: chiếu sáng viền theo góc nhìn"
description: "Tính vector hướng nhìn với GetWorldSpaceNormalizeViewDir trong Unity 6 URP 17, xây dựng hiệu ứng Fresnel bằng pow(1 - dot(N, V), _FresnelPower) và khóa Rim Light theo hướng đèn chuẩn SRP Batcher."
section: "Ánh sáng & Bề mặt"
order: 16
tags: ["shader", "fresnel", "rim light", "urp", "srp batcher"]
---

Hello anh em, chào mừng quay lại với chặng trung cấp của series HLSL trong Unity 6 URP 17. Ở 15 bài nhập môn trước, phần ánh sáng tụi mình mới chỉ tính toán giữa pháp tuyến bề mặt `N` và hướng đèn `L`. Cách đó làm rõ mảng sáng tối, nhưng khi đặt nhân vật đứng trước nền tối hoặc nền nhiều chi tiết, đường viền hình khối vẫn rất dễ bị chìm.

Bài này tụi mình thêm một biến cực kỳ lợi hại vào phương trình ánh sáng: **hướng nhìn từ bề mặt về phía Camera (`V`)**. Từ đó, chỉ với vài dòng toán gọn gàng, anh em sẽ tạo được hiệu ứng **Fresnel** và **Rim Light** (ánh sáng viền) dùng cực nhiều trong cả game realistic lẫn stylized anime.

## Lấy hướng nhìn Camera và ý nghĩa của `dot(N, V)`

Trong thực tế, khi anh em nhìn thẳng vuông góc xuống mặt hồ nước hay tấm kính, ánh sáng phản xạ rất yếu nên nhìn xuyên xuống đáy rõ. Nhưng khi cúi thấp góc nhìn để liếc xéo gần song song mặt nước, mặt hồ gần như biến thành tấm gương sáng loáng. Hiện tượng phản xạ mạnh dần ở góc liếc (grazing angle) chính là **hiệu ứng Fresnel**.

Để đo xem một điểm trên bề mặt đang hướng thẳng về camera hay đang nằm ở sát mép viền hình khối, tụi mình cần hai vector đơn vị trong cùng không gian **World Space**:

- `normalWS`: pháp tuyến bề mặt sau khi `normalize` lại ở fragment shader.
- `viewDirWS`: vector đơn vị chỉ từ điểm bề mặt `positionWS` về phía vị trí camera.

URP 17 cung cấp sẵn hàm `GetWorldSpaceNormalizeViewDir(positionWS)` trong `SpaceTransforms.hlsl` (được kéo theo tự động khi include `Core.hlsl`). Hàm này xử lý gọn cả camera Perspective lẫn Orthographic, nên anh em cứ dùng thẳng nó thay vì tự trừ `_WorldSpaceCameraPos - positionWS` bằng tay:

```hlsl
// Trong vert
output.positionWS = TransformObjectToWorld(input.positionOS.xyz);
output.normalWS   = TransformObjectToWorldNormal(input.normalOS);

// Trong frag
float3 normalWS  = normalize(input.normalWS);
float3 viewDirWS = GetWorldSpaceNormalizeViewDir(input.positionWS);
half ndotv = saturate(dot(normalWS, viewDirWS));
```

Kết quả `ndotv` nằm gọn trong khoảng `[0, 1]`:

- Tâm khối hướng thẳng mặt về camera cho `ndotv` tiến tới `1` (trắng).
- Vùng rìa cong uốn vòng ra mép hình khối có `N` gần vuông góc với `V`, nên `ndotv` tụt dần về `0` (đen).

Anh em xoay thử quả cầu bên dưới để cảm nhận `dot(N, V)` luôn bám chặt theo góc nhìn camera dù góc quay thay đổi thế nào:

<div class="glsl-embed" data-demo="hlsl-16-fresnel-rim" data-step="0"></div>

## Đảo chiều thành Fresnel với `pow(1 - ndotv, _FresnelPower)`

Vì tụi mình muốn vùng **viền sáng rực** còn tâm hình khối tối đi, chỉ cần lấy `1.0 - ndotv`. Tuy nhiên dải `1.0 - ndotv` nguyên bản khá rộng, nó phủ sáng gần hết cả quả cầu nhìn sẽ hơi bệt. Lúc này hàm lũy thừa `pow` vào việc để bóp gọn dải sáng sát ra ngoài rìa:

```hlsl
half oneMinusNdotV = 1.0 - saturate(dot(normalWS, viewDirWS));
half fresnel = pow(oneMinusNdotV, _FresnelPower);
```

Khi kéo `_FresnelPower` càng lớn (từ `1.0` lên `5.0` hoặc `8.0`), các giá trị nhỏ ở gần tâm bị dìm nhanh về `0`, chỉ còn lại phần sát mép nơi `1 - ndotv` gần bằng `1` là giữ được độ sáng. Kỹ thuật này dùng trực tiếp cho khiên năng lượng (energy shield), hiệu ứng hologram, hoặc highlight nhân vật khi chọn mục tiêu.

> Lưu ý an toàn cho GPU: luôn kẹp `dot(normalWS, viewDirWS)` bằng `saturate` trước khi trừ từ `1.0`, đồng thời đảm bảo `_FresnelPower` tối thiểu lớn hơn `0` (ví dụ `Range(0.5, 8.0)`). Nếu để `oneMinusNdotV` bị âm hoặc dính `pow(0, 0)`, một số GPU mobile sẽ trả về `NaN` làm nổ mảng đen khi bật Bloom.

Kéo thanh trượt `_FresnelPower` ở demo bước 2 để xem độ dày của viền sáng co giãn ngay lập tức:

<div class="glsl-embed" data-demo="hlsl-16-fresnel-rim" data-step="1"></div>

## Khóa Rim Light theo hướng đèn bằng `ndotl`

Nếu cộng thẳng Fresnel lên toàn bộ hình khối, nhân vật sẽ phát sáng cả vòng 360 độ giống như đang đeo hào quang phép thuật. Nhưng nếu anh em làm ánh sáng viền tự nhiên (Rim Light) mô phỏng ánh nắng hay ánh trăng hắt từ phía sau lướt qua vai nhân vật, phần rìa nằm sâu trong bóng tối không nên sáng rực vô lý như vậy.

Cách xử lý rất gọn mà hầu hết game stylized đang áp dụng: nhân hệ số Fresnel với mặt nạ hướng đèn `ndotl` (có thể cộng thêm một chút offset nhỏ như `0.25` để viền lấn nhẹ qua đường biên tối cho đẹp mắt), rồi cắt mềm bằng `smoothstep` nếu đang làm phong cách toon:

```hlsl
Light mainLight = GetMainLight();
half ndotl = saturate(dot(normalWS, mainLight.direction));

half fresnel = pow(1.0 - saturate(dot(normalWS, viewDirWS)), _FresnelPower);
half rimMask = fresnel * saturate(ndotl + 0.25);
half rim = smoothstep(_RimThreshold - _RimSmooth, _RimThreshold + _RimSmooth, rimMask);
```

Thử chuyển sang bước 3 bên dưới và xoay quả cầu: viền vàng cam lúc này chỉ mọc lên ở phía đón sáng, giúp tách hẳn khối nhân vật khỏi nền tối mà vẫn giữ được hướng ánh sáng nhất quán.

<div class="glsl-embed" data-demo="hlsl-16-fresnel-rim" data-step="2"></div>

## Shader URP 17 hoàn chỉnh chuẩn SRP Batcher

Khi viết shader cho dự án thật trên Unity 6 URP, điều anh em cần giữ thành phản xạ là gom toàn bộ biến scalar/vector/color của Material vào khối `CBUFFER_START(UnityPerMaterial) ... CBUFFER_END`. Nếu bỏ sót chỉ một biến `_FresnelPower` hay `_RimColor` ra ngoài block này, Unity sẽ lập tức đánh dấu shader là **SRP Batcher: not compatible**, làm mất khả năng giữ dữ liệu material trên GPU và tăng mạnh tải CPU khi có hàng trăm đối tượng trong scene.

Dưới đây là bản shader hoàn chỉnh ghép Lambert + Toon 2 bậc + Rim Light lọc theo hướng đèn:

```hlsl
Shader "Docs/FresnelRimLit"
{
    Properties
    {
        [MainColor] _BaseColor ("Base Color", Color) = (0.45, 0.34, 0.26, 1)
        _ShadowColor ("Shadow Color", Color) = (0.14, 0.12, 0.22, 1)
        [HDR] _RimColor ("Rim Color", Color) = (1.0, 0.78, 0.38, 1)
        _FresnelPower ("Fresnel Power", Range(0.5, 8.0)) = 3.2
        _RimThreshold ("Rim Threshold", Range(0.05, 0.95)) = 0.5
        _RimSmooth ("Rim Smoothness", Range(0.01, 0.5)) = 0.15
        _RimIntensity ("Rim Intensity", Range(0, 3)) = 1.2
    }

    SubShader
    {
        Tags { "RenderType"="Opaque" "RenderPipeline"="UniversalPipeline" }

        Pass
        {
            Name "ForwardLit"
            Tags { "LightMode"="UniversalForward" }

            HLSLPROGRAM
            #pragma vertex vert
            #pragma fragment frag
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl"
            #include "Packages/com.unity.render-pipelines.universal/ShaderLibrary/Lighting.hlsl"

            struct Attributes
            {
                float4 positionOS : POSITION;
                float3 normalOS   : NORMAL;
            };

            struct Varyings
            {
                float4 positionCS : SV_POSITION;
                float3 positionWS : TEXCOORD0;
                float3 normalWS   : TEXCOORD1;
            };

            CBUFFER_START(UnityPerMaterial)
                half4 _BaseColor;
                half4 _ShadowColor;
                half4 _RimColor;
                half  _FresnelPower;
                half  _RimThreshold;
                half  _RimSmooth;
                half  _RimIntensity;
            CBUFFER_END

            Varyings vert(Attributes input)
            {
                Varyings output;
                VertexPositionInputs posInputs = GetVertexPositionInputs(input.positionOS.xyz);
                output.positionCS = posInputs.positionCS;
                output.positionWS = posInputs.positionWS;
                output.normalWS   = TransformObjectToWorldNormal(input.normalOS);
                return output;
            }

            half4 frag(Varyings input) : SV_Target
            {
                float3 normalWS  = normalize(input.normalWS);
                float3 viewDirWS = GetWorldSpaceNormalizeViewDir(input.positionWS);

                Light mainLight = GetMainLight();
                half ndotl = saturate(dot(normalWS, mainLight.direction));
                half ndotv = saturate(dot(normalWS, viewDirWS));

                half lit = smoothstep(0.28, 0.34, ndotl);
                half3 diffuse = lerp(_ShadowColor.rgb, _BaseColor.rgb, lit) * mainLight.color;

                half fresnel = pow(1.0 - ndotv, _FresnelPower);
                half rimMask = fresnel * saturate(ndotl + 0.25);
                half rim = smoothstep(_RimThreshold - _RimSmooth, _RimThreshold + _RimSmooth, rimMask);
                half3 rimLight = _RimColor.rgb * rim * _RimIntensity * mainLight.color;

                return half4(diffuse + rimLight, 1.0);
            }
            ENDHLSL
        }
    }
}
```

Anh em để ý thêm hàm `GetVertexPositionInputs(input.positionOS.xyz)` trong `vert`: thay vì gọi rời hai phép biến đổi Object-to-World và Object-to-Clip, struct `VertexPositionInputs` tính `positionWS` trước rồi nhân tiếp sang `positionCS`, tiết kiệm phép nhân ma trận và là chuẩn viết phổ biến nhất trong URP 17. Thêm attribute `[HDR]` trước `_RimColor` cũng cho phép đẩy cường độ màu vượt `1.0` để ăn nhịp với Post-Processing Bloom khi cần viền phát sáng lung linh.

## Ghi chú thực tế khi áp dụng trên mesh game

- **Mesh có cạnh cứng (Hard Edges / Flat Shading)**: trên các khối hộp vuông góc, vector pháp tuyến bị gãy đột ngột ở cạnh nên Rim Light sẽ hiện thành từng mảng phẳng thay vì một đường viền mảnh chạy quanh silhouette. Nếu muốn Rim mượt hơn cho prop low-poly, anh em nên bevel nhẹ cạnh hoặc dùng Smooth Normal.
- **Giữ `positionWS` ở kiểu `float3`**: đừng hạ `Varyings.positionWS` xuống `half3`. Khi nhân vật di chuyển ra xa gốc tọa độ `(0, 0, 0)` vài trăm mét trong bản đồ mở, `half3` bị mất độ chính xác làm hướng nhìn `viewDirWS` rung lắc thấy rõ.

Nắm chắc góc nhìn `V` rồi thì tụi mình có đủ nguyên liệu để đi tiếp sang mảnh ghép phản xạ sáng bóng trên bề mặt ở bài [Specular Blinn-Phong và Toon Highlight](/docs/hlsl/specular-blinn-phong) nhé!
