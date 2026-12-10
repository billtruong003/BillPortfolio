export interface DocTrack {
    id: string;
    name: string;
    short: string;
    description: string;
    color: string;
}

// Order here is the order of the tab bar and the /docs index — core Unity/Shader tracks first.
export const DOC_TRACKS: DocTrack[] = [
    {
        id: 'csharp',
        name: 'C#',
        short: 'C#',
        description: 'Ngôn ngữ chính của Unity. Đi từ biến, vòng lặp tới class, interface và delegate — mọi ví dụ đều lấy từ bài toán làm game.',
        color: '#9B4F96',
    },
    {
        id: 'hlsl',
        name: 'HLSL cho Unity',
        short: 'HLSL',
        description: 'Viết shader Unity 6 URP từ gốc: ShaderLab, vertex/fragment, UV, ánh sáng toon và kỹ thuật tối ưu GPU.',
        color: '#FFB84D',
    },
    {
        id: 'python',
        name: 'Python',
        short: 'Python',
        description: 'Ngôn ngữ gọn nhất để viết tool pipeline, tự động hóa xử lý asset và script cho Blender API.',
        color: '#3776AB',
    },
    {
        id: 'javascript',
        name: 'JavaScript & TypeScript',
        short: 'JS/TS',
        description: 'Nền tảng web cho công cụ nội bộ và game trình duyệt: từ biến, DOM tới async và kiểu dữ liệu TypeScript.',
        color: '#F7DF1E',
    },
    {
        id: 'algorithms',
        name: 'Giải thuật phỏng vấn',
        short: 'Giải thuật',
        description: 'Các bài toán cấu trúc dữ liệu hay gặp khi phỏng vấn kỹ sư game, giải bằng C# và Python.',
        color: '#2FB37A',
    },
];

export const getTrack = (id: string) => DOC_TRACKS.find((t) => t.id === id);
