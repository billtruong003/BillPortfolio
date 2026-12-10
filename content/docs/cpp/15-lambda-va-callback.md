---
title: "Lambda và Callback trong C++"
description: "Cú pháp lambda, capture list ([=], [&], [this]), cách tránh lỗi dangling capture khi callback chạy trễ và so sánh hiệu năng std::function với template callable."
section: "C++ Hiện đại"
order: 15
tags: ["cpp", "cpp20", "lambda", "callback", "std-function", "dangling-reference"]
---

Trong các hệ thống gameplay như nút bấm UI, bộ đếm thời gian (timer), sự kiện kết thúc animation hay tải asset bất đồng bộ, anh em liên tục cần truyền "một đoạn hành động sẽ chạy về sau". Thay vì phải khai báo hàng tá class hay hàm phụ rời rạc chỉ để dùng đúng một lần, C++ cung cấp **Lambda expression**: cách viết hàm ẩn danh gọn nhẹ ngay tại chỗ, đi kèm khả năng bắt giữ (capture) các biến xung quanh.

## Giải phẫu một Lambda và Capture List

Cấu trúc cơ bản của một lambda gồm: `[capture](tham_so) -> kieu_tra_ve { than_ham }`. Thông thường trình biên dịch tự suy luận được kiểu trả về nên phần `-> kieu_tra_ve` có thể bỏ qua.

Điều tạo nên sức mạnh (và cả rủi ro) của lambda chính là **capture list** nằm trong cặp ngoặc vuông `[ ]`:

| Capture | Ý nghĩa | Khi nào nên dùng |
|---|---|---|
| `[]` | Không bắt biến ngoài nào | Callback thuần logic, có thể ép sang con trỏ hàm C bình thường |
| `[x, y]` | Sao chép giá trị của `x`, `y` tại thời điểm tạo lambda | Callback sẽ chạy trễ (timer, thread khác, event queue) |
| `[&x]` | Bắt tham chiếu tới `x` | Chỉ dùng khi chắc chắn lambda chạy xong ngay trong phạm vi hiện tại (như `std::sort`) |
| `[=]` | Sao chép mọi biến được nhắc tới trong thân lambda | Tiện cho code ngắn, nhưng nên cẩn thận vì dễ sao chép nhầm đối tượng lớn |
| `[&]` | Bắt tham chiếu mọi biến được nhắc tới | Chỉ an toàn cho lời gọi đồng bộ tức thì |
| `[this]` / `[*this]` | Bắt con trỏ `this` (hoặc sao chép cả đối tượng hiện tại từ C++17) | Dùng trong method của class, nhớ kiểm tra vòng đời đối tượng |

Từ C++14/20, bạn còn có **init-capture** giúp tính trước giá trị hoặc di chuyển (`std::move`) tài nguyên vào bên trong lambda cực kỳ tiện lợi:

```cpp
#include <iostream>
#include <memory>
#include <string>

int main() {
    int bonusDamage = 15;
    int hitCount = 0;

    // Bắt bonusDamage theo giá trị, hitCount theo tham chiếu
    auto applyHit = [bonusDamage, &hitCount](int baseDamage) {
        ++hitCount;
        return baseDamage + bonusDamage;
    };

    std::cout << "Đòn 1: " << applyHit(20) << "\n"; // 35
    std::cout << "Đòn 2: " << applyHit(30) << "\n"; // 45
    std::cout << "Tổng số đòn: " << hitCount << "\n"; // 2

    // Init-capture: di chuyển unique_ptr vào trong lambda
    auto payload = std::make_unique<std::string>("Level_02.pak");
    auto onLoaded = [file = std::move(payload)]() {
        std::cout << "Đã nạp xong: " << *file << "\n";
    };
    onLoaded();
}
```

Lưu ý thêm: các biến bắt theo giá trị mặc định là `const` bên trong lambda. Nếu muốn thay đổi bản sao nội bộ đó, bạn cần thêm từ khóa `mutable` ngay sau danh sách tham số (ví dụ `[count = 0]() mutable { return ++count; }`).

## Lỗi Dangling Capture khi callback chạy trễ

Đây là một trong những nguồn gây crash khó chịu nhất trong game C++, bởi nó không luôn nổ ngay mà chỉ nổ ngẫu nhiên khi vùng stack cũ bị ghi đè. Hãy xem kịch bản quen thuộc này:

```cpp
#include <functional>
#include <iostream>
#include <vector>

struct TimerSystem {
    std::vector<std::function<void()>> pendingCallbacks;

    void schedule(std::function<void()> cb) {
        pendingCallbacks.push_back(std::move(cb));
    }

    void triggerAll() {
        for (auto& cb : pendingCallbacks) cb();
        pendingCallbacks.clear();
    }
};

void registerQuestReward(TimerSystem& timers) {
    int goldReward = 500; // Biến cục bộ nằm trên stack!

    // NGUY HIỂM: bắt tham chiếu [&goldReward] cho một callback chạy sau khi hàm kết thúc
    timers.schedule([&goldReward]() {
        std::cout << "Nhận " << goldReward << " vàng\n"; // Dangling reference -> Undefined Behavior!
    });

    // AN TOÀN: sao chép giá trị [goldReward]
    timers.schedule([goldReward]() {
        std::cout << "Nhận an toàn " << goldReward << " vàng\n";
    });
}
```

Khi `registerQuestReward` trả về, biến cục bộ `goldReward` bị hủy khỏi stack. Vài giây sau, `timers.triggerAll()` mới kích hoạt callback đầu tiên và đọc vào một ô nhớ đã chết.

Tình huống tương tự xảy ra với `[this]`: một `Enemy` đăng ký callback `[this]() { this->enrage(); }` vào hệ thống timer, nhưng 1 giây sau con quái bị người chơi tiêu diệt và giải phóng khỏi bộ nhớ. Tới giây thứ 2, timer gọi lại callback và chạm vào con trỏ `this` đã thành rác! Trong thực tế, các engine khắc phục bằng một trong ba cách:

- Bắt `std::weak_ptr` (kiểm tra `lock()` trước khi chạy) nếu đối tượng quản lý bằng `std::shared_ptr`.
- Bắt **Entity ID / Handle** thay vì con trỏ thô, rồi tra xem thực thể còn sống không.
- Hủy đăng ký (unregister) toàn bộ callback của đối tượng ngay trong destructor.

> **Kinh nghiệm xương máu:** Đừng quen tay gõ `[&]` cho mọi lambda. Với bất kỳ callback nào được lưu lại để chạy ở frame sau hoặc luồng khác, hãy liệt kê tường minh từng biến bắt theo giá trị (`[id, damage]`) thay vì dùng `[&]` hay thậm chí `[=]` (vì `[=]` trong phương thức của class thực chất vẫn âm thầm bắt con trỏ `this`, dễ làm bạn hiểu nhầm là đã copy cả object; từ C++20 trình biên dịch đã bắt đầu cảnh báo hành vi này và khuyến khích ghi rõ `[=, this]` hoặc `[=, *this]`).

## `std::function` vs Template Callable

Khi viết một hàm nhận callback từ bên ngoài, bạn thường đứng trước hai lựa chọn:

1. **Dùng `std::function<void(int)>`:** Rất linh hoạt, có thể lưu vào `std::vector`, làm thành viên của class (như `TimerSystem` ở trên), và đặt được khai báo gọn gàng trong file `.cpp`. Đổi lại, `std::function` dùng kỹ thuật *type erasure*: nó gọi qua một tầng gián tiếp (gần giống virtual call), khó được trình biên dịch inline, và nếu lambda capture nhiều biến vượt quá bộ đệm nhỏ (Small Buffer Optimization), `std::function` sẽ phải **cấp phát thêm bộ nhớ trên heap**.
2. **Dùng Template Callable (kết hợp C++20 `std::invocable`):** Không tốn thêm byte nào, không cấp phát heap, trình biên dịch thấy trọn thân lambda nên có thể inline thẳng vào vòng lặp gọi nó (zero-overhead).

```cpp
#include <concepts>
#include <functional>
#include <iostream>
#include <span>

// Cách 1: Template callable -> Zero overhead, nên dùng trong hot loop
template <std::invocable<int> Func>
void forEachEnemyId(std::span<const int> ids, Func&& action) {
    for (int id : ids) {
        action(id);
    }
}

// Cách 2: std::function -> Khi cần lưu trữ lâu dài vào danh sách sự kiện
class EventBus {
public:
    void subscribe(std::function<void(int)> listener) {
        listeners_.push_back(std::move(listener));
    }

    void emit(int enemyId) const {
        for (const auto& fn : listeners_) {
            fn(enemyId);
        }
    }

private:
    std::vector<std::function<void(int)>> listeners_;
};
```

Tóm lại, nguyên tắc chọn rất đơn giản: nếu callback được gọi ngay lập tức bên trong hàm (như duyệt mảng, lọc dữ liệu, truy vấn spatial grid), hãy dùng **template callable** để có tốc độ tối đa. Còn khi cần lưu trữ danh sách callback khác kiểu nhau để kích hoạt về sau (UI button, event bus, timer), `std::function` là lựa chọn gọn gàng và dễ bảo trì.

Ở ví dụ `init-capture` phía trên, bạn đã thấy mình gọi `std::move(payload)` để chuyển quyền sở hữu bộ nhớ mà không sao chép. Sang nhóm bài **Hiệu năng & Game**, bài tiếp theo mình sẽ giải mã trọn vẹn cơ chế đằng sau nó: [Move Semantics và Rvalue Reference](/docs/cpp/move-semantics-va-rvalue).
