---
title: "Mảng, String và Vector trong C++: std::array, reserve và std::string_view"
description: "Cách chọn giữa std::array và std::vector, kỹ thuật gọi reserve để chặn reallocation gây tụt FPS trong game loop, và tối ưu xử lý chuỗi không cấp phát Heap với std::string_view."
section: "Nền tảng"
order: 5
tags: ["c++", "std::array", "std::vector", "std::string", "std::string_view", "hiệu năng"]
---

Nếu anh em từng học C hồi đại học, chắc hẳn đã từng "vật lộn" với mảng C thuần kiểu `int a[100]` và chuỗi `char*` kết thúc bằng ký tự `'\0'`. Trong C++20 hiện đại, trừ khi cần giao tiếp trực tiếp với thư viện C cũ, bạn hầu như không cần tự quản lý những thứ dễ tràn bộ đệm đó nữa. Thư viện chuẩn STL đã đóng gói sẵn bộ bốn công cụ vừa an toàn vừa đạt tốc độ ngang ngửa code viết tay: `std::array`, `std::vector`, `std::string` và `std::string_view`.

## `std::array`: mảng kích thước cố định trên Stack

Khi bạn biết chắc số phần tử ngay lúc biên dịch (ví dụ nhân vật luôn có đúng 4 ô kỹ năng, hoặc một ma trận 4x4 gồm 16 số `float`), hãy dùng `std::array<T, N>`.

So với mảng C thuần `int skills[4]`, `std::array` không tốn thêm dù chỉ **1 byte** bộ nhớ hay 1 chu kỳ CPU nào, nhưng khắc phục toàn bộ điểm yếu cũ: nó không tự rã thành con trỏ khi truyền vào hàm, luôn biết kích thước của chính mình qua `.size()`, và hỗ trợ đầy đủ thuật toán STL.

```cpp
#include <array>
#include <cstdint>
#include <iostream>

int main() {
    std::array<int32_t, 4> skillCooldowns{0, 5, 12, 30};

    std::cout << "So luong ky nang: " << skillCooldowns.size() << '\n';

    // Truy cap nhanh (khong kiem tra bien, giong mang C)
    skillCooldowns[0] = 3;

    // Truy cap an toan (nem std::out_of_range neu vuot bien)
    std::cout << "Skill cuoi: " << skillCooldowns.at(3) << '\n';
    return 0;
}
```

## `std::vector`: container quan trọng nhất trong lập trình game

Nếu phải chọn ra một cấu trúc dữ liệu dùng nhiều nhất trong các game engine C++, câu trả lời chắc chắn là `std::vector<T>` (tương tự `TArray` trong Unreal Engine).

Lý do `std::vector` cực nhanh nằm ở một đặc điểm sống còn: **toàn bộ phần tử của nó nằm liên tiếp nhau trên một dải bộ nhớ liền mạch (contiguous memory)**. Khi CPU đọc phần tử đầu tiên, bộ nhớ đệm L1/L2 Cache tự động kéo luôn các phần tử kế tiếp lên sẵn. Duyệt một `std::vector` hàng chục nghìn phần tử luôn nhanh gấp nhiều lần so với `std::list` (linked list) dù cả hai cùng có độ phức tạp O(n).

### Bí quyết hiệu năng: gọi `reserve()` để tránh Reallocation

Mỗi `std::vector` theo dõi hai con số khác nhau:

- **`size()`:** Số phần tử hiện đang chứa.
- **`capacity()`:** Sức chứa thực tế của vùng bộ nhớ đã xin trên Heap.

Khi bạn gọi `push_back` hoặc `emplace_back` mà `size() == capacity()`, `std::vector` không thể tự nối dài vùng nhớ cũ ra vô hạn. Nó buộc phải:
1. Xin một vùng nhớ Heap mới lớn hơn (thường gấp 1,5 đến 2 lần).
2. Di chuyển hoặc sao chép toàn bộ phần tử cũ sang nhà mới.
3. Giải phóng vùng nhớ cũ.

Quá trình đó gọi là **reallocation**. Nếu nó diễn ra liên tục bên trong game loop khi spawn 500 viên đạn, game sẽ khựng thấy rõ và mọi con trỏ hay tham chiếu đang trỏ vào phần tử cũ đều bị vô hiệu (dangling)!

Giải pháp chỉ tốn đúng một dòng: gọi `reserve()` trước khi đẩy dữ liệu vào.

```cpp
#include <cstdint>
#include <iostream>
#include <vector>

struct Bullet {
    float x;
    float y;
    float speed;
};

int main() {
    std::vector<Bullet> bullets;
    bullets.reserve(256); // Xin san cho cho 256 vien dan mot lan duy nhat

    std::cout << "Truoc khi them -> size: " << bullets.size()
              << ", capacity: " << bullets.capacity() << '\n';

    // emplace_back dung truc tiep Bullet trong vung nho vector, khong tao bien tam
    bullets.emplace_back(10.0f, 20.0f, 350.0f);
    bullets.emplace_back(12.5f, 20.0f, 350.0f);

    std::cout << "Sau khi them   -> size: " << bullets.size()
              << ", capacity: " << bullets.capacity() << '\n';

    // Xoa sach vien dan sau man choi nhung GIU NGUYEN capacity de tai su dung
    bullets.clear();
    std::cout << "Sau clear()    -> size: " << bullets.size()
              << ", capacity: " << bullets.capacity() << '\n';
    return 0;
}
```

> **Đừng nhầm `reserve(n)` với `resize(n)`:**
> - `reserve(100)` chỉ đặt trước chỗ trống trên RAM, `size()` vẫn bằng `0`, chưa có phần tử nào được tạo.
> - `resize(100)` tạo thật 100 phần tử mặc định và đẩy `size()` lên `100`. Nếu sau đó bạn lại gọi `push_back`, phần tử mới sẽ nằm ở vị trí thứ 101!

## `std::string` và `std::string_view` (C++17)

`std::string` là chuỗi sở hữu bộ nhớ động tương tự `std::vector<char>`, có hỗ trợ nối chuỗi, cắt chuỗi, tìm kiếm rất tiện. Các bản cài đặt hiện đại còn có kỹ thuật **SSO (Small String Optimization)**: chuỗi ngắn khoảng 15 đến 22 ký tự được nhét luôn vào thân đối tượng trên Stack mà không cần cấp phát Heap.

Tuy nhiên, khi chuỗi dài hơn ngưỡng đó hoặc bạn truyền hằng chuỗi kiểu `"Player_01_Weapon_LongSword_Legendary"` vào hàm nhận `const std::string&`, C++ vẫn phải âm thầm tạo một đối tượng `std::string` tạm trên Heap rồi hủy đi ngay khi hàm kết thúc.

Để triệt tiêu hoàn toàn chi phí thừa này, C++17 giới thiệu **`std::string_view`**: một góc nhìn **chỉ đọc, không sở hữu bộ nhớ**, bên trong chỉ gọn nhẹ đúng 2 trường (một con trỏ tới ký tự đầu tiên và độ dài `size_t` = 16 byte trên máy 64-bit).

```cpp
#include <iostream>
#include <string>
#include <string_view>

// Truyen string_view theo GIA TRI (chi 16 byte), nhan duoc ca const char*, std::string va string_view
void logEvent(std::string_view tag, std::string_view message) {
    std::cout << '[' << tag << "] " << message << '\n';
}

int main() {
    std::string bossName = "Rong Lua Co Dai Trong Hang Nui";

    // Khong he co cap phat Heap nao o ca 3 loi goi duoi day!
    logEvent("COMBAT", "Nguoi choi tung chieu cuoi");
    logEvent("BOSS", bossName);

    // Cat chuoi con trong O(1), khong copy du lieu
    std::string_view shortTitle = std::string_view{bossName}.substr(0, 8);
    logEvent("TITLE", shortTitle);
    return 0;
}
```

> **Cảnh báo quan trọng với `std::string_view`:** Vì `std::string_view` chỉ là "cửa sổ nhìn" chứ không giữ bản sao dữ liệu, **tuyệt đối không để một `std::string_view` sống lâu hơn `std::string` gốc mà nó đang trỏ vào**. Ví dụ, trả về `std::string_view` trỏ tới một biến `std::string` cục bộ trong hàm sẽ tạo ra dangling view ngay khi hàm kết thúc.

## Bảng chọn nhanh trong thực tế

| Nhu cầu | Nên dùng | Ghi chú |
|---|---|---|
| Số lượng phần tử cố định lúc biên dịch | `std::array<T, N>` | Trên Stack, không tốn Heap |
| Danh sách thay đổi độ dài linh hoạt | `std::vector<T>` | Gọi `reserve()` sớm nếu ước lượng được số lượng |
| Lưu trữ chuỗi cần sở hữu và chỉnh sửa | `std::string` | Dùng làm biến thành viên của struct/class |
| Tham số hàm chỉ đọc chuỗi hoặc cắt chuỗi con | `std::string_view` | Truyền theo giá trị, không cấp phát bộ nhớ |

Kết thúc 5 bài đầu tiên, anh em đã nắm chắc phần nền tảng của C++20. Từ bài tiếp theo, chúng ta bước sang chương thú vị và "đặc sản" nhất của C++: làm chủ địa chỉ RAM trong [Con trỏ và địa chỉ bộ nhớ](/docs/cpp/con-tro-va-dia-chi-bo-nho).
