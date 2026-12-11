---
title: "Header, Source và CMake trong dự án C++"
description: "Tổ chức mã nguồn C++ với file .h/.cpp, #pragma once, kỹ thuật forward declaration giúp giảm thời gian biên dịch và viết CMakeLists.txt tối giản cho C++20."
section: "Hiệu năng & Game"
order: 17
tags: ["cpp", "header", "cmake", "forward-declaration", "pragma-once", "build"]
---

Ai từng làm việc với một dự án C++ cỡ trung bình (hoặc từng mở source code Unreal Engine) đều hiểu cảm giác sửa đúng một dòng trong file header rồi ngồi nhìn thanh build chạy lại cả trăm file `.cpp`. Khác với C# hay Go có hệ thống package biên dịch rất nhanh, mô hình biên dịch cổ điển của C++ hoạt động theo kiểu tiền xử lý (preprocessor) sao chép từng file header vào thẳng mỗi đơn vị biên dịch (translation unit).

Hiểu cách tách `.h` và `.cpp`, dùng **forward declaration** đúng lúc và dựng khung `CMakeLists.txt` gọn gàng sẽ giúp dự án của anh em sạch sẽ và biên dịch nhanh hơn gấp nhiều lần.

## Phân vai giữa `.h` và `.cpp`

Quy tắc tách file trong C++ khá trực diện:

- **File Header (`.h` hoặc `.hpp`):** Chỉ chứa **khai báo** (declaration): tên class, chữ ký hàm, kiểu dữ liệu, struct nhỏ, và định nghĩa template/inline. Đây là "bản hợp đồng" để các file khác biết thành phần này tồn tại.
- **File Source (`.cpp`):** Chứa **định nghĩa** (implementation): phần thân thực thi của các hàm. File `.cpp` được biên dịch thành file object (`.o`/`.obj`), sau đó Linker sẽ ghép tất cả lại thành file thực thi cuối cùng.

Mỗi file header luôn cần cơ chế chống nạp trùng lặp (tránh lỗi *redefinition* khi nhiều file cùng `#include` nó). Hiện nay `#pragma once` được hỗ trợ rộng rãi trên mọi trình biên dịch lớn (MSVC, GCC, Clang) và gọn hơn hẳn cặp `#ifndef`/`#define`/`#endif` truyền thống.

```cpp
// include/Weapon.h
#pragma once

#include <string>

class Weapon {
public:
    Weapon(std::string name, int damage);

    int damage() const noexcept;
    const std::string& name() const noexcept;

private:
    std::string name_;
    int damage_;
};
```

```cpp
// src/Weapon.cpp
#include "Weapon.h"
#include <utility>

Weapon::Weapon(std::string name, int damage)
    : name_(std::move(name)), damage_(damage) {}

int Weapon::damage() const noexcept { return damage_; }
const std::string& Weapon::name() const noexcept { return name_; }
```

## Forward Declaration: vũ khí giảm thời gian biên dịch

Giả sử lớp `Player` trong `Player.h` chỉ giữ một con trỏ `Weapon*` hoặc nhận tham số `const Weapon&`. Nếu bạn `#include "Weapon.h"` ngay trong `Player.h`, bất cứ khi nào bạn sửa một dòng nhỏ trong `Weapon.h`, mọi file nào có `#include "Player.h"` (ví dụ `HUD.cpp`, `SaveSystem.cpp`, `EnemyAI.cpp`) đều bị kéo theo biên dịch lại từ đầu.

Thay vào đó, trong `Player.h`, trình biên dịch chỉ cần biết `Weapon` là một class tồn tại (vì kích thước con trỏ `Weapon*` luôn cố định là 8 byte trên hệ 64-bit). Ta dùng **forward declaration** (`class Weapon;`) ở header, và chỉ `#include "Weapon.h"` bên trong `Player.cpp` nơi thật sự gọi tới hàm của `Weapon`:

```cpp
// include/Player.h
#pragma once

#include <string>

class Weapon; // Forward declaration: không cần #include "Weapon.h" ở đây!

class Player {
public:
    explicit Player(std::string name);
    void equip(Weapon* weapon);
    void attack() const;

private:
    std::string name_;
    Weapon* equippedWeapon_ = nullptr;
};
```

```cpp
// src/Player.cpp
#include "Player.h"
#include "Weapon.h" // Chỉ include ở file .cpp nơi cần gọi weapon->damage()
#include <iostream>
#include <utility>

Player::Player(std::string name) : name_(std::move(name)) {}

void Player::equip(Weapon* weapon) {
    equippedWeapon_ = weapon;
}

void Player::attack() const {
    if (equippedWeapon_) {
        std::cout << name_ << " đánh bằng " << equippedWeapon_->name()
                  << " gây " << equippedWeapon_->damage() << " sát thương.\n";
    }
}
```

Khi nào thì **không thể** dùng forward declaration mà bắt buộc phải `#include`?

- Khi class của bạn chứa đối tượng theo giá trị (`Weapon weapon_;`), vì trình biên dịch cần biết chính xác kích thước `sizeof(Weapon)`.
- Khi class kế thừa từ lớp kia (`class Boss : public Enemy`).
- Khi bạn truy cập trực tiếp thành viên hoặc gọi hàm của lớp đó ngay bên trong file header (hàm inline).

Lưu ý nhỏ: nếu `Player.h` dùng `std::unique_ptr<Weapon>`, bạn vẫn forward declare được `class Weapon;`, nhưng nhớ khai báo destructor `~Player();` ở `.h` rồi định nghĩa `Player::~Player() = default;` bên trong `Player.cpp` (nơi `Weapon` đã có định nghĩa đầy đủ).

## `CMakeLists.txt` tối giản cho dự án C++20

Khi có từ 2 file `.cpp` trở lên, gõ lệnh `g++` hay `clang++` thủ công mỗi lần build rất dễ sai sót và khó chia sẻ giữa Windows (MSVC/Visual Studio), macOS và Linux. **CMake** là tiêu chuẩn chung của thế giới C++ hiện đại: bạn mô tả cấu trúc dự án một lần duy nhất trong `CMakeLists.txt`, CMake sẽ tự sinh ra file build cho hệ điều hành của bạn (Ninja, Make, Visual Studio Solution).

Cấu trúc thư mục gọn gàng cho một dự án nhỏ:

```text
MiniRpg/
├── CMakeLists.txt
├── include/
│   ├── Player.h
│   └── Weapon.h
└── src/
    ├── main.cpp
    ├── Player.cpp
    └── Weapon.cpp
```

Và đây là file `CMakeLists.txt` hiện đại, tối giản, không chứa mấy cú pháp cổ lỗ sĩ thời CMake 2.x:

```cmake
cmake_minimum_required(VERSION 3.20)
project(MiniRpg LANGUAGES CXX)

add_executable(mini_rpg
    src/main.cpp
    src/Player.cpp
    src/Weapon.cpp
)

# Bật chuẩn C++20 chuẩn chỉ theo từng target
target_compile_features(mini_rpg PRIVATE cxx_std_20)
set_target_properties(mini_rpg PROPERTIES CXX_EXTENSIONS OFF)

# Cho phép viết #include "Player.h" thay vì đường dẫn tương đối rắc rối
target_include_directories(mini_rpg PRIVATE include)

# Bật cảnh báo nghiêm ngặt để bắt lỗi sớm
if(MSVC)
    target_compile_options(mini_rpg PRIVATE /W4)
else()
    target_compile_options(mini_rpg PRIVATE -Wall -Wextra -Wpedantic)
endif()
```

Để cấu hình và biên dịch (luôn build ra thư mục riêng `build/` để giữ sạch thư mục mã nguồn):

```bash
cmake -S . -B build -DCMAKE_BUILD_TYPE=Release
cmake --build build --parallel
```

> **Mẹo nhỏ:** Hãy giữ thói quen liệt kê tường minh các file `.cpp` trong `add_executable(...)` thay vì dùng `file(GLOB ...)`. Nhờ đó, mỗi khi bạn thêm file mới và sửa `CMakeLists.txt`, CMake tự động nhận diện và cập nhật lại hệ thống build mà không bị sót file.

Đã có dự án đa file chạy gọn với CMake rồi, bước tiếp theo bất kỳ game nào cũng cần là lưu cấu hình, đọc dữ liệu màn chơi từ ổ đĩa và xử lý lỗi thật kỷ luật. Cùng xem cách C++20 làm việc với file và lý do vì sao nhiều game engine không dùng `try/catch` ở bài sau: [Đọc ghi file và Xử lý lỗi](/docs/cpp/doc-ghi-file-va-xu-ly-loi).
