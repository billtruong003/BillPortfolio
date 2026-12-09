'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { getAssetPath } from '@/lib/utils';

const VERTEX_SHADER = /* glsl */ `
varying vec3 vNormal;
varying vec3 vViewPosition;

void main() {
  vNormal = normalize(normalMatrix * normal);
  vec4 modelPosition = modelMatrix * vec4(position, 1.0);
  vec4 viewPosition = viewMatrix * modelPosition;
  vViewPosition = -viewPosition.xyz;
  gl_Position = projectionMatrix * viewPosition;
}
`;

// Preserves the iconic b06bfde deep-bronze + burning amber Fresnel hologram look without R3F/Drei overhead
const FRAGMENT_SHADER = /* glsl */ `
uniform float uTime;
uniform vec3 uColor;
uniform vec3 uRimColor;

varying vec3 vNormal;
varying vec3 vViewPosition;

void main() {
  vec3 normal = normalize(vNormal);
  vec3 viewDir = normalize(vViewPosition);

  float scanline = sin(gl_FragCoord.y * 0.1 - uTime * 2.0);
  scanline = smoothstep(0.4, 0.6, scanline);

  float fresnel = dot(viewDir, normal);
  fresnel = clamp(1.0 - fresnel, 0.0, 1.0);
  fresnel = pow(fresnel, 2.45);

  vec3 finalColor = mix(uColor, uRimColor, fresnel);
  finalColor += uRimColor * scanline * 0.055;

  float alpha = 0.86 + (fresnel * 0.14);
  gl_FragColor = vec4(finalColor, alpha);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

export const Hero3D = ({ onReady }: { onReady?: () => void }) => {
    const containerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const container = containerRef.current;
        if (!container) return;

        let disposed = false;
        let rafId = 0;
        let inView = true;

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(
            30,
            Math.max(container.clientWidth, 1) / Math.max(container.clientHeight, 1),
            0.1,
            50
        );
        camera.position.set(0, 0, 4.55);

        let renderer: THREE.WebGLRenderer;
        try {
            renderer = new THREE.WebGLRenderer({
                alpha: true,
                antialias: true,
                powerPreference: 'high-performance',
                stencil: false,
            });
        } catch {
            return;
        }

        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
        renderer.setSize(Math.max(container.clientWidth, 1), Math.max(container.clientHeight, 1));
        renderer.domElement.style.width = '100%';
        renderer.domElement.style.height = '100%';
        renderer.domElement.style.display = 'block';
        container.appendChild(renderer.domElement);

        const material = new THREE.ShaderMaterial({
            vertexShader: VERTEX_SHADER,
            fragmentShader: FRAGMENT_SHADER,
            transparent: true,
            side: THREE.FrontSide,
            depthWrite: true,
            blending: THREE.NormalBlending,
            uniforms: {
                uTime: { value: 0 },
                uColor: { value: new THREE.Color('#2A1805') },
                uRimColor: { value: new THREE.Color('#FFB84D') },
            },
        });

        const pivot = new THREE.Group();
        scene.add(pivot);

        const geometries: THREE.BufferGeometry[] = [];
        let isDragging = false;
        let lastX = 0;
        let lastY = 0;
        let targetRotY = -0.18;
        let targetRotX = 0;
        let currentRotY = -0.18;
        let currentRotX = 0;

        const onPointerDown = (e: PointerEvent) => {
            isDragging = true;
            lastX = e.clientX;
            lastY = e.clientY;
            container.setPointerCapture(e.pointerId);
        };
        const onPointerMove = (e: PointerEvent) => {
            if (!isDragging) return;
            targetRotY += (e.clientX - lastX) * 0.009;
            targetRotX = Math.max(-0.4, Math.min(0.4, targetRotX + (e.clientY - lastY) * 0.006));
            lastX = e.clientX;
            lastY = e.clientY;
        };
        const onPointerUp = (e: PointerEvent) => {
            isDragging = false;
            if (container.hasPointerCapture(e.pointerId)) {
                container.releasePointerCapture(e.pointerId);
            }
        };

        container.addEventListener('pointerdown', onPointerDown);
        container.addEventListener('pointermove', onPointerMove);
        container.addEventListener('pointerup', onPointerUp);
        container.addEventListener('pointercancel', onPointerUp);

        let resizeRaf = 0;
        const onResize = () => {
            if (!container || disposed) return;
            const w = Math.max(container.clientWidth, 1);
            const h = Math.max(container.clientHeight, 1);
            camera.aspect = w / h;
            camera.updateProjectionMatrix();
            renderer.setSize(w, h);
            renderer.render(scene, camera);
        };
        const resizeObserver = new ResizeObserver(() => {
            window.cancelAnimationFrame(resizeRaf);
            resizeRaf = window.requestAnimationFrame(onResize);
        });
        resizeObserver.observe(container);

        const intersectionObserver = new IntersectionObserver(([entry]) => {
            inView = entry.isIntersecting;
        });
        intersectionObserver.observe(container);

        const loadModel = () => {
            if (disposed) return;
            const loader = new GLTFLoader();
            loader.load(
                getAssetPath('/models/hero-model.glb'),
                (gltf) => {
                    if (disposed) return;
                    const root = gltf.scene;
                    const box = new THREE.Box3().setFromObject(root);
                    const size = box.getSize(new THREE.Vector3());
                    const center = box.getCenter(new THREE.Vector3());
                    const maxDim = Math.max(size.x, size.y, size.z, 0.001);
                    const scale = 2.65 / maxDim;

                    root.position.set(-center.x * scale, -center.y * scale, -center.z * scale);
                    root.scale.setScalar(scale);

                    root.traverse((obj) => {
                        if ((obj as THREE.Mesh).isMesh) {
                            const mesh = obj as THREE.Mesh;
                            mesh.material = material;
                            geometries.push(mesh.geometry);
                        }
                    });

                    pivot.add(root);
                    onResize();
                    onReady?.();
                },
                undefined,
                () => {
                    // Poster image stays visible if GLB fails to load
                }
            );
        };

        const idleWin = window as Window & {
            requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
            cancelIdleCallback?: (id: number) => void;
        };
        let cancelIdle: () => void;
        if (idleWin.requestIdleCallback) {
            const id = idleWin.requestIdleCallback(loadModel, { timeout: 250 });
            cancelIdle = () => idleWin.cancelIdleCallback?.(id);
        } else {
            const id = window.setTimeout(loadModel, 40);
            cancelIdle = () => window.clearTimeout(id);
        }

        const clock = new THREE.Clock();
        const tick = () => {
            if (disposed) return;
            rafId = window.requestAnimationFrame(tick);
            if (!inView || document.hidden) return;

            const delta = Math.min(clock.getDelta(), 0.05);
            const elapsed = clock.elapsedTime;
            material.uniforms.uTime.value = elapsed;

            if (!isDragging) {
                targetRotY += delta * 0.24;
            }
            currentRotY += (targetRotY - currentRotY) * 0.08;
            currentRotX += (targetRotX - currentRotX) * 0.08;

            pivot.rotation.y = currentRotY;
            pivot.rotation.x = currentRotX;
            pivot.position.y = Math.sin(elapsed * 1.6) * 0.06;

            renderer.render(scene, camera);
        };
        rafId = window.requestAnimationFrame(tick);

        return () => {
            disposed = true;
            window.cancelAnimationFrame(rafId);
            window.cancelAnimationFrame(resizeRaf);
            cancelIdle();
            resizeObserver.disconnect();
            intersectionObserver.disconnect();
            container.removeEventListener('pointerdown', onPointerDown);
            container.removeEventListener('pointermove', onPointerMove);
            container.removeEventListener('pointerup', onPointerUp);
            container.removeEventListener('pointercancel', onPointerUp);
            for (const g of geometries) g.dispose();
            material.dispose();
            renderer.dispose();
            if (renderer.domElement.parentNode === container) {
                container.removeChild(renderer.domElement);
            }
        };
    }, [onReady]);

    return (
        <div
            ref={containerRef}
            className="w-full h-full cursor-grab active:cursor-grabbing relative z-10 touch-pan-y"
        />
    );
};
