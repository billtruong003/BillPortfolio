---
title: "Vòng lặp và hàm trong C++: range-based for, truyền tham chiếu và overloading"
description: "Cách dùng vòng lặp for, range-based for (const auto&), while trong game loop, phân biệt truyền tham trị với tham chiếu const T&, hiểu đúng về inline và function overloading."
section: "Nền tảng"
order: 4
tags: ["c++", "vòng lặp", "hàm", "const reference", "inline", "overloading"]
---

Trong một khung hình game, hiếm khi nào anh em chỉ xử lý một con quái hay một viên đạn duy nhất. Thay vào đó, ta thường có cả danh sách hàng trăm thực thể cần cập nhật vị trí, tính sát thương và loại bỏ những đối tượng đã hết máu. Làm sao để vừa duyệt dữ liệu gọn gàng, vừa tổ chức hàm sao cho không bị copy dữ liệu ngầm tốn hiệu năng? Đó là trọng tâm của bài này.

## Chọn đúng loại vòng lặp cho từng bài toán

### 1. Vòng lặp `for` truyền thống
Hữu ích nhất khi bạn **cần chỉ số `i`** (ví dụ in thứ hạng bảng xếp hạng, duyệt ngược mảng, hoặc cần truy cập đồng thời phần tử `i` và `i + 1`):

```cpp
#include <cstdint>
#include <iostream>

int main() {
    for (int32_t wave = 1; wave <= 3; ++wave) {
        std::cout << "Bat dau dot quai thu " << wave << '\n';
    }
    return 0;
}
```

### 2. Range-based `for`: lựa chọn mặc định trong C++ hiện đại
Khi chỉ cần đi qua từng phần tử của một mảng hoặc container mà không cần quan tâm vị trí index, hãy dùng **range-based `for`**. Nó sạch hơn, không lo lỗi lệch biên `i <= size` (off-by-one), và có ba biến thể bạn cần thuộc lòng:

```cpp
#include <iostream>
#include <string>
#include <vector>

int main() {
    std::vector<std::string> items{"Sword", "Shield", "Potion"};

    // 1. Chi doc, KHONG copy chuoi (chuan nhat cho du lieu lon)
    for (const auto& item : items) {
        std::cout << "Vat pham: " << item << '\n';
    }

    // 2. Muon sua truc tiep phan tu goc
    for (auto& item : items) {
        item += " +1";
    }

    // 3. Copy tung phan tu (chi nen dung cho kieu nho nhu int, float)
    std::vector<int> scores{10, 25, 40};
    for (int score : scores) {
        std::cout << score << ' ';
    }
    std::cout << '\n';
    return 0;
}
```

### 3. Vòng lặp `while` và `do-while`
Dùng khi chưa biết trước chính xác số lần lặp, miễn là điều kiện còn thỏa. Một ứng dụng cực kỳ kinh điển trong game engine là vòng tích lũy thời gian bước cố định (fixed-timestep physics loop):

```cpp
double accumulator = 0.035;      // 35ms tich luy tu khung hinh truoc
constexpr double fixedDt = 0.016; // Moi buoc vat ly 16ms

while (accumulator >= fixedDt) {
    // updatePhysics(fixedDt);
    accumulator -= fixedDt;
}
```

## Hàm và bài toán truyền tham số: Tham trị vs Tham chiếu

Đây là điểm tạo ra khác biệt lớn nhất về hiệu năng giữa người mới viết C++ và người có kinh nghiệm.

Mặc định trong C++, mọi tham số truyền vào hàm đều là **truyền tham trị (Pass by Value)**, nghĩa là C++ sẽ tạo một bản sao hoàn toàn mới cho hàm dùng. Với `int` hay `float` (4 byte), copy một phát nhanh như chớp. Nhưng nếu bạn truyền một `std::vector` chứa 10.000 tọa độ quái hoặc một `std::string` dài theo kiểu tham trị, mỗi lần gọi hàm là chương trình cấp phát Heap và sao chép lại toàn bộ dữ liệu đó!

Cách xử lý chuẩn mực trong C++ hiện đại được gói gọn trong ba lựa chọn:

```cpp
#include <cstdint>
#include <iostream>
#include <string>

struct EnemyStats {
    std::string name;
    int32_t hp;
    int32_t armor;
};

// 1. Tham tri (Pass by value): kieu nho (int, float, bool)
int32_t clampZero(int32_t value) {
    return value < 0 ? 0 : value;
}

// 2. Tham chieu hang (const T&): doc du lieu lon, KHONG copy, KHONG cho sua
void printEnemy(const EnemyStats& enemy) {
    std::cout << enemy.name << " | HP: " << enemy.hp << " | Giap: " << enemy.armor << '\n';
}

// 3. Tham chieu thuong (T&): muon sua truc tiep bien goc cua nguoi goi
void applyDamage(EnemyStats& enemy, int32_t rawDamage) {
    int32_t netDamage = clampZero(rawDamage - enemy.armor);
    enemy.hp = clampZero(enemy.hp - netDamage);
}

int main() {
    EnemyStats boss{"Golem Da", 500, 20};
    applyDamage(boss, 75);
    printEnemy(boss); // Golem Da | HP: 445 | Giap: 20
    return 0;
}
```

Quy tắc bỏ túi dễ nhớ cho anh em:

- **Kiểu nguyên thủy nhỏ** (`bool`, `int32_t`, `float`, `double`, con trỏ, struct nhỏ tầm 16 byte trở xuống không có tài nguyên Heap): truyền thẳng **theo giá trị (`T`)**.
- **Struct lớn, `std::string`, `std::vector`, class bất kỳ** mà hàm chỉ đọc: truyền **`const T&`**.
- **Khi hàm cần thay đổi dữ liệu gốc** truyền vào: truyền **`T&`**.

## Hiểu đúng về từ khóa `inline`

Nhiều tài liệu cũ nói rằng gắn `inline` trước hàm để ép trình biên dịch "chèn thẳng thân hàm vào chỗ gọi cho nhanh". Với các trình biên dịch hiện đại (GCC, Clang, MSVC), câu nói đó chỉ còn đúng một phần rất nhỏ:

- **Về tối ưu tốc độ:** Trình biên dịch ngày nay tự đánh giá chi phí tốt hơn con người rất nhiều. Nó hoàn toàn có thể tự inline một hàm nhỏ dù bạn không ghi từ khóa `inline`, và ngược lại sẵn sàng bỏ qua yêu cầu `inline` nếu hàm quá dài.
- **Ý nghĩa thực sự quan trọng nhất của `inline` ngày nay:** Cho phép định nghĩa một hàm (hoặc biến từ C++17) ngay bên trong file header (`.hpp`) và `#include` ở nhiều file `.cpp` khác nhau mà **không bị Linker báo lỗi trùng định nghĩa** (One Definition Rule - ODR).

```cpp
// Trong file math_utils.hpp
inline float lerp(float a, float b, float t) {
    return a + (b - a) * t;
}
```

## Function Overloading (Nạp chồng hàm)

C++ cho phép đặt **cùng một tên hàm** cho nhiều phiên bản khác nhau, miễn là danh sách tham số khác nhau (khác số lượng hoặc khác kiểu dữ liệu). Trình biên dịch sẽ tự chọn đúng phiên bản ngay lúc biên dịch (không tốn chi phí runtime):

```cpp
#include <cstdint>
#include <iostream>

int32_t computeDamage(int32_t baseDamage) {
    return baseDamage;
}

int32_t computeDamage(int32_t baseDamage, float critMultiplier) {
    return static_cast<int32_t>(static_cast<float>(baseDamage) * critMultiplier);
}

int main() {
    std::cout << "Thuong: " << computeDamage(50) << '\n';        // 50
    std::cout << "Chi mang: " << computeDamage(50, 1.5f) << '\n'; // 75
    return 0;
}
```

Lưu ý: bạn **không thể** overload chỉ dựa trên kiểu trả về (return type). Hai hàm cùng tên và cùng danh sách tham số mà chỉ khác `int` với `float` ở đầu ra sẽ báo lỗi biên dịch ngay.

## Tự kiểm tra nhanh

Đoạn code dưới đây chạy vẫn ra kết quả đúng, nhưng lại ẩn chứa một lỗi hiệu năng khá kinh điển khi danh sách `names` có 50.000 tên người chơi. Anh em có phát hiện ra nó nằm ở dòng nào không?

```cpp
void logAllNames(std::vector<std::string> names) {
    for (auto name : names) {
        std::cout << name << '\n';
    }
}
```

<details>
<summary>Xem giải thích và cách sửa</summary>

Có tới **hai tầng copy không cần thiết** trong đoạn code trên:

1. Tham số `std::vector<std::string> names` truyền theo giá trị, copy toàn bộ vector 50.000 chuỗi ngay lúc gọi hàm.
2. Vòng lặp `for (auto name : names)` tiếp tục copy từng `std::string` một lần nữa trong mỗi lượt lặp!

Chỉ cần thêm hai chữ `const` và dấu `&` là cắt bỏ toàn bộ số lần cấp phát bộ nhớ thừa:

```cpp
void logAllNames(const std::vector<std::string>& names) {
    for (const auto& name : names) {
        std::cout << name << '\n';
    }
}
```

</details>

Chúng ta vừa thoáng dùng tới `std::vector` và `std::string` ở trên. Ở bài tới, Bill sẽ bóc tách kỹ cơ chế bên trong bộ tứ container quan trọng nhất của C++ hiện đại trong [Mảng, String và Vector](/docs/cpp/mang-string-va-vector).
