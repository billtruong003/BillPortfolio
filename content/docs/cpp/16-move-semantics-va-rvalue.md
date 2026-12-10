---
title: "Move Semantics và Rvalue trong C++"
description: "Hiểu bản chất Lvalue, Rvalue, std::move, Move Constructor kèm noexcept và quy tắc Rule of Zero / Rule of Five để loại bỏ copy thừa cho mesh và buffer lớn."
section: "Hiệu năng & Game"
order: 16
tags: ["cpp", "move-semantics", "rvalue", "std-move", "rule-of-zero", "performance"]
---

Giả sử bạn vừa đọc xong một mô hình 3D nặng 20 MB từ ổ cứng vào đối tượng `MeshBuffer`, rồi đẩy nó vào kho tài nguyên của game. Nếu trình biên dịch sao chép toàn bộ 20 MB dữ liệu đỉnh đó sang một vùng nhớ mới rồi lập tức xóa bản tạm vừa tạo ra, bạn vừa lãng phí hàng triệu chu kỳ CPU và một lần cấp phát heap khổng lồ cho chẳng mục đích gì.

**Move semantics** ra đời để giải quyết triệt để chuyện đó: thay vì chép từng byte của dữ liệu tạm sắp bị hủy, ta chỉ việc "sang tên" con trỏ vùng nhớ sang đối tượng mới trong `O(1)`.

## Lvalue và Rvalue hiểu theo cách thực dụng

Nghe hai thuật ngữ này trong sách giáo khoa đôi khi hơi học thuật, nhưng để viết code mỗi ngày, bạn chỉ cần nhớ hai câu:

- **Lvalue** (locator value): thứ có tên và có địa chỉ cố định trong bộ nhớ, tiếp tục sống sau dòng lệnh hiện tại (ví dụ: biến `hp`, tham chiếu `mesh`, phần tử `arr[0]`). Bạn giữ được tham chiếu `T&` tới nó.
- **Rvalue** (right-hand value): giá trị tạm thời, không có tên định danh lâu dài, thường sắp biến mất ngay cuối biểu thức (ví dụ: số `42`, kết quả trả về `loadMesh("hero.obj")`, biểu thức `a + b`). Bạn bắt được nó bằng **rvalue reference** ký hiệu là `T&&`.

Vì một rvalue sắp chết ngay sau câu lệnh, đối tượng nhận có quyền lấy thẳng tài nguyên bên trong nó (bộ đệm heap, file handle, buffer GPU) mà không sợ làm hỏng ai đang dùng chung cả.

## Sự thật về `std::move`: nó không di chuyển byte nào hết

Rất nhiều bạn mới học tưởng gọi `std::move(x)` là máy tính lập tức bê dữ liệu đi chỗ khác. Thực tế không phải vậy: `std::move(x)` **chỉ là một phép ép kiểu tĩnh** (`static_cast<T&&>(x)`), báo với trình biên dịch rằng: *"Tôi không cần dùng giá trị cũ của biến `x` nữa, cứ coi nó như một rvalue và cứ việc lấy ruột của nó đi"*.

Việc chuyển giao thực sự chỉ diễn ra khi hàm nhận (chẳng hạn move constructor hoặc move assignment) chấp nhận `T&&`. Sau khi bạn đã `std::move` một đối tượng đi, nó rơi vào trạng thái **hợp lệ nhưng không xác định giá trị** (valid but unspecified state): bạn chỉ nên gán lại giá trị mới cho nó hoặc để nó tự hủy, đừng đọc lại dữ liệu cũ bên trong.

## Move Constructor và Rule of Five

Để thấy rõ bên dưới xảy ra chuyện gì, hãy tự viết một lớp `MeshBuffer` quản lý mảng `float` thô trên heap. Khi một lớp tự nắm giữ tài nguyên cấp thấp (con trỏ thô `new[]`/`delete[]`), **Rule of Five** nhắc bạn phải định nghĩa (hoặc xóa tường minh) đủ 5 hàm đặc biệt:

1. Destructor (`~MeshBuffer()`)
2. Copy Constructor (`MeshBuffer(const MeshBuffer&)`)
3. Copy Assignment (`operator=(const MeshBuffer&)`)
4. Move Constructor (`MeshBuffer(MeshBuffer&&) noexcept`)
5. Move Assignment (`operator=(MeshBuffer&&) noexcept`)

```cpp
#include <algorithm>
#include <cstddef>
#include <iostream>
#include <utility>
#include <vector>

class MeshBuffer {
public:
    explicit MeshBuffer(std::size_t vertexCount)
        : count_(vertexCount), data_(new float[vertexCount]{}) {}

    ~MeshBuffer() {
        delete[] data_;
    }

    // 1. Copy Constructor: tốn kém, phải cấp phát và chép toàn bộ dữ liệu
    MeshBuffer(const MeshBuffer& other)
        : count_(other.count_), data_(new float[other.count_]) {
        std::copy_n(other.data_, count_, data_);
        std::cout << "[Copy] Sao chép " << count_ << " floats\n";
    }

    // 2. Copy Assignment
    MeshBuffer& operator=(const MeshBuffer& other) {
        if (this != &other) {
            MeshBuffer temp(other);
            swap(temp);
        }
        return *this;
    }

    // 3. Move Constructor: chỉ chuyển con trỏ, cực nhanh và KHÔNG ném ngoại lệ
    MeshBuffer(MeshBuffer&& other) noexcept
        : count_(std::exchange(other.count_, 0)),
          data_(std::exchange(other.data_, nullptr)) {
        std::cout << "[Move] Sang tên con trỏ buffer (0 byte copied)\n";
    }

    // 4. Move Assignment
    MeshBuffer& operator=(MeshBuffer&& other) noexcept {
        if (this != &other) {
            delete[] data_;
            count_ = std::exchange(other.count_, 0);
            data_ = std::exchange(other.data_, nullptr);
        }
        return *this;
    }

    std::size_t size() const noexcept { return count_; }

private:
    void swap(MeshBuffer& other) noexcept {
        std::swap(count_, other.count_);
        std::swap(data_, other.data_);
    }

    std::size_t count_ = 0;
    float* data_ = nullptr;
};

int main() {
    std::vector<MeshBuffer> meshes;
    meshes.reserve(2);

    MeshBuffer heroMesh(500'000);
    meshes.push_back(std::move(heroMesh)); // Gọi [Move], heroMesh.size() giờ bằng 0
    meshes.emplace_back(250'000);          // Dựng trực tiếp ngay trong vector, 0 copy, 0 move
}
```

> **Chi tiết đắt giá về `noexcept`:** Hãy chú ý từ khóa `noexcept` ở Move Constructor và Move Assignment. Nếu bạn quên gắn `noexcept`, khi `std::vector<MeshBuffer>` cần mở rộng dung lượng (reallocate), STL sẽ **từ chối dùng Move và quay lại gọi Copy** để giữ đảm bảo an toàn ngoại lệ (strong exception guarantee). Chỉ thiếu đúng một từ khóa mà bạn có thể vô tình sao chép hàng chục megabyte mỗi lần mảng phình to.

## Rule of Zero: cách viết C++20 nhàn và an toàn nhất

Thật ra trong dự án thực tế, bạn rất hiếm khi cần tự tay viết Rule of Five trừ khi đang xây dựng lớp quản lý handle cấp thấp (như bọc OpenGL VBO, Vulkan buffer hoặc custom allocator).

Hầu hết các struct/class trong gameplay nên tuân theo **Rule of Zero**: ủy quyền việc giữ tài nguyên cho các kiểu chuẩn như `std::vector`, `std::string`, `std::unique_ptr`, và **không tự khai báo** bất kỳ destructor, copy hay move constructor nào cả. Trình biên dịch sẽ tự động sinh ra bản move tối ưu và `noexcept` cho bạn:

```cpp
#include <string>
#include <vector>

// Rule of Zero: tự động có copy, move noexcept và destructor chuẩn xác
struct MeshAsset {
    std::string name;
    std::vector<float> vertices;
    std::vector<uint32_t> indices;
};

MeshAsset buildQuad() {
    MeshAsset asset;
    asset.name = "Quad";
    asset.vertices = {-1.0f, -1.0f, 1.0f, -1.0f, 1.0f, 1.0f, -1.0f, 1.0f};
    asset.indices = {0, 1, 2, 2, 3, 0};
    return asset; // KHÔNG viết return std::move(asset); vì sẽ cản trở tối ưu NRVO!
}
```

Để ý dòng `return asset;` cuối hàm `buildQuad()`. Nhiều bạn có thói quen viết `return std::move(asset);` với hy vọng nhanh hơn, nhưng thực chất lại phản tác dụng: trình biên dịch C++ có cơ chế **NRVO** (Named Return Value Optimization) dựng thẳng đối tượng kết quả tại ô nhớ của bên gọi (không tốn cả copy lẫn move). Viết `std::move` ngay trên biến cục bộ khi `return` sẽ phá vỡ NRVO và ép máy phải thực hiện một bước move không cần thiết.

Đến đây, các kỹ năng viết code sạch và tối ưu trong một file đã khá dày dặn rồi. Khi dự án phình lên vài chục đến hàng trăm file, bài toán tiếp theo lại nằm ở cách tổ chức mã nguồn và thời gian biên dịch. Mình cùng bước sang bài [Header, Source và CMake](/docs/cpp/header-source-va-cmake).
