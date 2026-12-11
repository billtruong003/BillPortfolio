---
title: "Con trỏ và địa chỉ bộ nhớ trong C++: &, *, nullptr và Pointer Arithmetic"
description: "Giải mã con trỏ C++ một cách trực quan: toán tử lấy địa chỉ &, giải tham chiếu *, nullptr, số học con trỏ, const pointer và cách tránh lỗi null dereference hay dangling pointer."
section: "Bộ nhớ & Con trỏ"
order: 6
tags: ["c++", "con trỏ", "pointer", "nullptr", "dangling pointer", "bộ nhớ"]
---

Con trỏ (pointer) từng là "nỗi ám ảnh" khiến không ít sinh viên CNTT sợ C++. Nhưng nếu gạt bỏ vẻ ngoài có phần rắc rối của mấy dấu sao `*` và dấu và `&`, bản chất của con trỏ thực ra vô cùng đơn giản: **RAM là một dãy hàng tỷ ô nhớ được đánh số thứ tự (địa chỉ), và con trỏ chỉ là một biến dùng để lưu số nhà của một ô nhớ khác.**

Chào mừng anh em sang chương **Bộ nhớ & Con trỏ**. Hiểu thấu bài này, bạn sẽ thấy Unreal Engine (`AActor*`, `UWorld*`), hệ thống bộ đệm đồ họa hay cấu trúc cây/đồ thị trở nên trong suốt hơn hẳn.

## Toán tử lấy địa chỉ `&` và giải tham chiếu `*`

Mỗi biến bạn khai báo đều nằm tại một vị trí cụ thể trong RAM. Ta tương tác với vị trí đó qua đúng hai phép toán ngược chiều nhau:

- **`&x` (Address-of):** Trả về **địa chỉ** trong RAM của biến `x`.
- **`*ptr` (Dereference):** Đi theo địa chỉ đang lưu trong `ptr` để **đọc hoặc ghi trực tiếp** giá trị nằm tại ô nhớ đó.

```cpp
#include <cstdint>
#include <iostream>

int main() {
    int32_t playerHp = 100;

    // ptr lưu địa chỉ của playerHp (kieu: con tro toi int32_t)
    int32_t* ptr = &playerHp;

    std::cout << "Gia tri playerHp:  " << playerHp << '\n';
    std::cout << "Dia chi playerHp:  " << ptr << '\n';
    std::cout << "Doc qua con tro:   " << *ptr << '\n';

    // Sua gia tri thong qua con tro -> playerHp bi doi theo!
    *ptr = 65;
    std::cout << "playerHp sau khi sua qua *ptr: " << playerHp << '\n';
    return 0;
}
```

> **Đừng bị hoa mắt bởi ký hiệu `*` và `&`:**
> - Khi đứng trong **khai báo kiểu** (`int32_t* p`), dấu `*` có nghĩa là "biến `p` là con trỏ trỏ tới `int32_t`".
> - Khi đứng trong **biểu thức** (`*p = 65`), dấu `*` là hành động "mở cửa vào ô nhớ mà `p` đang chỉ tới".

Trên hệ điều hành 64-bit hiện đại, mọi con trỏ đều chiếm đúng **8 byte** (`sizeof(int32_t*) == sizeof(double*) == 8`), bất kể đối tượng nó trỏ tới to hay nhỏ bao nhiêu. Nó chỉ lưu mỗi con số địa chỉ thôi mà!

## `nullptr`: cách đánh dấu "chưa trỏ đi đâu cả"

Trong game, một nhân vật không phải lúc nào cũng đang khóa mục tiêu (target) vào một con quái nào đó. Khi không có mục tiêu, con trỏ phải mang giá trị rỗng.

Trong C++ hiện đại (từ C++11), **luôn dùng `nullptr`**, tuyệt đối không dùng `NULL` hay số `0` kiểu C cũ nữa. `nullptr` có kiểu riêng là `std::nullptr_t`, không bị nhầm lẫn thành số nguyên `0` khi nạp chồng hàm.

```cpp
#include <cstdint>
#include <iostream>

struct Enemy {
    int32_t hp;
};

void dealDamage(Enemy* target, int32_t damage) {
    // Luon kiem tra nullptr truoc khi giai tham chieu!
    if (target == nullptr) {
        std::cout << "Khong co muc tieu de tan cong.\n";
        return;
    }

    // Toan tu mui ten (->) la cach viet gon cua (*target).hp
    target->hp -= damage;
    std::cout << "Mau muc tieu con lai: " << target->hp << '\n';
}

int main() {
    Enemy slime{40};
    Enemy* lockedTarget = nullptr;

    dealDamage(lockedTarget, 15); // An toan, khong crash

    lockedTarget = &slime;
    dealDamage(lockedTarget, 15); // Mau muc tieu con lai: 25
    return 0;
}
```

## Số học con trỏ (Pointer Arithmetic)

Khi bạn cộng thêm `1` vào một con trỏ kiểu `T*`, địa chỉ bên trong nó **không tăng thêm 1 byte**, mà tự động nhảy thêm đúng **`sizeof(T)` byte** để chạm ngay đầu phần tử tiếp theo trong mảng liền kề.

```cpp
#include <array>
#include <cstdint>
#include <iostream>

int main() {
    std::array<int32_t, 4> damages{10, 20, 30, 40};
    int32_t* p = damages.data(); // Tro toi phan tu dau tien

    std::cout << "Phan tu 0: " << *p << " (dia chi: " << p << ")\n";
    std::cout << "Phan tu 1: " << *(p + 1) << " (dia chi: " << (p + 1) << ")\n";
    std::cout << "Phan tu 2: " << *(p + 2) << " (dia chi: " << (p + 2) << ")\n";
    return 0;
}
```

Nếu bạn chạy thử đoạn code trên, sẽ thấy hai địa chỉ liên tiếp cách nhau đúng **4 byte** (bằng `sizeof(int32_t)`). Thực chất cú pháp chỉ số mảng `p[i]` trong C++ được định nghĩa hoàn toàn tương đương với `*(p + i)`. Trong thực tế viết gameplay, anh em vẫn nên ưu tiên dùng range-based `for` hoặc `std::span` (C++20) cho an toàn, nhưng hiểu pointer arithmetic là chìa khóa để đọc hiểu các thư viện đồ họa, âm thanh và bộ đệm nhị phân.

## Ba lỗi con trỏ "chết người" hay gặp nhất

Phần lớn các vụ crash ứng dụng C++ (Segmentation Fault trên Linux, Access Violation `0xC0000005` trên Windows) đều xuất phát từ ba kịch bản sau:

### 1. Null Dereference (Giải tham chiếu con trỏ rỗng)
Truy cập `*ptr` hoặc `ptr->field` khi `ptr == nullptr`. Lỗi này thường làm game văng ra màn hình desktop ngay lập tức. Cách phòng tránh: luôn kiểm tra `if (ptr != nullptr)` (hoặc viết gọn `if (ptr)`) trước khi dùng.

### 2. Wild Pointer (Con trỏ chưa khởi tạo)
Khai báo `int32_t* p;` mà không gán `nullptr` hay một địa chỉ hợp lệ. Lúc này `p` chứa một con số rác ngẫu nhiên nào đó. Ghi vào `*p` có thể phá hỏng vùng nhớ của một biến hoàn toàn không liên quan. Quy tắc vàng: **không bao giờ để con trỏ trần không khởi tạo**, hãy viết `int32_t* p = nullptr;`.

### 3. Dangling Pointer (Con trỏ treo)
Đây là loại lỗi khó chịu nhất vì chương trình có thể chạy trơn tru 10 lần đầu rồi mới crash ở lần thứ 11. Dangling pointer xảy ra khi **đối tượng gốc đã bị hủy (ra khỏi scope hoặc bị `delete`) nhưng con trỏ vẫn giữ địa chỉ cũ của nó**:

```cpp
// NGUY HIEM: KHONG BAO GIO VIET NHU THE NAY!
int32_t* getBrokenPointer() {
    int32_t localScore = 999;
    return &localScore; // localScore bi huy ngay khi ham ket thuc!
}
```

Cũng đừng quên bài học ở bài trước: nếu bạn giữ một con trỏ `Bullet* b = &bullets[0];` trỏ vào phần tử của `std::vector`, rồi gọi `bullets.push_back(...)` khiến vector phải cấp phát lại vùng nhớ mới (reallocation), con trỏ `b` lập tức biến thành **dangling pointer**.

## Đọc nhanh `const` đi kèm con trỏ

Có hai vị trí đặt `const` làm thay đổi hoàn toàn ý nghĩa, và mẹo dễ nhớ nhất là **đọc từ phải sang trái**:

```cpp
int32_t a = 10;
int32_t b = 20;

// 1. Con tro toi du lieu HANG (pointer to const int32_t)
const int32_t* pReadOnly = &a;
// *pReadOnly = 15; // LOI: khong duoc sua gia tri cua a
pReadOnly = &b;     // HOP LE: duoc tro sang bien khac

// 2. Con tro HANG (const pointer to int32_t)
int32_t* const pFixedTarget = &a;
*pFixedTarget = 15; // HOP LE: sua gia tri cua a
// pFixedTarget = &b; // LOI: khong duoc doi muc tieu tro toi

// 3. Ca hai deu const
const int32_t* const pLocked = &a;
```

Ở bài tiếp theo, ta sẽ đặt con trỏ lên bàn cân trực tiếp với "người anh em" của nó trong [Reference vs Pointer](/docs/cpp/reference-vs-pointer) để biết chính xác lúc nào nên chọn `&` và lúc nào nên chọn `*` khi thiết kế hàm C++.
