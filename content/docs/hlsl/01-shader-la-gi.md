---
title: "Shader là gì? Nhập môn HLSL trong Unity"
description: "Cách GPU chạy song song vertex shader và fragment shader trong Unity 6 URP, khác biệt cốt lõi với script C# và lý do game cần custom shader."
section: "Bắt đầu"
order: 1
tags: ["shader", "hlsl", "gpu", "vertex", "fragment"]
---

Shader là chương trình chạy trực tiếp trên GPU để quyết định vị trí từng đỉnh (vertex) trên màn hình và màu cuối cùng của từng điểm ảnh (pixel/fragment). Trong Unity 6 URP, shader được viết bằng ngôn ngữ **HLSL**, bọc bên ngoài bởi lớp khai báo **ShaderLab** (`.shader`).

## Khác biệt giữa C# trên CPU và HLSL trên GPU

Người mới từ C# sang HLSL thường bị khựng vì mô hình thực thi hoàn toàn khác nhau:

| Đặc điểm | Script C# (CPU) | Shader HLSL (GPU) |
| --- | --- | --- |
| Cách chạy | Tuần tự, tối ưu cho logic rẽ nhánh phức tạp | Song song trên hàng nghìn nhân cùng lúc |
| Tần suất | Mỗi frame gọi `Update()` một lần cho mỗi object | Gọi cho từng đỉnh và từng pixel mà mesh phủ lên |
| Trạng thái giữa các phần tử | Đọc/ghi chéo giữa các object thoải mái | Cô lập: pixel hiện tại không đọc trực tiếp màu pixel bên cạnh |
| Chi phí rẽ nhánh (`if`) | Rất rẻ | Có thể gây phân nhánh (divergence) trong cùng một warp/wavefront |

Ở độ phân giải 1920x1080 (~2 triệu pixel) và 60 FPS, GPU có thể thực thi fragment shader hàng trăm triệu lần mỗi giây. Vì mỗi lần chạy chỉ nhận đầu vào cục bộ của riêng nó (tọa độ, UV, normal, uniform từ Material), GPU mới đạt được thông lượng đó.

## Luồng xử lý: Vertex -> Rasterizer -> Fragment

Một shader vẽ bề mặt cơ bản trong URP đi qua hai giai đoạn lập trình được, ngăn cách bởi phần cứng rasterizer:

1. **Vertex shader (`vert`)**: chạy một lần cho mỗi đỉnh của mesh. Nhiệm vụ bắt buộc là biến đổi vị trí đỉnh từ Object Space sang Clip Space để GPU biết đỉnh nằm đâu trên màn hình. Hiệu ứng đẩy đỉnh như gió thổi tán lá, sóng nước hay lá cờ bay đều tính ở đây.
2. **Rasterizer (phần cứng tự làm)**: nối các đỉnh thành tam giác, xác định những pixel nào bị tam giác che phủ và **nội suy** (interpolate) toàn bộ dữ liệu từ đỉnh (UV, normal, màu đỉnh, vị trí thế giới) sang từng pixel nằm giữa.
3. **Fragment shader (`frag`)**: chạy cho từng pixel được tạo ra ở bước trên và trả về màu cuối (`half4` RGBA, chuẩn hóa trong khoảng `0..1` cho dải LDR, hoặc vượt `1` khi dùng HDR + Bloom).

Đoạn HLSL rút gọn dưới đây thể hiện hai hàm cốt lõi trong URP 17:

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

`vert` đẩy đỉnh từ không gian cục bộ của mesh lên Clip Space thông qua hàm helper của URP. `frag` bỏ qua ánh sáng và xuất thẳng một màu đỏ cố định ra render target.

## Khi nào cần viết custom shader

Mọi mesh hiển thị trong Unity đều đang chạy qua một shader, mặc định là `Universal Render Pipeline/Lit` hoặc `Unlit`. Bạn chỉ cần viết shader riêng khi shader có sẵn không đáp ứng được art direction hoặc ngân sách hiệu năng:

- Hiệu ứng gameplay tức thời: chớp trắng khi trúng đòn (hit flash), viền highlight mục tiêu, dissolve tan biến khi quái chết.
- Chuyển động bề mặt không tốn bone/animation trên CPU: cỏ lắc theo gió, mặt nước cuộn sóng, lá cờ bay.
- Shading cách điệu (stylized): cel-shading/toon nhiều bậc, rim light tùy chỉnh, hatch shadow.
- Tối ưu mobile: cắt bỏ toàn bộ tính năng PBR thừa của `URP/Lit` để giảm ALU và số lần sample texture.

## Lưu ý về pipeline: Built-in và URP 17

Rất nhiều tài liệu cũ trên mạng vẫn dùng cú pháp của Built-in Render Pipeline với khối `CGPROGRAM ... ENDCG` và `#include "UnityCG.cginc"`. Những shader đó sẽ không tương thích với SRP Batcher hoặc thậm chí báo lỗi biên dịch (hiện màu magenta) trong project URP.

Toàn bộ bộ tài liệu này viết cho **Unity 6 (URP 17)**: mọi shader đều dùng `HLSLPROGRAM ... ENDHLSL`, nạp thư viện từ `Packages/com.unity.render-pipelines.universal/ShaderLibrary/Core.hlsl` và khai báo property trong `CBUFFER_START(UnityPerMaterial)`.

Bước tiếp theo: dựng file `.shader` chạy được đầu tiên trong [Shader đầu tiên](/docs/hlsl/shader-dau-tien).
