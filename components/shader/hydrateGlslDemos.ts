import { getGlslDemo } from '@/lib/glsl-demos';
import { buildReadableFragmentSource, glslRunner, type GlslViewportState } from '@/lib/glsl-runner';

export function hydrateGlslDemos(root: HTMLElement): () => void {
    const cleanups: (() => void)[] = [];

    root.querySelectorAll<HTMLElement>('.glsl-embed[data-demo]').forEach((host) => {
        if (host.dataset.ready) return;
        const demoId = host.dataset.demo ?? '';
        const demo = getGlslDemo(demoId);
        if (!demo) return;
        host.dataset.ready = '1';

        const initialStep = Math.min(
            Math.max(0, Number.parseInt(host.dataset.step ?? '0', 10) || 0),
            demo.steps.length - 1,
        );
        let activeIdx = initialStep;

        host.innerHTML = '';

        const header = document.createElement('div');
        header.className = 'glsl-embed-head';
        const titleEl = document.createElement('span');
        titleEl.className = 'glsl-embed-title';
        titleEl.textContent = demo.title;
        const badgeEl = document.createElement('span');
        badgeEl.className = 'glsl-embed-badge';
        header.append(titleEl, badgeEl);
        host.appendChild(header);

        const stepBar = document.createElement('div');
        stepBar.className = 'glsl-embed-steps';
        const stepButtons: HTMLButtonElement[] = [];
        if (demo.steps.length > 1) {
            demo.steps.forEach((step, idx) => {
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.className = 'glsl-step-btn';
                btn.textContent = step.label;
                btn.addEventListener('click', () => applyStep(idx));
                stepBar.appendChild(btn);
                stepButtons.push(btn);
            });
            host.appendChild(stepBar);
        }

        const stage = document.createElement('div');
        stage.className = 'glsl-embed-stage';
        stage.style.height = `${demo.height ?? 260}px`;

        const canvas = document.createElement('canvas');
        canvas.className = 'glsl-embed-canvas';
        stage.appendChild(canvas);

        const errEl = document.createElement('div');
        errEl.className = 'glsl-embed-error';
        errEl.hidden = true;
        stage.appendChild(errEl);
        host.appendChild(stage);

        const captionEl = document.createElement('p');
        captionEl.className = 'glsl-embed-caption';
        host.appendChild(captionEl);

        const controlsEl = document.createElement('div');
        controlsEl.className = 'glsl-embed-controls';
        host.appendChild(controlsEl);

        const footer = document.createElement('div');
        footer.className = 'glsl-embed-footer';
        const toggleBtn = document.createElement('button');
        toggleBtn.type = 'button';
        toggleBtn.className = 'glsl-code-toggle';
        toggleBtn.textContent = 'Xem GLSL tương đương';
        const copyBtn = document.createElement('button');
        copyBtn.type = 'button';
        copyBtn.className = 'glsl-code-copy';
        copyBtn.textContent = 'Copy GLSL';
        copyBtn.hidden = true;
        footer.append(toggleBtn, copyBtn);
        host.appendChild(footer);

        const codePre = document.createElement('pre');
        codePre.className = 'glsl-code-drawer';
        codePre.hidden = true;
        const codeEl = document.createElement('code');
        codePre.appendChild(codeEl);
        host.appendChild(codePre);

        let currentSource = '';

        toggleBtn.addEventListener('click', () => {
            const nextOpen = codePre.hidden;
            codePre.hidden = !nextOpen;
            copyBtn.hidden = !nextOpen;
            toggleBtn.textContent = nextOpen ? 'Ẩn code GLSL' : 'Xem GLSL tương đương';
        });

        copyBtn.addEventListener('click', async () => {
            try {
                await navigator.clipboard.writeText(currentSource);
                copyBtn.textContent = 'Đã copy';
            } catch {
                copyBtn.textContent = 'Không copy được';
            }
            setTimeout(() => {
                copyBtn.textContent = 'Copy GLSL';
            }, 1400);
        });

        const vp: GlslViewportState = {
            canvas,
            mode: demo.mode,
            fragmentBody: demo.steps[initialStep].fragment,
            vertexDisplace: demo.steps[initialStep].vertexDisplace,
            uniforms: {},
            outlinePass: demo.steps[initialStep].outlinePass,
            yaw: 0.45,
            pitch: 0.15,
            dragging: false,
            visible: true,
            onError: (msg) => {
                errEl.hidden = !msg;
                errEl.textContent = msg ?? '';
            },
        };

        let lastX = 0;
        let lastY = 0;
        const onPointerDown = (e: PointerEvent) => {
            if (vp.mode === 'quad') return;
            vp.dragging = true;
            lastX = e.clientX;
            lastY = e.clientY;
            canvas.setPointerCapture(e.pointerId);
        };
        const onPointerMove = (e: PointerEvent) => {
            if (!vp.dragging) return;
            const dx = e.clientX - lastX;
            const dy = e.clientY - lastY;
            lastX = e.clientX;
            lastY = e.clientY;
            vp.yaw += dx * 0.012;
            vp.pitch = Math.max(-1.1, Math.min(1.1, vp.pitch + dy * 0.01));
        };
        const onPointerUp = () => {
            vp.dragging = false;
        };
        canvas.addEventListener('pointerdown', onPointerDown);
        canvas.addEventListener('pointermove', onPointerMove);
        canvas.addEventListener('pointerup', onPointerUp);
        canvas.addEventListener('pointercancel', onPointerUp);

        function applyStep(idx: number) {
            activeIdx = idx;
            const step = demo!.steps[idx];
            vp.mode = step.mode ?? demo!.mode;
            vp.fragmentBody = step.fragment;
            vp.vertexDisplace = step.vertexDisplace;
            vp.outlinePass = step.outlinePass;
            vp.uniforms = {};
            const uniformNames: string[] = [];

            controlsEl.innerHTML = '';
            if (step.uniforms && step.uniforms.length > 0) {
                controlsEl.hidden = false;
                for (const u of step.uniforms) {
                    vp.uniforms[u.name] = u.value;
                    uniformNames.push(u.name);
                    const row = document.createElement('label');
                    row.className = 'glsl-slider-row';
                    const nameSpan = document.createElement('span');
                    nameSpan.className = 'glsl-slider-label';
                    nameSpan.textContent = u.label;
                    const input = document.createElement('input');
                    input.type = 'range';
                    input.min = String(u.min);
                    input.max = String(u.max);
                    input.step = String(u.step);
                    input.value = String(u.value);
                    const valSpan = document.createElement('span');
                    valSpan.className = 'glsl-slider-val';
                    valSpan.textContent = u.value.toFixed(u.step < 0.01 ? 3 : u.step < 1 ? 2 : 0);
                    input.addEventListener('input', () => {
                        const v = Number.parseFloat(input.value);
                        vp.uniforms[u.name] = v;
                        valSpan.textContent = v.toFixed(u.step < 0.01 ? 3 : u.step < 1 ? 2 : 0);
                    });
                    row.append(nameSpan, input, valSpan);
                    controlsEl.appendChild(row);
                }
            } else {
                controlsEl.hidden = true;
            }

            badgeEl.textContent = vp.mode === 'quad' ? 'WEBGL · 2D QUAD' : `WEBGL · 3D ${vp.mode.toUpperCase()} (KÉO XOAY)`;
            canvas.style.cursor = vp.mode === 'quad' ? 'default' : 'grab';
            captionEl.textContent = step.caption ?? '';
            captionEl.hidden = !step.caption;

            stepButtons.forEach((b, i) => {
                b.setAttribute('aria-pressed', String(i === activeIdx));
            });

            currentSource = buildReadableFragmentSource(step.fragment, uniformNames);
            codeEl.textContent = currentSource;
        }

        applyStep(initialStep);
        const unregister = glslRunner.register(vp);
        cleanups.push(() => {
            unregister();
            canvas.removeEventListener('pointerdown', onPointerDown);
            canvas.removeEventListener('pointermove', onPointerMove);
            canvas.removeEventListener('pointerup', onPointerUp);
            canvas.removeEventListener('pointercancel', onPointerUp);
        });
    });

    return () => {
        cleanups.forEach((fn) => fn());
    };
}
