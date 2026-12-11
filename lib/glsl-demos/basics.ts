import type { GlslDemoDef } from './types';

export const BASICS_DEMOS: Record<string, GlslDemoDef> = {
    'hlsl-02-first-shader': {
        title: 'Live GLSL: Shader màu đầu tiên (tương đương Unlit URP)',
        mode: 'quad',
        steps: [
            {
                label: 'Bước 1: Tô màu đặc',
                caption: 'Trả thẳng một vec4 màu cam hổ phách — giống return half4(1, 0.72, 0.3, 1) trong HLSL.',
                fragment: `void main() {
    gl_FragColor = vec4(1.0, 0.72, 0.30, 1.0);
}`,
            },
            {
                label: 'Bước 2: Đổi màu bằng uniform',
                caption: 'Kéo thanh trượt để đổi độ ấm của màu ngay thời gian thực (giống _BaseColor trong Properties).',
                uniforms: [{ name: 'uWarmth', label: '_Warmth', min: 0, max: 1, step: 0.02, value: 0.75 }],
                fragment: `void main() {
    vec3 cool = vec3(0.18, 0.65, 0.85);
    vec3 warm = vec3(1.0, 0.72, 0.30);
    vec3 col = mix(cool, warm, uWarmth);
    gl_FragColor = vec4(col, 1.0);
}`,
            },
            {
                label: 'Bước 3: Tô theo trục UV.x',
                caption: 'Mỗi pixel tự biết vị trí ngang vUv.x của nó (0 bên trái → 1 bên phải).',
                fragment: `void main() {
    vec3 leftCol = vec3(0.10, 0.12, 0.18);
    vec3 rightCol = vec3(1.0, 0.72, 0.30);
    gl_FragColor = vec4(mix(leftCol, rightCol, vUv.x), 1.0);
}`,
            },
        ],
    },
    'hlsl-05-swizzle': {
        title: 'Live GLSL: Swizzle đảo kênh màu (.rgb, .bgr, .xxx)',
        mode: 'quad',
        steps: [
            {
                label: 'Bước 1: Màu gốc .rgb',
                caption: 'R tăng theo trục ngang, G tăng theo trục dọc, B cố định 0.25.',
                fragment: `void main() {
    vec3 col = vec3(vUv.x, vUv.y, 0.25);
    gl_FragColor = vec4(col.rgb, 1.0);
}`,
            },
            {
                label: 'Bước 2: Đảo kênh .bgr',
                caption: 'Chỉ đổi hậu tố .rgb thành .bgr là hoán đổi hoàn toàn kênh đỏ và xanh dương, 0 lệnh thêm.',
                fragment: `void main() {
    vec3 col = vec3(vUv.x, vUv.y, 0.25);
    gl_FragColor = vec4(col.bgr, 1.0);
}`,
            },
            {
                label: 'Bước 3: Grayscale .xxx',
                caption: 'Lấy một kênh duy nhất lặp 3 lần (.xxx) để kiểm tra độ sáng trắng đen.',
                fragment: `void main() {
    vec3 col = vec3(vUv.x, vUv.y, 0.25);
    float luma = dot(col, vec3(0.299, 0.587, 0.114));
    gl_FragColor = vec4(vec3(luma).xxx, 1.0);
}`,
            },
        ],
    },
    'hlsl-06-builtins': {
        title: 'Live GLSL: step, smoothstep, fract & mix',
        mode: 'quad',
        steps: [
            {
                label: 'step (cắt cứng)',
                caption: 'step(edge, x) trả về 0 hoặc 1 ngay lập tức — đường cắt sắc như dao.',
                uniforms: [{ name: 'uEdge', label: '_Edge', min: 0.1, max: 0.9, step: 0.02, value: 0.5 }],
                fragment: `void main() {
    float mask = step(uEdge, vUv.x);
    vec3 col = mix(vec3(0.08, 0.09, 0.12), vec3(1.0, 0.72, 0.30), mask);
    gl_FragColor = vec4(col, 1.0);
}`,
            },
            {
                label: 'smoothstep (mép mềm)',
                caption: 'smoothstep(edge - w, edge + w, x) chuyển mượt theo đường cong Hermite.',
                uniforms: [
                    { name: 'uEdge', label: '_Edge', min: 0.15, max: 0.85, step: 0.02, value: 0.5 },
                    { name: 'uFeather', label: '_Feather', min: 0.01, max: 0.3, step: 0.01, value: 0.12 },
                ],
                fragment: `void main() {
    float mask = smoothstep(uEdge - uFeather, uEdge + uFeather, vUv.x);
    vec3 col = mix(vec3(0.08, 0.09, 0.12), vec3(1.0, 0.72, 0.30), mask);
    gl_FragColor = vec4(col, 1.0);
}`,
            },
            {
                label: 'fract (lặp hoa văn)',
                caption: 'fract(uv.x * N) lấy phần thập phân (tương đương frac trong HLSL) để nhân bản sọc.',
                uniforms: [{ name: 'uRepeat', label: '_Repeat', min: 2, max: 16, step: 1, value: 8 }],
                fragment: `void main() {
    float stripe = step(0.5, fract(vUv.x * uRepeat + uTime * 0.25));
    vec3 col = mix(vec3(0.07, 0.08, 0.10), vec3(1.0, 0.72, 0.30), stripe);
    gl_FragColor = vec4(col, 1.0);
}`,
            },
        ],
    },
    'hlsl-07-vertex-wave': {
        title: 'Live GLSL: Đẩy đỉnh trong Vertex Shader (kéo chuột để xoay)',
        mode: 'plane',
        steps: [
            {
                label: 'Bước 1: Lưới phẳng gốc',
                caption: 'Trước khi cộng độ cao, mọi đỉnh đều có pos.y = 0.',
                fragment: `void main() {
    vec2 g = abs(fract(vUv * 12.0 - 0.5) - 0.5);
    float line = 1.0 - smoothstep(0.0, 0.06, min(g.x, g.y));
    vec3 col = mix(vec3(0.08, 0.10, 0.14), vec3(1.0, 0.72, 0.30), line * 0.85);
    gl_FragColor = vec4(col, 1.0);
}`,
            },
            {
                label: 'Bước 2: Sóng 1 chiều sin(x + t)',
                caption: 'Đẩy pos.y ngay trong vertex shader trước khi nhân ma trận MVP.',
                uniforms: [{ name: 'uAmp', label: '_Amplitude', min: 0.02, max: 0.35, step: 0.01, value: 0.16 }],
                vertexDisplace: `pos.y += sin(pos.x * 3.5 + uTime * 2.4) * uAmp;`,
                fragment: `void main() {
    float h = clamp(vLocalPos.y * 2.5 + 0.5, 0.0, 1.0);
    vec2 g = abs(fract(vUv * 12.0 - 0.5) - 0.5);
    float line = 1.0 - smoothstep(0.0, 0.07, min(g.x, g.y));
    vec3 base = mix(vec3(0.06, 0.14, 0.24), vec3(1.0, 0.72, 0.30), h);
    gl_FragColor = vec4(mix(base, vec3(1.0), line * 0.25), 1.0);
}`,
            },
            {
                label: 'Bước 3: Sóng 2 chiều chồng nhau',
                caption: 'Cộng thêm sóng dọc theo trục Z tạo mặt nước nhấp nhô tự nhiên.',
                uniforms: [{ name: 'uAmp', label: '_Amplitude', min: 0.02, max: 0.3, step: 0.01, value: 0.14 }],
                vertexDisplace: `pos.y += sin(pos.x * 3.2 + uTime * 2.2) * uAmp + cos(pos.z * 2.7 - uTime * 1.8) * uAmp * 0.7;`,
                fragment: `void main() {
    float h = clamp(vLocalPos.y * 2.4 + 0.5, 0.0, 1.0);
    vec3 deep = vec3(0.05, 0.16, 0.28);
    vec3 crest = vec3(0.98, 0.76, 0.36);
    gl_FragColor = vec4(mix(deep, crest, h), 1.0);
}`,
            },
        ],
    },
    'hlsl-08-fragment-uv': {
        title: 'Live GLSL: Tọa độ UV & Vẽ hình bằng toán trong Fragment Shader',
        mode: 'quad',
        steps: [
            {
                label: 'Bước 1: In thẳng UV ra màu',
                caption: 'R = u (trái → phải), G = v (dưới → trên). Đây là cách debug UV nhanh nhất.',
                fragment: `void main() {
    gl_FragColor = vec4(vUv.x, vUv.y, 0.15, 1.0);
}`,
            },
            {
                label: 'Bước 2: Khoảng cách từ tâm',
                caption: 'length(vUv - 0.5) đo khoảng cách mỗi pixel tới điểm giữa khung hình.',
                fragment: `void main() {
    vec2 p = vUv - 0.5;
    p.x *= uResolution.x / uResolution.y;
    float d = length(p);
    gl_FragColor = vec4(vec3(d * 1.4), 1.0);
}`,
            },
            {
                label: 'Bước 3: Hình tròn mượt',
                caption: 'Dùng smoothstep kẹp d quanh bán kính _Radius để mép tròn mịn không răng cưa.',
                uniforms: [{ name: 'uRadius', label: '_Radius', min: 0.1, max: 0.45, step: 0.01, value: 0.3 }],
                fragment: `void main() {
    vec2 p = vUv - 0.5;
    p.x *= uResolution.x / uResolution.y;
    float d = length(p);
    float circle = 1.0 - smoothstep(uRadius - 0.012, uRadius + 0.012, d);
    vec3 col = mix(vec3(0.06, 0.06, 0.08), vec3(1.0, 0.72, 0.30), circle);
    gl_FragColor = vec4(col, 1.0);
}`,
            },
        ],
    },
    'hlsl-10-uv-tiling': {
        title: 'Live GLSL: UV Tiling, Panning & Polar UV',
        mode: 'quad',
        steps: [
            {
                label: 'Bước 1: Tiling nhân UV',
                caption: 'Nhân vUv với _Tiling rồi lấy fract() để lặp lại ô bàn cờ.',
                uniforms: [{ name: 'uTiling', label: '_Tiling', min: 2, max: 14, step: 1, value: 6 }],
                fragment: `void main() {
    vec2 uv = vUv * vec2(uResolution.x / uResolution.y, 1.0) * uTiling;
    vec2 cell = floor(uv);
    float chk = mod(cell.x + cell.y, 2.0);
    vec3 col = mix(vec3(0.09, 0.10, 0.12), vec3(0.95, 0.70, 0.30), chk);
    gl_FragColor = vec4(col, 1.0);
}`,
            },
            {
                label: 'Bước 2: Panning cuộn theo uTime',
                caption: 'Cộng vec2(uTime * speed, 0) vào UV giúp texture chạy băng chuyền liên tục.',
                uniforms: [{ name: 'uSpeed', label: '_ScrollSpeed', min: 0.1, max: 2.0, step: 0.1, value: 0.6 }],
                fragment: `void main() {
    vec2 uv = vUv * vec2(uResolution.x / uResolution.y, 1.0) * 6.0;
    uv += vec2(uTime * uSpeed, uTime * uSpeed * 0.4);
    vec2 f = fract(uv);
    float dotMask = 1.0 - smoothstep(0.18, 0.24, length(f - 0.5));
    vec3 col = mix(vec3(0.07, 0.08, 0.10), vec3(1.0, 0.72, 0.30), dotMask);
    gl_FragColor = vec4(col, 1.0);
}`,
            },
            {
                label: 'Bước 3: Polar UV (xoáy tâm)',
                caption: 'Chuyển (x, y) sang (bán kính, góc atan) để làm cổng portal hoặc tia sáng xoay.',
                fragment: `void main() {
    vec2 p = vUv - 0.5;
    p.x *= uResolution.x / uResolution.y;
    float r = length(p);
    float a = atan(p.y, p.x);
    float rays = 0.5 + 0.5 * sin(a * 10.0 - r * 14.0 + uTime * 3.0);
    vec3 col = mix(vec3(0.05, 0.06, 0.09), vec3(1.0, 0.72, 0.30), rays * smoothstep(0.65, 0.05, r));
    gl_FragColor = vec4(col, 1.0);
}`,
            },
        ],
    },
    'hlsl-11-color-gradient': {
        title: 'Live GLSL: Pha màu Gradient 2 điểm, 3 điểm & Cosine Palette',
        mode: 'quad',
        steps: [
            {
                label: 'Gradient 2 màu',
                caption: 'mix(colorA, colorB, vUv.x) tương đương lerp(colorA, colorB, uv.x).',
                fragment: `void main() {
    vec3 a = vec3(0.10, 0.16, 0.32);
    vec3 b = vec3(1.0, 0.72, 0.30);
    gl_FragColor = vec4(mix(a, b, vUv.x), 1.0);
}`,
            },
            {
                label: 'Gradient 3 điểm (Sunset)',
                caption: 'Tách làm hai đoạn: dưới → giữa rồi giữa → đỉnh.',
                fragment: `void main() {
    vec3 low = vec3(0.08, 0.07, 0.16);
    vec3 mid = vec3(0.82, 0.32, 0.24);
    vec3 top = vec3(1.0, 0.80, 0.42);
    vec3 col = vUv.y < 0.5
        ? mix(low, mid, vUv.y * 2.0)
        : mix(mid, top, (vUv.y - 0.5) * 2.0);
    gl_FragColor = vec4(col, 1.0);
}`,
            },
            {
                label: 'Cosine Palette (Inigo Quilez)',
                caption: 'Công thức a + b * cos(6.28318 * (c * t + d)) tạo dải màu mượt vô tận bằng 1 dòng toán.',
                fragment: `void main() {
    float t = vUv.x + uTime * 0.12;
    vec3 a = vec3(0.55, 0.48, 0.44);
    vec3 b = vec3(0.45, 0.38, 0.35);
    vec3 c = vec3(1.0, 1.0, 0.85);
    vec3 d = vec3(0.00, 0.15, 0.30);
    vec3 col = a + b * cos(6.28318 * (c * t + d));
    gl_FragColor = vec4(col, 1.0);
}`,
            },
        ],
    },
    'hlsl-12-time-motion': {
        title: 'Live GLSL: Chuyển động theo thời gian uTime',
        mode: 'quad',
        steps: [
            {
                label: 'Bước 1: Nhịp thở sin(uTime)',
                caption: 'Map sin(uTime) từ [-1, 1] về [0, 1] bằng * 0.5 + 0.5 cho hiệu ứng phát sáng nhịp nhàng.',
                uniforms: [{ name: 'uSpeed', label: '_Speed', min: 0.5, max: 6.0, step: 0.25, value: 2.5 }],
                fragment: `void main() {
    vec2 p = vUv - 0.5;
    p.x *= uResolution.x / uResolution.y;
    float pulse = sin(uTime * uSpeed) * 0.5 + 0.5;
    float r = 0.18 + pulse * 0.14;
    float glow = smoothstep(r + 0.18, r - 0.02, length(p));
    vec3 col = mix(vec3(0.05, 0.05, 0.07), vec3(1.0, 0.72, 0.30), glow);
    gl_FragColor = vec4(col, 1.0);
}`,
            },
            {
                label: 'Bước 2: Sóng đồng tâm lan tỏa',
                caption: 'Trừ uTime khỏi bán kính length(p) * freq để vòng sóng chạy từ tâm ra ngoài.',
                uniforms: [{ name: 'uSpeed', label: '_Speed', min: 1.0, max: 8.0, step: 0.5, value: 3.5 }],
                fragment: `void main() {
    vec2 p = vUv - 0.5;
    p.x *= uResolution.x / uResolution.y;
    float d = length(p);
    float ring = sin(d * 32.0 - uTime * uSpeed) * 0.5 + 0.5;
    ring = smoothstep(0.65, 0.95, ring) * smoothstep(0.6, 0.05, d);
    vec3 col = mix(vec3(0.05, 0.06, 0.09), vec3(1.0, 0.72, 0.30), ring);
    gl_FragColor = vec4(col, 1.0);
}`,
            },
        ],
    },
};
