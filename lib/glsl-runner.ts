import type { GlslMeshMode, GlslOutlinePass } from './glsl-demos/types';

interface MeshBuffers {
    pos: WebGLBuffer;
    norm: WebGLBuffer;
    tan: WebGLBuffer;
    uv: WebGLBuffer;
    idx: WebGLBuffer;
    count: number;
}

export interface GlslViewportState {
    canvas: HTMLCanvasElement;
    mode: GlslMeshMode;
    fragmentBody: string;
    vertexDisplace?: string;
    uniforms: Record<string, number>;
    outlinePass?: GlslOutlinePass;
    yaw: number;
    pitch: number;
    dragging: boolean;
    visible: boolean;
    onError?: (msg: string | null) => void;
}

const FRAG_PREAMBLE = `precision mediump float;
uniform float uTime;
uniform vec2 uResolution;
uniform vec3 uLightDir;
uniform vec3 uCameraPos;
varying vec2 vUv;
varying vec3 vNormalWS;
varying vec3 vWorldPos;
varying vec3 vTangentWS;
varying vec3 vLocalPos;
`;

function buildVertexSource(mode: GlslMeshMode, uniformNames: string[], vertexDisplace?: string): string {
    const customUniforms = uniformNames.map((n) => `uniform float ${n};`).join('\n');
    if (mode === 'quad') {
        return `attribute vec3 aPos;
attribute vec3 aNorm;
attribute vec3 aTan;
attribute vec2 aUv;
uniform float uTime;
${customUniforms}
varying vec2 vUv;
varying vec3 vNormalWS;
varying vec3 vWorldPos;
varying vec3 vTangentWS;
varying vec3 vLocalPos;
void main() {
    vec3 pos = aPos;
    vUv = aUv;
    vLocalPos = pos;
    vNormalWS = vec3(0.0, 0.0, 1.0);
    vTangentWS = vec3(1.0, 0.0, 0.0);
    vWorldPos = pos;
    gl_Position = vec4(pos.xy, 0.0, 1.0);
}`;
    }

    return `attribute vec3 aPos;
attribute vec3 aNorm;
attribute vec3 aTan;
attribute vec2 aUv;
uniform mat4 uModel;
uniform mat4 uViewProj;
uniform float uTime;
${customUniforms}
varying vec2 vUv;
varying vec3 vNormalWS;
varying vec3 vWorldPos;
varying vec3 vTangentWS;
varying vec3 vLocalPos;
void main() {
    vec3 pos = aPos;
    vec3 norm = aNorm;
    ${vertexDisplace ?? ''}
    vec4 wp = uModel * vec4(pos, 1.0);
    vUv = aUv;
    vLocalPos = pos;
    vWorldPos = wp.xyz;
    vNormalWS = normalize(mat3(uModel) * norm);
    vTangentWS = normalize(mat3(uModel) * aTan);
    gl_Position = uViewProj * wp;
}`;
}

function buildOutlineVertexSource(uniformNames: string[], vertexDisplace?: string): string {
    const customUniforms = uniformNames.map((n) => `uniform float ${n};`).join('\n');
    return `attribute vec3 aPos;
attribute vec3 aNorm;
uniform mat4 uModel;
uniform mat4 uViewProj;
uniform float uTime;
uniform float uOutlineWidth;
${customUniforms}
void main() {
    vec3 pos = aPos;
    vec3 norm = aNorm;
    ${vertexDisplace ?? ''}
    pos += normalize(norm) * uOutlineWidth;
    gl_Position = uViewProj * uModel * vec4(pos, 1.0);
}`;
}

const OUTLINE_FRAG = `precision mediump float;
uniform vec3 uOutlineColor;
void main() {
    gl_FragColor = vec4(uOutlineColor, 1.0);
}`;

export function buildReadableFragmentSource(fragmentBody: string, uniformNames: string[]): string {
    const customUniforms = uniformNames.map((n) => `uniform float ${n};`).join('\n');
    return `${FRAG_PREAMBLE}${customUniforms ? `${customUniforms}\n` : ''}${fragmentBody.trim()}`;
}

function mat4Multiply(a: Float32Array, b: Float32Array): Float32Array {
    const out = new Float32Array(16);
    for (let c = 0; c < 4; c++) {
        for (let r = 0; r < 4; r++) {
            out[c * 4 + r] =
                a[r] * b[c * 4] +
                a[4 + r] * b[c * 4 + 1] +
                a[8 + r] * b[c * 4 + 2] +
                a[12 + r] * b[c * 4 + 3];
        }
    }
    return out;
}

function mat4Perspective(fovRad: number, aspect: number, near: number, far: number): Float32Array {
    const f = 1.0 / Math.tan(fovRad / 2);
    const nf = 1 / (near - far);
    return new Float32Array([
        f / aspect, 0, 0, 0,
        0, f, 0, 0,
        0, 0, (far + near) * nf, -1,
        0, 0, 2 * far * near * nf, 0,
    ]);
}

function mat4Translate(x: number, y: number, z: number): Float32Array {
    return new Float32Array([
        1, 0, 0, 0,
        0, 1, 0, 0,
        0, 0, 1, 0,
        x, y, z, 1,
    ]);
}

function mat4RotateY(rad: number): Float32Array {
    const c = Math.cos(rad);
    const s = Math.sin(rad);
    return new Float32Array([
        c, 0, -s, 0,
        0, 1, 0, 0,
        s, 0, c, 0,
        0, 0, 0, 1,
    ]);
}

function mat4RotateX(rad: number): Float32Array {
    const c = Math.cos(rad);
    const s = Math.sin(rad);
    return new Float32Array([
        1, 0, 0, 0,
        0, c, s, 0,
        0, -s, c, 0,
        0, 0, 0, 1,
    ]);
}

function createBuffers(
    gl: WebGLRenderingContext,
    positions: number[],
    normals: number[],
    tangents: number[],
    uvs: number[],
    indices: number[],
): MeshBuffers {
    const bindArr = (data: number[]) => {
        const b = gl.createBuffer()!;
        gl.bindBuffer(gl.ARRAY_BUFFER, b);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
        return b;
    };
    const idx = gl.createBuffer()!;
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, idx);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);
    return {
        pos: bindArr(positions),
        norm: bindArr(normals),
        tan: bindArr(tangents),
        uv: bindArr(uvs),
        idx,
        count: indices.length,
    };
}

function buildQuadMesh(gl: WebGLRenderingContext): MeshBuffers {
    return createBuffers(
        gl,
        [-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0],
        [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1],
        [1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0],
        [0, 0, 1, 0, 1, 1, 0, 1],
        [0, 1, 2, 0, 2, 3],
    );
}

function buildSphereMesh(gl: WebGLRenderingContext): MeshBuffers {
    const segU = 44;
    const segV = 28;
    const r = 1.08;
    const pos: number[] = [];
    const norm: number[] = [];
    const tan: number[] = [];
    const uv: number[] = [];
    const idx: number[] = [];

    for (let y = 0; y <= segV; y++) {
        const v = y / segV;
        const phi = v * Math.PI;
        const sinP = Math.sin(phi);
        const cosP = Math.cos(phi);
        for (let x = 0; x <= segU; x++) {
            const u = x / segU;
            const theta = u * Math.PI * 2;
            const nx = -Math.cos(theta) * sinP;
            const ny = cosP;
            const nz = Math.sin(theta) * sinP;
            pos.push(nx * r, ny * r, nz * r);
            norm.push(nx, ny, nz);
            tan.push(Math.sin(theta), 0, Math.cos(theta));
            uv.push(u, 1 - v);
        }
    }
    const stride = segU + 1;
    for (let y = 0; y < segV; y++) {
        for (let x = 0; x < segU; x++) {
            const a = y * stride + x;
            const b = a + 1;
            const c = a + stride;
            const d = c + 1;
            idx.push(a, c, b, b, c, d);
        }
    }
    return createBuffers(gl, pos, norm, tan, uv, idx);
}

function buildTorusMesh(gl: WebGLRenderingContext): MeshBuffers {
    const segU = 44;
    const segV = 24;
    const R = 0.78;
    const r = 0.34;
    const pos: number[] = [];
    const norm: number[] = [];
    const tan: number[] = [];
    const uv: number[] = [];
    const idx: number[] = [];

    for (let j = 0; j <= segV; j++) {
        const v = j / segV;
        const phi = v * Math.PI * 2;
        const cosP = Math.cos(phi);
        const sinP = Math.sin(phi);
        for (let i = 0; i <= segU; i++) {
            const u = i / segU;
            const theta = u * Math.PI * 2;
            const cosT = Math.cos(theta);
            const sinT = Math.sin(theta);
            const radial = R + r * cosP;
            pos.push(radial * cosT, r * sinP, radial * sinT);
            norm.push(cosP * cosT, sinP, cosP * sinT);
            tan.push(-sinT, 0, cosT);
            uv.push(u * 2, v);
        }
    }
    const stride = segU + 1;
    for (let j = 0; j < segV; j++) {
        for (let i = 0; i < segU; i++) {
            const a = j * stride + i;
            const b = a + 1;
            const c = a + stride;
            const d = c + 1;
            idx.push(a, c, b, b, c, d);
        }
    }
    return createBuffers(gl, pos, norm, tan, uv, idx);
}

function buildPlaneMesh(gl: WebGLRenderingContext): MeshBuffers {
    const seg = 40;
    const size = 2.6;
    const pos: number[] = [];
    const norm: number[] = [];
    const tan: number[] = [];
    const uv: number[] = [];
    const idx: number[] = [];

    for (let z = 0; z <= seg; z++) {
        const v = z / seg;
        for (let x = 0; x <= seg; x++) {
            const u = x / seg;
            pos.push((u - 0.5) * size, 0, (v - 0.5) * size);
            norm.push(0, 1, 0);
            tan.push(1, 0, 0);
            uv.push(u, v);
        }
    }
    const stride = seg + 1;
    for (let z = 0; z < seg; z++) {
        for (let x = 0; x < seg; x++) {
            const a = z * stride + x;
            const b = a + 1;
            const c = a + stride;
            const d = c + 1;
            idx.push(a, c, b, b, c, d);
        }
    }
    return createBuffers(gl, pos, norm, tan, uv, idx);
}

class SharedGlslRunner {
    private offscreen: HTMLCanvasElement | null = null;
    private gl: WebGLRenderingContext | null = null;
    private meshes: Record<GlslMeshMode, MeshBuffers> | null = null;
    private programs = new Map<string, WebGLProgram | null>();
    private viewports = new Set<GlslViewportState>();
    private observer: IntersectionObserver | null = null;
    private rafId: number | null = null;
    private startTime = 0;
    private lastTime = 0;

    private ensureContext(): WebGLRenderingContext | null {
        if (this.gl) return this.gl;
        if (typeof document === 'undefined') return null;
        const canvas = document.createElement('canvas');
        canvas.width = 512;
        canvas.height = 300;
        const gl = canvas.getContext('webgl', { antialias: true, alpha: false, preserveDrawingBuffer: true });
        if (!gl) return null;
        this.offscreen = canvas;
        this.gl = gl;
        this.meshes = {
            quad: buildQuadMesh(gl),
            sphere: buildSphereMesh(gl),
            torus: buildTorusMesh(gl),
            plane: buildPlaneMesh(gl),
        };
        this.startTime = performance.now();
        this.lastTime = this.startTime;
        return gl;
    }

    private ensureObserver() {
        if (this.observer || typeof IntersectionObserver === 'undefined') return;
        this.observer = new IntersectionObserver(
            (entries) => {
                for (const entry of entries) {
                    this.viewports.forEach((vp) => {
                        if (vp.canvas === entry.target) vp.visible = entry.isIntersecting;
                    });
                }
                this.kick();
            },
            { rootMargin: '140px' },
        );
    }

    private compileProgram(vertSrc: string, fragSrc: string): { program: WebGLProgram | null; error: string | null } {
        const gl = this.gl;
        if (!gl) return { program: null, error: 'WebGL không khả dụng trên trình duyệt này.' };
        const key = `${vertSrc}\n@@@\n${fragSrc}`;
        if (this.programs.has(key)) {
            return { program: this.programs.get(key) ?? null, error: null };
        }
        const compile = (type: number, src: string) => {
            const shader = gl.createShader(type)!;
            gl.shaderSource(shader, src);
            gl.compileShader(shader);
            if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
                const log = gl.getShaderInfoLog(shader) || 'Compile failed';
                gl.deleteShader(shader);
                return { shader: null, error: log };
            }
            return { shader, error: null };
        };
        const vs = compile(gl.VERTEX_SHADER, vertSrc);
        if (!vs.shader) {
            this.programs.set(key, null);
            return { program: null, error: `Vertex: ${vs.error}` };
        }
        const fs = compile(gl.FRAGMENT_SHADER, fragSrc);
        if (!fs.shader) {
            gl.deleteShader(vs.shader);
            this.programs.set(key, null);
            return { program: null, error: `Fragment: ${fs.error}` };
        }
        const program = gl.createProgram()!;
        gl.attachShader(program, vs.shader);
        gl.attachShader(program, fs.shader);
        gl.linkProgram(program);
        gl.deleteShader(vs.shader);
        gl.deleteShader(fs.shader);
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
            const log = gl.getProgramInfoLog(program) || 'Link failed';
            gl.deleteProgram(program);
            this.programs.set(key, null);
            return { program: null, error: log };
        }
        this.programs.set(key, program);
        return { program, error: null };
    }

    register(vp: GlslViewportState): () => void {
        this.ensureObserver();
        this.viewports.add(vp);
        this.observer?.observe(vp.canvas);
        this.kick();
        return () => {
            this.observer?.unobserve(vp.canvas);
            this.viewports.delete(vp);
            if (this.viewports.size === 0 && this.rafId !== null) {
                cancelAnimationFrame(this.rafId);
                this.rafId = null;
            }
        };
    }

    private kick() {
        if (this.rafId !== null) return;
        let anyVisible = false;
        this.viewports.forEach((vp) => {
            if (vp.visible) anyVisible = true;
        });
        if (!anyVisible) return;
        this.lastTime = performance.now();
        this.rafId = requestAnimationFrame(this.tick);
    }

    private bindMesh(gl: WebGLRenderingContext, program: WebGLProgram, mesh: MeshBuffers) {
        const bindAttr = (name: string, buf: WebGLBuffer, size: number) => {
            const loc = gl.getAttribLocation(program, name);
            if (loc < 0) return;
            gl.bindBuffer(gl.ARRAY_BUFFER, buf);
            gl.enableVertexAttribArray(loc);
            gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
        };
        bindAttr('aPos', mesh.pos, 3);
        bindAttr('aNorm', mesh.norm, 3);
        bindAttr('aTan', mesh.tan, 3);
        bindAttr('aUv', mesh.uv, 2);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, mesh.idx);
    }

    private renderViewport(vp: GlslViewportState, elapsedSec: number, dt: number) {
        const gl = this.ensureContext();
        const off = this.offscreen;
        if (!gl || !off || !this.meshes) {
            vp.onError?.('WebGL không khả dụng.');
            return;
        }

        const rect = vp.canvas.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = Math.max(240, Math.round(rect.width * dpr));
        const h = Math.max(160, Math.round(rect.height * dpr));

        if (vp.canvas.width !== w || vp.canvas.height !== h) {
            vp.canvas.width = w;
            vp.canvas.height = h;
        }
        if (off.width !== w || off.height !== h) {
            off.width = w;
            off.height = h;
        }

        if (vp.mode !== 'quad' && !vp.dragging) {
            vp.yaw += dt * (vp.mode === 'plane' ? 0.14 : 0.35);
        }

        const uniformNames = Object.keys(vp.uniforms);
        const vertSrc = buildVertexSource(vp.mode, uniformNames, vp.vertexDisplace);
        const fragSrc = buildReadableFragmentSource(vp.fragmentBody, uniformNames);
        const { program, error } = this.compileProgram(vertSrc, fragSrc);
        if (!program) {
            vp.onError?.(error ?? 'Lỗi biên dịch GLSL');
            return;
        }
        vp.onError?.(null);

        gl.viewport(0, 0, w, h);
        gl.clearColor(0.035, 0.035, 0.043, 1.0);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

        const mesh = this.meshes[vp.mode];
        const aspect = w / h;
        const proj = mat4Perspective((42 * Math.PI) / 180, aspect, 0.1, 30);
        const camZ = vp.mode === 'plane' ? 3.3 : 3.15;
        const camY = vp.mode === 'plane' ? 1.15 : 0.0;
        const basePitch = vp.mode === 'plane' ? 0.52 : vp.mode === 'torus' ? 0.58 : 0.0;
        const view = mat4Multiply(
            mat4Translate(0, -camY * 0.55, -camZ),
            mat4RotateX(basePitch + vp.pitch),
        );
        const viewProj = mat4Multiply(proj, view);
        const model = mat4RotateY(vp.yaw);

        const lx = 0.65;
        const ly = 0.75;
        const lz = 0.58;
        const lLen = Math.hypot(lx, ly, lz);

        if (vp.mode === 'quad') {
            gl.disable(gl.DEPTH_TEST);
            gl.disable(gl.CULL_FACE);
        } else {
            gl.enable(gl.DEPTH_TEST);
            gl.depthFunc(gl.LEQUAL);
            if (vp.mode === 'plane') gl.disable(gl.CULL_FACE);
            else {
                gl.enable(gl.CULL_FACE);
                gl.cullFace(gl.BACK);
            }
        }

        if (vp.outlinePass && vp.mode !== 'quad') {
            const outVert = buildOutlineVertexSource(uniformNames, vp.vertexDisplace);
            const { program: outProg } = this.compileProgram(outVert, OUTLINE_FRAG);
            if (outProg) {
                gl.useProgram(outProg);
                this.bindMesh(gl, outProg, mesh);
                gl.uniformMatrix4fv(gl.getUniformLocation(outProg, 'uModel'), false, model);
                gl.uniformMatrix4fv(gl.getUniformLocation(outProg, 'uViewProj'), false, viewProj);
                gl.uniform1f(gl.getUniformLocation(outProg, 'uTime'), elapsedSec);
                const wVal = vp.outlinePass.widthUniform && vp.uniforms[vp.outlinePass.widthUniform] !== undefined
                    ? vp.uniforms[vp.outlinePass.widthUniform]
                    : vp.outlinePass.width;
                gl.uniform1f(gl.getUniformLocation(outProg, 'uOutlineWidth'), wVal);
                gl.uniform3fv(gl.getUniformLocation(outProg, 'uOutlineColor'), vp.outlinePass.color);
                for (const name of uniformNames) {
                    const loc = gl.getUniformLocation(outProg, name);
                    if (loc) gl.uniform1f(loc, vp.uniforms[name]);
                }
                gl.enable(gl.CULL_FACE);
                gl.cullFace(gl.FRONT);
                gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_SHORT, 0);
                gl.cullFace(gl.BACK);
            }
        }

        gl.useProgram(program);
        this.bindMesh(gl, program, mesh);
        gl.uniform1f(gl.getUniformLocation(program, 'uTime'), elapsedSec);
        gl.uniform2f(gl.getUniformLocation(program, 'uResolution'), w, h);
        gl.uniform3f(gl.getUniformLocation(program, 'uLightDir'), lx / lLen, ly / lLen, lz / lLen);
        gl.uniform3f(gl.getUniformLocation(program, 'uCameraPos'), 0, camY, camZ);
        if (vp.mode !== 'quad') {
            gl.uniformMatrix4fv(gl.getUniformLocation(program, 'uModel'), false, model);
            gl.uniformMatrix4fv(gl.getUniformLocation(program, 'uViewProj'), false, viewProj);
        }
        for (const name of uniformNames) {
            const loc = gl.getUniformLocation(program, name);
            if (loc) gl.uniform1f(loc, vp.uniforms[name]);
        }

        gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_SHORT, 0);

        const ctx2d = vp.canvas.getContext('2d');
        if (ctx2d) {
            ctx2d.drawImage(off, 0, 0, w, h);
        }
    }

    private tick = (now: number) => {
        this.rafId = null;
        if (typeof document !== 'undefined' && document.hidden) return;
        const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
        this.lastTime = now;
        const elapsed = (now - this.startTime) / 1000;

        let anyVisible = false;
        this.viewports.forEach((vp) => {
            if (!vp.visible) return;
            anyVisible = true;
            this.renderViewport(vp, elapsed, dt);
        });
        if (anyVisible) {
            this.rafId = requestAnimationFrame(this.tick);
        }
    };
}

export const glslRunner = new SharedGlslRunner();
