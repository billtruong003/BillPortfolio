---
title: "Ánh sáng Lambert và Toon (Cel-Shading) trong GLSL"
description: "Tính ánh sáng khuếch tán Lambert 3D trong WebGL bằng vNormalWS và max(dot(N, L), 0.0), đồng thời chuyển sang phong cách hoạt hình Toon Cel-Shading mượt mà với smoothstep."
section: "3D & Ánh sáng"
order: 10
tags: ["glsl", "lighting", "lambert", "toon", "cel-shading", "normal"]
---

Có mesh 3D rồi, nhưng nếu chỉ tô màu Unlit thì quả cầu cũng trông phẳng lì như miếng dán hình tròn. Thứ giúp mắt người nhận ra ngay độ nổi khối 3D chính là **sự chênh lệch sáng tối dựa theo hướng bề mặt đón ánh sáng**.

Bài này tụi mình tự tay code mô hình chiếu sáng kinh điển nhất lịch sử đồ họa: **Lambert Diffuse**, rồi biến hóa nó trong đúng 3 dòng code thành shader **Toon / Cel-Shading** kiểu anime cực kỳ được ưa chuộng trong game indie và web 3D.

## Đưa vector pháp tuyến Normal sang World Space

Mỗi đỉnh của model 3D đều đi kèm một vector pháp tuyến `aNormal` (độ dài bằng `1.0`) chỉ vuông góc ra khỏi bề mặt. Tương tự vị trí đỉnh, `aNormal` gốc nằm trong Object Space, nên anh em phải chuyển nó sang World Space trong Vertex Shader để so sánh cùng hướng đèn `uLightDir`:

```glsl
// Vertex Shader
attribute vec3 aPosition;
attribute vec3 aNormal;

uniform mat4 uModel;
uniform mat4 uView;
uniform mat4 uProj;
uniform mat3 uNormalMatrix; // thường là transpose(inverse(mat3(uModel)))

varying vec3 vNormalWS;

void main() {
    vNormalWS = normalize(uNormalMatrix * aNormal);
    gl_Position = uProj * uView * uModel * vec4(aPosition, 1.0);
}
```

Tại sao nên nhân với `uNormalMatrix` thay vì `mat3(uModel)`? Nếu model chỉ xoay hoặc phóng to đều cả 3 trục (uniform scale), dùng `mat3(uModel)` vẫn đúng. Nhưng nếu model bị kéo dẹt theo một trục (ví dụ scale `(2.0, 0.5, 1.0)`), nhân trực tiếp với `uModel` sẽ làm vector normal bị nghiêng không còn vuông góc với bề mặt nữa. Dùng ma trận nghịch đảo chuyển vị `transpose(inverse(mat3(uModel)))` tính sẵn một lần trên CPU (Three.js cấp sẵn biến `normalMatrix` cho View Space hoặc anh em tự truyền `uNormalMatrix` cho World Space) sẽ giữ pháp tuyến luôn chuẩn xác.

Và nhớ một chi tiết nhỏ cực quan trọng: **luôn gọi lại `normalize(vNormalWS)` đầu Fragment Shader**, vì quá trình nội suy tuyến tính giữa các đỉnh trên tam giác có thể làm vector hơi ngắn đi một chút.

## Công thức Lambert: `max(dot(N, L), 0.0)`

Định luật Lambert phát biểu rất trực quan: mặt phẳng hướng thẳng về nguồn sáng sẽ nhận ánh sáng mạnh nhất (`1.0`), càng nghiêng đi ánh sáng càng yếu dần, và khi quay lưng lại với đèn thì không nhận ánh sáng trực tiếp (`0.0`).

Tích vô hướng `dot(N, L)` đo chính xác góc đón sáng đó (với `N` là pháp tuyến bề mặt và `L` là vector hướng **từ bề mặt đi tới nguồn sáng**, cả hai đã `normalize`):

```glsl
precision mediump float;

uniform vec3 uLightDir;     // hướng tới nguồn sáng (World Space)
uniform vec3 uBaseColor;
uniform vec3 uAmbientColor;

varying vec3 vNormalWS;

void main() {
    vec3 N = normalize(vNormalWS);
    vec3 L = normalize(uLightDir);

    float ndotl = max(dot(N, L), 0.0);

    vec3 diffuse = uBaseColor * ndotl;
    vec3 ambient = uBaseColor * uAmbientColor;

    gl_FragColor = vec4(diffuse + ambient, 1.0);
}
```

Đừng quên cộng thêm một chút `ambient` (ánh sáng môi trường tầm `0.15 .. 0.25`) để mặt tối của vật thể vẫn giữ được sắc độ thay vì đen kịt hoàn toàn. Nếu anh em muốn so với cách lấy đèn thực tế trong Unity URP qua `GetMainLight()`, xem thêm bài [Ánh sáng Lambert trong HLSL](/docs/hlsl/anh-sang-lambert) nhé.

Kéo chuột xoay thử quả cầu 3D chạy GLSL bên dưới ở Bước 2 để quan sát ánh sáng Lambert chuyển mượt theo hướng nguồn sáng:

<div class="glsl-embed" data-demo="hlsl-13-lambert-toon" data-step="1"></div>

## Biến hình sang Toon / Cel-Shading trong 3 dòng code

Điểm đặc trưng của phong cách hoạt hình (cel-shading) là vùng sáng và vùng tối không chuyển mờ dần, mà phân tách thành từng mảng màu sắc nét.

Thay vì dùng thẳng `ndotl`, anh em chỉ cần đưa nó qua hàm `smoothstep` với một khoảng chuyển rất hẹp quanh ngưỡng cắt (ví dụ quanh `0.35`):

```glsl
float ndotl = dot(N, L); // giữ cả giá trị âm để chỉnh ngưỡng cắt tự do hơn

// Cắt thành 2 bậc sáng - tối có khử răng cưa nhẹ ở ranh giới
float toonBand = smoothstep(0.28, 0.32, ndotl);

vec3 shadowColor = uBaseColor * vec3(0.32, 0.35, 0.52); // bóng đổ hơi ám xanh lạnh sẽ đẹp hơn đen xám
vec3 litColor    = uBaseColor * 1.1;

vec3 col = mix(shadowColor, litColor, toonBand);
gl_FragColor = vec4(col, 1.0);
```

Mẹo nhỏ từ kinh nghiệm làm game stylized của mình: đừng bao giờ nhân `shadowColor` chỉ bằng một số vô hướng như `0.3` (ra bóng màu xám bẩn). Hãy dịch sắc độ vùng bóng hơi ngả sang xanh dương hoặc tím lạnh (`vec3(0.32, 0.35, 0.52)`), nhân vật nhìn sẽ có chất hội họa và tươi mắt hơn rất nhiều.

Còn nếu muốn làm Toon 3 bậc (tối sâu -> trung tính -> sáng gắt), anh em chỉ việc cộng hai lệnh `smoothstep` ở hai ngưỡng khác nhau rồi chia đôi:

```glsl
float band1 = smoothstep(0.05, 0.09, ndotl);
float band2 = smoothstep(0.55, 0.59, ndotl);
float toon3 = (band1 + band2) * 0.5;
```

Xem ngay phiên bản Cel-Shading ở Bước 3 bên dưới và thử kéo thanh trượt để chỉnh vị trí ranh giới bóng đổ:

<div class="glsl-embed" data-demo="hlsl-13-lambert-toon" data-step="2"></div>

Lambert và Toon cho ta phần ánh sáng khuếch tán (diffuse), tức là ánh sáng không phụ thuộc vào góc đứng của người nhìn. Sang bài kế tiếp, tụi mình đưa vị trí Camera vào cuộc để làm hiệu ứng viền sáng và độ bóng kim loại trong [Fresnel Rim Light và Specular Blinn-Phong](/docs/glsl/fresnel-rim-va-blinn-phong)!
