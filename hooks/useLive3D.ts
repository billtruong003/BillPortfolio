'use client';
import { useEffect, useState } from 'react';

/**
 * Enables lightweight raw-Three.js WebGL whenever the browser provides a WebGL context.
 * Because Hero3D and LiveBackground run on lean raw Three.js (no R3F/Drei overhead),
 * they run smoothly across desktop GPUs, mobile devices, and embedded webviews alike.
 */
export const useLive3D = () => {
    const [live, setLive] = useState(false);

    useEffect(() => {
        const canvas = document.createElement('canvas');
        const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
        if (!gl) return;
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        setLive(true);
    }, []);

    return live;
};
