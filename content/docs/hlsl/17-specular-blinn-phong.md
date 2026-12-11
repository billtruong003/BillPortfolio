---
title: "Specular Blinn-Phong trong URP: Half-Vector và Toon Highlight"
description: "So sánh Phong và Blinn-Phong trong Unity 6 URP 17, tính điểm lóe phản xạ bằng Half-Vector H = normalize(L + V), chặn lỗi lọt sáng mặt sau với step(0, ndotl) và cắt Toon Specular bằng smoothstep."
section: "Ánh sáng & Bề mặt"
order: 17
tags: ["shader", "specular", "blinn-phong", "half-vector", "toon"]
---

Chào anh em, Bill đây. Ở bài trước tụi mình vừa tách được khối nhân vật khỏi nền nhờ Fresnel và Rim Light, nhưng nếu bề mặt chỉ có ánh sáng khuếch tán Diffuse thì giáp sắt, viên bi gốm hay vũng nước vẫn cứ lì lì như nặn từ đất sét. Thứ giúp mắt người phân biệt ngay chất liệu **nhám** với chất liệu **bóng** chính là **Specular** (ánh sáng phản xạ gương).

Nhìn thử vòng torus bên dưới khi chỉ có mỗi Diffuse: màu sắc lên đầy đủ nhưng bề mặt hoàn toàn phẳng lì, chưa có cảm giác chất liệu bóng mịn:

<div class="glsl-embed" data-demo="hlsl-17-blinn-phong" data-step="0"></div>

## Phong cổ điển vs Blinn-Phong Half-Vector

Để biết một điểm trên bề mặt có hắt thẳng tia đèn vào mắt camera hay không, đồ họa thời gian thực có hai cách tiếp cận kinh điển:

| Tiêu chí | Mô hình Phong | Mô hình Blinn-Phong |
|---|---|---|
| Công thức cốt lõi | `R = reflect(-L, N)`, tính `dot(R, V)` | `H = normalize(L + V)`, tính `dot(N, H)` |
| Số phép tính nặng | Cần tính vector phản xạ `reflect` rồi `dot` | Chỉ cộng hai vector rồi `normalize`, gọn và tự nhiên hơn |
| Hành vi ở góc liếc | Điểm lóe dễ bị cắt cụt sắc cạnh khi `dot(R, V) < 0` | Chuyển tiếp mượt, kéo dài hình elip tự nhiên gần với vật lý hơn |
| Độ bóng tương đương | Số mũ `shininess` nhỏ hơn | Cần `_Gloss` lớn gấp khoảng 2 đến 4 lần Phong để có kích thước điểm lóe tương đương |

Ý tưởng của **Half-Vector** (`H`) cực kỳ trực quan: lấy trung bình cộng của hướng đèn `L` và hướng nhìn `V`, rồi chuẩn hóa thành vector độ dài `1`:

```hlsl
float3 halfDir = normalize(mainLight.direction + viewDirWS);
```

Khi pháp tuyến bề mặt `N` trùng khít với đường phân giác `H`, góc tới bằng đúng góc phản xạ, tức là tia sáng từ đèn đập xuống bề mặt và dội thẳng vào ống kính camera. Lúc đó `dot(N, H)` đạt cực đại bằng `1.0`. Nâng giá trị này lên lũy thừa `_Gloss` sẽ gom vùng sáng lại thành một đốm lóe gọn gàng:

```hlsl
half ndoth = saturate(dot(normalWS, halfDir));
half spec  = pow(ndoth, _Gloss);
```

## Vì sao bắt buộc nhân thêm `step(0, ndotl)`?

Đây là một lỗi siêu kinh điển mà anh em tự viết Blinn-Phong lần đầu rất hay dính. Hãy tưởng tượng một điểm nằm ở **phía lưng tối** của vật thể (nơi `dot(N, L) < 0`, hoàn toàn khuất nắng). Trong một số góc xoay camera nhất định, đường phân giác `H = normalize(L + V)` vẫn có thể nghiêng về cùng phía với pháp tuyến `N`, khiến `dot(N, H) > 0`.

Hậu quả là tự dưng mặt tối sau lưng lại mọc lên một vệt sáng bóng lờ mờ (gọi là **back-face specular bleeding**), nhìn rất sai vật lý.

Cách khóa chết lỗi này chỉ tốn đúng một phép nhân với `step(0.0, ndotl)` (hoặc nhân thẳng với mặt nạ vùng sáng `lit` nếu làm toon):

```hlsl
half rawNdotL = dot(normalWS, mainLight.direction);
half ndotl    = saturate(rawNdotL);

float3 halfDir = normalize(mainLight.direction + viewDirWS);
half ndoth = saturate(dot(normalWS, halfDir));
half spec  = pow(ndoth, _Gloss) * step(0.0, rawNdotL);
```

Khi bề mặt quay lưng lại phía đèn (`rawNdotL < 0`), `step(0.0, rawNdotL)` trả về `0` và triệt tiêu sạch sẽ phần specular thừa. Lưu ý là mình dùng `rawNdotL` (trước khi `saturate`) hoặc `step(0.001, ndotl)` bởi nếu truyền giá trị đã kẹp về `0` vào `step(0.0, 0.0)` thì hàm `step` vẫn trả về `1.0` đó nhé!

Anh em thử xoay khối torus ở bước 2 bên dưới và kéo thanh `_Gloss` từ `8` lên `128`: `_Gloss` thấp cho bề mặt như nhựa sần, còn `_Gloss` cao thu nhỏ đốm sáng thành điểm sắc như gốm men hoặc kim loại đánh bóng.

<div class="glsl-embed" data-demo="hlsl-17-blinn-phong" data-step="1"></div>

## Chuyển sang Toon Specular sắc nét bằng `smoothstep`

Trong game stylized hoặc anime (như phong cách cel-shading trên tóc và giáp), đốm sáng mờ dần kiểu Blinn-Phong gốc trông hơi bị "nhựa" và lệch tông so với mảng bóng tối đã cắt bậc cứng. Để đồng bộ ngôn ngữ hình ảnh, tụi mình giữ nguyên phép tính `spec` của Blinn-Phong rồi đưa nó qua một hàm `smoothstep` có khoảng chuyển thật hẹp:

```hlsl
half lit = smoothstep(0.28, 0.32, ndotl);
half spec = pow(saturate(dot(normalWS, halfDir)), _Gloss) * lit;
half toonSpec = smoothstep(0.18, 0.22, spec);
```

Thay vì nhân `step(0.0, rawNdotL)`, ở bản toon này tụi mình nhân trực tiếp với `lit` để điểm highlight không bao giờ tràn lấn sang mảng bóng tối của cel-shading. Kết quả là những dải sáng trắng giòn, uốn lượn theo đường cong mesh cực đã mắt như demo bước 3:

<div class="glsl-embed" data-demo="hlsl-17-blinn-phong" data-step="2"></div>

## Shader Blinn-Phong URP 17 hoàn chỉnh

Bản shader dưới đây tích hợp sẵn cả công tắc chuyển nhanh giữa Blinn-Phong mượt và Toon Highlight ngay trên Inspector bằng `_ToonSpecular`, giữ trọn tương thích SRP Batcher:

```hlsl
Shader "Docs/BlinnPhongSpecular"
{
    Properties
    {
        [MainColor] _BaseColor ("Base Color", Color) = (0.78, 0.46, 0.24, 1)
        _SpecColor ("Specular Color", Color) = (1.0, 0.94, 0.82, 1)
        _Gloss ("Gloss / Shininess", Range(4, 128)) = 48
        _SpecStrength ("Specular Strength", Range(0, 2)) = 0.9
        _AmbientColor ("Ambient Color", Color) = (0.14, 0.14, 0.18, 1)
        [Toggle] _ToonMode ("Crisp Toon Specular", Float) = 0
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
                half4 _SpecColor;
                half4 _AmbientColor;
                half  _Gloss;
                half  _SpecStrength;
                half  _ToonMode;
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
                Light mainLight  = GetMainLight();

                half rawNdotL = dot(normalWS, mainLight.direction);
                half ndotl    = saturate(rawNdotL);

                float3 halfDir = normalize(mainLight.direction + viewDirWS);
                half ndoth     = saturate(dot(normalWS, halfDir));

                half smoothSpec = pow(ndoth, _Gloss) * step(0.0, rawNdotL);
                half crispSpec  = smoothstep(0.18, 0.22, smoothSpec);
                half finalSpec  = lerp(smoothSpec, crispSpec, _ToonMode);

                half3 diffuse  = _BaseColor.rgb * mainLight.color * ndotl;
                half3 specular = _SpecColor.rgb * mainLight.color * finalSpec * _SpecStrength;
                half3 ambient  = _BaseColor.rgb * _AmbientColor.rgb;

                return half4(diffuse + specular + ambient, 1.0);
            }
            ENDHLSL
        }
    }
}
```

## Thử kiểm tra nhanh trước khi đi tiếp

Giả sử anh em đặt `_Gloss = 64` và chạy trên một mesh low-poly rất thưa đỉnh, nhưng lại di chuyển phép tính `halfDir` và `spec` lên **Vertex Shader** để tiết kiệm hiệu năng fragment (kiểu Gouraud shading). Điều gì sẽ xảy ra với điểm sáng specular?

<details>
<summary>Xem giải thích</summary>

Điểm sáng specular sẽ bị **nhòe bệt, méo thành hình tam giác hoặc biến mất hoàn toàn** khi tâm điểm lóe rơi vào giữa mặt tam giác thay vì đúng vị trí đỉnh. Vì hàm `pow(ndoth, 64)` thay đổi rất gắt trên một diện tích hẹp, nội suy tuyến tính giữa 3 đỉnh không thể tái hiện nổi đỉnh nhọn đó. Bởi vậy, trong mọi shader hiện đại, Diffuse đôi khi có thể nội suy đơn giản, còn **Specular bắt buộc phải tính ở Fragment Shader** (per-pixel lighting).

</details>

Bây giờ bề mặt của tụi mình đã có ánh sáng khuếch tán, viền Fresnel và điểm lóe bóng mịn. Nhưng tất cả vẫn đang bám trên hình học trơn tuột của mesh. Sang bài tiếp theo, tụi mình sẽ bẻ cong pháp tuyến ở từng pixel để tạo nổi khối chi tiết gồ ghề mà không tốn thêm một đa giác nào với [Normal Map và Ma trận TBN](/docs/hlsl/normal-map-va-tbn)!
