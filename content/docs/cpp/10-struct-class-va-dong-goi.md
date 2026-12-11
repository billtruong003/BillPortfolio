---
title: "Struct, Class và đóng gói trong C++: Initializer List, Destructor và const"
description: "Phân biệt struct và class trong C++ (khác hoàn toàn C#), cách đóng gói bảo vệ trạng thái hợp lệ, viết constructor initializer list tối ưu, destructor và const member function."
section: "Hướng đối tượng"
order: 10
tags: ["c++", "struct", "class", "oop", "encapsulation", "initializer list", "const"]
---

Nếu anh em xuất thân từ C#, có một hiểu lầm rất lớn cần gỡ bỏ ngay ở giây đầu tiên bước vào chương **Hướng đối tượng** của C++: trong C#, `struct` là kiểu giá trị nằm trên Stack còn `class` là kiểu tham chiếu nằm trên Heap. **Trong C++, điều đó hoàn toàn không đúng!**

Cả `struct` lẫn `class` trong C++ đều có thể nằm trên Stack hoặc trên Heap tùy cách bạn khởi tạo, đều có constructor, destructor, hàm thành viên và hỗ trợ kế thừa giống hệt nhau. Sự khác biệt về mặt ngôn ngữ chỉ gói gọn trong đúng một chi tiết: **quyền truy cập mặc định**.

## `struct` vs `class` trong C++

- **`struct`:** Mọi thành viên và kế thừa mặc định là **`public`**.
- **`class`:** Mọi thành viên và kế thừa mặc định là **`private`**.

Vì mặt kỹ thuật gần như đồng nhất, cộng đồng C++ (và cả C++ Core Guidelines) thống nhất một quy ước thiết kế rất trực quan:

- **Dùng `struct`** cho các gói dữ liệu thuần túy (POD / aggregate) mà các trường có thể thay đổi độc lập với nhau, không cần quy tắc ràng buộc phức tạp. Ví dụ: `Vec3 { float x, y, z; }`, `ColorRGBA`, `RaycastHit`.
- **Dùng `class`** khi đối tượng có **bất biến (invariant)** cần bảo vệ, tức là dữ liệu bên trong không được phép rơi vào trạng thái vô lý (ví dụ máu hiện tại không được vượt quá máu tối đa hay tụt xuống dưới 0, hoặc quản lý một tài nguyên RAII).

```cpp
// struct: du lieu thuan, cac truong doc lap nhau
struct Vec3 {
    float x = 0.0f;
    float y = 0.0f;
    float z = 0.0f;
};
```

## Đóng gói (Encapsulation) và bảo vệ bất biến

Đóng gói không chỉ là "giấu biến vào `private` rồi viết getter/setter cho mọi biến một cách máy móc". Mục đích thật sự của đóng gói là **đảm bảo không đoạn code bên ngoài nào có thể vô tình đẩy đối tượng vào trạng thái sai lệch**.

Hãy nhìn lớp `HealthComponent` dưới đây:

```cpp
#include <algorithm>
#include <cstdint>
#include <iostream>
#include <string>
#include <utility>

class HealthComponent {
public:
    // Constructor su dung Member Initializer List
    HealthComponent(std::string ownerName, int32_t maxHp)
        : ownerName_(std::move(ownerName)),
          maxHp_(std::max(1, maxHp)),
          currentHp_(maxHp_) {}

    // Destructor: tu dong chay khi doi tuong bi huy
    ~HealthComponent() {
        std::cout << "[Health] Don dep thanh phan mau cua " << ownerName_ << '\n';
    }

    // Cac phuong thuc thay doi trang thai co kiem soat
    void takeDamage(int32_t amount) {
        if (amount <= 0) return;
        currentHp_ = std::max(0, currentHp_ - amount);
    }

    void heal(int32_t amount) {
        if (amount <= 0 || !isAlive()) return;
        currentHp_ = std::min(maxHp_, currentHp_ + amount);
    }

    // Cac const member function: cam ket KHONG sua trang thai doi tuong
    int32_t currentHp() const { return currentHp_; }
    int32_t maxHp() const { return maxHp_; }
    bool isAlive() const { return currentHp_ > 0; }
    const std::string& ownerName() const { return ownerName_; }

private:
    std::string ownerName_;
    int32_t maxHp_;
    int32_t currentHp_;
};

void printHealthHud(const HealthComponent& health) {
    // Goi duoc currentHp(), maxHp(), isAlive() VI chung duoc danh dau const!
    std::cout << health.ownerName() << ": "
              << health.currentHp() << '/' << health.maxHp()
              << (health.isAlive() ? " [Song]\n" : " [Da ha guc]\n");
}

int main() {
    HealthComponent hero("Kiem Si", 120);
    hero.takeDamage(45);
    printHealthHud(hero); // Kiem Si: 75/120 [Song]

    hero.heal(100);       // Tu dong chan khong vuot qua 120
    printHealthHud(hero); // Kiem Si: 120/120 [Song]
    return 0;
}
```

Đằng sau lớp nhỏ gọn trên có ba kỹ thuật cốt lõi mà mọi lập trình viên C++ cần biến thành phản xạ tự nhiên.

## 1. Member Initializer List (Danh sách khởi tạo thành viên)

Hãy để ý đoạn đứng sau dấu hai chấm `:` trong constructor:

```cpp
HealthComponent(std::string ownerName, int32_t maxHp)
    : ownerName_(std::move(ownerName)),
      maxHp_(std::max(1, maxHp)),
      currentHp_(maxHp_) {}
```

Tại sao không viết `ownerName_ = ownerName;` bên trong cặp ngoặc nhọn `{ }` cho quen mắt? Có ba lý do rất xác đáng:

- **Nhanh hơn (không khởi tạo 2 lần):** Nếu gán bên trong `{ }`, C++ sẽ **khởi tạo mặc định** `ownerName_` thành chuỗi rỗng trước, rồi mới chạy toán tử gán để ghi đè vào. Dùng initializer list sẽ khởi tạo trực tiếp đúng một lần duy nhất.
- **Bắt buộc với thành viên `const` và Reference (`T&`):** Hai loại thành viên này không thể gán lại trong thân hàm, nên chỉ có thể khởi tạo qua initializer list.
- **Thứ tự khởi tạo cực kỳ quan trọng:** Các biến thành viên luôn được khởi tạo theo **đúng thứ tự bạn khai báo chúng trong phần `private:`**, không phải thứ tự bạn viết trên dòng initializer list! Trong ví dụ trên, `maxHp_` được khai báo trước `currentHp_` nên việc viết `currentHp_(maxHp_)` hoàn toàn an toàn. Nếu khai báo ngược thứ tự, `currentHp_` sẽ đọc phải giá trị rác của `maxHp_` trước khi `maxHp_` kịp khởi tạo (cờ `-Wall` sẽ cảnh báo lỗi này ngay).

## 2. Destructor (`~ClassName()`)

Mỗi class chỉ có duy nhất một Destructor (không nhận tham số, không có kiểu trả về), tự động được gọi khi đối tượng trên Stack rời khỏi scope hoặc khi `unique_ptr`/`shared_ptr` giải phóng đối tượng trên Heap.

Một quy tắc đẹp trong C++ hiện đại gọi là **Rule of Zero**: nếu class của bạn chỉ chứa các kiểu chuẩn hoặc thành viên RAII sẵn có (`int32_t`, `std::string`, `std::vector`, `std::unique_ptr`), bạn **không cần tự viết destructor hay copy/move constructor** nào cả. Trình biên dịch sẽ tự sinh ra phần dọn dẹp hoàn hảo cho bạn (trong ví dụ `HealthComponent` ở trên, Bill chỉ viết destructor để in log minh họa vòng đời thôi). Chỉ khi tự tay quản lý tài nguyên cấp thấp (con trỏ thô, file handle C, GPU handle) bạn mới cần tự viết destructor theo nguyên tắc RAII.

## 3. `const` Member Function (Hàm thành viên hằng)

Để ý từ khóa `const` nằm ngay sau danh sách tham số:

```cpp
int32_t currentHp() const { return currentHp_; }
```

Trong C++, khi một hàm nhận tham số dạng `const HealthComponent& health` (như hàm `printHealthHud` ở trên), trình biên dịch **chỉ cho phép gọi những phương thức có gắn chữ `const` ở cuối**. Nếu bạn quên gắn `const` cho hàm `currentHp()`, đoạn code `printHealthHud` sẽ lập tức báo lỗi biên dịch dù bên trong hàm `currentHp()` chẳng sửa gì cả!

Thói quen chuyên nghiệp (gọi là **const-correctness**): bất kỳ phương thức nào chỉ đọc dữ liệu mà không làm thay đổi trạng thái đối tượng, hãy mặc định gắn `const` ngay lúc gõ chữ ký hàm.

---

Khi đã gói gọn dữ liệu và hành vi sạch sẽ vào từng `struct` và `class`, bước tiếp theo trong kiến trúc game engine là cách tái sử dụng hành vi chung giữa hàng loạt loại nhân vật, quái vật và vũ khí khác nhau. Cùng Bill đi tiếp sang bài [Kế thừa và đa hình trong C++](/docs/cpp/ke-thua-va-da-hinh) nhé!
