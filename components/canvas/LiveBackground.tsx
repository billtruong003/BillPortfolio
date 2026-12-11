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
    grad.addColorStop(0.35, 'rgba(255, 255, 255, 0.8)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
}

/**
 * Exact b06bfde moving starfield in lean raw Three.js:
 * diagonal outer group tilt (PI/4), continuous x/y drift (-dt/15, -dt/20),
 * 4000 fine circular crisp-white stars on desktop (1500 mobile) so the warm
 * amber 3D hologram glows and pops with clean figure-ground contrast.
 */
export const LiveBackground = () => {
    const live = useLive3D();
    const hostRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!live || !hostRef.current) return;
        const container = hostRef.current;

        let disposed = false;
        let rafId = 0;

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
        const camera = new THREE.PerspectiveCamera(75, window.innerWidth / Math.max(window.innerHeight, 1), 0.1, 100);
        camera.position.set(0, 0, 1);

        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setSize(window.innerWidth, window.innerHeight);
        renderer.domElement.style.width = '100%';
        renderer.domElement.style.height = '100%';
        renderer.domElement.style.display = 'block';
        container.appendChild(renderer.domElement);

        const count = window.innerWidth > 768 ? 4000 : 1500;
        const positions = new Float32Array(count * 3);
        const radius = 1.8;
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
            color: '#F5F8FF',
            map: sprite,
            size: 0.0052,
            sizeAttenuation: true,
            transparent: true,
            opacity: 0.78,
            alphaTest: 0.01,
            depthWrite: false,
        });

        const group = new THREE.Group();
        group.rotation.z = Math.PI / 4;

        const points = new THREE.Points(geometry, material);
        points.frustumCulled = false;
        group.add(points);
        scene.add(group);

        let targetMouseX = 0;
        let targetMouseY = 0;
        const onPointerMove = (e: PointerEvent) => {
            targetMouseX = ((e.clientX / Math.max(window.innerWidth, 1)) - 0.5) * 0.06;
            targetMouseY = -((e.clientY / Math.max(window.innerHeight, 1)) - 0.5) * 0.06;
        };
        window.addEventListener('pointermove', onPointerMove, { passive: true });

        const onResize = () => {
            if (disposed) return;
            camera.aspect = window.innerWidth / Math.max(window.innerHeight, 1);
            camera.updateProjectionMatrix();
            renderer.setSize(window.innerWidth, window.innerHeight);
        };
        window.addEventListener('resize', onResize);

        const clock = new THREE.Clock();
        const tick = () => {
            if (disposed) return;
            rafId = window.requestAnimationFrame(tick);
            if (document.hidden) return;
            const dt = Math.min(clock.getDelta(), 0.1);
            points.rotation.x -= dt / 15;
            points.rotation.y -= dt / 20;
            group.position.x += (targetMouseX - group.position.x) * 0.03;
            group.position.y += (targetMouseY - group.position.y) * 0.03;
            renderer.render(scene, camera);
        };
        rafId = window.requestAnimationFrame(tick);

        return () => {
            disposed = true;
            window.cancelAnimationFrame(rafId);
            window.removeEventListener('pointermove', onPointerMove);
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

    return <div ref={hostRef} aria-hidden className="fixed inset-0 z-0 pointer-events-none opacity-75" />;
};
