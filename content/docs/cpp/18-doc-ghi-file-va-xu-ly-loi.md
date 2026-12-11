---
title: "Đọc ghi file và Xử lý lỗi trong C++20"
description: "Làm việc với std::ifstream, std::ofstream, std::filesystem và so sánh std::optional, mã lỗi với try/catch (lý do nhiều game engine tắt C++ exceptions)."
section: "Hiệu năng & Game"
order: 18
tags: ["cpp", "cpp20", "filesystem", "fstream", "optional", "exceptions", "gamedev"]
---

Một trong những cú sốc văn hóa đầu tiên khi dev từ C# hay Java chuyển sang làm C++ game engine (như Unreal Engine hay các engine nội bộ) là nhìn thấy cờ biên dịch tắt hẳn ngoại lệ (`-fno-exceptions` hoặc `/EHs-`). Không có `try/catch`, làm sao xử lý khi file save bị hỏng, thiếu asset, hay không đủ quyền ghi đĩa?

Bài này mình sẽ đi qua hai mảng đi liền với nhau trong mọi game: thao tác file đa nền tảng với `<fstream>` + `<filesystem>`, và tư duy xử lý lỗi gọn sạch không lệ thuộc vào exceptions.

## Quản lý đường dẫn với `std::filesystem`

Trước C++17, chỉ riêng việc kiểm tra thư mục tồn tại hay nối đường dẫn chạy được trên cả Windows (`\`) lẫn Linux/macOS (`/`) đã đủ khiến anh em phải viết cả đoạn macro `#ifdef _WIN32`. Giờ đây `<filesystem>` giải quyết toàn bộ chuyện đó bằng API cực kỳ trong sáng:

```cpp
#include <filesystem>
#include <iostream>

namespace fs = std::filesystem;

int main() {
    fs::path saveDir = fs::path("saves") / "slot_1"; // Tự dùng đúng dấu gạch chéo của OS
    fs::create_directories(saveDir);

    fs::path saveFile = saveDir / "profile.dat";
    std::cout << "Đường dẫn tuyệt đối: " << fs::absolute(saveFile) << "\n";

    if (fs::exists(saveFile)) {
        std::cout << "Kích thước: " << fs::file_size(saveFile) << " bytes\n";
    }
}
```

Cũng với `std::filesystem`, việc quét toàn bộ file `.json` hay `.png` trong thư mục `assets/` chỉ gói gọn trong một vòng lặp `for (const auto& entry : fs::recursive_directory_iterator("assets"))`. Lưu ý nhỏ: hầu hết hàm trong `std::filesystem` đều có phiên bản nạp chồng nhận thêm `std::error_code ec` để báo lỗi mà không ném ngoại lệ (rất tiện khi dự án tắt exceptions).

## Đọc ghi file text và binary bằng `std::ifstream` / `std::ofstream`

File trong C++ hoạt động theo nguyên lý RAII: mở ra trong constructor và tự động đóng lại khi biến ra khỏi phạm vi (scope), bạn không cần gọi `.close()` thủ công trong đa số trường hợp.

Với file cấu hình dễ đọc (như độ phân giải, âm lượng), ta dùng chế độ text bình thường. Với file save game hoặc dữ liệu mesh cần nhỏ gọn và đọc nhanh, ta mở thêm cờ `std::ios::binary`:

```cpp
#include <cstdint>
#include <filesystem>
#include <fstream>
#include <iostream>
#include <optional>
#include <string>

namespace fs = std::filesystem;

struct SaveData {
    int32_t level = 1;
    int32_t gold = 0;
    float playTimeSeconds = 0.0f;
};

bool saveGameBinary(const fs::path& path, const SaveData& data) {
    std::ofstream out(path, std::ios::binary | std::ios::trunc);
    if (!out) {
        return false;
    }
    out.write(reinterpret_cast<const char*>(&data), sizeof(SaveData));
    return static_cast<bool>(out);
}

std::optional<SaveData> loadGameBinary(const fs::path& path) {
    std::ifstream in(path, std::ios::binary);
    if (!in) {
        return std::nullopt;
    }

    SaveData data{};
    if (!in.read(reinterpret_cast<char*>(&data), sizeof(SaveData))) {
        return std::nullopt;
    }
    return data;
}

int main() {
    fs::path file = "slot1.sav";
    SaveData current{12, 4800, 342.5f};

    if (saveGameBinary(file, current)) {
        if (auto loaded = loadGameBinary(file)) {
            std::cout << "Nạp thành công! Level " << loaded->level
                      << ", Vàng: " << loaded->gold << "\n";
        }
    }
}
```

> **Lưu ý về binary serialization:** Ghi thẳng `sizeof(SaveData)` như trên chỉ an toàn cho các struct phẳng (trivially copyable, không chứa con trỏ hay `std::string`) trên cùng kiến trúc máy. Khi phát hành game đa nền tảng hoặc cần nâng cấp phiên bản file save về sau, anh em nên thêm số hiệu phiên bản (version header) và ghi từng trường tường minh (hoặc dùng thư viện như FlatBuffers, nlohmann/json).

## `std::optional` và Error Code vs `try/catch`

Ở ví dụ `loadGameBinary` phía trên, bạn thấy mình trả về `std::optional<SaveData>`. Khi hàm có thể "có kết quả hoặc không tìm thấy", `std::optional` rõ nghĩa hơn hẳn việc trả về số ma thuật `-1` hay bắt buộc người gọi truyền một con trỏ đầu ra.

Nếu cần biết **chi tiết lý do thất bại** (file không tồn tại, phiên bản quá cũ, sai checksum), bạn kết hợp một `enum class` mã lỗi cùng một struct kết quả gọn nhẹ (từ C++23 còn có sẵn `std::expected<T, E>`):

```cpp
#include <filesystem>
#include <fstream>
#include <string>

enum class ConfigError {
    None,
    FileNotFound,
    InvalidFormat
};

struct ConfigResult {
    ConfigError error = ConfigError::None;
    int maxFps = 60;

    bool ok() const noexcept { return error == ConfigError::None; }
};

ConfigResult loadFpsConfig(const std::filesystem::path& path) {
    std::ifstream in(path);
    if (!in) {
        return {ConfigError::FileNotFound, 60};
    }

    int fps = 0;
    if (!(in >> fps) || fps < 30 || fps > 500) {
        return {ConfigError::InvalidFormat, 60};
    }

    return {ConfigError::None, fps};
}
```

### Vì sao nhiều Game Engine tắt C++ Exceptions?

Ngoại lệ (`try`/`catch`/`throw`) không xấu, trong nhiều ứng dụng backend hay desktop tool nó vẫn hoạt động tốt. Nhưng trong game engine và phần mềm thời gian thực (Unreal Engine, EA Frostbite, Godot C++ core, nhiều hệ thống nhúng), đội ngũ kỹ sư thường chủ động tắt hẳn exceptions vì bốn lý do thực tế:

1. **Tăng kích thước file thực thi và bảng unwind:** Dù bạn không `throw` lần nào, trình biên dịch vẫn phải sinh thêm bảng dữ liệu *stack unwinding* cho mọi hàm có thể ném lỗi, làm phình kích thước binary và giảm hiệu quả instruction cache.
2. **Chi phí cực lớn và khó đoán khi xảy ra `throw`:** Lúc một ngoại lệ được ném ra, quá trình tháo stack (unwinding) có thể tốn hàng nghìn chu kỳ CPU và dễ gây tụt frame đột ngột (frame spike).
3. **Gánh nặng đảm bảo Exception Safety trên toàn codebase:** Nếu bất kỳ dòng nào giữa hàm cập nhật vật lý hay đồ họa có thể nhảy vọt ra ngoài vì exception, bạn phải chứng minh mọi state của game vẫn không bị rách nửa chừng. Với codebase hàng triệu dòng code có hàng trăm dev cùng viết, điều này cực kỳ tốn công duy trì.
4. **Phân biệt rạch ròi giữa lỗi dữ liệu và bug lập trình:** Trong game, thiếu file save hay rớt mạng là *trạng thái bình thường cần xử lý ngay* bằng `std::optional` / mã lỗi. Còn lỗi sai logic (truy cập ngoài mảng, con trỏ null không hợp lệ) là *bug*, nên bị chặn ngay trong bản Debug bằng `assert` để sửa triệt để thay vì nuốt lỗi bằng `catch (...)`.

Cách tiếp cận này ép người lập trình phải đối mặt ngay với đường lỗi ngay tại chữ ký hàm, giúp luồng chạy minh bạch và giữ vững hiệu năng ổn định từng millisecond.

Khi đọc file nặng (như texture 4K, âm thanh dài hay map lớn) ngay trên luồng chính của game, dù xử lý lỗi tốt cỡ nào thì màn hình vẫn sẽ đứng khựng lại chờ đĩa đọc xong. Để đẩy việc nặng ra hậu trường mà không làm treo game, mình cần bước sang bài tiếp theo: [Đa luồng cơ bản trong C++20](/docs/cpp/multithreading-co-ban).
