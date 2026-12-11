---
title: "Kế thừa và đa hình trong C++"
description: "Làm chủ kế thừa và đa hình C++20 với virtual, override, final, pure virtual interface, virtual destructor tránh rò rỉ bộ nhớ và chi phí vtable trong game loop."
section: "Hướng đối tượng"
order: 11
tags: ["cpp", "oop", "virtual", "override", "final", "vtable", "da-hinh"]
---

Khi thiết kế một hệ thống quái vật hay vật phẩm tương tác trong game, rất nhanh anh em sẽ thấy nhiều đối tượng dùng chung khung hành vi nhưng mỗi loại lại xử lý theo kiểu riêng. Trong C++, **kế thừa** (inheritance) và **đa hình** (polymorphism) là hai công cụ cốt lõi giúp giữ mã nguồn gọn gàng mà không phải rải `if`/`switch` khắp nơi. Tuy nhiên, khác với C# hay Java, C++ cho bạn quyền kiểm soát sát phần cứng nên cũng đặt thêm vài cái bẫy bộ nhớ rất dễ dính nếu không để ý.

## `virtual`, `override` và `final`

Mặc định trong C++, mọi hàm thành viên đều là **non-virtual** (gắn tĩnh lúc biên dịch) để giữ tốc độ tối đa. Nếu muốn một lời gọi qua con trỏ hoặc tham chiếu lớp cha tự động nhảy tới phiên bản của lớp con lúc chạy, bạn phải chủ động đánh dấu `virtual` ở lớp cha.

Từ C++11 trở đi (và đương nhiên trong C++20), hãy luôn gắn `override` ở lớp con. Từ khóa này ép trình biên dịch kiểm tra xem bạn có thực sự ghi đè đúng chữ ký hàm của cha hay không (tránh lỗi gõ nhầm tên hàm hoặc lệch `const` mà chương trình vẫn biên dịch bình thường). Còn `final` dùng khi bạn muốn khóa lại, không cho lớp cháu nào kế thừa tiếp hoặc ghi đè thêm nữa.

```cpp
#include <iostream>
#include <memory>
#include <string>
#include <vector>

class Enemy {
public:
    explicit Enemy(std::string name, int hp)
        : name_(std::move(name)), hp_(hp) {}

    virtual ~Enemy() = default;

    virtual void attack() const {
        std::cout << name_ << " tung đòn đánh thường.\n";
    }

    int hp() const { return hp_; }

protected:
    std::string name_;
    int hp_;
};

class Slime : public Enemy {
public:
    Slime() : Enemy("Slime", 40) {}

    void attack() const override {
        std::cout << name_ << " lao tới húc người chơi!\n";
    }
};

class DragonBoss final : public Enemy {
public:
    DragonBoss() : Enemy("Rồng Đỏ", 1200) {}

    void attack() const override final {
        std::cout << name_ << " phun lửa diện rộng!\n";
    }
};

int main() {
    std::vector<std::unique_ptr<Enemy>> wave;
    wave.push_back(std::make_unique<Slime>());
    wave.push_back(std::make_unique<DragonBoss>());

    for (const auto& enemy : wave) {
        enemy->attack();
    }
}
```

Gắn `final` không chỉ để bảo vệ thiết kế lớp. Trình biên dịch hiện đại còn tận dụng thông tin đó cho tối ưu **devirtualization**: khi biết chắc không còn lớp con nào ghi đè nữa, nó có thể gọi thẳng hàm thay vì tra bảng vtable.

## Pure virtual và Interface kiểu C++

C++ không có từ khóa `interface` riêng như C#. Thay vào đó, anh em định nghĩa một lớp chỉ gồm các hàm **thuần ảo** (pure virtual, kết thúc bằng `= 0`) và một virtual destructor. Mọi lớp chứa ít nhất một hàm thuần ảo đều là lớp trừu tượng (abstract class), không thể khởi tạo trực tiếp mà chỉ dùng làm hợp đồng cho các lớp con triển khai:

```cpp
#include <iostream>
#include <string_view>

class IInteractable {
public:
    virtual ~IInteractable() = default;
    virtual std::string_view prompt() const = 0;
    virtual void interact() = 0;
};

class TreasureChest : public IInteractable {
public:
    std::string_view prompt() const override { return "Nhấn E để mở rương"; }

    void interact() override {
        if (!opened_) {
            opened_ = true;
            std::cout << "Nhận được 150 vàng!\n";
        }
    }

private:
    bool opened_ = false;
};
```

Điểm thú vị là C++ cho phép đa kế thừa, nên một lớp `NpcMerchant` có thể cùng lúc kế thừa `Character` và cài đặt thêm nhiều interface thuần ảo như `IInteractable`, `ISaveable`. Kinh nghiệm thực tế là chỉ nên đa kế thừa các lớp interface không chứa dữ liệu thành viên, tránh bài toán "kế thừa hình thoi" (diamond problem) rắc rối.

## Cái bẫy quên `virtual destructor`

Đây là lỗi kinh điển từng làm rò rỉ bộ nhớ ở vô số dự án C++ thực tế. Hãy tưởng tượng bạn lưu một `DerivedAudioSource` thông qua con trỏ lớp cha `AudioSource*` (hoặc `std::unique_ptr<AudioSource>`). Nếu destructor của `AudioSource` **không có `virtual`**, khi giải phóng qua con trỏ lớp cha, C++ chỉ gọi `~AudioSource()` và bỏ qua hoàn toàn `~DerivedAudioSource()`.

```cpp
class ResourceBase {
public:
    // NGUY HIỂM nếu thiếu virtual ở đây!
    virtual ~ResourceBase() = default;
};

class MeshResource : public ResourceBase {
public:
    explicit MeshResource(size_t count) : vertices_(new float[count]) {}

    ~MeshResource() override {
        delete[] vertices_; // Chỉ được chạy khi ~ResourceBase() là virtual
    }

private:
    float* vertices_;
};
```

Theo chuẩn C++, xóa một đối tượng lớp con qua con trỏ lớp cha không có virtual destructor là **Undefined Behavior** (hành vi không xác định). Nhẹ thì rò rỉ toàn bộ tài nguyên (buffer GPU, file handle, bộ nhớ heap) của lớp con, nặng thì hỏng heap rồi crash ngẫu nhiên.

> **Quy tắc vàng:** Hễ một lớp có bất kỳ hàm `virtual` nào hoặc được thiết kế để làm lớp cha cho đa hình, hãy luôn khai báo `virtual ~ClassName() = default;`. Nếu không định cho kế thừa đa hình, đánh dấu lớp đó là `final` hoặc để destructor ở vùng `protected` (khi không xóa qua con trỏ cha).

## Chi phí của `vtable` trong game loop

Nhiều bạn mới nghe tới `virtual` hay thắc mắc: "Nó chậm tới mức nào mà mấy kỹ sư game engine hay dè chừng vậy?". Để hiểu rõ, mình nhìn nhanh cách C++ triển khai đa hình lúc chạy:

1. Mỗi lớp có hàm `virtual` sẽ có một bảng con trỏ hàm gọi là **vtable** (virtual method table).
2. Mỗi đối tượng của lớp đó gánh thêm một con trỏ ẩn **vptr** (thường tốn 8 byte trên hệ 64-bit) trỏ tới vtable của lớp mình.
3. Khi bạn gọi `enemy->attack()`, CPU không nhảy thẳng tới địa chỉ hàm mà phải đọc `vptr`, tra chỉ số hàm trong `vtable`, rồi mới thực hiện lời gọi gián tiếp (indirect call).

Một vài chục hay vài trăm lời gọi virtual mỗi frame (như nút UI, đối tượng tương tác, nhân vật chính) gần như chẳng đáng bận tâm. Vấn đề chỉ thực sự lộ mặt trong **hot loop**, chẳng hạn cập nhật 50.000 hạt hiệu ứng hoặc viên đạn ở 60 đến 120 FPS:

- Lời gọi gián tiếp khiến trình biên dịch gần như không thể **inline** nội dung hàm nhỏ.
- Khi mảng `std::vector<std::unique_ptr<Entity>>` chứa đủ loại lớp con cấp phát rải rác trên heap, bộ dự đoán rẽ nhánh (branch predictor) của CPU dễ đoán trượt và bộ nhớ đệm (CPU cache) liên tục bị miss.

Vì vậy, trong Unreal Engine hay các kiến trúc game hiện đại, đa hình bằng `virtual` thường được dùng ở tầng gameplay cấp cao (như `AActor`, `UActorComponent`), còn những hệ thống chạy dày đặc theo từng tick (physics, particle, animation blending) lại tách ra xử lý dữ liệu phẳng theo mảng liên tục. Mình sẽ đào sâu chủ đề tối ưu cache này ở bài cuối cùng của lộ trình: [Tư duy Data-Oriented và CPU Cache](/docs/cpp/tu-duy-data-oriented-va-cache).

Nắm chắc `virtual`, `override`, `final` và thói quen đặt `virtual destructor` là anh em đã đi qua phần dễ gây lỗi nhất của OOP trong C++. Bài tiếp theo mình sẽ chuyển sang một tính năng làm code toán học game đọc sướng mắt hơn hẳn: [Nạp chồng toán tử](/docs/cpp/nap-chong-toan-tu).
