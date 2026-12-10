export type GlslMeshMode = 'quad' | 'sphere' | 'torus' | 'plane';

export interface GlslUniformDef {
    name: string;
    label: string;
    min: number;
    max: number;
    step: number;
    value: number;
}

export interface GlslOutlinePass {
    width: number;
    color: [number, number, number];
    widthUniform?: string;
}

export interface GlslStepDef {
    label: string;
    caption?: string;
    mode?: GlslMeshMode;
    fragment: string;
    vertexDisplace?: string;
    uniforms?: GlslUniformDef[];
    outlinePass?: GlslOutlinePass;
}

export interface GlslDemoDef {
    title: string;
    mode: GlslMeshMode;
    height?: number;
    steps: GlslStepDef[];
}
