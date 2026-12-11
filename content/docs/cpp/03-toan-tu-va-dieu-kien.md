---
title: "Toán tử, Bitwise Flags và câu lệnh điều kiện trong C++"
description: "Hiểu rõ toán tử số học, cách dùng toán tử bitwise làm collision mask và cờ trạng thái game, cấu trúc if/else, switch và cú pháp if có initializer từ C++17."
section: "Nền tảng"
order: 3
tags: ["c++", "toán tử", "bitwise", "bitmask", "if else", "switch", "cpp17"]
---

Khi nhân vật vung kiếm chém trúng một vật thể trong màn chơi, engine phải ra quyết định trong nháy mắt: vật thể đó là kẻ địch, tường đá hay vùng trigger ẩn? Sát thương có chí mạng không? Nạn nhân đang có trạng thái miễn nhiễm hay choáng không? Toàn bộ những câu hỏi đó được giải quyết bằng hai công cụ cốt lõi trong bài này: **toán tử** (đặc biệt là bitwise) và **rẽ nhánh điều kiện**.

## Toán tử số học và hai cái bẫy nhỏ

Các toán tử `+`, `-`, `*`, `/`, `%` trong C++ quen thuộc với hầu hết lập trình viên, nhưng có hai chi tiết anh em mới học rất dễ vấp:

1. **Chia hai số nguyên sẽ cắt cụt phần thập phân:** `5 / 2` cho ra `2`, không phải `2.5`. Nếu muốn lấy tỉ lệ phần trăm máu (`currentHp / maxHp`), bắt buộc phải ép ít nhất một vế sang `float`, ví dụ `static_cast<float>(currentHp) / maxHp`.
2. **Toán tử chia lấy dư `%` chỉ dùng cho số nguyên:** Muốn xoay vòng chỉ số trong mảng (ví dụ đổi vũ khí từ slot cuối quay lại slot 0), biểu thức `(slot + 1) % totalSlots` cực kỳ tiện. Lưu ý tránh chia hoặc lấy dư cho `0` vì đó là Undefined Behavior (thường làm crash chương trình ngay lập tức).

## Bitwise Flags: vũ khí tối ưu của lập trình game

Thay vì khai báo 8 biến `bool` rời rạc tốn 8 byte cho trạng thái nhân vật (`isPoisoned`, `isStunned`, `isInvisible`, `isInvincible`...), lập trình viên game và engine thường nén tối đa 32 cờ trạng thái vào duy nhất **một biến `uint32_t` (4 byte)**. Mỗi bit (`0` hoặc `1`) đại diện cho một cờ độc lập. Hệ thống Layer va chạm (Collision Mask) trong Unity, Unreal hay Box2D đều vận hành đúng theo cơ chế này.

Sáu toán tử thao tác bit anh em cần nắm:

- `<<` (dịch trái): `1u << n` tạo ra một số chỉ có đúng bit thứ `n` bật bằng `1`.
- `|` (OR): **Bật** thêm cờ mà không làm mất các cờ đang bật.
- `&` (AND): **Kiểm tra** xem một hoặc nhiều cờ có đang bật hay không.
- `~` (NOT) kết hợp `&`: **Tắt** một cờ cụ thể.
- `^` (XOR): **Đảo** trạng thái cờ (đang bật thành tắt, đang tắt thành bật).

Hãy xem cách xây dựng một bộ Collision Mask gọn nhẹ bằng C++20:

```cpp
#include <cstdint>
#include <iostream>

namespace CollisionLayer {
    constexpr uint32_t None       = 0;
    constexpr uint32_t Player     = 1u << 0; // 0001 (1)
    constexpr uint32_t Enemy      = 1u << 1; // 0010 (2)
    constexpr uint32_t Projectile = 1u << 2; // 0100 (4)
    constexpr uint32_t Wall       = 1u << 3; // 1000 (8)
}

int main() {
    // Dan cua nguoi choi chi va cham voi Enemy va Wall
    uint32_t bulletMask = CollisionLayer::Enemy | CollisionLayer::Wall;

    // Kiem tra co va cham voi Enemy hay khong
    if ((bulletMask & CollisionLayer::Enemy) != 0) {
        std::cout << "Dan co the trung Enemy!\n";
    }

    // Kiem tra voi Player
    if ((bulletMask & CollisionLayer::Player) == 0) {
        std::cout << "Dan di xuyen qua Player (khong friendly fire).\n";
    }

    // Bat trang thai xuyen tuong (tat co Wall)
    bulletMask &= ~CollisionLayer::Wall;

    // Dao co Player (bat friendly fire)
    bulletMask ^= CollisionLayer::Player;

    std::cout << "Mask moi (dang thap phan): " << bulletMask << '\n';
    return 0;
}
```

Một lưu ý nhỏ về thứ tự ưu tiên toán tử: trong C++, toán tử so sánh `==` và `!=` có độ ưu tiên **cao hơn** `&`. Vì vậy luôn bọc phép `&` trong cặp ngoặc đơn `(mask & flag) != 0` để tránh bug ngầm cực kỳ oái oăm.

## Câu lệnh `if / else` và `if` có Initializer (C++17)

Cấu trúc `if / else if / else` cơ bản chắc mọi người đã quá quen. Điểm hay của C++ hiện đại (từ C++17) là cho phép **khai báo và khởi tạo một biến tạm ngay trong đầu câu lệnh `if`**, ngăn cách với điều kiện bằng dấu chấm phẩy `;`:

```cpp
#include <cstdint>
#include <iostream>

int32_t calculateCritDamage(int32_t baseDamage, bool isCrit) {
    return isCrit ? baseDamage * 2 : baseDamage;
}

int main() {
    int32_t enemyArmor = 15;

    // Bien finalDamage chi ton tai trong pham vi if/else nay
    if (int32_t finalDamage = calculateCritDamage(20, true) - enemyArmor; finalDamage > 0) {
        std::cout << "Gay ra " << finalDamage << " sat thuong!\n";
    } else {
        std::cout << "Giap qua day, khong gay sat thuong.\n";
    }

    // O day khong the truy cap finalDamage -> scope sach se, tranh dung nham bien cu
    return 0;
}
```

Cú pháp này đặc biệt tỏa sáng khi làm việc với con trỏ, smart pointer hoặc hàm tìm kiếm trong container (`if (auto it = map.find(id); it != map.end())`). Phạm vi sống (scope) của biến tạm càng hẹp, code càng khó phát sinh lỗi đặt trùng tên hay giữ tài nguyên quá lâu.

## Câu lệnh `switch` và `enum class`

Khi cần rẽ nhánh theo nhiều giá trị rời rạc của một biến nguyên hoặc kiểu liệt kê (`enum class`), `switch` vừa rõ ràng hơn chuỗi `else if` dài dằng dặc, vừa giúp trình biên dịch dễ sinh ra bảng nhảy (**jump table**) chạy với tốc độ O(1).

```cpp
#include <iostream>

enum class WeaponType {
    Sword,
    Bow,
    Staff
};

void describeWeapon(WeaponType weapon) {
    switch (weapon) {
        case WeaponType::Sword:
            std::cout << "Can chien, sat thuong vat ly cao.\n";
            break;
        case WeaponType::Bow:
            std::cout << "Tam xa, can mui ten.\n";
            break;
        case WeaponType::Staff:
            std::cout << "Phep thuat, tieu hao mana.\n";
            break;
    }
}

int main() {
    describeWeapon(WeaponType::Bow);
    return 0;
}
```

Hai chi tiết đáng giá khi viết `switch` trong C++20:

- **Đừng quên `break;`:** Khác với C#, C++ mặc định cho phép "trượt xuống" (`fallthrough`) nhánh `case` bên dưới nếu bạn quên `break;`. Trường hợp cố tình muốn hai nhánh chạy chung một đoạn logic thì đánh dấu rõ bằng thuộc tính `[[fallthrough]];` để trình biên dịch và đồng đội biết bạn cố ý chứ không phải gõ thiếu.
- **Không viết nhánh `default:` thừa khi đã xử lý hết mọi giá trị của `enum class`:** Khi bật `-Wall`, nếu sau này team thêm một loại vũ khí mới là `WeaponType::Dagger` mà bạn quên xử lý trong `switch`, trình biên dịch sẽ lập tức báo warning giúp bạn không bỏ sót logic.

## Chú ý thêm về toán tử logic ngắn mạch (Short-circuit)

Trong biểu thức `A && B`, nếu `A` đã là `false`, C++ sẽ **không thèm chạy `B`**. Tương tự với `A || B`, nếu `A` đã là `true`, vế `B` bị bỏ qua.

Mẹo thực chiến:
- Luôn đặt điều kiện kiểm tra an toàn (như `ptr != nullptr` hoặc `index < size`) ở vế trái trước khi truy cập dữ liệu ở vế phải.
- Nếu hai vế độc lập nhau, đặt điều kiện rẻ tiền hơn (so sánh một biến `bool` hoặc `int`) lên trước điều kiện đắt tiền hơn (gọi hàm raycast hoặc tính khoảng cách).

Ở bài tiếp theo, mình sẽ mở rộng từ xử lý một đối tượng sang duyệt hàng nghìn thực thể mỗi khung hình và cách đóng gói logic gọn gàng qua [Vòng lặp và hàm trong C++](/docs/cpp/vong-lap-va-ham).
