---
title: "Vertex Shader và Ma trận biến đổi 3D trong GLSL"
description: "Hiểu đường đi của đỉnh qua ma trận Model, View, Projection (gl_Position = uProj * uView * uModel * vec4(pos, 1.0)) và kỹ thuật uốn sóng mesh trực tiếp trong Vertex Shader."
section: "3D & Ánh sáng"
order: 9
tags: ["glsl", "vertex-shader", "mvp", "matrix", "displacement", "3d"]
---

Từ đầu series tới giờ tụi mình chủ yếu làm việc trên mặt phẳng 2D trong Fragment Shader. Hôm nay bước sang thế giới 3D thực thụ, nhân vật chính sẽ là **Vertex Shader**: nơi quyết định từng đỉnh của vật thể nằm ở đâu trên màn hình, và cũng là nơi tạo ra sóng biển, lá cờ bay hay cỏ rạp theo gió mà CPU chẳng phải tốn giọt mồ hôi nào.

## Hành trình của một đỉnh 3D qua bộ ba ma trận MVP

Một file model 3D (như `.glb` tải vào Three.js) lưu tọa độ các đỉnh xoay quanh tâm của chính model đó, gọi là **Object Space (Local Space)**. Để biến tọa độ đó thành vị trí đúng trên màn hình phẳng 2D của người xem, Vertex Shader đẩy nó qua 3 phép nhân ma trận liên tiếp:

```glsl
attribute vec3 aPosition;

uniform mat4 uModel;
uniform mat4 uView;
uniform mat4 uProj;

void main() {
    gl_Position = uProj * uView * uModel * vec4(aPosition, 1.0);
}
```

Thứ tự nhân đọc **từ phải sang trái** (từ đỉnh `aPosition` đi dần ra ngoài):

1. **`uModel` (Object Space -> World Space)**: đặt model vào đúng vị trí, góc xoay và tỷ lệ trong thế giới 3D chung.
2. **`uView` (World Space -> View / Camera Space)**: chuyển toàn bộ thế giới về góc nhìn tương đối so với vị trí và hướng nhìn của camera.
3. **`uProj` (View Space -> Clip Space)**: tạo hiệu ứng phối cảnh (xa nhỏ, gần to) hoặc trực giao (orthographic), rồi đưa vào khung hình chuẩn `[-1, 1]` của GPU.

Tại sao lại là `vec4(aPosition, 1.0)` với số `1.0` ở cuối? Vì ma trận 4x4 dùng tọa độ đồng nhất (homogeneous coordinates): thành phần `w = 1.0` cho phép phép nhân ma trận thực hiện **tịnh tiến (translation)** cho điểm vị trí. Ngược lại, khi nhân cho vector hướng (không có vị trí như normal hay vận tốc), `w` phải bằng `0.0` để tránh bị cộng thêm dịch chuyển.

> **Trong Three.js viết gọn hơn nữa:** `ShaderMaterial` tự khai báo và cập nhật sẵn `position`, `modelMatrix`, `modelViewMatrix` (gộp sẵn `viewMatrix * modelMatrix`) và `projectionMatrix`. Nên trong Three.js anh em chỉ cần viết:
> `gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);`

Nếu so với Unity URP ở bài [Vertex Shader trong HLSL](/docs/hlsl/vertex-shader), toàn bộ chuỗi `uProj * uView * uModel * vec4(pos, 1.0)` này tương đương đúng một hàm dựng sẵn `TransformObjectToHClip(input.positionOS.xyz)`.

## Uốn sóng mặt lưới (Vertex Displacement) trực tiếp trên GPU

Vì Vertex Shader chạy cho từng đỉnh một, anh em hoàn toàn có thể chỉnh sửa `aPosition` trước khi nhân với ma trận MVP. Đây là cách tạo mặt nước nhấp nhô cực nhẹ bằng hai đợt sóng `sin` chồng lên nhau theo cả trục X và trục Z:

```glsl
attribute vec3 aPosition;
attribute vec2 aUv;

uniform mat4 uModel;
uniform mat4 uView;
uniform mat4 uProj;
uniform float uTime;
uniform float uAmp;

varying vec2 vUv;
varying float vElevation;

void main() {
    vec3 pos = aPosition;

    // Chồng hai sóng khác tần số và hướng để mặt nước trông tự nhiên
    float wave1 = sin(pos.x * 4.0 + uTime * 2.2);
    float wave2 = cos(pos.z * 3.2 - uTime * 1.6) * 0.6;
    float elevation = (wave1 + wave2) * uAmp;

    pos.y += elevation;

    // Truyền độ cao sang Fragment Shader để tô màu đỉnh sóng sáng hơn đáy sóng
    vUv = aUv;
    vElevation = elevation;

    gl_Position = uProj * uView * uModel * vec4(pos, 1.0);
}
```

Rồi bên Fragment Shader nhận lại `varying float vElevation;` để pha màu nước sâu ở thung lũng sóng và màu bọt sáng ở đỉnh sóng:

```glsl
precision mediump float;
varying float vElevation;

void main() {
    float t = clamp(vElevation * 3.0 + 0.5, 0.0, 1.0);
    vec3 deepWater = vec3(0.04, 0.16, 0.34);
    vec3 crestFoam = vec3(0.28, 0.82, 0.96);
    gl_FragColor = vec4(mix(deepWater, crestFoam, t), 1.0);
}
```

Anh em kéo chuột trực tiếp trên khối lưới 3D bên dưới để xoay góc nhìn và chỉnh thanh `_Amplitude` ở Bước 3 (sóng 2 chiều chồng nhau), hoặc bấm về Bước 1 để so với mặt phẳng gốc:

<div class="glsl-embed" data-demo="hlsl-07-vertex-wave" data-step="2"></div>

## Hai điều phải nhớ khi làm Vertex Displacement

1. **Độ dày lưới (Subdivision) quyết định độ mượt:** Vertex Shader chỉ dịch chuyển được các đỉnh có sẵn trên mesh, không thể tự sinh thêm đỉnh mới. Nếu anh em tạo một tấm `PlaneGeometry(2, 2, 1, 1)` trong Three.js (chỉ có 4 đỉnh ở 4 góc), áp sóng `sin` vào nó sẽ chỉ nghiêng ngả cả tấm phẳng chứ không hề cong! Nhớ tăng số phân đoạn lên, ví dụ `new THREE.PlaneGeometry(2, 2, 64, 64)`.
2. **Đỉnh đổi vị trí thì Normal cũng đổi hướng:** Ở ví dụ màu nước phía trên tụi mình chưa tính ánh sáng đèn nên chưa lộ. Nhưng nếu anh em áp ánh sáng 3D lên mesh đã uốn sóng mà vẫn giữ `normal` phẳng ban đầu của mặt lưới, ánh sáng sẽ đổ bóng sai hoàn toàn. Khi đó cần tính lại normal bằng đạo hàm giải tích của hàm sóng, hoặc lấy mẫu hai điểm lân cận `(pos.x + eps)` và `(pos.z + eps)` rồi lấy tích có hướng `cross()`.

Đã dựng xong nền tảng Vertex 3D và ma trận biến đổi, sang bài tiếp theo tụi mình đưa nguồn sáng thật vào scene với [Ánh sáng Lambert và Cel-Shading (Toon) trong GLSL](/docs/glsl/anh-sang-lambert-va-toon)!
