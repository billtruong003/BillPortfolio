---
title: "GLSL là gì? Tổng quan WebGL, ShaderToy và Three.js"
description: "Nhập môn GLSL cho lập trình viên web và game: hiểu pipeline WebGL/OpenGL, so sánh nhanh GLSL với HLSL trong Unity, và biết khi nào nên luyện trên ShaderToy hay đưa vào Three.js."
section: "Nhập môn"
order: 1
tags: ["glsl", "webgl", "shadertoy", "threejs", "shader"]
---

Hello anh em, lại là Bill đây. Nếu trước giờ anh em mới chỉ nghe tới shader qua Unity hay Unreal, thì hôm nay tụi mình sẽ bước sang một sân chơi cực kỳ thú vị và nhẹ nhàng hơn nhiều: **GLSL** chạy thẳng trên trình duyệt với **WebGL**. Không cần cài engine nặng hàng chục GB, chỉ cần một thẻ `<canvas>` là anh em đã có thể đẩy hàng triệu pixel chạy 60 FPS mượt mà.

Nói ngắn gọn thì **GLSL (OpenGL Shading Language)** là ngôn ngữ lập trình giống C dùng để viết chương trình chạy trực tiếp trên GPU cho hệ sinh thái OpenGL, OpenGL ES và WebGL. Cũng giống như HLSL bên Unity, GLSL không xử lý logic nút bấm hay gọi API mạng mà chỉ làm đúng hai việc chính: tính vị trí đỉnh (Vertex Shader) và tô màu từng điểm ảnh (Fragment Shader).

## Pipeline WebGL chạy từ JavaScript tới màn hình ra sao?

Nhiều anh em làm frontend quen thao tác DOM hay Canvas 2D, khi đụng WebGL thấy phải viết cả JavaScript lẫn GLSL nên hơi rối. Thực ra luồng đi của dữ liệu rất thẳng:

1. **JavaScript trên CPU** chuẩn bị dữ liệu hình học (mảng tọa độ đỉnh, UV, normal), nạp texture, rồi đẩy tham số như thời gian `uTime` hay kích thước màn hình `uResolution` xuống GPU.
2. **Vertex Shader (GLSL)** nhận từng đỉnh của mesh, nhân với ma trận chiếu để đặt đỉnh vào đúng vị trí trong không gian Clip Space (`gl_Position`).
3. **Rasterizer (phần cứng GPU)** tự nối các đỉnh thành tam giác, xác định những pixel nào nằm bên trong, đồng thời nội suy (interpolate) các giá trị như UV hay normal từ đỉnh ra từng pixel.
4. **Fragment Shader (GLSL)** chạy song song cho từng pixel một, tính toán ánh sáng, màu sắc, noise hoặc đọc texture rồi xuất ra màu RGBA cuối cùng.

Điểm ăn tiền nhất của GPU là tính **song song cực đại**. Một khung hình Full HD có hơn 2 triệu pixel, và toàn bộ đám pixel đó được gọi gần như cùng lúc thay vì chạy vòng lặp `for` tuần tự như JavaScript trên CPU.

## GLSL khác HLSL điểm nào?

Nếu anh em đã từng đọc qua bộ tài liệu [HLSL cho Unity 6 URP](/docs/hlsl/shader-la-gi) của mình, sang GLSL sẽ thấy cực kỳ thân quen. Bản chất toán học, tư duy vector, ma trận và chiếu sáng giống nhau tới 90%, chỉ khác nhau ở tên kiểu dữ liệu và vài hàm dựng sẵn:

| Khái niệm | GLSL (WebGL / OpenGL) | HLSL (Unity / DirectX) |
| --- | --- | --- |
| Vector 2, 3, 4 thành phần | `vec2`, `vec3`, `vec4` | `float2`, `float3`, `float4` |
| Ma trận 4x4 | `mat4` | `float4x4` |
| Nội suy tuyến tính | `mix(a, b, t)` | `lerp(a, b, t)` |
| Phần thập phân | `fract(x)` | `frac(x)` |
| Nhân ma trận với vector | `uProj * uView * pos` | `mul(UNITY_MATRIX_VP, pos)` |
| Trả màu pixel (WebGL 1) | `gl_FragColor = col;` | `return col;` với semantic `: SV_Target` |
| Đọc texture (WebGL 1 / 2) | `texture2D` / `texture` | `SAMPLE_TEXTURE2D(...)` |

Một chi tiết nữa khiến nhiều người mới chuyển qua GLSL bị báo lỗi đỏ lòm là GLSL **rất gắt chuyện kiểu số thực**. Trong HLSL viết `float x = 1;` hay `vec + 1` thường vẫn qua, nhưng ở GLSL anh em bắt buộc phải ghi rõ dấu chấm thập phân `1.0`. Mình sẽ đào kỹ luật này ở bài kiểu dữ liệu phía sau.

## Học GLSL ở đâu: ShaderToy, WebGL thuần hay Three.js?

Mỗi môi trường có một cái hay riêng, anh em chọn đúng chỗ ngay từ đầu sẽ đỡ mất thời gian setup:

- **ShaderToy**: thiên đường để luyện Fragment Shader, toán học, SDF và nghệ thuật procedural. Anh em chỉ cần viết đúng hàm `mainImage(out vec4 fragColor, in vec2 fragCoord)`, mọi thứ từ canvas, uniform `iTime`, `iResolution`, `iMouse` đều được dọn sẵn.
- **Three.js `ShaderMaterial`**: lựa chọn thực chiến nhất khi làm website tương tác, portfolio 3D hoặc game web. Three.js lo sẵn camera, OrbitControls, load model `.glb` và tự bơm vào shader các ma trận `projectionMatrix`, `modelViewMatrix` cùng thuộc tính `position`, `uv`, `normal`.
- **WebGL thuần (Raw WebGL API)**: rất đáng viết thử một lần để hiểu rõ cách compile shader, tạo buffer VBO và bind uniform bằng tay, nhưng vào dự án thực tế thì code hơi dài dòng.

Một ví dụ nhỏ để anh em thấy gắn GLSL vào Three.js gọn tới mức nào:

```js
const material = new THREE.ShaderMaterial({
    uniforms: {
        uTime: { value: 0 },
        uColor: { value: new THREE.Color('#ff6b4a') }
    },
    vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
    `,
    fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        varying vec2 vUv;
        void main() {
            gl_FragColor = vec4(uColor * vUv.x, 1.0);
        }
    `
});
```

Trong suốt series 15 bài này, phần code mẫu sẽ dùng cú pháp **WebGL 1 / GLSL ES 1.00** làm nền vì nó chạy thẳng trên hầu hết demo trình duyệt, tương thích mượt với Three.js `ShaderMaterial` mặc định, đồng thời mình luôn ghi chú thêm phiên bản **WebGL 2 / GLSL ES 3.00** ở những chỗ có thay đổi quan trọng để anh em không bị bỡ ngỡ khi nâng cấp.

Xong màn chào sân rồi, anh em bấm sang bài tiếp theo để tự tay viết và vọc live con [Shader GLSL đầu tiên](/docs/glsl/shader-dau-tien) ngay trên trình duyệt nhé!
