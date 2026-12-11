---
title: "Smart Pointer trong C++: unique_ptr, shared_ptr, weak_ptr và quyền sở hữu"
description: "Làm chủ std::unique_ptr, std::make_unique, std::shared_ptr, std::weak_ptr chống vòng lặp tham chiếu (cyclic reference) và quy tắc dùng raw pointer không sở hữu trong C++20."
section: "Bộ nhớ & Con trỏ"
order: 9
tags: ["c++", "smart pointer", "unique_ptr", "shared_ptr", "weak_ptr", "memory", "raii"]
---

Trong C++ hiện đại, nếu Bill mở một Pull Request và thấy ai đó viết lệnh `new` hoặc `delete` trần giữa code gameplay, câu hỏi đầu tiên chắc chắn là: *"Tại sao chỗ này không dùng Smart Pointer hoặc `std::vector`?"*

Nhờ áp dụng triết lý RAII từ bài trước vào thư viện `<memory>`, C++ cung cấp ba loại con trỏ thông minh giúp bộ nhớ trên Heap tự động dọn dẹp sạch sẽ, đồng thời thể hiện cực rõ **ai đang sở hữu đối tượng nào**.

## 1. `std::unique_ptr`: sở hữu độc quyền, chi phí bằng 0

Đây là loại smart pointer bạn sẽ dùng trong **90% trường hợp** cần cấp phát động một đối tượng đơn lẻ (ví dụ một màn chơi sở hữu một `Boss`, một nhân vật sở hữu một `Weapon` đang cầm).

Đặc điểm cực "ngon" của `std::unique_ptr`:

- **Sở hữu duy nhất:** Tại một thời điểm chỉ có đúng **1** `unique_ptr` giữ đối tượng. Bạn **không thể copy** nó (trình biên dịch chặn ngay), nhưng có thể **chuyển quyền sở hữu** sang nơi khác bằng `std::move`.
- **Zero overhead:** Kích thước của `std::unique_ptr<T>` đúng bằng một con trỏ trần `T*` (8 byte trên máy 64-bit), tốc độ giải tham chiếu ngang ngửa 100%.
- **Luôn tạo bằng `std::make_unique`:** An toàn hơn khi có exception và gọn gàng hơn vì không phải lặp lại tên kiểu hai lần.

```cpp
#include <cstdint>
#include <iostream>
#include <memory>
#include <string>
#include <utility>

struct Weapon {
    std::string name;
    int32_t damage;

    Weapon(std::string n, int32_t d) : name(std::move(n)), damage(d) {
        std::cout << "+ Tao vu khi: " << name << '\n';
    }
    ~Weapon() {
        std::cout << "- Huy vu khi: " << name << '\n';
    }
};

int main() {
    auto sword = std::make_unique<Weapon>("Kiem Lua", 80);
    std::cout << "Sat thuong: " << sword->damage << '\n';

    // auto copy = sword; // LOI BIEN DICH! Khong duoc copy unique_ptr

    // Chuyen quyen so huu sang equippedWeapon
    std::unique_ptr<Weapon> equippedWeapon = std::move(sword);

    if (sword == nullptr) {
        std::cout << "Bien sword cu gio da rong (nullptr).\n";
    }

    // Khi roi khoi main(), equippedWeapon tu dong goi ~Weapon()!
    return 0;
}
```

## 2. `std::shared_ptr`: đồng sở hữu với bộ đếm tham chiếu

Đôi khi một tài nguyên (ví dụ một bộ Texture nặng hay một cấu hình dùng chung giữa nhiều hệ thống) không thuộc quyền quản lý độc quyền của một đối tượng nào. Lúc đó ta cần **`std::shared_ptr`**.

Bên trong, `std::shared_ptr` duy trì một **Control Block** chứa bộ đếm tham chiếu (`use_count`):
- Mỗi lần bạn copy một `shared_ptr`, bộ đếm tăng lên `1`.
- Mỗi lần một `shared_ptr` bị hủy hoặc gán lại, bộ đếm giảm đi `1`.
- Khi bộ đếm chạm đúng `0`, đối tượng gốc tự động bị hủy.

**Luôn ưu tiên tạo bằng `std::make_shared<T>(...)`:** hàm này cấp phát đối tượng `T` và Control Block trong **cùng một khối nhớ Heap duy nhất** (thay vì 2 lần cấp phát riêng lẻ nếu viết `std::shared_ptr<T>(new T)`), nhanh hơn và thân thiện với CPU Cache hơn.

> **Cảnh báo hiệu năng cho game dev:** `std::shared_ptr` không miễn phí như `unique_ptr`. Kích thước của nó gấp đôi con trỏ trần (16 byte), và mỗi lần copy/hủy đều phải tăng giảm bộ đếm bằng phép toán **atomic** (để an toàn đa luồng). Đừng tiện tay dùng `shared_ptr` cho mọi thứ hay copy nó trong vòng lặp chạy 60 lần/giây; nếu chỉ cần truyền vào hàm để đọc, hãy truyền `const T&` hoặc `T*`!

## 3. `std::weak_ptr`: phá vỡ vòng lặp tham chiếu (Cyclic Reference)

Điểm yếu kinh điển của cơ chế đếm tham chiếu là **tham chiếu vòng**: đối tượng `A` giữ `shared_ptr` trỏ tới `B`, và `B` cũng giữ `shared_ptr` trỏ ngược lại `A`. Khi mọi biến bên ngoài đã hủy hết, `use_count` của cả `A` lẫn `B` vẫn mãi kẹt ở `1`! Cả hai nằm lì trong RAM cho tới khi tắt game.

**`std::weak_ptr`** ra đời để giải quyết chính xác tình huống này (và các kịch bản kiểu "quái đang nhắm theo dõi một mục tiêu, nhưng không giữ cho mục tiêu đó sống mãi nếu người chơi đã thoát màn").

`weak_ptr` quan sát một `shared_ptr` nhưng **không tăng bộ đếm tham chiếu sở hữu**. Trước khi sử dụng, bạn gọi `.lock()` để kiểm tra xem đối tượng gốc còn sống hay đã bị hủy:

```cpp
#include <iostream>
#include <memory>
#include <string>

struct Node {
    std::string name;
    std::shared_ptr<Node> child;
    std::weak_ptr<Node> parent; // Dung weak_ptr de pha vong lap!

    explicit Node(std::string n) : name(std::move(n)) {}
    ~Node() { std::cout << "Da huy Node: " << name << '\n'; }
};

int main() {
    auto root = std::make_shared<Node>("Root");
    auto leaf = std::make_shared<Node>("Leaf");

    root->child = leaf;
    leaf->parent = root; // Khong tang use_count cua root

    // Truy cap an toan qua lock() ket hop if co initializer (C++17)
    if (auto p = leaf->parent.lock(); p != nullptr) {
        std::cout << "Cha cua Leaf la: " << p->name << '\n';
    }

    // Ra khoi scope: ca Root va Leaf deu duoc huy sach se, khong leak!
    return 0;
}
```

## Quy tắc vàng: dùng Raw Pointer (`T*`) làm "Người quan sát" (Non-owning Observer)

Nhiều bạn mới học Smart Pointer hay rơi vào một thái cực khác: chỗ nào cũng truyền `std::unique_ptr<Enemy>&` hoặc `std::shared_ptr<Enemy>` vào tham số hàm. Thực tế, theo **C++ Core Guidelines**, cách thiết kế sạch nhất là tách bạch hoàn toàn giữa **Sở hữu (Ownership)** và **Sử dụng/Quan sát (Observation)**:

- **Ai sở hữu tài nguyên trên Heap?** Dùng `std::unique_ptr<T>` (hoặc `std::shared_ptr<T>` nếu thật sự đồng sở hữu).
- **Hàm chỉ mượn đối tượng để tính toán, không quan tâm nó nằm trên Stack hay Heap?**
  - Nhận **`T&`** hoặc **`const T&`** nếu đối tượng chắc chắn tồn tại.
  - Nhận **`T*`** hoặc **`const T*`** nếu có thể `nullptr` (lấy con trỏ trần từ smart pointer bằng hàm `.get()`).

```cpp
void renderMesh(const Weapon& weapon) {
    std::cout << "Ve vu khi: " << weapon.name << '\n';
}

// Goi ham tu unique_ptr:
auto axe = std::make_unique<Weapon>("Riu Chien", 95);
renderMesh(*axe); // Ham renderMesh dung duoc cho ca Stack object lan Heap object!
```

## Tóm tắt nhanh chọn loại nào cho đúng

1. **Mặc định đặt trên Stack** (hoặc trong `std::vector`) bất cứ khi nào có thể. Đừng cấp phát Heap nếu không cần thiết.
2. **Cần cấp phát Heap với 1 chủ sở hữu:** `std::unique_ptr` + `std::make_unique`.
3. **Cần nhiều chủ đồng sở hữu vòng đời:** `std::shared_ptr` + `std::make_shared`.
4. **Cần theo dõi một `shared_ptr` mà không giữ sống nó (tránh cyclic leak):** `std::weak_ptr` + `.lock()`.
5. **Chỉ quan sát, không sở hữu:** `const T&`, `T&`, hoặc raw pointer `T*`.

Tới đây anh em đã vượt qua cửa ải khó nhất của C++ là bộ nhớ và con trỏ rồi đấy! Từ bài tiếp theo, ta chuyển sang chương **Hướng đối tượng** để học cách đóng gói dữ liệu và hành vi bài bản trong [Struct, Class và đóng gói](/docs/cpp/struct-class-va-dong-goi).
