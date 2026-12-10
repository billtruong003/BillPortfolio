---
title: "Procedural Noise trong HLSL: Hash 2D, Value Noise, FBM và Voronoi"
description: "Tự viết procedural noise không cần texture trong HLSL: tránh bẫy FP16 mobile với Hash 2D, nội suy Hermite cho Value Noise, chồng tầng FBM 4 octave, Voronoi Cellular cho caustics và cân đo ALU vs texture fetch."
section: "Hiệu ứng & Procedural"
order: 21
tags: ["shader", "noise", "fbm", "voronoi", "procedural"]
---

Chào anh em, từ bài này tụi mình chính thức sang chương **Hiệu ứng & Procedural**. Trong game, có vô số thứ cần đến sự ngẫu nhiên có tổ chức: đám mây trôi, vết cháy xém dissolve, vệt sáng lung linh dưới đáy hồ (water caustics), mặt đá nứt nẻ hay làn khói lửa.

Thay vì lúc nào cũng phải vẽ một đống texture noise rồi nhét vào project làm phình dung lượng build, anh em hoàn toàn có thể sinh trực tiếp mọi loại vân nhiễu ngay trong Fragment Shader chỉ bằng vài chục dòng toán học. Bài này tụi mình đi đúng 4 nấc thang từ gốc đến ngọn: **Hash 2D -> Value Noise -> FBM -> Voronoi**.

## Bước 1: Hash 2D và cái bẫy `sin()` trên GPU Mobile

HLSL không có hàm `Random.Range()` như C#, vì GPU cần tính cùng một tọa độ UV luôn cho ra đúng một con số nhất quán ở mọi khung hình (deterministic). Hàm làm nhiệm vụ biến một tọa độ lưới `float2` thành một số giả ngẫu nhiên trong `[0, 1)` gọi là **Hash 2D**.

Trên mạng anh em sẽ thấy công thức kinh điển này xuất hiện khắp nơi:

```hlsl
// Công thức kinh điển dùng sin(), dễ lỗi sọc trên GPU mobile FP16
float Hash21_Sin(float2 p)
{
    return frac(sin(dot(p, float2(12.9898, 78.233))) * 43758.5453);
}
```

Cẩn thận nhé: công thức dùng `sin` nhân hằng số lớn `43758.5453` chạy rất ổn trên PC (FP32), nhưng khi build lên nhiều dòng GPU mobile (Adreno, Mali) vốn tối ưu hàm lượng giác ở độ chính xác thấp, giá trị `sin` dễ mất độ phân giải thập phân và tạo ra các dải sọc lặp rất lộ.

Giải pháp thay thế vừa nhanh hơn vừa ổn định trên mọi máy là **Dot-Fract Hash** (của Dave Hoskins), hoàn toàn không dùng `sin`:

```hlsl
float Hash21(float2 p)
{
    p = frac(p * float2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return frac(p.x * p.y);
}
```

Khi chia UV thành các ô vuông bằng `floor(uv * _Scale)` rồi ném tọa độ ô vào `Hash21`, mỗi ô sẽ nhận một độ xám ngẫu nhiên độc lập giống hệt màn hình nhiễu TV cổ điển. Kéo thử `_Scale` ở bước 1 bên dưới:

<div class="glsl-embed" data-demo="hlsl-21-noise-voronoi" data-step="0"></div>

## Bước 2: Value Noise mượt mà với đường cong Hermite

Các ô vuông rời rạc ở bước 1 còn quá gắt. Muốn biến nó thành một trường nhiễu liên tục mượt mà (**Value Noise**), ta lấy giá trị Hash ở **4 góc của ô lưới** bao quanh pixel hiện tại (`(0,0)`, `(1,0)`, `(0,1)`, `(1,1)`), rồi nội suy song tuyến theo phần thập phân `f = frac(p)`.

Tuy nhiên, nếu dùng thẳng `f` tuyến tính để `lerp`, ranh giới giữa các ô vẫn sẽ hằn lên vết gãy chữ thập khó chịu vì đạo hàm bị đứt đoạn ở mốc `0` và `1`. Bẻ cong `f` bằng hàm đa thức **Hermite** `f = f * f * (3.0 - 2.0 * f)` sẽ làm tốc độ biến thiên bằng `0` ở cả hai đầu ô, xóa sạch đường nối lưới:

```hlsl
float ValueNoise(float2 p)
{
    float2 i = floor(p);
    float2 f = frac(p);

    // Đường cong Hermite mượt (tương đương smoothstep(0, 1, f))
    f = f * f * (3.0 - 2.0 * f);

    float a = Hash21(i);
    float b = Hash21(i + float2(1.0, 0.0));
    float c = Hash21(i + float2(0.0, 1.0));
    float d = Hash21(i + float2(1.0, 1.0));

    return lerp(lerp(a, b, f.x), lerp(c, d, f.x), f.y);
}
```

Nhìn bước 2 bên dưới: chỉ cần thêm 4 lần đọc Hash và nội suy Hermite là mảng ô vuông thô ráp đã chảy thành những gợn mây êm dịu.

<div class="glsl-embed" data-demo="hlsl-21-noise-voronoi" data-step="1"></div>

## Bước 3: Fractal Brownian Motion (FBM 4 Octave)

Value Noise đơn lẻ nhìn vẫn hơi tròn trĩnh và thiếu chi tiết nhỏ li ti kiểu tự nhiên. Ngoài đời thật, một đám mây hay dãy núi luôn gồm các khối hình lớn, chồng lên đó là những gờ nhỏ hơn, rồi trên các gờ lại có chi tiết vụn nhỏ hơn nữa.

Kỹ thuật cộng chồng nhiều lớp noise như vậy gọi là **FBM (Fractal Brownian Motion)**. Qua mỗi vòng lặp (mỗi tầng gọi là một **octave**):

- Nhân tần số (UV) lên xấp xỉ gấp đôi (`lacunarity`, thường chọn `2.03` thay vì đúng `2.0` để tránh các ô lưới trùng khớp nhau theo chu kỳ).
- Giảm biên độ (độ ảnh hưởng) xuống một nửa (`gain = 0.5`).

```hlsl
float FBM(float2 p)
{
    float value = 0.0;
    float amplitude = 0.5;

    [unroll]
    for (int i = 0; i < 4; i++)
    {
        value += amplitude * ValueNoise(p);
        p *= 2.03;
        amplitude *= 0.5;
    }
    return value;
}
```

Thêm thuộc tính `[unroll]` trước vòng lặp cố định 4 lần giúp trình biên dịch HLSL trải phẳng vòng lặp, tránh chi phí điều khiển nhánh trên GPU. Xem thành quả FBM 4 octave ở bước 3: vân sáng tối có ngay chiều sâu hữu cơ dùng rất đẹp cho mây, sương mù, lửa và mặt nạ dissolve.

<div class="glsl-embed" data-demo="hlsl-21-noise-voronoi" data-step="2"></div>

## Bước 4: Voronoi Cellular cho Caustics nước và vết nứt

Khác với Value Noise nội suy độ sáng, **Voronoi** (hay Worley / Cellular Noise) hoạt động theo tư duy hình học:

1. Chia mặt phẳng thành lưới ô vuông.
2. Trong mỗi ô, sinh ra một **điểm hạt (feature point)** nằm ở vị trí ngẫu nhiên bằng hàm `Hash22` trả về `float2`. Anh em có thể cho điểm hạt này đung đưa theo `sin(_Time.y + 6.2831 * offset)` để vân tự chuyển động sống động.
3. Tại pixel hiện tại, duyệt qua **9 ô lân cận** (từ `-1` đến `+1` theo cả `x` và `y`) để đo khoảng cách tới điểm hạt gần nhất (`minDist`).

```hlsl
float2 Hash22(float2 p)
{
    float3 p3 = frac(float3(p.xyx) * float3(0.1031, 0.1030, 0.0973));
    p3 += dot(p3, p3.yzx + 33.33);
    return frac((p3.xx + p3.yz) * p3.zy);
}

float Voronoi(float2 uv, float time)
{
    float2 i = floor(uv);
    float2 f = frac(uv);
    float minDist = 8.0;

    [unroll]
    for (int y = -1; y <= 1; y++)
    {
        [unroll]
        for (int x = -1; x <= 1; x++)
        {
            float2 neighbor = float2(x, y);
            float2 pointOffset = Hash22(i + neighbor);
            pointOffset = 0.5 + 0.45 * sin(time * 1.4 + 6.2831 * pointOffset);

            float dist = length(neighbor + pointOffset - f);
            minDist = min(minDist, dist);
        }
    }
    return minDist;
}
```

Khi nâng `minDist` lên lũy thừa (ví dụ `pow(minDist, 1.6)`), phần tâm tế bào tối xuống còn các đường ranh giới nối giữa các ô bừng sáng thành mạng lưới y hệt **ánh nắng khúc xạ dưới đáy hồ bơi (water caustics)**, hoặc đảo ngược lại là ra vân vảy rồng, tổ ong và đất nứt cực kỳ thuyết phục:

<div class="glsl-embed" data-demo="hlsl-21-noise-voronoi" data-step="3"></div>

## Cân đo hiệu năng trên Mobile: ALU Procedural vs Texture Fetch

Đừng thấy procedural không tốn texture mà lạm dụng nhét FBM 6 octave hay Voronoi vào mọi pixel của toàn màn hình game mobile nhé. Anh em nên cân nhắc hai mặt rất thực tế sau:

| Phương pháp | Ưu điểm | Nhược điểm trên Mobile |
|---|---|---|
| **Procedural Noise (ALU)** | Không tốn RAM/VRAM, phóng to vô tận không vỡ nét, thay đổi hình dạng động cực linh hoạt | Tốn nhiều lệnh toán học (ALU); riêng Voronoi 3x3 gọi `length()` 9 lần mỗi pixel, FBM 4 octave gọi 16 lần Hash mỗi pixel |
| **Bake sẵn Texture Noise (256x256 hoặc 512x512)** | Đọc 1 lệnh `SAMPLE_TEXTURE2D` siêu nhẹ, dễ gộp 3 loại noise khác nhau vào 3 kênh R, G, B (channel packing) | Tốn băng thông bộ nhớ (texture bandwidth) và dễ lộ vết lặp nếu tiling nhỏ |

**Kinh nghiệm thực chiến của Bill**:
- Dùng **Procedural trực tiếp** khi cần biến đổi hạt động theo thời gian không lặp (như Voronoi caustics chảy biến hình), khi làm prototype nhanh, hoặc trên vật thể chiếm diện tích màn hình nhỏ.
- Dùng **Texture bake sẵn + cuộn UV 2 lớp** (kênh R lưu FBM, kênh G lưu Voronoi, kênh B lưu Perlin) cho các hiệu ứng phủ kín màn hình như mặt biển rộng, sương mù, hoặc khi target 60 FPS ổn định trên máy Android tầm trung.

Anh em có thể xem cách mình kết hợp cả vân Voronoi động lẫn cuộn UV tối ưu trong dự án thực tế ở bài [Shader Stylized Water trong URP](/lab/shader-stylized-water-urp). Còn trong lộ trình HLSL này, tụi mình sẽ lấy ngay tấm bản đồ FBM vừa tạo để làm hiệu ứng tan biến bốc cháy cực ngầu ở bài kế tiếp: [Dissolve và Alpha Clip với viền cháy HDR](/docs/hlsl/dissolve-va-alpha-clip)!
