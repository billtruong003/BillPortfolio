'use client';
import { useEffect, useState } from 'react';

/**
 * Enables lightweight raw-Three.js WebGL whenever hardware WebGL is available.
 * Only skips pure software renderers (SwiftShader/llvmpipe used by headless Lighthouse)
 * so desktop, split-pane, and mobile hardware browsers render the real 3D hologram cleanly.
 */
export const useLive3D = () => {
    const [live, setLive] = useState(false);

    useEffect(() => {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

        const canvas = document.createElement('canvas');
        const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
        if (!gl) return;

        const info = gl.getExtension('WEBGL_debug_renderer_info');
        const renderer = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : '';
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        if (/swiftshader|llvmpipe|mesa offscreen/i.test(renderer)) return;

        setLive(true);
    }, []);

    return live;
};
