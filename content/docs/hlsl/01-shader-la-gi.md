---
title: "Shader là gì? Nhập môn HLSL trong Unity"
description: "Hello anh em, mình là Bill. Trang này gỡ rối nhanh chuyện shader chạy trên GPU khác C# trên CPU thế nào, và vì sao dân Unity cần tự viết HLSL."
section: "Bắt đầu"
order: 1
tags: ["shader", "hlsl", "gpu", "vertex", "fragment"]
---

Hello anh em, mình là Bill đây. Nếu bạn từng tò mò bấm mở một file `.shader` trong Unity, nhìn thấy nguyên rừng `SV_Target`, `TEXCOORD0`, `CBUFFER` xong lẳng lặng đóng tab đi pha cốc nước cho tĩnh tâm thì... bình tĩnh, hồi xưa mình cũng chạy mất dép y chang vậy thôi.

Nói ngắn gọn không màu mè: **shader** là một chương trình nhỏ chạy thẳng trên GPU. Nó lo đúng hai việc: đặt từng đỉnh (vertex) của model lên đúng chỗ trên màn hình, rồi tô màu cho từng điểm ảnh (pixel/fragment). Trong Unity 6 URP, tụi mình viết code shader bằng **HLSL**, bọc ngoài bằng vỏ **ShaderLab** (`.shader`).

## C# trên CPU vs HLSL trên GPU: hai thế giới khác hẳn

Rất nhiều bạn từ C# nhảy qua HLSL hay bị cấn não ở tuần đầu, chỉ vì quen tư duy tuần tự của CPU:

| Đặc điểm | Script C# (CPU) | Shader HLSL (GPU) |
| --- | --- | --- |
| Cách chạy | Chạy tuần tự từng dòng, rất hợp logic rẽ nhánh phức tạp | Chạy song song trên hàng nghìn nhân cùng lúc |
| Tần suất | Mỗi frame gọi `Update()` một lần cho mỗi object | Gọi cho từng đỉnh và từng pixel mà mesh phủ lên |
| Nói chuyện với nhau | Đọc/ghi chéo giữa các object thoải mái | Tự kỷ hoàn toàn: pixel này không hỏi được màu pixel kế bên |
| Chi phí `if / else` | Rất rẻ | Dễ gây phân nhánh (divergence) trong cùng một warp/wavefront |

Thử nhẩm nhẹ: màn hình 1920x1080 có khoảng 2 triệu pixel. Chạy 60 FPS nghĩa là mỗi giây GPU có thể gọi hàm fragment của bạn hơn trăm triệu lần. Nó gánh nổi tốc độ đó chính là nhờ mỗi pixel "việc ai nấy làm", chỉ nhận đúng dữ liệu của mình (tọa độ, UV, normal, biến từ Material) rồi tính thẳng ra màu.

## Ba chặng từ mesh ra màu trên màn hình

Một con shader cơ bản trong URP đi qua hai hàm do mình viết, kẹp giữa là anh rasterizer phần cứng tự cày:

1. **Vertex shader (`vert`)**: chạy một lần cho mỗi đỉnh của mesh. Việc bắt buộc là đổi vị trí đỉnh từ Object Space sang Clip Space để GPU biết vẽ nó ở đâu. Mấy trò làm cỏ lay theo gió, sóng biển nhấp nhô hay lá cờ bay phần phật đều đẩy đỉnh ở đây.
2. **Rasterizer (GPU tự lo)**: nối đỉnh thành tam giác, tìm xem tam giác đè lên những pixel nào, rồi tự **nội suy** (interpolate) toàn bộ dữ liệu từ đỉnh (UV, normal, vị trí world) ra cho từng pixel nằm giữa.
3. **Fragment shader (`frag`)**: chạy cho từng pixel ở trên và trả về màu cuối (`half4` RGBA, nằm từ `0..1` ở dải thường, hoặc đẩy quá `1` nếu muốn ăn HDR + Bloom sáng chói lòa).

Nhìn hai hàm cốt lõi trong URP 17 thực ra gọn ơ thế này thôi:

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

`vert` đưa đỉnh lên màn hình bằng hàm URP viết sẵn. Còn `frag` bỏ qua hết đèn đóm, quất thẳng một màu đỏ rực ra màn hình. Chạy lên nhìn hơi phèn một tí, nhưng nó là viên gạch đầu tiên cho mọi hiệu ứng xịn sò sau này.

## Khi nào mới cần tự gõ shader?

Thực ra mọi thứ bạn thấy trong Unity đều đang chạy shader rồi (mặc định là `URP/Lit` hoặc `Unlit`). Đừng rảnh quá mà cái gì cũng tự viết lại, chỉ nên nhảy vào HLSL khi hàng có sẵn không chiều nổi game của bạn:

- Hiệu ứng gameplay cần phản hồi ngay: quái chớp trắng khi ăn đòn (hit flash), viền highlight mục tiêu, dissolve tan biến khi chết.
- Chuyển động bề mặt không muốn đốt CPU hay gắn xương: cỏ gió, mặt nước, lá cờ.
- Art style riêng: cel-shading/toon nhiều bậc, rim light, hatch shadow.
- Tối ưu mobile hoặc Meta Quest VR: cắt sạch mấy phần PBR nặng nề của `URP/Lit` mà game bạn chẳng thèm dùng tới để giữ vững 72 đến 90 FPS.

## Cảnh báo nhỏ trước khi copy code trên mạng

Rất nhiều bài hướng dẫn cũ trên Google vẫn dùng cú pháp thời Built-in Render Pipeline: thấy chữ `CGPROGRAM ... ENDCG` hay `#include "UnityCG.cginc"` là né vội nhé. Bê đám đó vào Unity 6 URP thì nhẹ là gãy SRP Batcher, nặng là Unity tặng ngay **skin hồng cánh sen huyền thoại** vì lỗi compile.

Cả bộ sổ tay này Bill viết chuẩn cho **Unity 6 (URP 17)**: 100% dùng `HLSLPROGRAM ... ENDHLSL`, kéo thư viện từ `Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl` và gói biến cẩn thận trong `CBUFFER_START(UnityPerMaterial)`.

Đọc lý thuyết thế đủ nóng máy rồi, sang trang tiếp theo tự tay dựng con [Shader đầu tiên](/docs/hlsl/shader-dau-tien) chạy cho sướng tay thôi!
