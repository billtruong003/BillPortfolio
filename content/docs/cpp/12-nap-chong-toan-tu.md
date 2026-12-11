---
title: "Nạp chồng toán tử trong C++"
description: "Cách viết operator overloading sạch và chuẩn C++20 cho Vec2, Vec3 với các toán tử +, -, *, ==, << cùng nguyên tắc giữ ngữ nghĩa trực quan."
section: "Hướng đối tượng"
order: 12
tags: ["cpp", "operator-overloading", "vec2", "vec3", "math", "oop"]
---

Thử tưởng tượng bạn đang viết công thức tính vị trí mới của nhân vật theo vận tốc và gia tốc mỗi frame. Nếu không có **nạp chồng toán tử** (operator overloading), dòng code toán học đơn giản sẽ trông khá rối mắt kiểu `pos = add(pos, scale(vel, dt))`. Khi nạp chồng toán tử đúng cách, dòng đó rút gọn lại thành `pos += vel * dt`, đọc y hệt công thức vật lý trên giấy.

Đó là lý do hầu như mọi thư viện toán học game (GLM, Unreal `FVector`, DirectXMath) đều tận dụng tính năng này cực kỳ mạnh tay.

## Xây dựng struct `Vec3` thực chiến

Hãy cùng dựng một kiểu `Vec3` gọn gàng theo chuẩn C++20 hỗ trợ đầy đủ phép cộng, trừ, nhân vô hướng, so sánh bằng và in ra luồng `std::ostream`:

```cpp
#include <cmath>
#include <iostream>

struct Vec3 {
    float x = 0.0f;
    float y = 0.0f;
    float z = 0.0f;

    constexpr Vec3& operator+=(const Vec3& rhs) noexcept {
        x += rhs.x;
        y += rhs.y;
        z += rhs.z;
        return *this;
    }

    constexpr Vec3& operator-=(const Vec3& rhs) noexcept {
        x -= rhs.x;
        y -= rhs.y;
        z -= rhs.z;
        return *this;
    }

    constexpr Vec3& operator*=(float scalar) noexcept {
        x *= scalar;
        y *= scalar;
        z *= scalar;
        return *this;
    }

    // Toán tử một ngôi đổi dấu: -v
    constexpr Vec3 operator-() const noexcept {
        return {-x, -y, -z};
    }

    // C++20 tự sinh luôn operator!= khi bạn default operator==
    constexpr bool operator==(const Vec3&) const noexcept = default;
};

// Viết các toán tử hai ngôi ngoài lớp (non-member) bằng cách tái sử dụng +=, -=, *=
constexpr Vec3 operator+(Vec3 lhs, const Vec3& rhs) noexcept {
    lhs += rhs;
    return lhs;
}

constexpr Vec3 operator-(Vec3 lhs, const Vec3& rhs) noexcept {
    lhs -= rhs;
    return lhs;
}

constexpr Vec3 operator*(Vec3 v, float scalar) noexcept {
    v *= scalar;
    return v;
}

// Hỗ trợ cả phép nhân giao hoán: scalar * v
constexpr Vec3 operator*(float scalar, Vec3 v) noexcept {
    v *= scalar;
    return v;
}

std::ostream& operator<<(std::ostream& os, const Vec3& v) {
    return os << '(' << v.x << ", " << v.y << ", " << v.z << ')';
}

int main() {
    Vec3 pos{1.0f, 2.0f, 0.0f};
    Vec3 vel{3.0f, 0.0f, -1.5f};
    float dt = 0.5f;

    Vec3 nextPos = pos + vel * dt;
    Vec3 mirrored = -1.0f * nextPos;

    std::cout << "Next: " << nextPos << "\n";     // Next: (2.5, 2, -0.75)
    std::cout << "Mirrored: " << mirrored << "\n"; // Mirrored: (-2.5, -2, 0.75)
}
```

Có ba điểm nhỏ nhưng rất đáng giá trong đoạn code trên mà anh em nên giữ thành thói quen:

1. **Cài đặt `+=` trước, rồi xây `+` dựa trên `+=`:** Cách này đảm bảo `a = a + b` và `a += b` không bao giờ cho hai kết quả lệch nhau, đồng thời truyền tham số đầu `Vec3 lhs` theo giá trị (pass-by-value) cho phép trình biên dịch tự động tối ưu copy elision.
2. **Hỗ trợ nhân hai chiều (`v * 2.0f` và `2.0f * v`):** Nếu bạn đặt `operator*` là hàm thành viên bên trong `Vec3`, biểu thức `2.0f * v` sẽ không biên dịch được vì vế trái là `float`, không phải `Vec3`. Đặt nó thành hàm non-member bên ngoài giải quyết gọn gàng chuyện đối xứng.
3. **`operator==` mặc định của C++20:** Chỉ với một dòng `bool operator==(const Vec3&) const noexcept = default;`, trình biên dịch tự so sánh từng trường `x`, `y`, `z` và tự suy ra luôn `operator!=`. Tuy nhiên, với số thực `float`, nhớ cẩn thận sai số dấu phẩy động khi kiểm tra gần bằng nhau trong gameplay; lúc đó nên viết thêm hàm `nearlyEqual(a, b, epsilon)` riêng.

## Toán tử `<<` và từ khóa `friend`

Với `struct Vec3` ở trên, mọi thành viên đều `public` nên `operator<<` có thể viết như hàm tự do bình thường. Nhưng nếu lớp của bạn đóng gói dữ liệu ở `private` (ví dụ `class Transform`), hàm `operator<<` nằm ngoài lớp sẽ không đọc được trường ẩn. Giải pháp chuẩn là khai báo nó là `friend` ngay bên trong lớp (thậm chí viết thân hàm inline luôn bên trong, kỹ thuật này gọi là *hidden friend*):

```cpp
#include <iostream>

class Vec2 {
public:
    constexpr Vec2(float x = 0.0f, float y = 0.0f) : x_(x), y_(y) {}

    constexpr float x() const noexcept { return x_; }
    constexpr float y() const noexcept { return y_; }

    friend std::ostream& operator<<(std::ostream& os, const Vec2& v) {
        return os << "Vec2(" << v.x_ << ", " << v.y_ << ')';
    }

private:
    float x_;
    float y_;
};
```

Lưu ý `operator<<` luôn trả về `std::ostream&` (tham chiếu tới chính luồng `os`) để bạn có thể nối chuỗi `std::cout << a << " -> " << b;` liên tiếp.

## Quy tắc giữ ngữ nghĩa trực quan

Nạp chồng toán tử giống như gia vị vậy, dùng đúng chỗ thì món ăn cực ngon, còn lạm dụng thì đồng đội đọc code sẽ rất đau đầu. Khi thiết kế kiểu dữ liệu mới, mình hay tự kiểm tra nhanh vài nguyên tắc sau:

| Nên làm | Tránh làm |
|---|---|
| Nạp chồng `+`, `-`, `*` cho vector, ma trận, quaternion, số phức, màu sắc | Nạp chồng `vecA * vecB` mà không rõ là dot product, cross product hay nhân từng thành phần |
| Giữ đúng kỳ vọng toán học: `a + b` không làm thay đổi `a` hay `b` | Dùng `player + sword` để "trang bị kiếm" hoặc `enemy - 10` để "trừ máu" |
| Giữ nhất quán cả bộ: đã có `+` thì nên có `+=` | Nạp chồng `&&`, `||` hoặc `,` (phá vỡ cơ chế short-circuit mặc định của C++) |
| Đặt tên hàm rõ nghĩa như `dot(a, b)`, `cross(a, b)` khi phép toán dễ gây mơ hồ | Ép mọi thao tác thành ký hiệu chỉ để tiết kiệm vài chữ cái |

> **Góc nhìn thực tế:** Ngay cả trong toán học 3D, tích vô hướng (`dot`) và tích có hướng (`cross`) giữa hai `Vec3` hầu như không bao giờ được nạp chồng bằng dấu `*` hay `^`. Việc gọi tường minh `dot(dir, normal)` hay `cross(up, forward)` giúp người đọc hiểu ngay ý đồ trong nửa giây mà không phải mở file header tra lại xem dấu `*` đang làm gì.

Tới đây là xong trọn vẹn nhóm bài Hướng đối tượng. Từ bài sau, mình sẽ bước sang thế giới của **C++ Hiện đại**, bắt đầu với công cụ giúp viết mã tổng quát mà vẫn giữ nguyên tốc độ gốc của máy: [Template và lập trình Generic](/docs/cpp/template-va-generic).
