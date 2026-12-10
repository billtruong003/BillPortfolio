---
title: "STL Container và Thuật toán trong C++20"
description: "Chọn đúng container STL (unordered_map, map, set, deque) cho từng bài toán game và làm chủ nhóm thuật toán <algorithm> cùng std::erase_if của C++20."
section: "C++ Hiện đại"
order: 14
tags: ["cpp", "cpp20", "stl", "unordered_map", "deque", "algorithm", "erase_if"]
---

`std::vector` chắc chắn là container bạn dùng tới 80% thời gian trong C++, nhưng 20% còn lại mà ép mọi thứ vào `vector` thì lại rất phí công hoặc làm chậm thuật toán. Thư viện chuẩn STL cung cấp sẵn cả một hộp đồ nghề gồm nhiều cấu trúc dữ liệu và hàng chục thuật toán tối ưu sẵn. Chọn đúng công cụ giúp code vừa ngắn, vừa dễ đọc, vừa tránh những lỗi tinh vi khi tự viết tay.

## Chọn đúng Container cho từng bài toán

Trước khi viết code, nhìn nhanh bảng so sánh bốn container hay dùng nhất bên cạnh `std::vector` trong các hệ thống gameplay và engine tooling:

| Container | Cấu trúc bên dưới | Tìm kiếm / Chèn | Giữ thứ tự? | Tình huống hay dùng trong game |
|---|---|---|---|---|
| `std::unordered_map<K, V>` | Hash table (bảng băm) | Trung bình `O(1)` | Không | Kho cache asset theo ID, bảng cấu hình item theo key |
| `std::map<K, V>` | Cây đỏ-đen (Red-Black Tree) | `O(log n)` | Có (tăng dần theo key) | Bảng xếp hạng cần duyệt theo thứ tự, tìm theo khoảng (range query) |
| `std::set<T>` | Cây đỏ-đen | `O(log n)` | Có, không trùng lặp | Danh sách tag/ID đã sắp xếp, loại trùng lặp tự động |
| `std::deque<T>` | Nhiều khối mảng cố định nối nhau | Đẩy/lấy 2 đầu `O(1)` | Theo thứ tự chèn | Hàng đợi sự kiện (event queue), bộ đệm input, lịch sử Undo/Redo |

Một chi tiết nhỏ nhưng rất hữu ích khi dùng `std::unordered_map`: nếu bạn dùng `map[key]` để kiểm tra xem key có tồn tại không, C++ sẽ **âm thầm chèn thêm một phần tử rỗng** vào map nếu key chưa có. Để chỉ đọc hoặc tra cứu an toàn, hãy dùng `find()` hoặc `contains()` (mới có từ C++20):

```cpp
#include <deque>
#include <iostream>
#include <map>
#include <set>
#include <string>
#include <unordered_map>

int main() {
    // 1. Tra cứu nhanh O(1) với unordered_map
    std::unordered_map<std::string, int> itemPrices{
        {"health_potion", 50},
        {"iron_sword", 320}
    };

    if (auto it = itemPrices.find("iron_sword"); it != itemPrices.end()) {
        std::cout << "Giá kiếm sắt: " << it->second << "\n";
    }

    if (!itemPrices.contains("dragon_shield")) {
        std::cout << "Cửa hàng chưa bán khiên rồng.\n";
    }

    // 2. Hàng đợi sự kiện hai đầu với deque
    std::deque<std::string> inputBuffer;
    inputBuffer.push_back("Jump");
    inputBuffer.push_back("Dash");
    inputBuffer.push_front("PriorityPause"); // Đẩy lên đầu O(1), không dịch cả mảng

    std::cout << "Xử lý trước: " << inputBuffer.front() << "\n";
    inputBuffer.pop_front();

    // 3. Duyệt theo thứ tự khóa với map và loại trùng với set
    std::map<int, std::string> waveTriggers{
        {10, "Spawn Slime"},
        {30, "Spawn Goblin"},
        {60, "Spawn Boss"}
    };
    for (const auto& [second, eventName] : waveTriggers) {
        std::cout << second << "s -> " << eventName << "\n";
    }

    std::set<std::string> unlockedAchievements{"FirstBlood", "Explorer", "FirstBlood"};
    std::cout << "Số thành tựu mở khóa: " << unlockedAchievements.size() << "\n"; // 2
}
```

Lưu ý nho nhỏ về hiệu năng: `std::map` và `std::set` cấp phát từng node riêng lẻ trên heap nên khá tốn cache nếu chứa vài chục nghìn phần tử. Nếu dữ liệu ít thay đổi (chỉ nạp một lần rồi tra cứu nhiều lần), đôi khi một `std::vector` đã sắp xếp kết hợp `std::lower_bound` lại chạy nhanh hơn `std::map` đáng kể.

## Thư viện `<algorithm>`: viết ý định thay vì viết vòng `for` thô

Thay vì tự viết vòng lặp `for` lồng nhau để tìm kiếm, sắp xếp hay lọc bỏ phần tử (vừa dài vừa dễ sai chỉ số), bạn nên ưu tiên các hàm trong `<algorithm>`. Từ C++20, nhiều thuật toán còn có bản `std::ranges` ngắn gọn hơn nữa (chỉ cần truyền cả container thay vì cặp `begin()`/`end()`), và đặc biệt là `std::erase_if` thay thế hoàn toàn cú pháp `erase-remove` rườm rà thời C++ cũ.

Xem thử một ví dụ xử lý danh sách kẻ địch cuối frame:

```cpp
#include <algorithm>
#include <iostream>
#include <string>
#include <vector>

struct Enemy {
    std::string name;
    int hp;
    float distanceToPlayer;
};

int main() {
    std::vector<Enemy> enemies{
        {"Goblin", 35, 12.5f},
        {"Slime", 0, 4.0f},
        {"Archer", 50, 18.0f},
        {"Orc", 90, 6.5f},
        {"Bat", 0, 9.0f}
    };

    // 1. Xóa toàn bộ quái đã hết máu chỉ trong 1 dòng (C++20 std::erase_if)
    auto removed = std::erase_if(enemies, [](const Enemy& e) {
        return e.hp <= 0;
    });
    std::cout << "Đã dọn " << removed << " quái bị hạ.\n";

    // 2. Sắp xếp theo khoảng cách gần người chơi nhất
    std::sort(enemies.begin(), enemies.end(), [](const Enemy& a, const Enemy& b) {
        return a.distanceToPlayer < b.distanceToPlayer;
    });

    // 3. Tìm con quái đầu tiên đang còn nhiều máu (> 40 HP)
    auto toughIt = std::find_if(enemies.begin(), enemies.end(), [](const Enemy& e) {
        return e.hp > 40;
    });

    if (toughIt != enemies.end()) {
        std::cout << "Mục tiêu ưu tiên: " << toughIt->name
                  << " (cách " << toughIt->distanceToPlayer << "m)\n";
    }
}
```

> **Lỗi hay gặp:** Vừa duyệt vòng `for` bằng iterator qua `std::vector` hoặc `std::unordered_map`, vừa gọi `.erase()` bên trong vòng lặp mà quên cập nhật lại iterator. Việc xóa phần tử làm vô hiệu hóa iterator đang trỏ tới vị trí đó (iterator invalidation) và dẫn tới crash ngay lập tức. Với C++20, `std::erase_if` xử lý an toàn cho cả `vector`, `deque`, `map`, `unordered_map` lẫn `set`, nên anh em cứ ưu tiên dùng nó thay vì tự viết vòng xóa thủ công.

Trong ví dụ trên, bạn thấy mình truyền những đoạn hàm ngắn bắt đầu bằng `[](const Enemy& e) { ... }` vào `std::sort`, `std::find_if` và `std::erase_if`. Đó chính là **Lambda**, thứ kết hợp cực kỳ ăn ý với STL và hệ thống sự kiện trong game. Mình sẽ mổ xẻ toàn bộ cơ chế capture và các cạm bẫy khi dùng làm callback ở bài tiếp theo: [Lambda và Callback](/docs/cpp/lambda-va-callback).
