---
title: "Uniform, Attribute và Varying: Truyền dữ liệu từ JS xuống GPU"
description: "Phân biệt rõ uniform, attribute và varying trong WebGL 1, cách nâng cấp sang in/out ở WebGL 2, và cách bơm biến uTime, uResolution từ JavaScript hay Three.js vào shader."
section: "Cơ bản"
order: 4
tags: ["glsl", "uniform", "attribute", "varying", "webgl2", "threejs"]
---

Viết được shader tô màu tĩnh rồi, câu hỏi tiếp theo chắc chắn là: làm sao để JavaScript nói chuyện với GLSL? Chẳng hạn mình muốn gửi vị trí chuột, thời gian chạy game, màu người dùng vừa chọn, hay dữ liệu mesh 3D xuống cho GPU vẽ.

Trong GLSL, toàn bộ luồng dữ liệu ra vào shader được chia thành đúng ba nhóm từ khóa: **Attribute**, **Uniform** và **Varying**. Hiểu rạch ròi vai trò của ba ông này thì đọc bất kỳ code WebGL hay Three.js nào anh em cũng nắm luồng chạy trong vài giây.

## Bức tranh tổng thể của 3 loại biến

Cứ tưởng tượng GPU như một dây chuyền nhà máy sản xuất hàng nghìn sản phẩm cùng lúc:

| Từ khóa (WebGL 1) | WebGL 2 (`#version 300 es`) | Ai cung cấp? | Dùng được ở đâu? | Thay đổi theo mức nào? |
| --- | --- | --- | --- | --- |
| `attribute` | `in` (ở Vertex Shader) | Buffer hình học từ CPU | Chỉ trong Vertex Shader | Khác nhau ở **từng đỉnh** (vị trí, UV, normal) |
| `uniform` | `uniform` (giữ nguyên) | JavaScript truyền xuống | Cả Vertex lẫn Fragment | **Giống hệt nhau** cho mọi đỉnh và pixel trong một draw call |
| `varying` | `out` (Vertex) -> `in` (Fragment) | Vertex Shader xuất ra | Truyền từ Vertex sang Fragment | Được Rasterizer **nội suy mượt** cho từng pixel |

Nếu anh em từng làm quen với [Properties và Struct trong HLSL](/docs/hlsl/properties), cách ánh xạ cực kỳ trực quan:
- `attribute` tương đương struct `Attributes` (đầu vào của `vert`).
- `varying` tương đương struct `Varyings` (đầu ra của `vert`, đầu vào của `frag`).
- `uniform` tương đương các biến khai báo trong `Properties` và `CBUFFER_START(UnityPerMaterial)`.

## So sánh cú pháp WebGL 1 và WebGL 2

Trên mạng hiện nay anh em sẽ thấy song song hai kiểu viết, đặc biệt khi xem code của Three.js bản mới hoặc ShaderToy (chạy WebGL 2). Đừng hoảng, tụi nó chỉ đổi tên từ khóa cho rõ hướng dữ liệu thôi:

**Cách viết WebGL 1 (GLSL ES 1.00):**

```glsl
// Vertex Shader
attribute vec3 aPosition;
attribute vec2 aUv;
uniform mat4 uMVP;
varying vec2 vUv;

void main() {
    vUv = aUv;
    gl_Position = uMVP * vec4(aPosition, 1.0);
}

// Fragment Shader
precision mediump float;
uniform float uTime;
uniform vec2 uResolution;
varying vec2 vUv;

void main() {
    float wave = 0.5 + 0.5 * sin(uTime + vUv.x * 6.2831);
    gl_FragColor = vec4(vUv.x, vUv.y, wave, 1.0);
}
```

**Cách viết WebGL 2 (GLSL ES 3.00):**

```glsl
#version 300 es
// Vertex Shader
in vec3 aPosition;
in vec2 aUv;
uniform mat4 uMVP;
out vec2 vUv;

void main() {
    vUv = aUv;
    gl_Position = uMVP * vec4(aPosition, 1.0);
}
```

```glsl
#version 300 es
// Fragment Shader
precision mediump float;
uniform float uTime;
uniform vec2 uResolution;
in vec2 vUv;
out vec4 fragColor;

void main() {
    float wave = 0.5 + 0.5 * sin(uTime + vUv.x * 6.2831);
    fragColor = vec4(vUv.x, vUv.y, wave, 1.0);
}
```

Cú pháp WebGL 2 rõ ràng hơn hẳn: nhìn `in` biết ngay dữ liệu đi vào, nhìn `out` biết ngay dữ liệu đi ra. Nhớ thêm rằng dòng `#version 300 es` bắt buộc phải nằm ở **dòng đầu tiên tuyệt đối** (không được có cả dòng trống hay comment phía trước).

## Bơm `uTime` và `uResolution` từ JavaScript xuống GPU

### 1. Trong WebGL thuần

Ở WebGL thuần, CPU giao tiếp với `uniform` qua địa chỉ location lấy từ `gl.getUniformLocation`, rồi dùng đúng hàm `uniform1f`, `uniform2f`, `uniform3fv` khớp kiểu dữ liệu:

```js
// Lấy location một lần sau khi link program (tránh gọi lại trong vòng lặp render)
const timeLoc = gl.getUniformLocation(program, 'uTime');
const resLoc = gl.getUniformLocation(program, 'uResolution');

function render(nowMs) {
    gl.useProgram(program);

    // Đổi từ millisecond sang giây để dễ viết công thức lượng giác
    gl.uniform1f(timeLoc, nowMs * 0.001);
    gl.uniform2f(resLoc, canvas.width, canvas.height);

    gl.drawArrays(gl.TRIANGLES, 0, 6);
    requestAnimationFrame(render);
}

requestAnimationFrame(render);
```

### 2. Trong Three.js `ShaderMaterial`

Với Three.js, anh em không cần đụng tay vào `getUniformLocation`. Chỉ cần khai báo object `uniforms` lúc tạo material, rồi cập nhật `.value` trong vòng lặp animation:

```js
const uniforms = {
    uTime: { value: 0 },
    uResolution: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) }
};

const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader
});

const clock = new THREE.Clock();

function animate() {
    uniforms.uTime.value = clock.getElapsedTime();
    renderer.render(scene, camera);
    requestAnimationFrame(animate);
}
```

Một chi tiết rất hay bị sót khi làm web trên màn hình Retina / HiDPI: `canvas.width` thật sự trên GPU có thể lớn gấp 2 lần `window.innerWidth` nếu anh em bật `renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))`. Khi truyền `uResolution` để chia cùng `gl_FragCoord.xy`, nhớ nhân thêm `pixelRatio` (hoặc lấy trực tiếp `renderer.domElement.width`, `height`) kẻo hình bị phóng to lệch góc.

## Ba lỗi hay dính với Uniform và Varying

1. **Uniform bị trình biên dịch tối ưu xóa mất**: nếu anh em khai báo `uniform float uSpeed;` trong GLSL nhưng chưa dùng nó để tính màu đầu ra, compiler của GPU sẽ cắt bỏ biến đó đi, khiến `gl.getUniformLocation` trả về `null`. Đừng tưởng mình viết sai tên vội, kiểm tra xem biến đã thực sự tham gia vào biểu thức tính `gl_FragColor` chưa.
2. **Độ chính xác khác nhau cho cùng một `uniform`**: nếu cả Vertex Shader và Fragment Shader cùng đọc `uniform float uTime;`, nhớ bảo đảm cả hai đều khai báo cùng độ chính xác (hoặc dùng `highp float uTime;` ở Fragment) để tránh lỗi link program trên một số GPU mobile.
3. **Cố sửa giá trị `uniform` bên trong shader**: `uniform` và `attribute` là biến chỉ đọc (read-only) ở phía GPU. Nếu cần biến đổi nó, hãy copy ra một biến cục bộ `float t = uTime * 2.0;`.

Đã thông suốt cách đưa dữ liệu từ JS xuống GPU rồi, bài sau tụi mình dùng ngay `uResolution` và `gl_FragCoord` để vẽ hình học sắc nét trong [Tọa độ UV và tọa độ màn hình](/docs/glsl/uv-va-toa-do-man-hinh) nhé!
