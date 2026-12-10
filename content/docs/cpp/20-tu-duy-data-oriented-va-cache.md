---
title: "Tư duy Data-Oriented và CPU Cache"
description: "Hiểu CPU Cache Line, phân biệt AoS và SoA (Array of Structs vs Struct of Arrays) và lý do duyệt std::vector liên tục nhanh vượt trội trong ECS, Unreal và Unity DOTS."
section: "Hiệu năng & Game"
order: 20
tags: ["cpp", "data-oriented-design", "cpu-cache", "soa", "aos", "ecs", "performance"]
---

Chào mừng anh em tới bài cuối cùng của lộ trình **C++ cho Game & Hiệu năng**! Nếu có một chủ đề giúp bạn nhìn ra lý do thực sự vì sao C++ thống trị mảng game engine, đồ họa thời gian thực và hệ thống hiệu năng cao suốt mấy thập kỷ, thì đó chính là cách dữ liệu nằm trong bộ nhớ vật lý và trò chuyện với **CPU Cache**.

Rất nhiều lần, hai đoạn code có cùng độ phức tạp thuật toán `O(n)`, cùng số phép cộng nhân y hệt nhau, nhưng một đoạn chạy mất 0.8 ms còn đoạn kia mất tới 9 ms. Thủ phạm không phải CPU tính chậm, mà là CPU đang phải ngồi **chờ dữ liệu từ RAM**.

## CPU Cache và Cache Line 64 byte

Tốc độ tính toán của CPU hiện đại đã bỏ xa tốc độ truy xuất RAM từ lâu. Hãy nhìn nhanh độ trễ tham khảo giữa các tầng nhớ:

| Tầng bộ nhớ | Dung lượng điển hình | Thời gian truy xuất gần đúng |
|---|---|---|
| Thanh ghi (Register) | Vài trăm byte | ~0.3 ns (1 chu kỳ) |
| L1 Cache | 32 KB đến 64 KB mỗi nhân | ~1 ns (3 đến 4 chu kỳ) |
| L2 Cache | 256 KB đến 1 MB mỗi nhân | ~4 ns (khoảng 12 chu kỳ) |
| L3 Cache | 8 MB đến 64 MB dùng chung | ~15 ns (khoảng 40 chu kỳ) |
| RAM chính (DRAM) | 16 GB đến 64 GB | ~80 đến 100 ns (hàng trăm chu kỳ) |

Mỗi khi CPU cần đọc một biến `float` (4 byte) chưa có trong cache (**cache miss**), nó không chỉ lấy đúng 4 byte đó từ RAM. Thay vào đó, phần cứng kéo luôn cả một khối liền kề gọi là **Cache Line** (thường có kích thước **64 byte**) nạp vào L1 Cache.

Từ đặc tính vật lý này sinh ra hai hệ quả cực kỳ quan trọng:

1. **Spatial Locality (tính cục bộ không gian):** Nếu các phần tử kế tiếp nằm ngay sát nhau trong bộ nhớ (như `std::vector<float>`), lần đọc đầu tiên kéo luôn 16 số `float` (16 x 4 = 64 byte) lên L1 Cache. 15 phần tử tiếp theo trong vòng lặp gần như miễn phí! Chưa kể bộ **hardware prefetcher** của CPU còn đoán được bạn đang đi thẳng tuần tự và âm thầm tải sẵn các cache line kế tiếp trước khi vòng lặp chạy tới.
2. **Nhảy cóc con trỏ là kẻ thù của tốc độ:** Nếu bạn lưu `std::vector<std::unique_ptr<Entity>>` (hoặc danh sách liên kết `std::list`), mỗi đối tượng bị cấp phát ở một địa chỉ ngẫu nhiên trên heap. Mỗi vòng lặp nhảy sang một con trỏ mới là một cú cache miss thẳng xuống RAM, khiến CPU phải ngồi đợi rỗi hàng trăm chu kỳ trong vô ích.

## AoS vs SoA: Array of Structs đối đầu Struct of Arrays

Tư duy hướng đối tượng truyền thống thường gom mọi thứ thuộc về một thực thể vào chung một struct, rồi bỏ chúng vào một mảng. Kiểu tổ chức này gọi là **AoS (Array of Structs)**:

```cpp
#include <cstddef>
#include <string>
#include <vector>

// AoS: Mỗi phần tử chứa đủ cả dữ liệu nóng (vị trí) lẫn dữ liệu lạnh (tên, mô tả, texture)
struct ParticleAoS {
    float x, y, z;
    float vx, vy, vz;
    float lifetime;
    int textureId;
    char debugName[64]; // 64 byte chỉ dùng khi debug, nhưng chiếm trọn 1 cache line!
};

void updateAoS(std::vector<ParticleAoS>& particles, float dt) {
    for (auto& p : particles) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.z += p.vz * dt;
    }
}
```

Thử tính xem chuyện gì đang xảy ra trong `updateAoS`: mỗi `ParticleAoS` nặng hơn 96 byte, nhưng hàm cập nhật vị trí chỉ thực sự đụng vào 24 byte (`x, y, z, vx, vy, vz`). Hơn 75% dung lượng cache line quý giá vừa kéo từ RAM lên toàn chứa `debugName` và `textureId` chẳng hề dùng tới trong vòng lặp này!

Giờ hãy xoay dữ liệu lại theo tư duy **Data-Oriented Design (DOD)** bằng bố cục **SoA (Struct of Arrays)**, tách từng thuộc tính ra thành các mảng liên tục song song:

```cpp
#include <cstddef>
#include <vector>

// SoA: Dữ liệu nóng nằm khít sát nhau, 100% cache line được tận dụng
struct ParticleSystemSoA {
    std::vector<float> x, y, z;
    std::vector<float> vx, vy, vz;
    std::vector<float> lifetime;
    // Dữ liệu ít dùng tách riêng, không làm bẩn cache của vòng lặp vật lý
    std::vector<int> textureId;

    void resize(std::size_t n) {
        x.resize(n); y.resize(n); z.resize(n);
        vx.resize(n); vy.resize(n); vz.resize(n);
        lifetime.resize(n);
        textureId.resize(n);
    }
};

void updateSoA(ParticleSystemSoA& sys, float dt) {
    const std::size_t n = sys.x.size();
    for (std::size_t i = 0; i < n; ++i) {
        sys.x[i] += sys.vx[i] * dt;
        sys.y[i] += sys.vy[i] * dt;
        sys.z[i] += sys.vz[i] * dt;
    }
}
```

Với bố cục SoA:

- Mỗi cache line 64 byte tải lên chứa gọn 16 giá trị `x` (hoặc `vx`) liên tiếp, không có lấy một byte rác nào.
- Không chỉ loại bỏ cache miss, cấu trúc mảng phẳng `x[i] += vx[i] * dt` còn giúp trình biên dịch tự động áp dụng **SIMD auto-vectorization** (AVX/SSE/NEON), xử lý cùng lúc 4 hoặc 8 hạt chỉ trong **một lệnh CPU duy nhất**!

## Từ Cache Line đến ECS, Unreal Mass và Unity DOTS

Nếu anh em từng nghe nhắc nhiều tới kiến trúc **ECS (Entity Component System)** trong các engine hiện đại như **Unity DOTS / Entities**, **Unreal Engine Mass Entity**, hay các thư viện C++ nổi tiếng như **EnTT** và **Flecs**, thì toàn bộ bí mật của chúng đều bắt nguồn từ đúng nguyên lý vừa rồi:

- **Entity** không phải một object nặng nề kế thừa 5 tầng `virtual`, nó chỉ là một con số ID nguyên gọn nhẹ.
- **Component** chỉ là các struct dữ liệu thuần (Position, Velocity, Health) được sắp thành từng mảng liên tục (archetype / sparse set) để bộ nhớ không bị lỗ thủng.
- **System** là các vòng lặp tuyến tính quét thẳng qua những mảng dữ liệu cùng loại (vừa thân thiện với CPU cache, vừa dễ chia mảng ra nhiều luồng chạy song song không đụng chạm nhau).

> **Đừng tối ưu quá sớm một cách cực đoan:** Data-Oriented Design không có nghĩa là bạn phải vứt bỏ hoàn toàn OOP hay viết mọi màn hình menu UI bằng SoA. Với những thành phần ít số lượng như nhân vật chính, hệ thống hội thoại hay UI, thiết kế OOP sạch sẽ vẫn dễ đọc và dễ bảo trì hơn. Hãy dành SoA, mảng phẳng `std::vector` và tránh con trỏ rải rác cho các hệ thống có số lượng lớn chạy mỗi frame: hạt hiệu ứng, đạn, AI đám đông, va chạm và animation. Luôn đo bằng profiler trước khi đập đi viết lại!

## Khép lại lộ trình C++ cho Game & Hiệu năng

Đi tới tận bài 20 này là anh em đã hoàn thành trọn vẹn cả chặng đường C++20 rồi đó: từ nền tảng bộ nhớ, con trỏ, OOP với `virtual`/nạp chồng toán tử, cho tới Template, Concepts, STL, Lambda, Move Semantics, CMake, Multithreading và cuối cùng là tư duy Data-Oriented sát phần cứng. Cảm ơn các bạn đã kiên nhẫn đồng hành cùng Bill xuyên suốt 20 bài viết này.

Học xong ngôn ngữ mới chỉ là nắm chắc vũ khí trong tay thôi, phần thú vị nhất là mang nó vào giải quyết bài toán thực tế. Nếu anh em muốn tiếp tục mở rộng nền tảng, có hai hướng đi cực kỳ hợp để nối tiếp ngay từ đây:

- Rèn tư duy cấu trúc dữ liệu, độ phức tạp và giải thuật thực chiến tại bộ [Tài liệu Thuật toán & Cấu trúc dữ liệu](/docs/algorithms).
- So sánh góc nhìn sang hệ sinh thái managed và kịch bản gameplay trong Unity qua bộ [Tài liệu C# cho Game & Unity](/docs/csharp).

Chúc anh em build phát nào xanh phát đó, không dính dangling pointer và luôn giữ frame time mượt mà!
