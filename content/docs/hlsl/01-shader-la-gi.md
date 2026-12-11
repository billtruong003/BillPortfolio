---
title: "Shader là gì? Nhập môn HLSL trong Unity"
description: "Hello anh em, lại là Bill đây. Trang này mình giải thích nhanh shader chạy trên GPU khác C# trên CPU chỗ nào và khi nào làm game Unity cần tự viết HLSL."
section: "Bắt đầu"
order: 1
tags: ["shader", "hlsl", "gpu", "vertex", "fragment"]
---

Hello anh em, lại là Bill đây. Ở bộ tài liệu này, mình sẽ cùng anh em làm quen với HLSL để tự viết shader cho Unity 6 URP nhé. Hồi mới mở file `.shader` lên nhìn một đống `SV_Target` với `TEXCOORD0`, thật ra mình cũng hơi ngợp, nhưng hiểu luồng chạy rồi thì nó gọn hơn anh em tưởng nhiều. Ok, không chần chừ nữa, bắt đầu thôi!

Nói dễ hiểu thì **shader** là một chương trình nhỏ chạy thẳng trên GPU. Nó lo đúng hai việc: đặt từng đỉnh (vertex) của model lên màn hình, rồi tô màu cho từng điểm ảnh (pixel/fragment). Trong Unity 6 URP, tụi mình viết code shader bằng **HLSL**, bọc bên ngoài bằng vỏ **ShaderLab** (`.shader`).

## C# trên CPU khác HLSL trên GPU chỗ nào?

Đa số anh em từ C# qua HLSL bị khựng khúc đầu là do quen cách chạy tuần tự của CPU:

| Đặc điểm | Script C# (CPU) | Shader HLSL (GPU) |
| --- | --- | --- |
| Cách chạy | Tuần tự từng dòng, rất hợp logic rẽ nhánh | Song song trên hàng nghìn nhân cùng lúc |
| Tần suất | Mỗi frame gọi `Update()` một lần cho mỗi object | Gọi cho từng đỉnh và từng pixel mà mesh phủ lên |
| Trạng thái giữa các phần tử | Đọc/ghi chéo giữa các object thoải mái | Cô lập: pixel hiện tại không đọc trực tiếp màu pixel bên cạnh |
| Chi phí `if / else` | Rất rẻ | Dễ gây phân nhánh (divergence) trong cùng một warp/wavefront |

Thử tính nhanh: màn hình 1920x1080 có tầm 2 triệu pixel. Chạy 60 FPS nghĩa là mỗi giây GPU gọi hàm fragment hơn trăm triệu lần. Nó gánh mượt được vậy là nhờ mỗi pixel chỉ lo đúng dữ liệu của mình (tọa độ, UV, normal, biến từ Material) rồi tính thẳng ra màu.

## Ba bước từ mesh ra màu trên màn hình

Một con shader cơ bản trong URP đi qua hai hàm do mình viết, ở giữa là phần cứng rasterizer tự xử lý:

1. **Vertex shader (`vert`)**: chạy một lần cho mỗi đỉnh của mesh. Nhiệm vụ bắt buộc là chuyển vị trí đỉnh từ Object Space sang Clip Space để GPU biết vẽ nó ở đâu. Mấy hiệu ứng cỏ lay theo gió, sóng nước hay lá cờ bay đều đẩy đỉnh ở bước này.
2. **Rasterizer (GPU tự làm)**: nối các đỉnh thành tam giác, tìm những pixel nằm trong tam giác đó, rồi tự **nội suy** (interpolate) dữ liệu từ đỉnh (UV, normal, vị trí world) ra cho từng pixel nằm giữa.
3. **Fragment shader (`frag`)**: chạy cho từng pixel ở trên rồi trả về màu cuối (`half4` RGBA, nằm từ `0..1` ở dải thường, hoặc lớn hơn `1` nếu có HDR + Bloom).

Hai hàm cốt lõi trong URP 17 thực ra gọn như vầy thôi:

```hlsl
Varyings vert(Attributes input)
{
    Varyings output;
    output.positionCS = TransformObjectToHClip(input.positionOS.xyz);
    return output;
}

half4 frag(Varyings input) : SV_Target
{
    return half4(1, 0.2, 0.2, 1);
}
```

`vert` đưa đỉnh lên màn hình bằng hàm có sẵn của URP, còn `frag` bỏ qua hết ánh sáng và tô thẳng một màu đỏ. Khúc này nhìn hơi đơn giản chút nhưng nó là khung sườn cho tất cả shader phía sau đó nha.

## Khi nào thì nên tự viết shader?

Thực ra vật thể nào trong Unity cũng đang dùng shader rồi (mặc định là `URP/Lit` hoặc `Unlit`). Anh em chỉ cần nhảy vào viết HLSL khi shader có sẵn không đáp ứng được nhu cầu của game:

- Hiệu ứng gameplay: quái chớp trắng khi trúng đòn (hit flash), viền highlight mục tiêu, dissolve tan biến lúc chết.
- Chuyển động bề mặt không tốn bone trên CPU: cỏ gió, mặt nước, lá cờ.
- Art style riêng: cel-shading/toon nhiều bậc, rim light, hatch shadow.
- Tối ưu mobile hoặc Meta Quest VR: cắt bớt tính năng PBR nặng của `URP/Lit` để giữ FPS ổn định.

## Lưu ý nhỏ trước khi copy code trên mạng

Nhiều bài hướng dẫn cũ trên mạng vẫn dùng cú pháp của Built-in Render Pipeline với `CGPROGRAM ... ENDCG` và `#include "UnityCG.cginc"`. Bê đám đó vào Unity 6 URP là dễ gãy SRP Batcher hoặc ra luôn màu hồng cánh sen huyền thoại vì lỗi compile đó nha.

Toàn bộ bộ tài liệu này mình viết cho **Unity 6 (URP 17)**: dùng `HLSLPROGRAM ... ENDHLSL`, include `Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl` và gom biến vào `CBUFFER_START(UnityPerMaterial)`.

Ok, xong phần nhập môn rồi, anh em sang bài tiếp theo để tự tay dựng con [Shader đầu tiên](/docs/hlsl/shader-dau-tien) chạy thử nhé!
