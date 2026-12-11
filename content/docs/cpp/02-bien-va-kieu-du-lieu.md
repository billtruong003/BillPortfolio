---
title: "Biến và kiểu dữ liệu trong C++: int32_t, float, auto, constexpr và sizeof"
description: "Làm chủ kiểu số nguyên cố định kích thước (int32_t, uint64_t), float vs double, bool, suy luận kiểu auto, hằng số const/constexpr và cách kiểm tra dung lượng bộ nhớ với sizeof."
section: "Nền tảng"
order: 2
tags: ["c++", "biến", "kiểu dữ liệu", "cstdint", "constexpr", "sizeof", "auto"]
---

Một trong những cú sốc nhẹ đầu tiên khi chuyển từ C# hay Java sang C++ là kích thước của các kiểu số nguyên cơ bản như `int` hay `long` **không bị khóa cứng** ở mọi nền tảng. Chuẩn C++ chỉ cam kết mức tối thiểu (ví dụ `int` ít nhất 16 bit, `long` ít nhất 32 bit). Trên Windows 64-bit, `long` là 4 byte, nhưng sang Linux 64-bit thì `long` lại nhảy lên 8 byte.

Nếu anh em viết game multiplayer cần đồng bộ gói tin mạng (network packet), lưu file save nhị phân, hay xây cấu trúc dữ liệu chia sẻ giữa PC và Console, sự chênh lệch kích thước đó là thảm họa. Đó là lý do bài này sẽ dạy anh em cách chọn kiểu dữ liệu thật chuẩn ngay từ đầu.

## Nhóm số nguyên cố định kích thước (`<cstdint>`)

Thay vì đoán xem `long` dài bao nhiêu bit trên máy người dùng, C++ hiện đại cung cấp thư viện `<cstdint>` với các kiểu ghi rõ số bit trong tên:

| Kiểu dữ liệu | Kích thước | Dải giá trị | Hay dùng trong game cho việc gì? |
|---|---|---|---|
| `int8_t` / `uint8_t` | 1 byte (8 bit) | `-128..127` / `0..255` | Kênh màu RGBA, byte dữ liệu thô, trạng thái nhỏ |
| `int16_t` / `uint16_t` | 2 byte (16 bit) | `-32.768..32.767` / `0..65.535` | Index lưới tam giác nhỏ, tọa độ nén |
| `int32_t` / `uint32_t` | 4 byte (32 bit) | Khoảng ±2,14 tỷ / `0..4,29 tỷ` | Máu, sát thương, điểm số, ID, bitmask cờ trạng thái |
| `int64_t` / `uint64_t` | 8 byte (64 bit) | Cực lớn (~9,2 × 10¹⁸) | Timestamp mili-giây, Entity ID toàn cục, dung lượng file lớn |

Trong Unreal Engine, anh em cũng sẽ thấy quy ước y hệt với các alias tên ngắn hơn như `int32`, `uint8`, `uint64` (về bản chất cũng ánh xạ về cùng kích thước cố định này).

Một lưu ý cực quan trọng: **đừng lạm dụng số không dấu (`uint32_t`) chỉ vì một đại lượng "không thể âm"** như máu nhân vật hay chỉ số vòng lặp. Phép trừ `uint32_t hp = 10; hp -= 25;` sẽ không ra `-15` mà bị tràn ngược (unsigned underflow) lên hơn **4,29 tỷ**! Hãy ưu tiên `int32_t` cho các con số cần tính toán đại số, và dành `uint32_t` / `uint64_t` cho bitmask, mã băm (hash) hoặc kích thước bộ nhớ (`std::size_t`).

## Số thực (`float` vs `double`) và kiểu logic (`bool`)

Trong lập trình game 3D và đồ họa, hai kiểu số thực có vai trò phân tách rất rõ:

- **`float` (4 byte, chuẩn IEEE 754 đơn):** Độ chính xác khoảng 6 đến 7 chữ số có nghĩa. Đây là kiểu mặc định cho tọa độ 3D, vận tốc, góc xoay, màu sắc và dữ liệu gửi lên GPU vì chiếm nửa dung lượng `double` và tương thích cực tốt với thanh ghi SIMD. Nhớ thêm hậu tố `f` sau hằng số (ví dụ `0.016f`, `3.14f`); nếu viết `0.016` không có `f`, trình biên dịch mặc định nó là `double` rồi ép kiểu ngầm sang `float`.
- **`double` (8 byte, chuẩn IEEE 754 kép):** Độ chính xác khoảng 15 đến 17 chữ số. Dùng cho bản đồ thế giới mở cực lớn (Unreal Engine 5 dùng `double` cho tọa độ thế giới để tránh rung lắc khi đi xa gốc tọa độ hàng chục ki-lô-mét), đồng hồ thời gian tích lũy và các phép tính vật lý yêu cầu độ chính xác cao.
- **`bool` (thường 1 byte):** Lưu đúng hai giá trị `true` hoặc `false`. Dù về mặt logic chỉ cần 1 bit, CPU chỉ đánh địa chỉ nhỏ nhất tới đơn vị 1 byte, nên `sizeof(bool)` là 1.

## Đo kích thước thực tế bằng toán tử `sizeof`

Toán tử `sizeof` được tính ngay lúc biên dịch (compile-time) và trả về số byte mà kiểu dữ liệu hoặc biến đó chiếm dụng (kiểu `std::size_t`):

```cpp
#include <cstdint>
#include <iostream>

int main() {
    int32_t hp = 100;
    uint64_t playerId = 9000000001ULL;
    float deltaTime = 0.0166f;
    double worldTime = 3600.123456;
    bool isAlive = true;

    std::cout << "sizeof(bool):     " << sizeof(isAlive) << " byte\n";
    std::cout << "sizeof(int32_t):  " << sizeof(hp) << " bytes\n";
    std::cout << "sizeof(uint64_t): " << sizeof(playerId) << " bytes\n";
    std::cout << "sizeof(float):    " << sizeof(deltaTime) << " bytes\n";
    std::cout << "sizeof(double):   " << sizeof(worldTime) << " bytes\n";
    return 0;
}
```

## Khởi tạo biến an toàn với dấu ngoặc nhọn `{}`

Trong C++, một biến cục bộ khai báo mà quên gán giá trị (như `int32_t score;`) sẽ chứa **rác bộ nhớ** nằm sẵn trên Stack. Đọc nó ngay lập tức là **Undefined Behavior** (hành vi không xác định, có thể chạy đúng ở bản Debug nhưng lỗi điên cuồng ở bản Release).

Ngoài ra, khởi tạo bằng dấu ngoặc nhọn `{}` (brace initialization) giúp trình biên dịch chặn đứng các lỗi ép kiểu mất dữ liệu ngầm (narrowing conversion):

```cpp
int32_t ammo{30};       // Hop le
float speed{5.5f};      // Hop le
int32_t empty{};        // Tu dong khoi tao bang 0, khong bao gio chua rac

// int32_t broken{3.9f}; // Loi bien dich! Ngan chan viec cat cut .9f mot cach am tham
```

## Suy luận kiểu với `auto`

Từ C++11, từ khóa `auto` cho phép trình biên dịch tự suy ra kiểu của biến dựa trên vế phải ngay lúc biên dịch. Lưu ý rằng `auto` **không** biến C++ thành ngôn ngữ kiểu động như Python hay JavaScript; kiểu vẫn cố định hoàn toàn ở compile-time và không tốn thêm bất kỳ chi phí chạy nào.

```cpp
auto maxEnemies = 50;          // int
auto gravity = 9.81f;          // float (nho hau to f)
auto isGrounded = false;       // bool
auto totalDamage = hp * 2;     // suy ra tu bieu thuc
```

Kinh nghiệm thực chiến của Bill khi dùng `auto`:

- **Rất nên dùng** khi kiểu bên vế phải đã lộ rõ (ví dụ `auto ptr = std::make_unique<Enemy>();` hoặc iterator dài lê thê của STL).
- **Nên ghi rõ kiểu** khi muốn kiểm soát chính xác số byte (`int32_t`, `uint8_t`, `float`) hoặc khi nhìn vế phải người đọc khó đoán ra hàm trả về kiểu gì.

## `const` và `constexpr`: phân biệt cho thật rạch ròi

Cả hai từ khóa đều dùng để đánh dấu giá trị không thể bị sửa sau khi khởi tạo, giúp code an toàn hơn và mở đường cho trình biên dịch tối ưu mạnh tay hơn. Điểm khác nhau nằm ở **thời điểm giá trị được tính ra**:

- **`const`:** Cam kết biến chỉ đọc sau khi khởi tạo. Giá trị của nó có thể chỉ biết ở **thời điểm chạy (runtime)**, ví dụ đọc từ cấu hình màn chơi hoặc tham số truyền vào hàm.
- **`constexpr`:** Yêu cầu biểu thức **có thể (và khi gán cho biến `constexpr` thì bắt buộc phải) tính xong ngay lúc biên dịch (compile-time)**. Kết quả được nhúng thẳng thành hằng số vào mã máy, bằng 0 chi phí tính toán lúc chạy game.

```cpp
#include <cstdint>
#include <iostream>

constexpr float degToRad(float degrees) {
    return degrees * 0.0174532925f;
}

int main() {
    constexpr int32_t maxPlayers = 64;
    constexpr float fovRad = degToRad(90.0f); // Tinh san luc bien dich!

    int32_t currentPlayers = 12;
    const int32_t remainingSlots = maxPlayers - currentPlayers; // Biet luc runtime

    std::cout << "FOV (rad): " << fovRad << '\n';
    std::cout << "Cho trong: " << remainingSlots << '\n';
    return 0;
}
```

> **Mẹo nhớ nhanh:** Giá trị nào biết chắc chắn từ lúc viết code (hằng số vật lý, kích thước bảng cố định, hệ số đổi đơn vị) thì mạnh dạn dùng `constexpr`. Giá trị nào tính lúc chương trình đang chạy nhưng không muốn ai sửa nhầm về sau thì dùng `const`.

Nắm vững kiểu dữ liệu và kích thước bộ nhớ rồi, bài kế tiếp mình sẽ cùng nhau khai thác sức mạnh của các phép toán, đặc biệt là kỹ thuật **bitwise flags** cực kỳ quen thuộc trong hệ thống va chạm và trạng thái nhân vật ở bài [Toán tử và điều kiện](/docs/cpp/toan-tu-va-dieu-kien).
