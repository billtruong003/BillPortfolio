import type { GlslDemoDef } from './types';

export const LIGHTING_DEMOS: Record<string, GlslDemoDef> = {
    'hlsl-13-lambert-toon': {
        title: 'Live GLSL 3D: Normal -> Lambert -> Toon 2 bậc (kéo chuột để xoay)',
        mode: 'sphere',
        steps: [
            {
                label: 'Bước 1: Normal World Space',
                caption: 'Biểu diễn vector pháp tuyến normalWS * 0.5 + 0.5 để kiểm tra hướng bề mặt.',
                fragment: `void main() {
    vec3 n = normalize(vNormalWS);
    gl_FragColor = vec4(n * 0.5 + 0.5, 1.0);
}`,
            },
            {
                label: 'Bước 2: Lambert dot(N, L)',
                caption: 'Ánh sáng khuếch tán mượt từ vùng sáng sang tối theo max(dot(N, L), 0.0).',
                fragment: `void main() {
    vec3 n = normalize(vNormalWS);
    float ndotl = clamp(dot(n, normalize(uLightDir)), 0.0, 1.0);
    vec3 baseCol = vec3(0.95, 0.65, 0.32);
    vec3 ambient = baseCol * vec3(0.16, 0.16, 0.24);
    gl_FragColor = vec4(baseCol * ndotl + ambient, 1.0);
}`,
            },
            {
                label: 'Bước 3: Toon 2 bậc + Shadow Tint',
                caption: 'Cắt ndotl bằng smoothstep và pha vùng tối với sắc tím lạnh giống cel-shading URP.',
                uniforms: [
                    { name: 'uThreshold', label: '_Threshold', min: 0.05, max: 0.85, step: 0.02, value: 0.32 },
                    { name: 'uSmooth', label: '_Smoothness', min: 0.005, max: 0.18, step: 0.005, value: 0.025 },
                ],
                fragment: `void main() {
    vec3 n = normalize(vNormalWS);
    float ndotl = clamp(dot(n, normalize(uLightDir)), 0.0, 1.0);
    float lit = smoothstep(uThreshold - uSmooth, uThreshold + uSmooth, ndotl);
    vec3 baseCol = vec3(0.98, 0.68, 0.32);
    vec3 shadowCol = baseCol * vec3(0.40, 0.32, 0.52);
    gl_FragColor = vec4(mix(shadowCol, baseCol, lit), 1.0);
}`,
            },
        ],
    },
    'hlsl-14-transparency': {
        title: 'Live GLSL: Alpha Blend mịn vs Alpha Clip (discard / clip)',
        mode: 'quad',
        steps: [
            {
                label: 'Alpha Blend (mềm)',
                caption: 'Pha trộn màu foreground lên nền caro theo alpha mượt từ 0 → 1.',
                uniforms: [{ name: 'uAlpha', label: '_Alpha', min: 0.0, max: 1.0, step: 0.02, value: 0.65 }],
                fragment: `void main() {
    vec2 cell = floor(vUv * vec2(16.0, 10.0));
    vec3 bg = mix(vec3(0.12), vec3(0.18), mod(cell.x + cell.y, 2.0));
    vec2 p = vUv - 0.5;
    p.x *= uResolution.x / uResolution.y;
    float grad = smoothstep(0.45, 0.05, length(p));
    vec3 fg = vec3(1.0, 0.72, 0.30);
    gl_FragColor = vec4(mix(bg, fg, grad * uAlpha), 1.0);
}`,
            },
            {
                label: 'Alpha Clip (discard)',
                caption: 'Cắt dứt khoát như clip(alpha - _Cutoff) trong HLSL: pixel nào dưới ngưỡng bị loại bỏ hoàn toàn.',
                uniforms: [{ name: 'uCutoff', label: '_Cutoff', min: 0.05, max: 0.9, step: 0.02, value: 0.45 }],
                fragment: `void main() {
    vec2 cell = floor(vUv * vec2(16.0, 10.0));
    vec3 bg = mix(vec3(0.12), vec3(0.18), mod(cell.x + cell.y, 2.0));
    vec2 p = vUv - 0.5;
    p.x *= uResolution.x / uResolution.y;
    float wave = sin(p.x * 18.0 + uTime * 2.0) * sin(p.y * 18.0) * 0.12;
    float mask = smoothstep(0.48, 0.04, length(p) + wave);
    vec3 col = mask < uCutoff ? bg : vec3(1.0, 0.72, 0.30);
    gl_FragColor = vec4(col, 1.0);
}`,
            },
        ],
    },
    'hlsl-15-debug-views': {
        title: 'Live GLSL: 3 chế độ Debug Shader bằng màu trực tiếp',
        mode: 'torus',
        steps: [
            {
                label: 'Debug UV',
                caption: 'Kiểm tra đường seam và hướng kéo dãn texture ngay trên mesh 3D.',
                fragment: `void main() {
    gl_FragColor = vec4(fract(vUv.x), fract(vUv.y), 0.0, 1.0);
}`,
            },
            {
                label: 'Debug Normal WS',
                caption: 'Xem nhanh pháp tuyến có bị ngược hay thiếu normalize() sau rasterizer không.',
                fragment: `void main() {
    vec3 n = normalize(vNormalWS);
    gl_FragColor = vec4(n * 0.5 + 0.5, 1.0);
}`,
            },
            {
                label: 'Bắt giá trị âm (Magenta)',
                caption: 'Tô đỏ tím vùng dot(N, L) < 0 để kiểm tra lỗi quên saturate/clamp.',
                fragment: `void main() {
    vec3 n = normalize(vNormalWS);
    float raw = dot(n, normalize(uLightDir));
    vec3 col = raw < 0.0 ? vec3(0.95, 0.12, 0.65) : vec3(raw);
    gl_FragColor = vec4(col, 1.0);
}`,
            },
        ],
    },
    'hlsl-16-fresnel-rim': {
        title: 'Live GLSL 3D: Fresnel & Rim Light theo góc nhìn (kéo để xoay)',
        mode: 'sphere',
        steps: [
            {
                label: 'Bước 1: dot(N, V)',
                caption: 'Chính diện camera = 1 (trắng), sát viền hình khối = 0 (đen).',
                fragment: `void main() {
    vec3 n = normalize(vNormalWS);
    vec3 v = normalize(uCameraPos - vWorldPos);
    float ndotv = clamp(dot(n, v), 0.0, 1.0);
    gl_FragColor = vec4(vec3(ndotv), 1.0);
}`,
            },
            {
                label: 'Bước 2: Fresnel pow(1 - N·V, p)',
                caption: 'Đảo ngược (1 - ndotv) và nâng lũy thừa _FresnelPower để gom sáng ra sát mép.',
                uniforms: [{ name: 'uPower', label: '_FresnelPower', min: 1.0, max: 8.0, step: 0.25, value: 3.5 }],
                fragment: `void main() {
    vec3 n = normalize(vNormalWS);
    vec3 v = normalize(uCameraPos - vWorldPos);
    float fresnel = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), uPower);
    vec3 col = vec3(0.08, 0.09, 0.12) + vec3(1.0, 0.72, 0.30) * fresnel;
    gl_FragColor = vec4(col, 1.0);
}`,
            },
            {
                label: 'Bước 3: Rim lọc theo hướng đèn',
                caption: 'Nhân Fresnel với ndotl để viền sáng chỉ mọc ở phía đón nắng, tách hẳn nhân vật khỏi nền tối.',
                uniforms: [
                    { name: 'uPower', label: '_FresnelPower', min: 1.0, max: 7.0, step: 0.25, value: 3.2 },
                    { name: 'uRim', label: '_RimIntensity', min: 0.2, max: 2.0, step: 0.1, value: 1.2 },
                ],
                fragment: `void main() {
    vec3 n = normalize(vNormalWS);
    vec3 l = normalize(uLightDir);
    vec3 v = normalize(uCameraPos - vWorldPos);
    float ndotl = clamp(dot(n, l), 0.0, 1.0);
    float fresnel = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), uPower);
    float rim = smoothstep(0.35, 0.65, fresnel * (0.25 + ndotl));
    vec3 base = mix(vec3(0.14, 0.12, 0.22), vec3(0.45, 0.34, 0.26), smoothstep(0.28, 0.34, ndotl));
    vec3 col = base + vec3(1.0, 0.78, 0.38) * rim * uRim;
    gl_FragColor = vec4(col, 1.0);
}`,
            },
        ],
    },
    'hlsl-17-blinn-phong': {
        title: 'Live GLSL 3D: Blinn-Phong Half-Vector & Toon Specular',
        mode: 'torus',
        steps: [
            {
                label: 'Bước 1: Chỉ có Diffuse',
                caption: 'Bề mặt nhám hoàn toàn, chưa có điểm lóe phản chiếu ánh đèn.',
                fragment: `void main() {
    vec3 n = normalize(vNormalWS);
    float ndotl = clamp(dot(n, normalize(uLightDir)), 0.0, 1.0);
    vec3 base = vec3(0.75, 0.42, 0.22);
    gl_FragColor = vec4(base * (ndotl + 0.15), 1.0);
}`,
            },
            {
                label: 'Bước 2: + Blinn-Phong Specular',
                caption: 'Tính Half-vector H = normalize(L + V), rồi lấy pow(dot(N, H), _Gloss).',
                uniforms: [{ name: 'uGloss', label: '_Gloss', min: 8.0, max: 128.0, step: 4.0, value: 48.0 }],
                fragment: `void main() {
    vec3 n = normalize(vNormalWS);
    vec3 l = normalize(uLightDir);
    vec3 v = normalize(uCameraPos - vWorldPos);
    vec3 h = normalize(l + v);
    float ndotl = clamp(dot(n, l), 0.0, 1.0);
    float spec = pow(clamp(dot(n, h), 0.0, 1.0), uGloss) * step(0.0, ndotl);
    vec3 col = vec3(0.75, 0.42, 0.22) * (ndotl + 0.15) + vec3(1.0, 0.92, 0.78) * spec * 0.95;
    gl_FragColor = vec4(col, 1.0);
}`,
            },
            {
                label: 'Bước 3: Toon Crisp Specular',
                caption: 'Cắt điểm lóe bằng smoothstep(0.005, 0.02, spec) để tạo vệt sáng bóng kiểu anime/stylized.',
                uniforms: [{ name: 'uGloss', label: '_Gloss', min: 8.0, max: 96.0, step: 4.0, value: 36.0 }],
                fragment: `void main() {
    vec3 n = normalize(vNormalWS);
    vec3 l = normalize(uLightDir);
    vec3 v = normalize(uCameraPos - vWorldPos);
    vec3 h = normalize(l + v);
    float ndotl = clamp(dot(n, l), 0.0, 1.0);
    float lit = smoothstep(0.28, 0.32, ndotl);
    float spec = pow(clamp(dot(n, h), 0.0, 1.0), uGloss) * lit;
    float toonSpec = smoothstep(0.18, 0.22, spec);
    vec3 col = mix(vec3(0.24, 0.16, 0.24), vec3(0.88, 0.54, 0.26), lit) + vec3(1.0, 0.95, 0.85) * toonSpec * 0.85;
    gl_FragColor = vec4(col, 1.0);
}`,
            },
        ],
    },
    'hlsl-18-normal-tbn': {
        title: 'Live GLSL 3D: Normal Map & Ma trận TBN (Tangent -> World)',
        mode: 'sphere',
        steps: [
            {
                label: 'Bước 1: Mesh trơn (chỉ dùng vNormalWS)',
                caption: 'Không có chi tiết lồi lõm ở cấp pixel.',
                fragment: `void main() {
    vec3 n = normalize(vNormalWS);
    float ndotl = clamp(dot(n, normalize(uLightDir)), 0.0, 1.0);
    gl_FragColor = vec4(vec3(0.76, 0.56, 0.34) * (ndotl + 0.18), 1.0);
}`,
            },
            {
                label: 'Bước 2: Normal Tangent Space',
                caption: 'Bản đồ pháp tuyến procedural trong Tangent Space (màu xanh tím đặc trưng của Normal Map).',
                uniforms: [{ name: 'uScale', label: '_NormalScale', min: 0.0, max: 2.0, step: 0.1, value: 1.0 }],
                fragment: `void main() {
    vec2 p = vUv * vec2(18.0, 9.0);
    vec3 nTS = normalize(vec3(cos(p.x) * 0.45 * uScale, cos(p.y) * 0.45 * uScale, 1.0));
    gl_FragColor = vec4(nTS * 0.5 + 0.5, 1.0);
}`,
            },
            {
                label: 'Bước 3: Nhân TBN sang World Space',
                caption: 'Biến đổi nTS qua ma trận mat3(T, B, N) để ánh sáng đánh nổi khối từng viên gạch trên quả cầu.',
                uniforms: [{ name: 'uScale', label: '_NormalScale', min: 0.0, max: 2.5, step: 0.1, value: 1.4 }],
                fragment: `void main() {
    vec3 N = normalize(vNormalWS);
    vec3 T = normalize(vTangentWS - N * dot(vTangentWS, N));
    vec3 B = cross(N, T);
    vec2 p = vUv * vec2(18.0, 9.0);
    vec3 nTS = normalize(vec3(cos(p.x) * 0.5 * uScale, cos(p.y) * 0.5 * uScale, 1.0));
    vec3 nWS = normalize(T * nTS.x + B * nTS.y + N * nTS.z);
    vec3 L = normalize(uLightDir);
    vec3 V = normalize(uCameraPos - vWorldPos);
    float diff = clamp(dot(nWS, L), 0.0, 1.0);
    float spec = pow(clamp(dot(nWS, normalize(L + V)), 0.0, 1.0), 32.0) * diff;
    vec3 col = vec3(0.76, 0.52, 0.30) * (diff + 0.15) + vec3(1.0, 0.9, 0.72) * spec * 0.6;
    gl_FragColor = vec4(col, 1.0);
}`,
            },
        ],
    },
    'hlsl-19-shadows': {
        title: 'Live GLSL: Minh họa Shadow Attenuation & Soft PCF Shadow',
        mode: 'quad',
        steps: [
            {
                label: 'Bước 1: Chưa có bóng đổ',
                caption: 'Cảnh sáng phẳng đều, vật thể trôi lơ lửng không có cảm giác chạm đất.',
                fragment: `void main() {
    vec2 p = (vUv - 0.5) * vec2(uResolution.x / uResolution.y, 1.0);
    float d = length(p - vec2(0.0, 0.06));
    vec3 floorCol = vec3(0.18, 0.19, 0.22);
    float sphereMask = 1.0 - smoothstep(0.21, 0.22, d);
    vec3 n = vec3((p - vec2(0.0, 0.06)) / 0.22, sqrt(max(0.0, 1.0 - dot((p - vec2(0.0, 0.06)) / 0.22, (p - vec2(0.0, 0.06)) / 0.22))));
    float ndotl = clamp(dot(normalize(n), normalize(vec3(0.6, 0.7, 0.5))), 0.0, 1.0);
    vec3 sphCol = vec3(0.96, 0.66, 0.30) * (0.2 + 0.8 * ndotl);
    gl_FragColor = vec4(mix(floorCol, sphCol, sphereMask), 1.0);
}`,
            },
            {
                label: 'Bước 2: Hard Shadow (1 mẫu)',
                caption: 'Chiếu bóng sắc cạnh xuống sàn theo hướng đèn — shadowAttenuation = 0 trong vùng khuất.',
                fragment: `void main() {
    vec2 p = (vUv - 0.5) * vec2(uResolution.x / uResolution.y, 1.0);
    vec2 shCenter = vec2(-0.18 - sin(uTime) * 0.08, -0.18);
    vec2 shP = (p - shCenter) * vec2(0.8, 1.7);
    float shadow = step(0.22, length(shP));
    vec3 floorCol = mix(vec3(0.06, 0.06, 0.10), vec3(0.22, 0.23, 0.26), shadow);
    float d = length(p - vec2(0.0, 0.06));
    float sphereMask = 1.0 - smoothstep(0.21, 0.22, d);
    vec2 q = (p - vec2(0.0, 0.06)) / 0.22;
    vec3 n = vec3(q, sqrt(max(0.0, 1.0 - dot(q, q))));
    float ndotl = clamp(dot(normalize(n), normalize(vec3(0.6 + sin(uTime) * 0.25, 0.7, 0.5))), 0.0, 1.0);
    vec3 sphCol = vec3(0.96, 0.66, 0.30) * (0.2 + 0.8 * ndotl);
    gl_FragColor = vec4(mix(floorCol, sphCol, sphereMask), 1.0);
}`,
            },
            {
                label: 'Bước 3: Soft PCF Shadow + Tint',
                caption: 'Lấy trung bình nhiều mẫu quanh biên bóng (giống _SHADOWS_SOFT trong URP) để mép bóng êm tự nhiên.',
                uniforms: [{ name: 'uSoft', label: '_ShadowSoftness', min: 0.01, max: 0.14, step: 0.01, value: 0.06 }],
                fragment: `void main() {
    vec2 p = (vUv - 0.5) * vec2(uResolution.x / uResolution.y, 1.0);
    vec2 shCenter = vec2(-0.18 - sin(uTime) * 0.08, -0.18);
    vec2 shP = (p - shCenter) * vec2(0.8, 1.7);
    float shadow = smoothstep(0.20 - uSoft, 0.24 + uSoft, length(shP));
    vec3 floorCol = mix(vec3(0.07, 0.07, 0.13), vec3(0.22, 0.23, 0.26), shadow);
    float d = length(p - vec2(0.0, 0.06));
    float sphereMask = 1.0 - smoothstep(0.21, 0.22, d);
    vec2 q = (p - vec2(0.0, 0.06)) / 0.22;
    vec3 n = vec3(q, sqrt(max(0.0, 1.0 - dot(q, q))));
    float ndotl = clamp(dot(normalize(n), normalize(vec3(0.6 + sin(uTime) * 0.25, 0.7, 0.5))), 0.0, 1.0);
    vec3 sphCol = vec3(0.96, 0.66, 0.30) * (0.2 + 0.8 * ndotl);
    gl_FragColor = vec4(mix(floorCol, sphCol, sphereMask), 1.0);
}`,
            },
        ],
    },
    'hlsl-20-additional-lights': {
        title: 'Live GLSL 3D: Main Light + Point Light động + Ambient SH',
        mode: 'sphere',
        steps: [
            {
                label: 'Bước 1: Chỉ có Main Light',
                caption: 'Mặt tối hoàn toàn đen kịt nếu không có ánh sáng môi trường hay đèn phụ.',
                fragment: `void main() {
    vec3 n = normalize(vNormalWS);
    float ndotl = clamp(dot(n, normalize(uLightDir)), 0.0, 1.0);
    gl_FragColor = vec4(vec3(0.85, 0.62, 0.36) * ndotl, 1.0);
}`,
            },
            {
                label: 'Bước 2: + Point Light xoay quanh',
                caption: 'Cộng thêm 1 đèn điểm xanh lam có suy giảm khoảng cách 1 / (1 + d*d) giống GetAdditionalLight.',
                uniforms: [{ name: 'uPoint', label: '_PointIntensity', min: 0.2, max: 3.0, step: 0.1, value: 1.6 }],
                fragment: `void main() {
    vec3 n = normalize(vNormalWS);
    float mainDiff = clamp(dot(n, normalize(uLightDir)), 0.0, 1.0);
    vec3 pPos = vec3(cos(uTime * 1.4) * 1.8, 0.4, sin(uTime * 1.4) * 1.8);
    vec3 toLight = pPos - vWorldPos;
    float dist = length(toLight);
    float atten = 1.0 / (1.0 + dist * dist * 0.9);
    float pDiff = clamp(dot(n, toLight / dist), 0.0, 1.0) * atten * uPoint;
    vec3 col = vec3(0.85, 0.62, 0.36) * mainDiff + vec3(0.25, 0.72, 1.0) * pDiff;
    gl_FragColor = vec4(col, 1.0);
}`,
            },
            {
                label: 'Bước 3: + Hemisphere / SH Ambient',
                caption: 'Bù ánh sáng bầu trời (trên) và mặt đất (dưới) giống SampleSH(normalWS) cho khối hài hòa.',
                uniforms: [{ name: 'uPoint', label: '_PointIntensity', min: 0.2, max: 3.0, step: 0.1, value: 1.4 }],
                fragment: `void main() {
    vec3 n = normalize(vNormalWS);
    float mainDiff = clamp(dot(n, normalize(uLightDir)), 0.0, 1.0);
    vec3 pPos = vec3(cos(uTime * 1.4) * 1.8, 0.4, sin(uTime * 1.4) * 1.8);
    vec3 toLight = pPos - vWorldPos;
    float dist = length(toLight);
    float atten = 1.0 / (1.0 + dist * dist * 0.9);
    float pDiff = clamp(dot(n, toLight / dist), 0.0, 1.0) * atten * uPoint;
    vec3 sh = mix(vec3(0.10, 0.08, 0.14), vec3(0.22, 0.28, 0.38), n.y * 0.5 + 0.5);
    vec3 albedo = vec3(0.88, 0.64, 0.38);
    vec3 col = albedo * (mainDiff + sh) + vec3(0.25, 0.72, 1.0) * pDiff;
    gl_FragColor = vec4(col, 1.0);
}`,
            },
        ],
    },
};
