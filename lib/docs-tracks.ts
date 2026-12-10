export interface DocTrack {
    id: string;
    name: string;
    short: string;
    description: string;
    color: string;
}

// Focused Unity engineering tracks: C# and HLSL for URP.
export const DOC_TRACKS: DocTrack[] = [
    {
        id: 'csharp',
        name: 'C# cho Unity',
        short: 'C#',
        description: 'Nền tảng C# thực dụng cho người làm game Unity: từ kiểu dữ liệu, struct/class tới interface, LINQ và event.',
        color: '#9B4F96',
    },
    {
        id: 'hlsl',
        name: 'HLSL cho Unity URP',
        short: 'HLSL',
        description: 'Viết shader Unity 6 URP từ gốc: ShaderLab, SRP Batcher, UV, ánh sáng toon và kỹ thuật tối ưu GPU.',
        color: '#FFB84D',
    },
];

export const getTrack = (id: string) => DOC_TRACKS.find((t) => t.id === id);
