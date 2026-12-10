import type { GlslDemoDef } from './types';

const LAB_NOISE = `float hash21(vec2 p) {
    p = fract(p * vec2(127.1, 311.7));
    p += dot(p, p + 34.5);
    return fract(p.x * p.y);
}
float vnoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
        mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
        mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
        f.y
    );
}
float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 4; i++) {
        v += a * vnoise(p);
        p *= 2.02;
        a *= 0.5;
    }
    return v;
}`;

export const LAB_DEMOS: Record<string, GlslDemoDef> = {
    'lab-toon-urp': {
        title: 'Live GLSL 3D: Xây dựng Toon Shader URP từng bước (kéo chuột để xoay)',
        mode: 'sphere',
        height: 290,
        steps: [
            {
                label: 'Bước 1: Lambert gốc',
                caption: 'Nền diffuse cơ bản trước khi cắt bậc cel-shading.',
                fragment: `void main() {
    vec3 n = normalize(vNormalWS);
    float ndotl = clamp(dot(n, normalize(uLightDir)), 0.0, 1.0);
    vec3 base = vec3(0.95, 0.65, 0.34);
    gl_FragColor = vec4(base * (ndotl + 0.18), 1.0);
}`,
            },
            {
                label: 'Bước 2: Cắt bậc Toon + Shadow Tint',
                caption: 'Dùng smoothstep tách vùng sáng/tối sắc nét và nhuộm bóng bằng sắc tím lạnh.',
                uniforms: [
                    { name: 'uThreshold', label: '_Threshold', min: 0.08, max: 0.8, step: 0.02, value: 0.34 },
                    { name: 'uSmooth', label: '_Smoothness', min: 0.005, max: 0.12, step: 0.005, value: 0.02 },
                ],
                fragment: `void main() {
    vec3 n = normalize(vNormalWS);
    float ndotl = clamp(dot(n, normalize(uLightDir)), 0.0, 1.0);
    float lit = smoothstep(uThreshold - uSmooth, uThreshold + uSmooth, ndotl);
    vec3 base = vec3(0.96, 0.66, 0.34);
    vec3 shadow = base * vec3(0.40, 0.32, 0.54);
    gl_FragColor = vec4(mix(shadow, base, lit), 1.0);
}`,
            },
            {
                label: 'Bước 3: + Rim Light & Crisp Specular',
                caption: 'Thêm viền Fresnel phía đón đèn và đốm sáng bóng sắc kiểu anime.',
                uniforms: [
                    { name: 'uThreshold', label: '_Threshold', min: 0.08, max: 0.78, step: 0.02, value: 0.34 },
                    { name: 'uRimPower', label: '_RimPower', min: 1.5, max: 6.5, step: 0.25, value: 3.2 },
                ],
                fragment: `void main() {
    vec3 n = normalize(vNormalWS);
    vec3 l = normalize(uLightDir);
    vec3 v = normalize(uCameraPos - vWorldPos);
    vec3 h = normalize(l + v);
    float ndotl = clamp(dot(n, l), 0.0, 1.0);
    float lit = smoothstep(uThreshold - 0.02, uThreshold + 0.02, ndotl);
    float spec = smoothstep(0.86, 0.90, pow(clamp(dot(n, h), 0.0, 1.0), 24.0) * lit);
    float fresnel = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), uRimPower);
    float rim = smoothstep(0.32, 0.52, fresnel * (0.2 + ndotl));
    vec3 base = vec3(0.96, 0.66, 0.34);
    vec3 col = mix(base * vec3(0.38, 0.30, 0.52), base, lit);
    col += vec3(1.0, 0.96, 0.86) * spec * 0.75 + vec3(1.0, 0.84, 0.52) * rim * 0.85;
    gl_FragColor = vec4(col, 1.0);
}`,
            },
            {
                label: 'Bước 4: Hoàn chỉnh + Inverted Hull Outline',
                caption: 'Bật pass thứ hai Cull Front đẩy đỉnh theo normal để viền nhân vật tách bật trên mọi nền.',
                uniforms: [
                    { name: 'uOutline', label: '_OutlineWidth', min: 0.01, max: 0.09, step: 0.005, value: 0.04 },
                    { name: 'uRimPower', label: '_RimPower', min: 1.5, max: 6.5, step: 0.25, value: 3.2 },
                ],
                outlinePass: { width: 0.04, color: [0.06, 0.04, 0.08], widthUniform: 'uOutline' },
                fragment: `void main() {
    vec3 n = normalize(vNormalWS);
    vec3 l = normalize(uLightDir);
    vec3 v = normalize(uCameraPos - vWorldPos);
    vec3 h = normalize(l + v);
    float ndotl = clamp(dot(n, l), 0.0, 1.0);
    float lit = smoothstep(0.32, 0.36, ndotl);
    float spec = smoothstep(0.86, 0.90, pow(clamp(dot(n, h), 0.0, 1.0), 24.0) * lit);
    float fresnel = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), uRimPower);
    float rim = smoothstep(0.32, 0.52, fresnel * (0.2 + ndotl));
    vec3 base = vec3(0.96, 0.66, 0.34);
    vec3 col = mix(base * vec3(0.38, 0.30, 0.52), base, lit);
    col += vec3(1.0, 0.96, 0.86) * spec * 0.75 + vec3(1.0, 0.84, 0.52) * rim * 0.85;
    gl_FragColor = vec4(col, 1.0);
}`,
            },
        ],
    },
    'lab-stylized-water': {
        title: 'Live GLSL 3D: Stylized Water từng bước (Sóng -> Độ sâu -> Caustics & Foam)',
        mode: 'plane',
        height: 290,
        steps: [
            {
                label: 'Bước 1: Sóng Vertex',
                caption: 'Nhấc mặt lưới theo sóng sin đa hướng trong vertex shader.',
                uniforms: [{ name: 'uWave', label: '_WaveHeight', min: 0.02, max: 0.24, step: 0.01, value: 0.10 }],
                vertexDisplace: `pos.y += sin(pos.x * 3.4 + uTime * 2.2) * uWave + cos(pos.z * 2.8 - uTime * 1.7) * uWave * 0.7;`,
                fragment: `void main() {
    float h = clamp(vLocalPos.y * 3.5 + 0.5, 0.0, 1.0);
    vec3 col = mix(vec3(0.05, 0.22, 0.38), vec3(0.18, 0.62, 0.76), h);
    gl_FragColor = vec4(col, 1.0);
}`,
            },
            {
                label: 'Bước 2: Depth Gradient (Nông -> Sâu)',
                caption: 'Chuyển mượt từ xanh ngọc vùng ven sang xanh thẳm ngoài khơi.',
                uniforms: [{ name: 'uWave', label: '_WaveHeight', min: 0.02, max: 0.22, step: 0.01, value: 0.09 }],
                vertexDisplace: `pos.y += sin(pos.x * 3.4 + uTime * 2.2) * uWave + cos(pos.z * 2.8 - uTime * 1.7) * uWave * 0.7;`,
                fragment: `void main() {
    float depth = smoothstep(0.05, 0.78, length(vUv - vec2(0.5, 0.5)) * 1.35);
    vec3 shallow = vec3(0.14, 0.76, 0.74);
    vec3 deep = vec3(0.03, 0.14, 0.30);
    gl_FragColor = vec4(mix(shallow, deep, depth), 1.0);
}`,
            },
            {
                label: 'Bước 3: + Voronoi Caustics & Bọt sóng',
                caption: 'Phủ lưới ánh sáng caustics cuộn chéo và dải bọt trắng quanh vùng nước nông + đỉnh sóng.',
                uniforms: [
                    { name: 'uWave', label: '_WaveHeight', min: 0.02, max: 0.22, step: 0.01, value: 0.09 },
                    { name: 'uFoam', label: '_FoamAmount', min: 0.2, max: 1.2, step: 0.05, value: 0.75 },
                ],
                vertexDisplace: `pos.y += sin(pos.x * 3.4 + uTime * 2.2) * uWave + cos(pos.z * 2.8 - uTime * 1.7) * uWave * 0.7;`,
                fragment: `${LAB_NOISE}
void main() {
    float depth = smoothstep(0.08, 0.75, length(vUv - vec2(0.5)) * 1.35);
    vec3 water = mix(vec3(0.14, 0.76, 0.74), vec3(0.03, 0.16, 0.34), depth);
    float c1 = fbm(vUv * 10.0 + vec2(uTime * 0.35, -uTime * 0.2));
    float c2 = fbm(vUv * 12.0 - vec2(uTime * 0.25, uTime * 0.3));
    float caustic = smoothstep(0.52, 0.78, abs(c1 - c2) * 2.6);
    float shore = (1.0 - smoothstep(0.0, 0.22 * uFoam, depth));
    float crest = smoothstep(0.05, 0.14, vLocalPos.y) * uFoam;
    vec3 col = water + vec3(0.32, 0.85, 0.92) * caustic * 0.45;
    col = mix(col, vec3(0.95, 0.99, 1.0), clamp(shore + crest * 0.7, 0.0, 1.0));
    gl_FragColor = vec4(col, 1.0);
}`,
            },
        ],
    },
    'lab-dissolve-urp': {
        title: 'Live GLSL 3D: Dissolve URP (Noise -> Clip -> Burn Edge HDR)',
        mode: 'sphere',
        steps: [
            {
                label: 'Bước 1: Noise theo World/UV',
                caption: 'Trải mẫu FBM lên bề mặt 3D làm bản đồ ngưỡng cắt.',
                fragment: `${LAB_NOISE}
void main() {
    float n = fbm(vUv * vec2(10.0, 6.0));
    gl_FragColor = vec4(vec3(n), 1.0);
}`,
            },
            {
                label: 'Bước 2: Clip + Viền cháy HDR',
                caption: 'Kéo _Cutoff để xem bề mặt 3D tan rã dần kèm viền lửa cam rực sáng.',
                uniforms: [
                    { name: 'uCutoff', label: '_Cutoff', min: 0.05, max: 0.92, step: 0.02, value: 0.46 },
                    { name: 'uWidth', label: '_BurnWidth', min: 0.02, max: 0.16, step: 0.01, value: 0.07 },
                ],
                fragment: `${LAB_NOISE}
void main() {
    float n = fbm(vUv * vec2(10.0, 6.0));
    if (n < uCutoff) discard;
    vec3 N = normalize(vNormalWS);
    float ndotl = clamp(dot(N, normalize(uLightDir)), 0.0, 1.0);
    float edge = 1.0 - smoothstep(uCutoff, uCutoff + uWidth, n);
    vec3 base = vec3(0.28, 0.32, 0.40) * (0.25 + 0.85 * ndotl);
    vec3 fire = mix(vec3(1.0, 0.26, 0.04), vec3(1.0, 0.92, 0.46), edge) * 1.45;
    gl_FragColor = vec4(mix(base, fire, edge), 1.0);
}`,
            },
        ],
    },
    'lab-dissolve-shapes': {
        title: 'Live GLSL 3D: Dissolve theo Hình học (Planar -> Radial -> Box SDF)',
        mode: 'sphere',
        steps: [
            {
                label: 'Planar Wipe (từ dưới lên)',
                caption: 'So sánh chiều cao vLocalPos.y cộng nhiễu noise với _Progress.',
                uniforms: [{ name: 'uProg', label: '_Progress', min: -1.1, max: 1.1, step: 0.04, value: 0.0 }],
                fragment: `${LAB_NOISE}
void main() {
    float n = fbm(vUv * 9.0) * 0.35;
    float d = vLocalPos.y + n - uProg;
    if (d < 0.0) discard;
    float edge = 1.0 - smoothstep(0.0, 0.12, d);
    float ndotl = clamp(dot(normalize(vNormalWS), normalize(uLightDir)), 0.0, 1.0);
    vec3 col = mix(vec3(0.24, 0.32, 0.42) * (0.25 + ndotl), vec3(1.0, 0.66, 0.18) * 1.4, edge);
    gl_FragColor = vec4(col, 1.0);
}`,
            },
            {
                label: 'Radial Sphere Wipe',
                caption: 'Loang tan biến từ một điểm tâm năng lượng tỏa đều ra xung quanh.',
                uniforms: [{ name: 'uProg', label: '_Progress', min: 0.1, max: 2.1, step: 0.04, value: 1.05 }],
                fragment: `${LAB_NOISE}
void main() {
    float n = fbm(vUv * 10.0) * 0.28;
    float d = length(vLocalPos - vec3(0.0, 0.9, 0.5)) + n - uProg;
    if (d < 0.0) discard;
    float edge = 1.0 - smoothstep(0.0, 0.14, d);
    float ndotl = clamp(dot(normalize(vNormalWS), normalize(uLightDir)), 0.0, 1.0);
    vec3 col = mix(vec3(0.20, 0.24, 0.34) * (0.3 + ndotl), vec3(0.20, 0.90, 1.0) * 1.35, edge);
    gl_FragColor = vec4(col, 1.0);
}`,
            },
            {
                label: 'Box SDF Wipe',
                caption: 'Cắt theo khoảng cách hộp chữ nhật tạo cảm giác cổng không gian sci-fi.',
                uniforms: [{ name: 'uProg', label: '_Progress', min: 0.1, max: 1.3, step: 0.04, value: 0.65 }],
                fragment: `${LAB_NOISE}
void main() {
    vec3 q = abs(vLocalPos) - vec3(uProg);
    float boxD = length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0);
    float d = boxD + fbm(vUv * 8.0) * 0.18;
    if (d < 0.0) discard;
    float edge = 1.0 - smoothstep(0.0, 0.10, d);
    float ndotl = clamp(dot(normalize(vNormalWS), normalize(uLightDir)), 0.0, 1.0);
    vec3 col = mix(vec3(0.26, 0.26, 0.32) * (0.3 + ndotl), vec3(1.0, 0.72, 0.26) * 1.4, edge);
    gl_FragColor = vec4(col, 1.0);
}`,
            },
        ],
    },
    'lab-dissolve-transition': {
        title: 'Live GLSL 3D: Chuyển đổi 2 vật liệu (Đá -> Vàng năng lượng)',
        mode: 'torus',
        steps: [
            {
                label: 'Bước 1: Mask chuyển tiếp',
                caption: 'Thay vì discard, dùng mặt nạ smoothstep trộn mượt giữa Material A và Material B.',
                uniforms: [{ name: 'uTrans', label: '_Transition', min: -1.1, max: 1.1, step: 0.04, value: 0.0 }],
                fragment: `${LAB_NOISE}
void main() {
    float n = fbm(vUv * 10.0) * 0.45;
    float mask = smoothstep(-0.08, 0.08, vLocalPos.x + n - uTrans);
    gl_FragColor = vec4(vec3(mask), 1.0);
}`,
            },
            {
                label: 'Bước 2: Pha 2 bề mặt + Dải phát sáng',
                caption: 'Kéo _Transition để biến đổi toàn bộ chất liệu đá sang kim loại vàng với dải ranh giới sáng rực.',
                uniforms: [{ name: 'uTrans', label: '_Transition', min: -1.1, max: 1.1, step: 0.04, value: 0.0 }],
                fragment: `${LAB_NOISE}
void main() {
    vec3 N = normalize(vNormalWS);
    vec3 L = normalize(uLightDir);
    vec3 V = normalize(uCameraPos - vWorldPos);
    float ndotl = clamp(dot(N, L), 0.0, 1.0);
    float spec = pow(clamp(dot(N, normalize(L + V)), 0.0, 1.0), 42.0);
    float n = fbm(vUv * 10.0) * 0.45;
    float band = vLocalPos.x + n - uTrans;
    float mask = smoothstep(-0.06, 0.06, band);
    float seam = 1.0 - smoothstep(0.0, 0.12, abs(band));
    vec3 stone = vec3(0.24, 0.25, 0.28) * (0.28 + 0.72 * ndotl);
    vec3 gold = vec3(0.95, 0.68, 0.26) * (0.25 + 0.85 * ndotl) + vec3(1.0, 0.94, 0.72) * spec;
    vec3 col = mix(stone, gold, mask) + vec3(1.0, 0.78, 0.30) * seam * 1.25;
    gl_FragColor = vec4(col, 1.0);
}`,
            },
        ],
    },
    'lab-dissolve-vertex': {
        title: 'Live GLSL 3D: Vertex Dissolve (Phồng vỡ đỉnh theo Normal + Burn)',
        mode: 'sphere',
        steps: [
            {
                label: 'Bước 1: Đẩy đỉnh theo ngưỡng tan rã',
                caption: 'Vùng sắp biến mất bị đẩy văng ra theo hướng normal + nâng lên trên ngay trong vertex shader.',
                uniforms: [{ name: 'uDisplace', label: '_Displace', min: 0.0, max: 0.85, step: 0.02, value: 0.45 }],
                vertexDisplace: `float zone = smoothstep(0.25 - uDisplace, 0.95 - uDisplace, pos.y);
pos += norm * zone * 0.35 * sin(pos.x * 9.0 + uTime * 2.5);
pos.y += zone * 0.28;`,
                fragment: `${LAB_NOISE}
void main() {
    float n = fbm(vUv * 9.0) * 0.3;
    float cut = 0.85 - uDisplace * 1.4;
    float d = cut - (vLocalPos.y - n);
    if (d < 0.0) discard;
    float edge = 1.0 - smoothstep(0.0, 0.16, d);
    float ndotl = clamp(dot(normalize(vNormalWS), normalize(uLightDir)), 0.0, 1.0);
    vec3 base = vec3(0.26, 0.28, 0.35) * (0.28 + 0.82 * ndotl);
    vec3 ember = mix(vec3(1.0, 0.30, 0.05), vec3(1.0, 0.92, 0.50), edge) * 1.5;
    gl_FragColor = vec4(mix(base, ember, edge), 1.0);
}`,
            },
        ],
    },
};
