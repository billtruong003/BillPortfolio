---
title: "Shader đầu tiên trong Unity 6 URP"
description: "Tạo file .shader URP 17 đầu tiên với HLSLPROGRAM và SRP Batcher CBUFFER, gán lên Material và xử lý nhanh lỗi shader màu hồng (magenta)."
section: "Bắt đầu"
order: 2
tags: ["shader", "urp", "unlit", "material"]
---

Chào anh em, Bill quay lại rồi đây. Lý thuyết xong rồi thì bài này tụi mình bắt tay vào dựng ngay một Unlit shader tối giản chạy trên Unity 6 (URP 17), tương thích sẵn với SRP Batcher nhé. Đây cũng sẽ là bộ khung nền mà hầu hết shader ở các bài sau kế thừa lại.

## Chuẩn bị project

Trước tiên, nhớ kiểm tra project của anh em đang dùng **Universal Render Pipeline** (tạo từ template **Universal 3D** trong Unity Hub). Nếu mở nhầm project Built-in 3D, shader có tag `"RenderPipeline"="UniversalPipeline"` sẽ bị Unity bỏ qua và hiện màu hồng ngay.

## Tạo file `.shader`

1. Trong cửa sổ Project, chuột phải vào thư mục `Assets` > **Create > Shader > Unlit Shader**, đặt tên `SolidColor`.
2. Mở file bằng IDE quen tay của anh em. Template mặc định của Unity vẫn sinh khung `CGPROGRAM` cũ của Built-in, cứ **xóa sạch** nội dung đó đi nhé.
3. Dán đoạn code URP 17 dưới đây vào rồi lưu lại:

```hlsl
Shader "Docs/SolidColor"
{
    Properties
    {
        [MainColor] _BaseColor ("Base Color", Color) = (1, 0.3, 0.3, 1)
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
            CBUFFER_END

            Varyings vert(Attributes input)
            {
                Varyings output;
                output.positionCS = TransformObjectToHClip(input.positionOS.xyz);
                return output;
            }

            half4 frag(Varyings input) : SV_Target
            {
                return _BaseColor;
            }
            ENDHLSL
        }
    }
}
```

Chuỗi `"Docs/SolidColor"` ở dòng đầu quyết định vị trí shader hiện trong dropdown của Material (dấu `/` sẽ tự tạo nhóm con `Docs`). Khối `CBUFFER_START(UnityPerMaterial)` bọc `_BaseColor` để URP giữ shader tương thích với **SRP Batcher**. Chưa cần nhớ hết từng dòng vội, sang bài [Cấu trúc một shader](/docs/hlsl/cau-truc-shader) tụi mình sẽ mổ xẻ kỹ từng khối một.

Anh em thử bấm chuyển từng bước từ Bước 1 tới Bước 3 trên bản render GLSL chạy trực tiếp ngay bên dưới (logic màu y hệt đoạn HLSL trên) để xem shader tô màu đặc, đổi màu qua uniform và pha theo trục UV trông như thế nào:

<div class="glsl-embed" data-demo="hlsl-02-first-shader" data-step="0"></div>

## Gắn qua Material lên mesh

Trong Unity, mesh không nhận trực tiếp file `.shader`, mà đi qua một **Material** để lưu bộ tham số riêng:

1. Chuột phải trong Project > **Create > Material**, đặt tên `M_SolidTest`.
2. Chọn `M_SolidTest`, ở dropdown **Shader** trên cùng của Inspector, chọn **Docs > SolidColor**.
3. Tạo một Cube (**GameObject > 3D Object > Cube**) rồi kéo `M_SolidTest` thả vào Cube.

Giờ thử đổi **Base Color** trên Inspector, anh em sẽ thấy màu Cube cập nhật tức thì. Bề mặt đang phẳng lì, không có bóng đổ hay vùng sáng tối vì đây là shader **Unlit** (chưa tính chiếu sáng). Phần làm việc với đèn tụi mình sẽ xử lý ở trang [Ánh sáng Lambert](/docs/hlsl/anh-sang-lambert).

> **Lỗi hay gặp:** Cube đột ngột biến thành màu hồng tím chói (magenta). Đừng hoảng, đây chỉ là shader fallback báo lỗi quen thuộc của Unity, thường do hai nguyên nhân:
> 1. **Lỗi biên dịch HLSL**: chọn file `.shader` trong Project để xem danh sách lỗi kèm số dòng trong Inspector (hoặc Console, ví dụ `undeclared identifier '_BaseColr'`).
> 2. **Lệch Render Pipeline**: shader gắn tag `"RenderPipeline"="UniversalPipeline"` nhưng project đang chạy Built-in, hoặc ngược lại. Mở **Edit > Project Settings > Graphics** và kiểm tra ô **Default Render Pipeline** đã gán URP Asset chưa.

## Lưu ý nhỏ khi đổi tên shader

Material tham chiếu tới file `.shader` theo GUID của asset, không phải theo chuỗi tên ở dòng `Shader "..."`. Vậy nên nếu anh em đổi `"Docs/SolidColor"` thành `"Custom/SolidColor"`, các Material đang dùng vẫn không bị mất liên kết, chỉ có vị trí hiển thị trong menu thay đổi thôi. Dù vậy, mình vẫn khuyên giữ tên file và tên shader khớp nhau để sau này project phình to lên đỡ phải đi tìm mệt nghỉ.

## Bài tập

Thử tay chút nhé: nhân bản `SolidColor.shader` bằng `Ctrl+D` thành `Coin.shader`, đổi màu mặc định thành vàng kim `(1, 0.8, 0.1, 1)`, tạo Material `M_Coin` và gán cho một **Sphere**. Khi nhân bản bằng `Ctrl+D`, dòng nào bắt buộc phải sửa để tránh đụng với shader cũ?

<details>
<summary>Xem đáp án</summary>

Bắt buộc phải đổi chuỗi tên ở dòng `Shader "..."`, kèm theo giá trị màu mặc định:

```hlsl
Shader "Docs/Coin"
{
    Properties
    {
        [MainColor] _BaseColor ("Base Color", Color) = (1, 0.8, 0.1, 1)
    }
    // Khối SubShader giữ nguyên như SolidColor
```

`Ctrl+D` chỉ đổi tên file trên ổ đĩa, còn chuỗi `"Docs/SolidColor"` bên trong vẫn y nguyên. Hai file trùng tên shader sẽ đè lên nhau trong menu chọn shader và khiến `Shader.Find(...)` trả về kết quả rất khó lường.

</details>

Chạy được con Cube đỏ rồi là anh em đã qua cửa ải đầu tiên. Sang bài tiếp theo để giải phẫu từng khối trong [Cấu trúc một shader](/docs/hlsl/cau-truc-shader) nhé!
