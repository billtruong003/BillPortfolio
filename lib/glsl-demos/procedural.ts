import type { GlslDemoDef } from './types';

const NOISE_HELPERS = `float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
}
float valueNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}
float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
        v += a * valueNoise(p);
        p *= 2.03;
        a *= 0.5;
    }
    return v;
}`;

export const PROCEDURAL_DEMOS: Record<string, GlslDemoDef> = {
    'hlsl-21-noise-voronoi': {
        title: 'Live GLSL: Hash -> Value Noise -> FBM -> Voronoi (0 texture)',
        mode: 'quad',
        steps: [
            {
                label: 'Bước 1: Hash 2D',
                caption: 'Hàm băm giả ngẫu nhiên theo ô lưới floor(uv * scale) — nền móng của mọi loại noise.',
                uniforms: [{ name: 'uScale', label: '_Scale', min: 4, max: 32, step: 2, value: 14 }],
                fragment: `${NOISE_HELPERS}
void main() {
    vec2 uv = vUv * vec2(uResolution.x / uResolution.y, 1.0) * uScale;
    float h = hash21(floor(uv));
    gl_FragColor = vec4(vec3(h), 1.0);
}`,
            },
            {
                label: 'Bước 2: Value Noise',
                caption: 'Nội suy song tuyến 4 góc ô lưới bằng đường cong Hermite f*f*(3 - 2*f) cho bề mặt mịn.',
                uniforms: [{ name: 'uScale', label: '_Scale', min: 3, max: 20, step: 1, value: 8 }],
                fragment: `${NOISE_HELPERS}
void main() {
    vec2 uv = vUv * vec2(uResolution.x / uResolution.y, 1.0) * uScale + vec2(uTime * 0.35, 0.0);
    float n = valueNoise(uv);
    gl_FragColor = vec4(mix(vec3(0.06, 0.07, 0.11), vec3(1.0, 0.72, 0.30), n), 1.0);
}`,
            },
            {
                label: 'Bước 3: FBM (4 Octave)',
                caption: 'Chồng 4 tầng Value Noise tăng tần số gấp đôi, giảm biên độ một nửa tạo mây/khói/địa hình.',
                uniforms: [{ name: 'uScale', label: '_Scale', min: 2, max: 14, step: 1, value: 5 }],
                fragment: `${NOISE_HELPERS}
void main() {
    vec2 uv = vUv * vec2(uResolution.x / uResolution.y, 1.0) * uScale + vec2(uTime * 0.25, uTime * 0.1);
    float n = fbm(uv);
    vec3 col = mix(vec3(0.05, 0.06, 0.10), vec3(1.0, 0.74, 0.32), smoothstep(0.2, 0.85, n));
    gl_FragColor = vec4(col, 1.0);
}`,
            },
            {
                label: 'Bước 4: Voronoi Cellular',
                caption: 'Đo khoảng cách tới điểm hạt gần nhất trong 9 ô lân cận — cực chuẩn cho caustics nước và vết nứt.',
                uniforms: [{ name: 'uScale', label: '_Scale', min: 3, max: 12, step: 1, value: 6 }],
                fragment: `vec2 hash22(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.xx + p3.yz) * p3.zy);
}
void main() {
    vec2 uv = vUv * vec2(uResolution.x / uResolution.y, 1.0) * uScale;
    vec2 i = floor(uv);
    vec2 f = fract(uv);
    float md = 8.0;
    for (int y = -1; y <= 1; y++) {
        for (int x = -1; x <= 1; x++) {
            vec2 g = vec2(float(x), float(y));
            vec2 o = hash22(i + g);
            o = 0.5 + 0.45 * sin(uTime * 1.4 + 6.2831 * o);
            float d = length(g + o - f);
            md = min(md, d);
        }
    }
    vec3 col = mix(vec3(0.06, 0.20, 0.34), vec3(0.70, 0.94, 1.0), pow(md, 1.6));
    gl_FragColor = vec4(col, 1.0);
}`,
            },
        ],
    },
    'hlsl-22-dissolve': {
        title: 'Live GLSL: Dissolve Noise -> Alpha Clip -> Viền cháy HDR',
        mode: 'quad',
        steps: [
            {
                label: 'Bước 1: Bản đồ FBM Noise',
                caption: 'Vùng tối sẽ tan biến trước, vùng sáng giữ lại sau cùng.',
                fragment: `${NOISE_HELPERS}
void main() {
    vec2 uv = vUv * vec2(uResolution.x / uResolution.y, 1.0) * 5.0;
    gl_FragColor = vec4(vec3(fbm(uv)), 1.0);
}`,
            },
            {
                label: 'Bước 2: Alpha Clip theo ngưỡng',
                caption: 'Kéo _Dissolve từ 0 tới 1 để xem từng mảng pixel bị cắt đi theo giá trị noise.',
                uniforms: [{ name: 'uDissolve', label: '_Dissolve', min: 0.05, max: 0.95, step: 0.02, value: 0.45 }],
                fragment: `${NOISE_HELPERS}
void main() {
    vec2 uv = vUv * vec2(uResolution.x / uResolution.y, 1.0) * 5.0;
    float n = fbm(uv);
    vec3 bg = vec3(0.05, 0.05, 0.07);
    vec3 surf = vec3(0.24, 0.26, 0.32);
    gl_FragColor = vec4(n < uDissolve ? bg : surf, 1.0);
}`,
            },
            {
                label: 'Bước 3: + Viền cháy HDR',
                caption: 'Lấy dải mỏng nằm giữa _Dissolve và _Dissolve + _EdgeWidth rồi nhân màu cam nóng.',
                uniforms: [
                    { name: 'uDissolve', label: '_Dissolve', min: 0.05, max: 0.92, step: 0.02, value: 0.48 },
                    { name: 'uEdge', label: '_EdgeWidth', min: 0.02, max: 0.16, step: 0.01, value: 0.07 },
                ],
                fragment: `${NOISE_HELPERS}
void main() {
    vec2 uv = vUv * vec2(uResolution.x / uResolution.y, 1.0) * 5.0;
    float n = fbm(uv);
    if (n < uDissolve) {
        gl_FragColor = vec4(0.04, 0.04, 0.06, 1.0);
        return;
    }
    float edge = 1.0 - smoothstep(uDissolve, uDissolve + uEdge, n);
    vec3 surf = vec3(0.18, 0.20, 0.26);
    vec3 fire = mix(vec3(1.0, 0.28, 0.04), vec3(1.0, 0.92, 0.50), edge);
    gl_FragColor = vec4(mix(surf, fire * 1.4, edge), 1.0);
}`,
            },
        ],
    },
    'hlsl-23-sdf-2d': {
        title: 'Live GLSL: Signed Distance Field (Circle -> Box -> Smooth Union -> Glow)',
        mode: 'quad',
        steps: [
            {
                label: 'Bước 1: SDF Hình tròn',
                caption: 'd < 0 bên trong, d = 0 đúng đường viền, d > 0 bên ngoài — kèm đường đồng mức khoảng cách.',
                fragment: `void main() {
    vec2 p = (vUv - 0.5) * vec2(uResolution.x / uResolution.y, 1.0);
    float d = length(p) - 0.28;
    vec3 col = d < 0.0 ? vec3(1.0, 0.72, 0.30) : vec3(0.08, 0.12, 0.18);
    col *= 0.85 + 0.15 * cos(d * 90.0);
    col = mix(col, vec3(1.0), 1.0 - smoothstep(0.0, 0.008, abs(d)));
    gl_FragColor = vec4(col, 1.0);
}`,
            },
            {
                label: 'Bước 2: SDF Rounded Box',
                caption: 'Trừ bán kính bo góc _Radius trực tiếp khỏi khoảng cách hộp để bo tròn mượt không cần texture.',
                uniforms: [{ name: 'uRound', label: '_Roundness', min: 0.0, max: 0.15, step: 0.01, value: 0.07 }],
                fragment: `float sdRoundedBox(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
void main() {
    vec2 p = (vUv - 0.5) * vec2(uResolution.x / uResolution.y, 1.0);
    float d = sdRoundedBox(p, vec2(0.32, 0.22), uRound);
    float fill = 1.0 - smoothstep(-0.006, 0.006, d);
    float ring = 1.0 - smoothstep(0.0, 0.012, abs(d));
    vec3 col = mix(vec3(0.05, 0.06, 0.09), vec3(0.24, 0.18, 0.10), fill);
    col = mix(col, vec3(1.0, 0.76, 0.34), ring);
    gl_FragColor = vec4(col, 1.0);
}`,
            },
            {
                label: 'Bước 3: Smooth Union smin (Metaball)',
                caption: 'Gộp hai hình SDF bằng polynomial smooth-min để chúng tan chảy hòa vào nhau như giọt thủy ngân.',
                uniforms: [{ name: 'uK', label: '_SmoothK', min: 0.01, max: 0.25, step: 0.01, value: 0.12 }],
                fragment: `float smin(float a, float b, float k) {
    float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
    return mix(b, a, h) - k * h * (1.0 - h);
}
void main() {
    vec2 p = (vUv - 0.5) * vec2(uResolution.x / uResolution.y, 1.0);
    float d1 = length(p - vec2(sin(uTime * 1.4) * 0.24, 0.0)) - 0.18;
    float d2 = length(p + vec2(sin(uTime * 1.4) * 0.24, 0.0)) - 0.18;
    float d = smin(d1, d2, uK);
    float fill = 1.0 - smoothstep(-0.006, 0.006, d);
    float glow = exp(-max(d, 0.0) * 14.0) * 0.6;
    vec3 col = vec3(0.05, 0.05, 0.08) + vec3(1.0, 0.65, 0.22) * glow;
    col = mix(col, vec3(1.0, 0.78, 0.36), fill);
    gl_FragColor = vec4(col, 1.0);
}`,
            },
        ],
    },
    'hlsl-24-depth-soft-edge': {
        title: 'Live GLSL: So sánh Giao cắt cứng vs Depth-Fade Shoreline Foam',
        mode: 'quad',
        steps: [
            {
                label: 'Bước 1: Giao cắt cứng (chưa có Depth)',
                caption: 'Mặt nước cắt ngang tảng đá bằng một đường thẳng sắc lạnh trông rất giả.',
                fragment: `void main() {
    vec2 p = (vUv - 0.5) * vec2(uResolution.x / uResolution.y, 1.0);
    float rock = length(p - vec2(0.0, 0.02)) - 0.22;
    vec3 water = vec3(0.06, 0.34, 0.48);
    vec3 rockCol = vec3(0.28, 0.25, 0.24);
    gl_FragColor = vec4(rock < 0.0 ? rockCol : water, 1.0);
}`,
            },
            {
                label: 'Bước 2: Hiệu độ sâu Depth Delta',
                caption: 'Tính depthDiff = sceneDepth - surfaceDepth: sát bờ bằng 0 (đen), càng xa bờ càng tiến tới 1 (trắng).',
                uniforms: [{ name: 'uDepth', label: '_FoamDepth', min: 0.05, max: 0.35, step: 0.01, value: 0.16 }],
                fragment: `void main() {
    vec2 p = (vUv - 0.5) * vec2(uResolution.x / uResolution.y, 1.0);
    float rock = length(p - vec2(0.0, 0.02)) - 0.22;
    float delta = clamp(rock / uDepth, 0.0, 1.0);
    gl_FragColor = vec4(vec3(rock < 0.0 ? 0.0 : delta), 1.0);
}`,
            },
            {
                label: 'Bước 3: Soft Edge + Bọt sóng chạm bờ',
                caption: 'Dùng depthDiff pha màu nông/sâu và đẩy vòng bọt trắng dao động theo sin(uTime).',
                uniforms: [{ name: 'uDepth', label: '_FoamDepth', min: 0.06, max: 0.32, step: 0.01, value: 0.16 }],
                fragment: `void main() {
    vec2 p = (vUv - 0.5) * vec2(uResolution.x / uResolution.y, 1.0);
    float rock = length(p - vec2(0.0, 0.02)) - 0.20;
    float delta = clamp(rock / uDepth, 0.0, 1.0);
    float wave = sin(delta * 18.0 - uTime * 3.2) * 0.5 + 0.5;
    float foam = smoothstep(0.62, 0.78, wave * (1.0 - delta)) + (1.0 - smoothstep(0.0, 0.18, delta));
    vec3 shallow = vec3(0.14, 0.62, 0.68);
    vec3 deep = vec3(0.04, 0.18, 0.32);
    vec3 water = mix(shallow, deep, delta);
    water = mix(water, vec3(0.92, 0.98, 1.0), clamp(foam, 0.0, 1.0));
    vec3 rockCol = vec3(0.28, 0.24, 0.22) * (0.7 + 0.3 * smoothstep(0.0, -0.15, rock));
    gl_FragColor = vec4(rock < 0.0 ? rockCol : water, 1.0);
}`,
            },
        ],
    },
    'hlsl-25-stencil-outline': {
        title: 'Live GLSL 3D: Inverted Hull Outline (Pass Cull Front thật) & X-Ray',
        mode: 'torus',
        steps: [
            {
                label: 'Bước 1: Mesh Toon chưa viền',
                caption: 'Chưa có pass thứ hai, hình khối hòa vào nền tối.',
                fragment: `void main() {
    vec3 n = normalize(vNormalWS);
    float lit = smoothstep(0.28, 0.33, clamp(dot(n, normalize(uLightDir)), 0.0, 1.0));
    vec3 col = mix(vec3(0.26, 0.20, 0.32), vec3(0.96, 0.68, 0.30), lit);
    gl_FragColor = vec4(col, 1.0);
}`,
            },
            {
                label: 'Bước 2: + Inverted Hull Outline (Cull Front)',
                caption: 'Pass 1 bật Cull Front + đẩy pos += normal * _OutlineWidth; Pass 2 vẽ đè mặt trước lên trên.',
                uniforms: [{ name: 'uOutline', label: '_OutlineWidth', min: 0.01, max: 0.12, step: 0.005, value: 0.055 }],
                outlinePass: { width: 0.055, color: [1.0, 0.82, 0.42], widthUniform: 'uOutline' },
                fragment: `void main() {
    vec3 n = normalize(vNormalWS);
    float lit = smoothstep(0.28, 0.33, clamp(dot(n, normalize(uLightDir)), 0.0, 1.0));
    vec3 col = mix(vec3(0.18, 0.16, 0.24), vec3(0.88, 0.56, 0.24), lit);
    gl_FragColor = vec4(col, 1.0);
}`,
            },
            {
                label: 'Bước 3: X-Ray Silhouette (Stencil pass)',
                caption: 'Hiệu ứng nhìn xuyên tường bằng Fresnel xanh ngọc + đường scanline khi Stencil Ref khớp.',
                fragment: `void main() {
    vec3 n = normalize(vNormalWS);
    vec3 v = normalize(uCameraPos - vWorldPos);
    float fresnel = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 2.4);
    float scan = 0.65 + 0.35 * sin(vWorldPos.y * 45.0 - uTime * 6.0);
    vec3 col = vec3(0.06, 0.24, 0.30) + vec3(0.20, 0.92, 0.85) * fresnel * scan;
    gl_FragColor = vec4(col, 1.0);
}`,
            },
        ],
    },
    'hlsl-26-instancing-overdraw': {
        title: 'Live GLSL: Minh họa Instanced Color & Mobile Overdraw Heatmap',
        mode: 'quad',
        steps: [
            {
                label: 'Instanced Per-Object Color',
                caption: 'Mỗi ô tượng trưng một instance cùng chung 1 Material + 1 Draw Call, chỉ đổi biến màu riêng.',
                fragment: `void main() {
    vec2 grid = vUv * vec2(8.0, 4.0);
    vec2 id = floor(grid);
    vec2 f = fract(grid);
    float box = step(0.1, f.x) * step(f.x, 0.9) * step(0.14, f.y) * step(f.y, 0.86);
    float h = fract(sin(dot(id, vec2(12.9898, 78.233))) * 43758.5453);
    vec3 instCol = mix(vec3(0.22, 0.52, 0.78), vec3(1.0, 0.72, 0.30), fract(h + sin(uTime + h * 6.28) * 0.15));
    gl_FragColor = vec4(mix(vec3(0.05, 0.05, 0.07), instCol, box), 1.0);
}`,
            },
            {
                label: 'Overdraw Heatmap (Mobile TBDR)',
                caption: 'Chồng nhiều lớp transparent lên nhau làm chi phí fragment tăng đỏ rực (vùng trắng/đỏ = tụt FPS).',
                uniforms: [{ name: 'uLayers', label: '_OverlapLayers', min: 1, max: 6, step: 1, value: 4 }],
                fragment: `void main() {
    vec2 p = (vUv - 0.5) * vec2(uResolution.x / uResolution.y, 1.0);
    float heat = 0.0;
    for (int i = 0; i < 6; i++) {
        if (float(i) >= uLayers) break;
        float a = float(i) * 1.047 + uTime * 0.4;
        vec2 c = vec2(cos(a), sin(a)) * 0.16;
        heat += (1.0 - smoothstep(0.22, 0.24, length(p - c))) * 0.24;
    }
    vec3 col = mix(vec3(0.05, 0.06, 0.09), vec3(0.95, 0.24, 0.08), clamp(heat, 0.0, 1.0));
    col = mix(col, vec3(1.0, 0.94, 0.60), smoothstep(0.75, 1.15, heat));
    gl_FragColor = vec4(col, 1.0);
}`,
            },
        ],
    },
    'hlsl-27-fullscreen-post': {
        title: 'Live GLSL: URP Fullscreen Post-Process (Vignette -> Chromatic -> Pixelate)',
        mode: 'quad',
        steps: [
            {
                label: 'Bước 1: Cảnh gốc (Chưa Blit)',
                caption: 'Render target nguồn trước khi chạy Fullscreen Render Pass.',
                fragment: `vec3 sceneColor(vec2 uv) {
    vec2 p = (uv - 0.5) * vec2(uResolution.x / uResolution.y, 1.0);
    float ring = 1.0 - smoothstep(0.20, 0.22, abs(length(p) - 0.22));
    float grid = step(0.92, fract(uv.x * 10.0)) + step(0.92, fract(uv.y * 6.0));
    vec3 bg = mix(vec3(0.08, 0.10, 0.16), vec3(0.18, 0.22, 0.30), uv.y);
    bg += vec3(0.12) * clamp(grid, 0.0, 1.0);
    return mix(bg, vec3(1.0, 0.72, 0.30), ring);
}
void main() {
    gl_FragColor = vec4(sceneColor(vUv), 1.0);
}`,
            },
            {
                label: 'Bước 2: Vignette tối 4 góc',
                caption: 'Giảm độ sáng theo bình phương khoảng cách từ tâm màn hình.',
                uniforms: [{ name: 'uStrength', label: '_Vignette', min: 0.2, max: 1.8, step: 0.1, value: 1.1 }],
                fragment: `vec3 sceneColor(vec2 uv) {
    vec2 p = (uv - 0.5) * vec2(uResolution.x / uResolution.y, 1.0);
    float ring = 1.0 - smoothstep(0.20, 0.22, abs(length(p) - 0.22));
    float grid = step(0.92, fract(uv.x * 10.0)) + step(0.92, fract(uv.y * 6.0));
    vec3 bg = mix(vec3(0.08, 0.10, 0.16), vec3(0.18, 0.22, 0.30), uv.y) + vec3(0.12) * clamp(grid, 0.0, 1.0);
    return mix(bg, vec3(1.0, 0.72, 0.30), ring);
}
void main() {
    vec3 col = sceneColor(vUv);
    float dist = length(vUv - 0.5);
    col *= clamp(1.0 - dist * dist * 2.2 * uStrength, 0.0, 1.0);
    gl_FragColor = vec4(col, 1.0);
}`,
            },
            {
                label: 'Bước 3: Chromatic Aberration',
                caption: 'Lệch UV lấy mẫu riêng cho 3 kênh R, G, B ra phía mép màn hình.',
                uniforms: [{ name: 'uOffset', label: '_ChromaticOffset', min: 0.0, max: 0.04, step: 0.002, value: 0.016 }],
                fragment: `vec3 sceneColor(vec2 uv) {
    vec2 p = (uv - 0.5) * vec2(uResolution.x / uResolution.y, 1.0);
    float ring = 1.0 - smoothstep(0.18, 0.20, abs(length(p) - 0.22));
    vec3 bg = mix(vec3(0.08, 0.10, 0.16), vec3(0.18, 0.22, 0.30), uv.y);
    return mix(bg, vec3(1.0, 0.72, 0.30), ring);
}
void main() {
    vec2 dir = (vUv - 0.5) * uOffset;
    float r = sceneColor(vUv + dir).r;
    float g = sceneColor(vUv).g;
    float b = sceneColor(vUv - dir).b;
    gl_FragColor = vec4(r, g, b, 1.0);
}`,
            },
            {
                label: 'Bước 4: Retro Pixelate',
                caption: 'Lượng tử hóa UV bằng floor(vUv * blocks) / blocks ngay trước khi SAMPLE_TEXTURE2D_X.',
                uniforms: [{ name: 'uBlocks', label: '_PixelBlocks', min: 16, max: 96, step: 4, value: 40 }],
                fragment: `vec3 sceneColor(vec2 uv) {
    vec2 p = (uv - 0.5) * vec2(uResolution.x / uResolution.y, 1.0);
    float ring = 1.0 - smoothstep(0.18, 0.20, abs(length(p) - 0.22));
    vec3 bg = mix(vec3(0.08, 0.10, 0.16), vec3(0.18, 0.22, 0.30), uv.y);
    return mix(bg, vec3(1.0, 0.72, 0.30), ring);
}
void main() {
    vec2 grid = vec2(uBlocks * (uResolution.x / uResolution.y), uBlocks);
    vec2 pUv = (floor(vUv * grid) + 0.5) / grid;
    gl_FragColor = vec4(sceneColor(pUv), 1.0);
}`,
            },
        ],
    },
};
