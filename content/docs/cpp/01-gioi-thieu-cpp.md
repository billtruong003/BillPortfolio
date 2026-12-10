---
title: "Giới thiệu C++: ngôn ngữ xương sống của Game Engine và hệ thống hiệu năng cao"
description: "Tìm hiểu vì sao C++20 vẫn giữ vị trí số một trong Unreal Engine, game AAA và phần mềm hiệu năng cao, cách mã nguồn biến thành file thực thi và cách biên dịch bằng g++, clang++ hoặc MSVC."
section: "Nền tảng"
order: 1
tags: ["c++", "cpp20", "game engine", "unreal engine", "compiler", "nền tảng"]
---

Chào mừng anh em đến với lộ trình **C++ cho Game & Hiệu năng** mà Bill biên soạn riêng cho những ai muốn đi sâu xuống tầng máy, chạm vào bộ nhớ thật và hiểu cách những tựa game AAA vận hành mượt ở 60 đến 120 FPS.

Nếu trước đây mọi người đã quen với C# trong Unity, Python hay JavaScript, bước sang C++ ban đầu sẽ thấy hơi "gai góc" một chút vì ngôn ngữ này không giấu đi chi tiết của phần cứng. Đổi lại, C++ trao cho lập trình viên quyền kiểm soát gần như tuyệt đối: từng byte bộ nhớ nằm ở đâu, khi nào được giải phóng, và CPU thực thi câu lệnh như thế nào.

## Vì sao C++ vẫn thống trị Game Engine và phần mềm hiệu năng cao?

C++ ra đời từ những năm 1980, nhưng tới kỷ nguyên C++20 ngày nay, hầu như toàn bộ các engine lớn (Unreal Engine, Godot core, Frostbite, CryEngine, chính phần lõi runtime của Unity) cùng các công cụ đồ họa, trình duyệt web và hệ thống giao dịch tài chính vẫn đặt niềm tin vào nó. Lý do không nằm ở thói quen lịch sử, mà ở bốn lợi thế kỹ thuật rất khó thay thế:

- **Biên dịch thẳng ra mã máy (Native Code):** Không có máy ảo (VM) hay trình thông dịch đứng giữa. Code C++ sau khi bật tối ưu (`-O2`, `-O3`) chạy trực tiếp trên tập lệnh CPU đích, tận dụng tối đa thanh ghi và tập lệnh vector SIMD.
- **Không có Garbage Collector (GC) gây giật khung hình:** Trong game 60 FPS, mỗi khung hình chỉ có đúng **16,6 mili-giây** để tính vật lý, AI, animation và gửi lệnh vẽ lên GPU. Các ngôn ngữ dùng GC có thể bất ngờ dừng chương trình vài chục mili-giây để dọn rác, tạo ra những cú khựng (stutter) rất khó chịu. C++ giải phóng tài nguyên một cách xác định ngay tại thời điểm bạn muốn.
- **Kiểm soát bố cục bộ nhớ (Memory Layout):** Tốc độ của CPU hiện đại phụ thuộc cực lớn vào CPU Cache. C++ cho phép xếp dữ liệu nằm liền kề nhau trên RAM để CPU đọc một mạch, thay vì nhảy cóc khắp nơi trên Heap.
- **Triết lý "Zero-cost Abstractions":** Những gì bạn không dùng thì không phải trả giá về tốc độ, còn những tính năng trừu tượng bạn dùng (như template, `constexpr`, `std::array`) được trình biên dịch xử lý gần như gọn ngang viết tay ở mức thấp.

## Chuyện gì xảy ra từ lúc gõ code tới khi chạy file `.exe`?

Khác với Python chạy từng dòng, một chương trình C++ phải đi qua ba trạm chính trước khi trở thành file thực thi:

1. **Tiền xử lý (Preprocessor):** Xử lý các chỉ thị bắt đầu bằng dấu `#` như `#include`, `#define`. Lệnh `#include <iostream>` thực chất là dán nội dung khai báo của thư viện chuẩn vào file nguồn trước khi dịch.
2. **Biên dịch (Compiler):** Dịch từng file `.cpp` thành file đối tượng chứa mã máy (`.o` trên Linux/macOS hoặc `.obj` trên Windows). Mọi lỗi cú pháp và sai kiểu dữ liệu sẽ bị chặn lại ngay ở bước này.
3. **Liên kết (Linker):** Ghép các file `.o`/`.obj` lại với nhau cùng các thư viện chuẩn hoặc thư viện bên ngoài (SDL, Vulkan, DirectX...) để ra file chạy cuối cùng (`.exe` hoặc binary).

Hiểu ba bước này sẽ cứu anh em rất nhiều thời gian về sau: khi gặp lỗi `undefined reference` hoặc `LNK2019`, bạn sẽ biết ngay đó là lỗi ở bước **Linker** (có khai báo nhưng thiếu phần định nghĩa hoặc quên nối thư viện), chứ không phải sai cú pháp.

## Ba trình biên dịch phổ biến nhất hiện nay

Trong thế giới C++, anh em sẽ làm việc chủ yếu với một trong ba bộ công cụ sau. Tất cả các ví dụ trong bộ tài liệu này đều chuẩn **C++20** và chạy tốt trên cả ba:

| Trình biên dịch | Hệ điều hành chính | Ghi chú thực tế |
|---|---|---|
| **MSVC (`cl`)** | Windows | Đi kèm Visual Studio. Là lựa chọn mặc định khi build dự án Unreal Engine trên Windows. |
| **GCC (`g++`)** | Linux, Windows (MinGW / MSYS2) | Cực kỳ phổ biến trên server, hệ thống nhúng và các hệ thống chấm bài thuật toán. |
| **Clang (`clang++`)** | macOS, Linux, Windows | Thông báo lỗi dễ đọc, tốc độ biên dịch tốt, thường dùng cho Android NDK, PlayStation và iOS. |

## Chương trình C++20 đầu tiên

Hãy thử tạo một file tên `main.cpp` mô phỏng phép tính ngân sách thời gian khung hình đơn giản:

```cpp
#include <iostream>

int main() {
    constexpr double targetFps = 60.0;
    constexpr double frameBudgetMs = 1000.0 / targetFps;

    std::cout << "Hello C++20!\n";
    std::cout << "Ngan sach moi khung hinh o 60 FPS: " << frameBudgetMs << " ms\n";
    return 0;
}
```

Vài điểm nhỏ cần chú ý ngay từ bài đầu:

- Mọi chương trình C++ đều bắt đầu chạy từ hàm `int main()`. Giá trị `return 0;` báo cho hệ điều hành biết chương trình kết thúc bình thường.
- Tiền tố `std::` chỉ ra rằng `cout` nằm trong **namespace** của thư viện chuẩn (`Standard Library`). Anh em nên tập thói quen viết rõ `std::` thay vì viết `using namespace std;` tràn lan, đặc biệt là không bao giờ viết nó trong file header (`.h`/`.hpp`) để tránh xung đột tên khi dự án phình to.
- Dùng `'\n'` thay cho `std::endl` khi in log nhiều: `std::endl` vừa xuống dòng vừa ép xả bộ đệm (flush buffer) ngay lập tức, làm chậm thao tác I/O đáng kể.

### Biên dịch và chạy bằng dòng lệnh

Mở terminal tại thư mục chứa `main.cpp` và chạy đúng lệnh tương ứng với trình biên dịch bạn đang cài:

```bash
# Với GCC (Linux / macOS / MSYS2 MinGW trên Windows)
g++ -std=c++20 -Wall -Wextra -O2 main.cpp -o app
./app

# Với Clang
clang++ -std=c++20 -Wall -Wextra -O2 main.cpp -o app
./app

# Với MSVC (Developer PowerShell for Visual Studio)
cl /std:c++20 /W4 /EHsc /O2 main.cpp /Fe:app.exe
.\app.exe
```

> **Thói quen tốt từ ngày đầu:** luôn bật cờ cảnh báo `-Wall -Wextra` (GCC/Clang) hoặc `/W4` (MSVC). Trình biên dịch C++ hiện đại rất thông minh, nó sẽ chỉ ra sớm những lỗi tiềm ẩn như biến chưa khởi tạo, so sánh nhầm kiểu có dấu với không dấu, hay biến khai báo thừa trước khi chúng biến thành bug khó tìm.

## Lộ trình tiếp theo trong bộ tài liệu

Để đi từ con số 0 lên tới mức đọc hiểu và viết được code C++ hiện đại gọn gàng, anh em cứ đi lần lượt theo mạch sau:

1. Dữ liệu và biểu thức: [Biến và kiểu dữ liệu](/docs/cpp/bien-va-kieu-du-lieu), [Toán tử và điều kiện](/docs/cpp/toan-tu-va-dieu-kien).
2. Luồng xử lý và container chuẩn: [Vòng lặp và hàm](/docs/cpp/vong-lap-va-ham), [Mảng, String và Vector](/docs/cpp/mang-string-va-vector).
3. Làm chủ bộ nhớ: [Con trỏ và địa chỉ bộ nhớ](/docs/cpp/con-tro-va-dia-chi-bo-nho), [Reference vs Pointer](/docs/cpp/reference-vs-pointer), [Stack, Heap và RAII](/docs/cpp/stack-heap-va-raii), [Smart Pointer](/docs/cpp/smart-pointer).
4. Tổ chức kiến trúc: [Struct, Class và đóng gói](/docs/cpp/struct-class-va-dong-goi).

Bắt đầu ngay với bài tiếp theo để xem từng kiểu dữ liệu thực sự chiếm bao nhiêu byte trên RAM nhé.
