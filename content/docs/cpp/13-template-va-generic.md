---
title: "Template và lập trình Generic trong C++20"
description: "Viết Function Template, Class Template (ObjectPool<T>) và sử dụng C++20 Concepts để kiểm soát ràng buộc kiểu với thông báo lỗi biên dịch ngắn gọn."
section: "C++ Hiện đại"
order: 13
tags: ["cpp", "cpp20", "templates", "concepts", "generic", "object-pool"]
---

Nếu anh em từng chuyển từ C# sang C++, chắc chắn sẽ thấy **Template** trông hơi giống Generics, nhưng bên dưới lại hoạt động theo cơ chế hoàn toàn khác. Khi bạn viết một template trong C++, trình biên dịch sẽ tạo ra mã máy chuyên biệt riêng cho từng kiểu dữ liệu cụ thể ngay lúc biên dịch (compile-time polymorphism). Kết quả là bạn viết logic đúng một lần mà hiệu năng đạt 100% như code viết tay cho từng kiểu, không có boxing, không có chi phí vtable.

## Function Template: một hàm cho nhiều kiểu

Trong game, mấy hàm tiện ích như `clamp` hay nội suy tuyến tính `lerp` cần chạy được cho cả `float`, `double` lẫn `int`. Thay vì chép đi chép lại nhiều bản nạp chồng, ta viết một function template:

```cpp
#include <iostream>

template <typename T>
constexpr T clampValue(T value, T minVal, T maxVal) {
    if (value < minVal) return minVal;
    if (value > maxVal) return maxVal;
    return value;
}

int main() {
    // Trình biên dịch tự suy luận T = int hoặc T = float (Template Argument Deduction)
    int hp = clampValue(135, 0, 100);
    float volume = clampValue(-0.2f, 0.0f, 1.0f);

    std::cout << "HP: " << hp << ", Volume: " << volume << "\n";
}
```

Khi gặp `clampValue(135, 0, 100)`, trình biên dịch tự sinh ra phiên bản `clampValue<int>`. Gặp `float`, nó sinh ra `clampValue<float>`. Lưu ý là các tham số có cùng kiểu `T` phải khớp nhau: gọi `clampValue(10, 0.0f, 1.0f)` sẽ lỗi vì trình biên dịch không biết nên chọn `int` hay `float` (lúc đó bạn có thể chỉ rõ `clampValue<float>(...)`).

## Class Template thực chiến: `ObjectPool<T>`

Một bài toán kinh điển khi làm game là sinh và hủy liên tục đạn, hiệu ứng nổ hoặc kẻ địch nhỏ. Gọi `new` và `delete` hàng trăm lần mỗi giây dễ gây phân mảnh bộ nhớ và làm khựng frame. Giải pháp quen thuộc là **Object Pool**: cấp phát sẵn một mảng đối tượng một lần, lúc cần thì mượn ra dùng, xong việc thì trả về hồ.

Dùng Class Template, ta xây được một `ObjectPool<T>` dùng chung cho mọi kiểu đối tượng trong game:

```cpp
#include <cstddef>
#include <iostream>
#include <vector>

template <typename T>
class ObjectPool {
public:
    explicit ObjectPool(std::size_t capacity) : items_(capacity) {
        freeIndices_.reserve(capacity);
        for (std::size_t i = capacity; i > 0; --i) {
            freeIndices_.push_back(i - 1);
        }
    }

    T* acquire() {
        if (freeIndices_.empty()) {
            return nullptr; // Hồ đã hết chỗ, tránh cấp phát ngầm giữa game loop
        }
        std::size_t idx = freeIndices_.back();
        freeIndices_.pop_back();
        return &items_[idx];
    }

    void release(T* ptr) {
        if (!ptr) return;
        std::size_t idx = static_cast<std::size_t>(ptr - items_.data());
        if (idx < items_.size()) {
            *ptr = T{}; // Đưa đối tượng về trạng thái sạch ban đầu
            freeIndices_.push_back(idx);
        }
    }

    std::size_t available() const noexcept { return freeIndices_.size(); }

private:
    std::vector<T> items_;
    std::vector<std::size_t> freeIndices_;
};

struct Bullet {
    float x = 0.0f;
    float y = 0.0f;
    float speed = 25.0f;
    bool active = false;
};

int main() {
    ObjectPool<Bullet> bulletPool(128);

    if (Bullet* b = bulletPool.acquire()) {
        b->x = 10.0f;
        b->active = true;
        std::cout << "Còn trống: " << bulletPool.available() << "\n"; // 127
        bulletPool.release(b);
    }

    std::cout << "Sau khi trả về hồ: " << bulletPool.available() << "\n"; // 128
}
```

Toàn bộ `Bullet` nằm nối đuôi nhau trong một vùng nhớ duy nhất của `std::vector<Bullet>`, nên vừa không tốn cấp phát động lúc bắn đạn, vừa rất thân thiện với bộ nhớ đệm CPU.

> **Lưu ý tổ chức file:** Định nghĩa của template (cả thân hàm) thường phải đặt trong file header (`.h`/`.hpp`), vì trình biên dịch cần thấy toàn bộ mã nguồn của template tại nơi nó được gọi để sinh mã cho kiểu `T`. Mình sẽ nói kỹ hơn về cách chia file ở bài [Header, Source và CMake](/docs/cpp/header-source-va-cmake).

## C++20 Concepts: chấm dứt "bức tường lỗi" template

Ai từng viết template thời C++11 hay C++17 hẳn đều từng ám ảnh cảm giác truyền nhầm một kiểu không hỗ trợ phép cộng vào hàm template, rồi nhận lại bảng lỗi biên dịch dài 80 dòng chỉ sâu tận bên trong thư viện chuẩn.

**Concepts** trong C++20 sinh ra để dứt điểm chuyện này. Concept là bản mô tả các yêu cầu mà kiểu `T` bắt buộc phải thỏa mãn ngay tại chữ ký hàm hoặc lớp. Nếu kiểu truyền vào không đạt chuẩn, trình biên dịch chặn ngay ở cửa vào và báo đúng một dòng rõ ràng.

Thư viện chuẩn `<concepts>` đã cung cấp sẵn nhiều concept thông dụng như `std::integral`, `std::floating_point`, `std::default_initializable`, `std::copyable`. Và bạn cũng dễ dàng tự định nghĩa concept riêng:

```cpp
#include <concepts>
#include <iostream>
#include <type_traits>

// Concept tự định nghĩa: chấp nhận số nguyên hoặc số thực (trừ bool)
template <typename T>
concept Numeric = (std::integral<T> || std::floating_point<T>) && !std::same_as<T, bool>;

// Cú pháp rút gọn cực gọn với concept đặt trước auto hoặc typename
template <Numeric T>
constexpr T lerpValue(T a, T b, float t) noexcept {
    return static_cast<T>(a + (b - a) * t);
}

// Concept kiểm tra đối tượng có hàm reset() và khởi tạo mặc định được
template <typename T>
concept Resettable = std::default_initializable<T> && requires(T obj) {
    { obj.reset() } -> std::same_as<void>;
};

template <Resettable T>
void recycle(T& item) {
    item.reset();
}

struct Particle {
    float lifetime = 0.0f;
    void reset() { lifetime = 0.0f; }
};

int main() {
    std::cout << lerpValue(0.0f, 100.0f, 0.25f) << "\n"; // 25
    // lerpValue(std::string("a"), std::string("b"), 0.5f);
    // -> Lỗi gọn sạch: constraints not satisfied (Numeric<std::string> is false)

    Particle p{2.5f};
    recycle(p);
}
```

Ngoài chuyện báo lỗi gọn sạch, Concepts còn đóng vai trò như **tài liệu sống** ngay trong mã nguồn: nhìn vào `template <Resettable T>` là đồng đội biết ngay kiểu truyền vào cần có phương thức `reset()`, không cần mở từng dòng trong thân hàm để đoán.

Hiểu cách template hoạt động cũng giúp anh em đọc hiểu toàn bộ thư viện chuẩn C++ (STL) dễ dàng hơn nhiều, bởi gần như mọi container và thuật toán trong STL đều xây trên nền tảng template. Sang bài tới, mình sẽ cùng khám phá bộ công cụ dùng hằng ngày nhất của dân C++: [STL Container và Thuật toán](/docs/cpp/stl-container-va-thuat-toan).
