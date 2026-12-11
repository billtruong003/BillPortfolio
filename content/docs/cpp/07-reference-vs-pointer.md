---
title: "Reference vs Pointer trong C++: khác nhau ở đâu và chọn sao cho chuẩn?"
description: "So sánh chi tiết Reference (T&, const T&) và Pointer (T*) trong C++20: khả năng null, đổi đích trỏ, cú pháp và nguyên tắc chọn kiểu tham số chuẩn cho API C++ hiện đại."
section: "Bộ nhớ & Con trỏ"
order: 7
tags: ["c++", "reference", "pointer", "api design", "const reference", "bộ nhớ"]
---

Một câu hỏi mà gần như 100% lập trình viên mới làm quen C++ (kể cả anh em từ C# nhảy sang Unreal C++) đều từng thắc mắc: **"Cả Reference (`T&`) lẫn Pointer (`T*`) đều giúp truyền biến vào hàm mà không copy và đều sửa được biến gốc. Vậy C++ sinh ra cả hai làm gì cho rối?"**

Câu trả lời nằm ở **hợp đồng giao tiếp (API Contract)** giữa người viết hàm và người gọi hàm. Chọn đúng giữa Reference và Pointer giúp code của bạn tự nói lên ý đồ mà không cần viết dòng comment giải thích dài dòng nào.

## Hiểu bản chất Reference: bí danh (Alias) gắn chặt với biến gốc

Một **Reference (`T&`)** không phải là một biến độc lập chứa địa chỉ để bạn tự do xoay đi nơi khác. Nó đơn giản là một **tên gọi khác (alias)** gắn chết vào một đối tượng đã tồn tại sẵn:

```cpp
#include <cstdint>
#include <iostream>

int main() {
    int32_t hp = 100;
    int32_t& hpAlias = hp; // Bat buoc phai gan ngay luc khai bao

    hpAlias -= 30;
    std::cout << "hp: " << hp << '\n'; // 70 (ca hai la cung mot o nho)
    return 0;
}
```

Bên dưới mã máy, trình biên dịch thường triển khai reference bằng địa chỉ bộ nhớ giống con trỏ. Nhưng ở tầng ngôn ngữ, bộ luật chặt chẽ hơn hẳn của reference tạo ra giá trị cực lớn về độ an toàn.

## Bảng so sánh trực tiếp Reference và Pointer

| Tiêu chí | Reference (`T&` / `const T&`) | Pointer (`T*` / `const T*`) |
|---|---|---|
| **Có thể rỗng (`nullptr`) không?** | **Không.** Luôn phải gắn với một đối tượng hợp lệ. | **Có.** Có thể mang giá trị `nullptr`. |
| **Bắt buộc khởi tạo ngay?** | **Có.** Khai báo `int& r;` là lỗi biên dịch ngay. | **Không bắt buộc** (nhưng luôn nên gán `nullptr`). |
| **Đổi sang trỏ đối tượng khác được không?** | **Không.** Gắn với ai là đi theo suốt vòng đời. | **Có.** Thoải mái gán lại `ptr = &other;`. |
| **Cú pháp truy cập** | Dùng dấu chấm `.` tự nhiên như biến thường. | Phải giải tham chiếu `*ptr` hoặc dùng `ptr->`. |
| **Hỗ trợ số học (`+ 1`, `- 1`)** | Không. | Có (duyệt mảng/buffer thô). |
| **Gán `a = b`** | Sửa **giá trị** của biến gốc mà `a` đại diện. | Đổi **địa chỉ** mà con trỏ `a` đang trỏ tới. |

Cạm bẫy rất hay gặp với người mới khi dùng reference:

```cpp
int32_t hp = 100;
int32_t mana = 50;
int32_t& ref = hp;

ref = mana; // KHONG phai chuyen ref sang mana!
            // Day la gan gia tri cua mana (50) vao hp!
```

Sau lệnh `ref = mana;`, cả `hp` và `ref` đều mang giá trị `50`, và `ref` vẫn mãi là bí danh của `hp`.

## Khi nào nên chọn Reference, khi nào nên chọn Pointer trong API C++ hiện đại?

Hãy đặt cùng một tình huống thực tế trong game lên bàn để thấy sự rõ ràng của hai kiểu chữ ký hàm: một kỹ năng hồi máu cần biết **ai là người thi triển** (bắt buộc phải tồn tại), **thông số kỹ năng** (chỉ đọc, không sửa), và **mục tiêu đồng đội được chọn** (có thể không chọn ai cả, lúc đó sẽ tự hồi máu cho bản thân).

```cpp
#include <cstdint>
#include <iostream>
#include <string>

struct Character {
    std::string name;
    int32_t hp;
    int32_t maxHp;
};

struct HealSkill {
    std::string skillName;
    int32_t healAmount;
};

// caster: T&       -> bat buoc ton tai va co the bi thay doi mau
// skill:  const T& -> bat buoc ton tai, chi doc, khong copy
// ally:   T*       -> co the la nullptr (tuy chon!)
void castHeal(Character& caster, const HealSkill& skill, Character* ally) {
    Character& receiver = (ally != nullptr) ? *ally : caster;

    receiver.hp += skill.healAmount;
    if (receiver.hp > receiver.maxHp) {
        receiver.hp = receiver.maxHp;
    }

    std::cout << caster.name << " dung [" << skill.skillName << "] len "
              << receiver.name << " -> HP: " << receiver.hp << '/' << receiver.maxHp << '\n';
}

int main() {
    Character priest{"Linh Muc", 60, 100};
    Character tank{"Hiep Si", 120, 300};
    HealSkill holyLight{"Anh Sang Thanh", 50};

    // Truong hop 1: Khong chon dong doi -> tu hoi cho minh
    castHeal(priest, holyLight, nullptr);

    // Truong hop 2: Chon dong doi -> hoi cho tank
    castHeal(priest, holyLight, &tank);
    return 0;
}
```

Nhìn vào chữ ký hàm `void castHeal(Character& caster, const HealSkill& skill, Character* ally)`, bất kỳ đồng đội nào đọc code cũng lập tức hiểu trọn vẹn ba quy ước mà không cần mở thân hàm ra đọc:

1. `caster` không bao giờ null và có thể bị thay đổi trạng thái.
2. `skill` không bao giờ null và hàm chắc chắn không sửa gì bên trong nó.
3. `ally` **có thể truyền `nullptr`**, và hàm đã xử lý sẵn kịch bản không có mục tiêu.

## Quy tắc chọn nhanh (Best Practices)

Trong các codebase C++20 chất lượng cao, anh em cứ bám đúng thứ tự ưu tiên sau:

1. **Ưu tiên truyền giá trị (`T`)** với các kiểu nguyên thủy nhỏ (`int32_t`, `float`, `bool`, `enum`, `std::string_view`, `std::span`).
2. **Ưu tiên `const T&`** mặc định cho mọi tham số đối tượng lớn mà hàm chỉ đọc. Nó chấp nhận được cả biến thường lẫn giá trị tạm (ví dụ `printName(std::string{"Boss"})` hợp lệ với `const std::string&`, nhưng sẽ báo lỗi với `std::string&`).
3. **Dùng `T&`** khi đối tượng chắc chắn tồn tại (không được phép null) và hàm cần sửa trực tiếp nó. (Gợi ý thêm: nếu hàm chỉ tính ra một kết quả mới, hãy `return` kết quả đó thay vì truyền tham số out-reference `T&`, trình biên dịch C++ hiện đại có tối ưu RVO/NRVO nên trả về đối tượng lớn cũng không tốn copy!)
4. **Dùng con trỏ trần `T*`** khi:
   - Tham số có thể là `nullptr` (tùy chọn / không bắt buộc).
   - Bạn cần một trường trong struct/class có thể thay đổi mục tiêu trỏ theo thời gian (ví dụ `Enemy* currentTarget = nullptr;` đổi liên tục khi người chơi chuyển mục tiêu).
   - Bạn đang thao tác với mảng/buffer thô giao tiếp với API C hoặc đồ họa.

> **Một nguyên tắc vàng hãy khắc cốt ghi tâm:** Con trỏ trần `T*` trong C++ hiện đại **không mang quyền sở hữu bộ nhớ** (không phải người chịu trách nhiệm `delete`). Việc ai sở hữu và ai dọn dẹp bộ nhớ trên Heap sẽ do **RAII** và **Smart Pointer** lo liệu.

Chính xác là chủ đề nóng hổi của bài kế tiếp: [Stack, Heap và triết lý RAII trong C++](/docs/cpp/stack-heap-va-raii).
