'use client';

import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useLive3D } from '@/hooks/useLive3D';

function createSoftDotTexture(): THREE.CanvasTexture {
    const size = 64;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d')!;
    const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
    grad.addColorStop(0.35, 'rgba(255, 255, 255, 0.78)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
}

/** Ultra-fine circular Three.js starfield matching b06bfde's deep space feel. */
export const LiveBackground = () => {
    const live = useLive3D();
    const hostRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!live || !hostRef.current) return;
        const container = hostRef.current;

        let disposed = false;
        let rafId = 0;
        const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        let renderer: THREE.WebGLRenderer;
        try {
            renderer = new THREE.WebGLRenderer({
                alpha: true,
                antialias: false,
                powerPreference: 'high-performance',
            });
        } catch {
            return;
        }

        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(65, window.innerWidth / Math.max(window.innerHeight, 1), 0.1, 100);
        camera.position.set(0, 0, 1.35);

        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
        renderer.setSize(window.innerWidth, window.innerHeight);
        renderer.domElement.style.width = '100%';
        renderer.domElement.style.height = '100%';
        renderer.domElement.style.display = 'block';
        container.appendChild(renderer.domElement);

        const count = window.innerWidth > 768 ? 2800 : 1200;
        const positions = new Float32Array(count * 3);
        const radius = 1.9;
        for (let i = 0; i < count; i++) {
            const r = radius * Math.cbrt(Math.random());
            const theta = Math.random() * Math.PI * 2;
            const phi = Math.acos(2 * Math.random() - 1);
            positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
            positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
            positions[i * 3 + 2] = r * Math.cos(phi);
        }

        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));

        const sprite = createSoftDotTexture();
        const material = new THREE.PointsMaterial({
            color: '#FFB84D',
            map: sprite,
            size: 0.011,
            sizeAttenuation: true,
            transparent: true,
            opacity: 0.65,
            alphaTest: 0.01,
            depthWrite: false,
        });

        const points = new THREE.Points(geometry, material);
        points.rotation.z = Math.PI / 4;
        scene.add(points);

        const onResize = () => {
            if (disposed) return;
            camera.aspect = window.innerWidth / Math.max(window.innerHeight, 1);
            camera.updateProjectionMatrix();
            renderer.setSize(window.innerWidth, window.innerHeight);
            renderer.render(scene, camera);
        };
        window.addEventListener('resize', onResize);

        if (reducedMotion) {
            renderer.render(scene, camera);
        } else {
            const clock = new THREE.Clock();
            const tick = () => {
                if (disposed) return;
                rafId = window.requestAnimationFrame(tick);
                if (document.hidden) return;
                const dt = Math.min(clock.getDelta(), 0.08);
                points.rotation.x -= dt / 16;
                points.rotation.y -= dt / 22;
                renderer.render(scene, camera);
            };
            rafId = window.requestAnimationFrame(tick);
        }

        return () => {
            disposed = true;
            window.cancelAnimationFrame(rafId);
            window.removeEventListener('resize', onResize);
            geometry.dispose();
            material.dispose();
            sprite.dispose();
            renderer.dispose();
            if (renderer.domElement.parentNode === container) {
                container.removeChild(renderer.domElement);
            }
        };
    }, [live]);

    return <div ref={hostRef} aria-hidden className="fixed inset-0 z-0 pointer-events-none opacity-80" />;
};
