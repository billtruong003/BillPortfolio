export interface DocTrack {
    id: string;
    name: string;
    short: string;
    description: string;
    color: string;
}

// Ordered with core Unity/Shader tracks first, followed by full multi-language SEO tracks.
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
        description: 'Viết shader Unity 6 URP 17 từ gốc tới production: ánh sáng, Fresnel, Normal Map, Noise, SDF, Outline và Render Graph kèm live WebGL.',
        color: '#FFB84D',
    },
    {
        id: 'glsl',
        name: 'GLSL & WebGL Shader',
        short: 'GLSL',
        description: 'Học shader GLSL chạy thẳng trên trình duyệt: UV, lighting, procedural noise, SDF, đối chiếu trực tiếp với HLSL.',
        color: '#38BDF8',
    },
    {
        id: 'cpp',
        name: 'C++ cho Game & Hiệu năng',
        short: 'C++',
        description: 'C++ hiện đại từ cơ bản tới tối ưu bộ nhớ: con trỏ, reference, RAII, smart pointer, STL, move semantics và tư duy engine.',
        color: '#60A5FA',
    },
    {
        id: 'python',
        name: 'Python thực dụng',
        short: 'Python',
        description: 'Python gọn nhẹ cho lập trình cơ bản, viết tool tự động hóa pipeline, xử lý file, dữ liệu và script cho Blender API.',
        color: '#3776AB',
    },
    {
        id: 'javascript',
        name: 'JavaScript & TypeScript',
        short: 'JS/TS',
        description: 'Nền tảng web hiện đại cho công cụ nội bộ và game trình duyệt: từ biến, DOM, async/await tới hệ kiểu TypeScript.',
        color: '#F7DF1E',
    },
    {
        id: 'algorithms',
        name: 'Giải thuật & Cấu trúc dữ liệu',
        short: 'Giải thuật',
        description: 'Hệ thống bài toán cấu trúc dữ liệu và giải thuật phỏng vấn kỹ sư phần mềm & game, minh họa song song bằng C# và Python.',
        color: '#2FB37A',
    },
    {
        id: 'git',
        name: 'Git & Workflow thực chiến',
        short: 'Git',
        description: 'Làm chủ Git trong dự án thật: branch, merge, rebase, gỡ conflict, stash, bisect, reflog cứu code và Git LFS cho Unity.',
        color: '#F97316',
    },
    {
        id: 'sql',
        name: 'SQL & Cơ sở dữ liệu',
        short: 'SQL',
        description: 'Truy vấn SQL thực chiến từ SELECT, JOIN, CTE, Window Functions tới đánh Index, ACID và thiết kế bảng cho game backend.',
        color: '#A78BFA',
    },
];

export const getTrack = (id: string) => DOC_TRACKS.find((t) => t.id === id);
