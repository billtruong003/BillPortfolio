---
title: "Shader đầu tiên trong Unity 6 URP"
description: "Tạo file .shader URP 17 đầu tiên với HLSLPROGRAM và SRP Batcher CBUFFER, gán lên Material và xử lý nhanh lỗi shader màu hồng (magenta)."
section: "Bắt đầu"
order: 2
tags: ["shader", "urp", "unlit", "material"]
---

Trang này dựng một Unlit shader tối giản chạy trên Unity 6 (URP 17), tương thích sẵn với SRP Batcher. Đây là bộ khung nền mà mọi shader ở các bài sau sẽ kế thừa.

## Chuẩn bị project

Project phải dùng **Universal Render Pipeline** (tạo từ template **Universal 3D** trong Unity Hub). Nếu mở nhầm project Built-in 3D, shader có tag `"RenderPipeline"="UniversalPipeline"` sẽ bị bỏ qua và hiển thị màu hồng.

## Tạo file `.shader`

1. Trong cửa sổ Project, chuột phải vào thư mục `Assets` > **Create > Shader > Unlit Shader**, đặt tên `SolidColor`.
2. Mở file bằng IDE. Template mặc định của Unity vẫn sinh khung `CGPROGRAM` cũ của Built-in; **xóa sạch** nội dung đó.
3. Dán đoạn code URP 17 sau rồi lưu lại:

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

Chuỗi `"Docs/SolidColor"` ở dòng đầu quyết định vị trí trong dropdown chọn shader (dấu `/` tạo nhóm con `Docs`). Khối `CBUFFER_START(UnityPerMaterial)` bọc `_BaseColor` để URP giữ shader tương thích với **SRP Batcher**. Vai trò chi tiết của từng khối được giải thích ở trang [Cấu trúc một shader](/docs/hlsl/cau-truc-shader).

## Gắn qua Material lên mesh

Mesh không nhận trực tiếp file `.shader`, mà thông qua một **Material** lưu cấu hình tham số cụ thể:

1. Chuột phải trong Project > **Create > Material**, đặt tên `M_SolidTest`.
2. Chọn `M_SolidTest`, ở dropdown **Shader** trên cùng của Inspector, chọn **Docs > SolidColor**.
3. Tạo một Cube (**GameObject > 3D Object > Cube**) và kéo `M_SolidTest` thả vào Cube.

Khi đổi **Base Color** trong Inspector, màu Cube cập nhật tức thì. Bề mặt hoàn toàn phẳng, không có bóng đổ hay mặt sáng/tối vì shader đang là **Unlit** (chưa tính chiếu sáng). Phần tính ánh sáng được hướng dẫn ở trang [Ánh sáng Lambert](/docs/hlsl/anh-sang-lambert).

> **Lỗi hay gặp:** Cube chuyển sang màu hồng tím chói (magenta). Đây là shader fallback báo lỗi của Unity, thường do hai nguyên nhân:
> 1. **Lỗi biên dịch HLSL**: chọn file `.shader` trong Project để xem danh sách lỗi kèm số dòng trong Inspector (hoặc Console, ví dụ `undeclared identifier '_BaseColr'`).
> 2. **Lệch Render Pipeline**: shader gắn tag `"RenderPipeline"="UniversalPipeline"` nhưng project đang chạy Built-in, hoặc ngược lại. Mở **Edit > Project Settings > Graphics** và kiểm tra ô **Default Render Pipeline** đã gán URP Asset hay chưa.

## Lưu ý khi đổi tên shader

Material tham chiếu tới file `.shader` theo GUID của asset, không phải theo chuỗi tên ở dòng `Shader "..."`. Nếu đổi `"Docs/SolidColor"` thành `"Custom/SolidColor"`, các Material đang dùng vẫn không bị mất liên kết, chỉ có vị trí hiển thị trong menu thay đổi. Tuy nhiên nên giữ tên file và tên shader khớp nhau để dễ quản lý khi project lớn dần.

## Bài tập

Nhân bản `SolidColor.shader` bằng `Ctrl+D` thành `Coin.shader`, đổi màu mặc định thành vàng kim `(1, 0.8, 0.1, 1)`, tạo Material `M_Coin` và gán cho một **Sphere**. Khi nhân bản bằng `Ctrl+D`, dòng nào bắt buộc phải sửa để tránh xung đột với shader cũ?

<details>
<summary>Xem đáp án</summary>

Bắt buộc phải đổi chuỗi tên ở dòng `Shader "..."`, cùng với giá trị màu mặc định:

```hlsl
Shader "Docs/Coin"
{
    Properties
    {
        [MainColor] _BaseColor ("Base Color", Color) = (1, 0.8, 0.1, 1)
    }
    // Khối SubShader giữ nguyên như SolidColor
```

`Ctrl+D` chỉ đổi tên file trên ổ đĩa, chuỗi `"Docs/SolidColor"` bên trong vẫn giữ nguyên. Hai file trùng tên shader sẽ đè lên nhau trong menu chọn shader và khiến `Shader.Find(...)` trả về kết quả không xác định.

</details>
