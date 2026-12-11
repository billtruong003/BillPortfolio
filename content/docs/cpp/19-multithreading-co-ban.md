---
title: "Đa luồng cơ bản trong C++20"
description: "Lập trình đa luồng an toàn với std::thread, std::jthread, std::mutex, std::lock_guard, std::scoped_lock và std::atomic để tránh data race và deadlock khi load asset nền."
section: "Hiệu năng & Game"
order: 19
tags: ["cpp", "cpp20", "multithreading", "jthread", "mutex", "atomic", "concurrency"]
---

CPU ngày nay có từ 6, 8 cho tới 16 nhân, nhưng nếu toàn bộ vòng lặp game, giải mã ảnh, đọc ổ cứng và AI của bạn đều dồn hết lên một luồng duy nhất (main thread), game vừa bỏ phí phần lớn sức mạnh máy, vừa liên tục bị giật khựng mỗi khi tải thêm màn chơi mới.

Từ C++11, đa luồng đã trở thành một phần chính thức của thư viện chuẩn, và tới C++20 còn tiện và an toàn hơn nhiều nhờ `std::jthread`. Tuy nhiên, bước vào thế giới song song cũng đồng nghĩa bạn phải đối mặt với hai con quái vật khét tiếng nhất ngành lập trình: **data race** và **deadlock**.

## `std::thread` và bản nâng cấp C++20 `std::jthread`

Với `std::thread` cổ điển, có một cái bẫy rất dễ dính: trước khi biến `std::thread` bị hủy (ra khỏi scope), bạn **bắt buộc** phải gọi `.join()` (chờ luồng chạy xong) hoặc `.detach()`. Nếu giữa hàm có lệnh `return` sớm mà bạn quên gọi `.join()`, C++ sẽ gọi `std::terminate()` và đánh sập toàn bộ chương trình ngay lập tức.

`std::jthread` (joining thread) trong C++20 khắc phục triệt để phiền toái này theo đúng tinh thần RAII:

- Tự động gọi `.join()` khi destructor chạy.
- Tích hợp sẵn cơ chế yêu cầu dừng lịch sự thông qua `std::stop_token` (không cần tự chế thêm một biến cờ `bool shouldStop` rời rạc).

```cpp
#include <chrono>
#include <iostream>
#include <thread>

void backgroundStreamingLoop(std::stop_token stoken) {
    int chunkId = 1;
    while (!stoken.stop_requested()) {
        std::cout << "[Worker] Đang giải nén chunk bản đồ #" << chunkId++ << "...\n";
        std::this_thread::sleep_for(std::chrono::milliseconds(150));
    }
    std::cout << "[Worker] Nhận tín hiệu dừng, thoát gọn gàng.\n";
}

int main() {
    std::jthread worker(backgroundStreamingLoop);

    std::this_thread::sleep_for(std::chrono::milliseconds(400));
    // Khi worker ra khỏi main(), destructor tự gửi request_stop() rồi join()!
}
```

## Data Race, `std::mutex` và `std::lock_guard`

**Data race** xảy ra khi từ hai luồng trở lên truy cập cùng một vùng nhớ tại cùng một thời điểm, trong đó có ít nhất một luồng ghi dữ liệu và không có cơ chế đồng bộ. Trong C++, data race là **Undefined Behavior**: lúc chạy đúng, lúc sai số liệu, lúc crash không để lại dấu vết rõ ràng.

Để bảo vệ dữ liệu dùng chung (như hàng đợi asset đã nạp xong), ta dùng `std::mutex` kết hợp với `std::lock_guard`. Đừng bao giờ gọi cặp `mtx.lock()` và `mtx.unlock()` bằng tay; `std::lock_guard` sẽ tự khóa khi khởi tạo và tự mở khóa ngay khi thoát khỏi cặp ngoặc nhọn `{ }`, kể cả khi có `return` sớm.

## `std::atomic` cho các biến cờ và bộ đếm nhẹ

Nếu thứ bạn chia sẻ giữa các luồng chỉ là một giá trị đơn giản như cờ `bool isLoaded`, bộ đếm `int loadedCount` hay tiến độ tải, việc dựng hẳn một `std::mutex` hơi nặng tay. Lúc này hãy dùng `std::atomic<T>`: mọi thao tác đọc, ghi, tăng giảm diễn ra nguyên tử ở mức phần cứng, không bao giờ bị xé lẻ giữa hai luồng.

Hãy ghép cả `std::jthread`, `std::mutex`, `std::lock_guard` và `std::atomic` vào một kịch bản cực kỳ thực tế: **tải asset ở luồng nền, còn luồng chính vẫn chạy game loop mượt mà và nhận kết quả khi sẵn sàng**.

```cpp
#include <atomic>
#include <chrono>
#include <iostream>
#include <mutex>
#include <string>
#include <thread>
#include <vector>

struct LoadedTexture {
    std::string name;
    int sizeKB;
};

class AsyncAssetLoader {
public:
    void startLoading(std::vector<std::string> files) {
        totalCount_.store(static_cast<int>(files.size()));
        loadedCount_.store(0);

        worker_ = std::jthread([this, files = std::move(files)](std::stop_token st) {
            for (const auto& file : files) {
                if (st.stop_requested()) break;

                // Giả lập công việc nặng: đọc đĩa và giải mã PNG (không giữ lock ở đây!)
                std::this_thread::sleep_for(std::chrono::milliseconds(100));
                LoadedTexture tex{file, 2048};

                // Chỉ khóa mutex đúng lúc đẩy kết quả vào hàng đợi dùng chung
                {
                    std::lock_guard<std::mutex> lock(queueMutex_);
                    readyTextures_.push_back(std::move(tex));
                }

                loadedCount_.fetch_add(1);
            }
        });
    }

    // Main thread gọi mỗi frame để lấy những asset đã nạp xong đẩy lên GPU
    std::vector<LoadedTexture> pollReadyAssets() {
        std::vector<LoadedTexture> batch;
        std::lock_guard<std::mutex> lock(queueMutex_);
        batch.swap(readyTextures_); // Đổi ruột trong O(1), nhả lock cực nhanh
        return batch;
    }

    float progress() const noexcept {
        int total = totalCount_.load();
        return total > 0 ? static_cast<float>(loadedCount_.load()) / total : 1.0f;
    }

private:
    std::mutex queueMutex_;
    std::vector<LoadedTexture> readyTextures_;
    std::atomic<int> loadedCount_{0};
    std::atomic<int> totalCount_{0};
    std::jthread worker_; // Đặt cuối cùng để hủy và join trước khi các member phía trên bị xóa!
};

int main() {
    AsyncAssetLoader loader;
    loader.startLoading({"hero.png", "forest.png", "boss.png"});

    while (loader.progress() < 1.0f) {
        for (const auto& tex : loader.pollReadyAssets()) {
            std::cout << "[MainThread] Upload lên GPU: " << tex.name << "\n";
        }
        std::this_thread::sleep_for(std::chrono::milliseconds(40));
    }

    for (const auto& tex : loader.pollReadyAssets()) {
        std::cout << "[MainThread] Upload nốt lên GPU: " << tex.name << "\n";
    }
    std::cout << "Hoàn tất nạp tài nguyên!\n";
}
```

Để ý một chi tiết cực kỳ tinh tế trong lớp `AsyncAssetLoader`: biến `std::jthread worker_;` được khai báo ở **dòng cuối cùng** trong danh sách thành viên. Vì C++ hủy thành viên theo thứ tự ngược lại (từ dưới lên trên), `worker_` sẽ dừng và `join()` xong hoàn toàn **trước khi** `queueMutex_` hay `readyTextures_` bị hủy. Nếu đặt `worker_` lên đầu class, luồng nền có thể đang ghi vào vector đã bị xóa!

## Tránh Deadlock bằng `std::scoped_lock`

**Deadlock** xảy ra khi Luồng A đang giữ Mutex 1 và chờ Mutex 2, trong khi Luồng B đang giữ Mutex 2 và chờ Mutex 1. Cả hai đứng chờ nhau vĩnh viễn và game đóng băng hoàn toàn.

Bất cứ khi nào bạn cần khóa đồng thời từ hai mutex trở lên (ví dụ chuyển vật phẩm giữa hai túi đồ `invA` và `invB`), đừng bao giờ khóa lẻ từng cái một. Hãy dùng `std::scoped_lock`, thư viện chuẩn sẽ tự áp dụng thuật toán chống deadlock cho bạn:

```cpp
#include <mutex>

struct Inventory {
    std::mutex mtx;
    int gold = 100;
};

void transferGold(Inventory& from, Inventory& to, int amount) {
    if (&from == &to) return;

    // Khóa đồng thời cả 2 mutex an toàn, không bao giờ xảy ra deadlock
    std::scoped_lock lock(from.mtx, to.mtx);
    if (from.gold >= amount) {
        from.gold -= amount;
        to.gold += amount;
    }
}
```

> **Nguyên tắc vàng cho game multithreading:** Giữ phạm vi khóa (`critical section`) ngắn nhất có thể; không bao giờ giữ mutex trong lúc đang đọc đĩa, chờ mạng hay gọi callback ra bên ngoài; và đặc biệt nhớ rằng các API đồ họa như OpenGL hay việc tạo/xóa object trong scene thường chỉ cho phép gọi trên Main Thread, luồng nền chỉ nên giải mã dữ liệu thô rồi đẩy về hàng đợi giống mô hình trên.

Đa luồng giúp bạn khai thác nhiều nhân CPU song song. Nhưng ngay cả trên **một nhân CPU duy nhất**, cách bạn xếp đặt dữ liệu trong bộ nhớ có thể tạo ra sự chênh lệch tốc độ từ 5 đến 20 lần. Đó cũng là chủ đề đỉnh cao khép lại lộ trình C++ này: [Tư duy Data-Oriented và CPU Cache](/docs/cpp/tu-duy-data-oriented-va-cache).
