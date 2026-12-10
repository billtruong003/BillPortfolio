import type { GlslDemoDef } from './types';
import { BASICS_DEMOS } from './basics';
import { LIGHTING_DEMOS } from './lighting';
import { PROCEDURAL_DEMOS } from './procedural';
import { LAB_DEMOS } from './lab';

export type { GlslDemoDef, GlslMeshMode, GlslStepDef, GlslUniformDef } from './types';

export const GLSL_DEMOS: Record<string, GlslDemoDef> = {
    ...BASICS_DEMOS,
    ...LIGHTING_DEMOS,
    ...PROCEDURAL_DEMOS,
    ...LAB_DEMOS,
};

export function getGlslDemo(id: string): GlslDemoDef | undefined {
    return GLSL_DEMOS[id];
}
