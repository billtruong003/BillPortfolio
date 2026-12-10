---
title: "Fresnel Rim Light và Specular Blinn-Phong trong GLSL"
description: "Tính View Vector từ camera, dựng hiệu ứng viền sáng Fresnel Rim Light cho hologram/nhân vật, và tạo độ bóng kim loại/nhựa bằng Half-Vector Blinn-Phong trên WebGL."
section: "3D & Ánh sáng"
order: 11
tags: ["glsl", "fresnel", "rim-light", "blinn-phong", "specular", "3d"]
---

Ở bài trước, ánh sáng Lambert chỉ cần biết hướng mặt `N` và hướng đèn `L`, nên dù anh em xoay camera đi góc nào thì màu tại một điểm trên vật thể vẫn không đổi. Nhưng ngoài đời thực, vật liệu nhựa bóng, gốm sứ, kim loại hay lớp khiên năng lượng trong game đều thay đổi mạnh theo **góc nhìn của mắt người xem**.

Hôm nay tụi mình mang thêm **View Vector `V`** vào Fragment Shader để mở khóa hai hiệu ứng 3D dùng nhiều nhất trong cả web tương tác lẫn game: **Fresnel Rim Light** và **Specular Blinn-Phong**.

## Tính View Vector `V` trong World Space

Để biết hướng nhìn từ điểm đang vẽ trên bề mặt ngược về phía camera, Vertex Shader cần truyền thêm tọa độ thế giới `vWorldPos`:

```glsl
// Vertex Shader
attribute vec3 aPosition;
attribute vec3 aNormal;

uniform mat4 uModel;
uniform mat4 uView;
uniform mat4 uProj;
uniform mat3 uNormalMatrix;

varying vec3 vWorldPos;
varying vec3 vNormalWS;

void main() {
    vec4 worldPos = uModel * vec4(aPosition, 1.0);
    vWorldPos = worldPos.xyz;
    vNormalWS = normalize(uNormalMatrix * aNormal);
    gl_Position = uProj * uView * worldPos;
}
```

Sang Fragment Shader, hướng từ bề mặt tới camera chính là:

```glsl
vec3 N = normalize(vNormalWS);
vec3 V = normalize(uCameraPos - vWorldPos);
```

> **Ghi chú Three.js:** Trong `THREE.ShaderMaterial`, Three.js tự động cung cấp sẵn `uniform vec3 cameraPosition;` ở World Space. Anh em không cần tự truyền `uCameraPos` từ JavaScript nữa, chỉ cần tính `vWorldPos = (modelMatrix * vec4(position, 1.0)).xyz;` là dùng được ngay!

## Fresnel Rim Light: Tạo viền phát sáng bám sát đường bao

Nguyên lý của Fresnel cực kỳ trực quan:
- Ở phần chính diện bề mặt hướng thẳng vào camera: `N` và `V` gần như trùng hướng -> `dot(N, V)` tiến về `1.0`.
- Ở phần mép rìa (silhouette) nhìn lướt qua bề mặt: `N` gần như vuông góc với `V` -> `dot(N, V)` tiến về `0.0`.

Đảo ngược giá trị đó bằng `1.0 - max(dot(N, V), 0.0)`, rồi nâng lũy thừa `pow(..., uRimPower)` để gom dải sáng sát vào mép rìa, anh em sẽ thu được hiệu ứng viền sáng siêu nổi bật:

```glsl
float ndotv = clamp(dot(N, V), 0.0, 1.0);
float fresnel = pow(1.0 - ndotv, uRimPower); // uRimPower thường từ 2.0 đến 5.0

vec3 rim = uRimColor * fresnel * uRimIntensity;
```

Chỉ với công thức hai dòng này, anh em có thể dùng cho hàng loạt hiệu ứng khác nhau:
- Cộng thêm lên nhân vật Toon để tách nhân vật nổi bật khỏi nền tối.
- Dùng trực tiếp làm alpha cho tấm khiên năng lượng (Energy Shield) hoặc màn hình Hologram.
- Mô phỏng độ phản xạ tăng mạnh ở góc nhìn lướt của mặt nước hay kính thủy tinh.

Anh em thử xoay quả cầu 3D và chỉnh thông số Rim bên dưới (đang bật Bước 3 kết hợp Lambert + Fresnel Rim), và có thể đối chiếu thêm bản Unity ở bài [Fresnel và Rim Light trong HLSL](/docs/hlsl/fresnel-va-rim-light):

<div class="glsl-embed" data-demo="hlsl-16-fresnel-rim" data-step="2"></div>

## Specular Blinn-Phong với Half-Vector `H`

Khi ánh sáng chiếu xuống quả bóng nhựa hay nắp chai kim loại, tại góc phản xạ thẳng vào mắt ta sẽ thấy một đốm sáng loá gọi là **Specular Highlight**.

Thay vì tính vector phản xạ `reflect(-L, N)` theo mô hình Phong cũ, hầu hết shader thời gian thực dùng cải tiến **Blinn-Phong** với **Half-Vector `H`** (vector phân giác nằm chính giữa hướng đèn `L` và hướng nhìn `V`):

```glsl
vec3 N = normalize(vNormalWS);
vec3 L = normalize(uLightDir);
vec3 V = normalize(uCameraPos - vWorldPos);

// Half-vector nằm chính giữa L và V
vec3 H = normalize(L + V);

// Độ bóng (uShininess càng lớn, đốm sáng càng nhỏ và gắt kiểu bề mặt láng mịn)
float ndoth = max(dot(N, H), 0.0);
float spec = pow(ndoth, uShininess);

vec3 diffuse = uBaseColor * max(dot(N, L), 0.0);
vec3 specular = uSpecColor * spec * uSpecStrength;
vec3 ambient = uBaseColor * 0.15;

gl_FragColor = vec4(ambient + diffuse + specular, 1.0);
```

Tại sao Blinn-Phong được ưa chuộng hơn Phong thuần?
1. Nhanh hơn một chút vì `normalize(L + V)` gọn hơn gọi `reflect`.
2. Đốm sáng trải dài tự nhiên hơn ở góc nhìn thấp (grazing angles), không bị cắt gãy đột ngột khi góc giữa `R` và `V` vượt quá 90 độ.
3. Dễ dàng điều chỉnh chất liệu chỉ qua `uShininess`: `16.0` ra bề mặt nhựa mờ, `64.0` ra gốm bóng, `256.0` ra kim loại đánh bóng.

> **Cẩn thận bẫy `pow(0.0, 0.0)`:** Luôn đảm bảo `uShininess` lớn hơn `0.0` (ví dụ `max(uShininess, 1.0)`) và `ndoth` không âm để tránh lỗi `NaN` trên một số GPU mobile.

Kéo chuột xoay thử mô hình Blinn-Phong ngay dưới đây để xem đốm sáng Specular trượt theo góc camera như thế nào (anh em cũng có thể xem bản Unity URP tại [Specular Blinn-Phong trong HLSL](/docs/hlsl/specular-blinn-phong)):

<div class="glsl-embed" data-demo="hlsl-17-blinn-phong" data-step="1"></div>

Khi ghép đủ bộ ba `Ambient + Lambert Diffuse + Blinn-Phong Specular + Fresnel Rim`, anh em đã có một shader 3D nhìn rất có hồn và hoàn toàn tự chủ về mặt nghệ thuật. Từ bài tiếp theo, tụi mình bước sang thế giới **Procedural**: tự tạo mây, lửa, nước, đá và họa tiết vô hạn hoàn toàn bằng toán học mà không cần tới một tấm ảnh texture nào!
