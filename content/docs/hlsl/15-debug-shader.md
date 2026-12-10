---
title: "Debug shader trong Unity: xuất giá trị ra màu và Frame Debugger"
description: "Quy trình debug shader HLSL trong Unity 6 URP: visual debugging bằng màu, khoanh vùng NaN, đọc lỗi compile và phân tích từng draw call với Frame Debugger."
section: "Công cụ"
order: 15
tags: ["shader", "debug", "frame debugger", "lỗi compile"]
---

Chào anh em, lại gặp Bill ở bài chốt của bộ tài liệu nhập môn HLSL rồi. Viết shader mà chưa quen cách bắt lỗi thì rất dễ nản, bởi shader chạy song song trên hàng triệu pixel và chẳng có `Debug.Log` hay breakpoint kiểu C# để đặt đâu. Dưới đây là quy trình ba lớp mình vẫn dùng mỗi ngày khi làm Technical Artist: biến dữ liệu nội bộ thành màu để nhìn tận mắt (**Visual Debugging**), đọc log biên dịch của compiler, và soi trạng thái pipeline từng draw call bằng **Frame Debugger**.

## 1. Visual Debugging: xuất biến trung gian ra màu

Thay vì sửa đoán nhiều chỗ cùng lúc, anh em cứ tạm chèn một dòng `return` ở cuối `frag` để kiểm tra từng biến trung gian theo đúng thứ tự từ đầu vào (UV, normal, position) cho tới phép tính cuối:

```hlsl
// Kiểm tra UV có nằm trong 0..1 hay bị đảo/kéo giãn
return half4(input.uv, 0, 1);

// Kiểm tra World Normal: mặt hướng +Y xanh lá, +X đỏ, +Z xanh dương
return half4(normalize(input.normalWS) * 0.5 + 0.5, 1);

// Kiểm tra một giá trị scalar (độ sáng, mask, noise) dưới dạng ảnh xám
return half4(ndotl.xxx, 1);

// Kiểm tra tọa độ World Position lặp theo từng đơn vị mét
return half4(frac(input.positionWS), 1);
```

Màn hình SDR chỉ hiển thị giá trị màu trong khoảng `[0, 1]`: mọi số âm đều kẹp thành đen, mọi số trên `1` đều cháy trắng. Vì vậy các vector có miền `[-1, 1]` (như normal hoặc hướng đèn) bắt buộc phải remap bằng `* 0.5 + 0.5` trước khi xuất ra màu.

Anh em kéo chuột xoay thử khối Torus 3D và chuyển qua lại giữa chế độ Debug UV với Debug Normal WS ngay trên bản GLSL bên dưới:

<div class="glsl-embed" data-demo="hlsl-15-debug-views" data-step="0"></div>

### Tô màu cảnh báo giá trị vượt miền và săn lỗi NaN

Khi nghi ngờ một biến bị âm hoặc tràn vượt `1.0`, dùng hai lệnh `step` để gắn màu báo động riêng:

```hlsl
half value = ndotl;
half3 dbg  = saturate(value).xxx;
dbg = lerp(dbg, half3(1, 0, 0), step(1.0, value)); // >= 1.0: đỏ
dbg = lerp(dbg, half3(0, 0, 1), step(value, 0.0)); // <= 0.0: xanh dương
return half4(dbg, 1);
```

Nếu trên bề mặt xuất hiện đốm đen kịt, nhấp nháy ngẫu nhiên, hoặc bùng thành mảng vuông đen lớn khi bật Bloom/Post-Processing, thủ phạm gần như chắc chắn là **NaN** (Not a Number) hoặc **Inf**. Các nguyên nhân phổ biến nhất:

- `normalize(v)` khi `v` là vector `(0, 0, 0)`.
- Chia cho `0` (ví dụ chia cho một biến property đang bị kéo về `0`).
- `pow(x, y)` với `x < 0` hoặc `x == 0` khi `y <= 0`.

Anh em có thể bắt trực tiếp bằng `isnan(value)` / `isinf(value)` trong HLSL rồi tô đỏ chói những pixel dính lỗi để truy ngược đúng dòng toán học gây ra nó.

Với mấy shader có toán học không gian phức tạp hơn (như trường khoảng cách SDF), tự tạo thêm một chế độ debug vẽ ranh giới âm/dương theo vạch màu giúp kiểm chứng phần toán rất nhanh trước khi ghép màu và VFX. Anh em có thể xem ví dụ thực tế về mẹo debug SDF này trong bài [Shader Dissolve Transition trong URP](/lab/shader-dissolve-transition-urp).

Xoay thử bản GLSL 3D bên dưới ở chế độ bắt giá trị âm (mọi vùng `dot(N, L) < 0` lập tức bị tô đỏ tím nổi bật) để thấy cách khoanh vùng lỗi quên `saturate` nhanh tới mức nào:

<div class="glsl-embed" data-demo="hlsl-15-debug-views" data-step="2"></div>

## 2. Đọc lỗi compile và trạng thái SRP Batcher

Khi shader compile thất bại, Unity đổi material sang màu hồng tím đặc trưng (`Hidden/InternalErrorShader`). Gặp màu này anh em cứ kiểm tra ở hai chỗ quen thuộc:

1. **Console**: thông báo có dạng `Shader error in 'Docs/SimpleLambert': undeclared identifier '_BaseColr' at line 42 (on d3d11)`. Số dòng tính từ đầu file `.shader`; nhấp đúp để nhảy thẳng đến vị trí lỗi.
2. **Inspector của file `.shader`**: hiển thị danh sách error/warning theo từng backend đồ họa, nút **Compile and show code** (xem mã đã sinh sau khi mở rộng macro), và dòng xác nhận **SRP Batcher** tương thích hay không.

Tra cứu nhanh các thông báo lỗi gặp thường xuyên nhất:

| Thông báo lỗi | Nguyên nhân thường gặp |
|---|---|
| `undeclared identifier '_X'` | Gõ sai tên biến, hoặc đã khai báo trong `Properties` nhưng quên khai báo lại trong `CBUFFER` |
| `syntax error: unexpected token` | Thiếu dấu `;` hoặc đóng thiếu ngoặc `{}` / `()` ở dòng ngay phía trên |
| `implicit truncation of vector type` | Gán `float4` vào `float3` (cảnh báo; nên ghi tường minh `.xyz` để giữ code sạch) |
| `cannot open include file` | Sai đường dẫn `#include` hoặc thiếu package URP tương ứng |
| `cannot map expression to cs_...` / mismatch semantic | `Attributes` và `Varyings` khai báo sai semantic hoặc thiếu `SV_POSITION` / `SV_Target` |

Khi Console đổ ra cả một danh sách lỗi nối tiếp nhau, cứ xử lý **lỗi đầu tiên từ trên xuống** rồi lưu file cho Unity compile lại; phần lớn mấy lỗi bên dưới chỉ là phản ứng dây chuyền từ lỗi đầu thôi.

## 3. Soi từng draw call với Frame Debugger

Nếu shader compile sạch không một vết xước nhưng vật thể biến mất, sai màu, sai thứ tự xếp lớp, hoặc không nhận giá trị từ C# gửi xuống, lúc đó mở ngay **Frame Debugger**:

1. Mở **Window > Analysis > Frame Debugger**.
2. Nhấn **Enable** (trong Play Mode hoặc trực tiếp trên Game/Scene View).
3. Cột trái liệt kê toàn bộ render pass và từng draw call theo đúng thứ tự GPU thực thi (`DrawOpaqueObjects`, `DrawTransparentObjects`, `RenderPostProcessing`...). Chọn từng dòng để xem khung hình được dựng dần lên từng bước.
4. Cột phải hiển thị chi tiết draw call đang chọn: tên Shader, Pass, các Shader Keywords đang bật, toàn bộ giá trị `Vector`/`Float`/`Texture` trong CBUFFER tại frame đó, và lý do tại sao draw call được hoặc không được gộp vào SRP Batcher (xem lại trang [Properties](/docs/hlsl/properties)).

Checklist câu hỏi Frame Debugger giải đáp trong vài giây:

- Object có xuất hiện trong danh sách draw call không? (Nếu không: kiểm tra Culling Mask của Camera, Layer, Frustum/Occlusion Culling, hoặc `Cull Front`/`Cull Back` bị ngược.)
- Object vẽ ở Pass nào và thứ tự trước hay sau các vật thể xung quanh?
- Giá trị property mà C# vừa gửi xuống (`_Hit`, `_Dissolve`, `_BaseColor`) có thực sự tới được GPU như kỳ vọng không?

## Bài tập

Thử tình huống hay gặp thật luôn nhé: shader toon ở trang [Ánh sáng Lambert](/docs/hlsl/anh-sang-lambert) đang hiển thị vùng tối bị ngược phía so với Directional Light trong scene. Anh em sẽ viết hai dòng `return` debug nào theo thứ tự để khoanh vùng xem lỗi nằm ở normal, ở hướng đèn, hay ở phép tính `dot`?

<details>
<summary>Xem đáp án</summary>

```hlsl
// Bước 1: kiểm tra World Normal. Mặt hướng lên +Y phải xanh lá, +X phải đỏ.
return half4(normalize(input.normalWS) * 0.5 + 0.5, 1);

// Bước 2: kiểm tra hướng Main Light. Cả mesh có một màu đồng nhất và phải đổi màu khi xoay Directional Light.
return half4(GetMainLight().direction * 0.5 + 0.5, 1);
```

Cách đọc kết quả để khoanh vùng:

- Nếu ở bước 1 màu dính chặt theo bề mặt khi xoay mesh (mặt đang xanh lá quay úp xuống đất vẫn giữ màu xanh lá), normal vẫn đang ở Object Space do quên gọi `TransformObjectToWorldNormal`.
- Nếu bước 1 chuẩn nhưng bước 2 không đổi màu khi xoay đèn, kiểm tra lại Directional Light đang chỉnh có đúng là Main Light của scene không và Pass đã gắn `Tags { "LightMode"="UniversalForward" }` chưa.
- Nếu cả bước 1 và bước 2 đều đúng, lỗi nằm ở phép toán chiếu sáng (thường gặp nhất là đảo dấu hướng đèn thành `dot(normalWS, -mainLight.direction)`).

</details>

Vậy là tụi mình đã đi trọn 15 bài nhập môn HLSL trong Unity 6 URP rồi. Từ bộ khung này, anh em đã nắm đủ nền tảng để bước sang phần ánh sáng và kỹ thuật shader nâng cao hơn. Hẹn gặp lại anh em ngay ở chương kế tiếp về [Fresnel và Rim Light](/docs/hlsl/fresnel-va-rim-light) nhé!
