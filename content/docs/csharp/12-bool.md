---
title: "Kiểu bool trong C#"
description: "Kiểu bool trong C#: true/false, biểu thức so sánh, short-circuit với && và ||, đặt tên cờ trạng thái và đảo cờ."
section: "Cơ bản"
order: 12
tags: ["bool", "true false", "cờ trạng thái"]
---

Trước khi sang chương điều khiển luồng (`if`, `switch`, vòng lặp), anh em mình dừng lại kỹ một chút ở kiểu `bool` nha. Nhìn thì có vẻ đơn giản vì chỉ mang đúng hai giá trị `true` hoặc `false`, nhưng Bill thấy rất nhiều bug logic trong gameplay thực ra lại bắt nguồn từ cách đặt tên cờ và ghép điều kiện `bool` chưa rõ ràng. Mọi nhánh `if` và điều kiện dừng vòng lặp trong C# đều đòi đúng kiểu `bool` này.

## Khai báo và kiểm tra kiểu chặt

```csharp
bool isAlive = true;
bool isPaused = false;

Console.WriteLine(isAlive);  // True
Console.WriteLine(isPaused); // False
```

Trong code các bạn luôn viết chữ thường `true`/`false`; còn lúc gọi `ToString()` hoặc `Console.WriteLine`, .NET sẽ tự in ra `True`/`False`.

Khác với C, C++ hay JavaScript, C# không tự ép số hoặc chuỗi sang `bool` đâu nhé:

```csharp
// Đều báo lỗi biên dịch CS0029:
// bool isAlive = 1;
// bool isPaused = "false";
```

Muốn kiểm tra một số khác 0 hay chuỗi khác rỗng, anh em phải viết rõ phép so sánh ra (`hp > 0`, `!string.IsNullOrEmpty(name)`).

## Biểu thức so sánh và đặt tên cờ

Giá trị `bool` phần lớn sinh ra từ các phép so sánh (`==`, `!=`, `>`, `<`, `>=`, `<=`, xem lại bài [toán tử](/docs/csharp/toan-tu)). Tách những điều kiện dài thành biến `bool` đặt tên rõ nghĩa giúp đọc code gameplay dễ thở hơn rất nhiều:

```csharp
int hp = 0;
int gold = 120;
int swordPrice = 100;

bool isDead = hp <= 0;
bool canBuySword = gold >= swordPrice;

Console.WriteLine(isDead);      // True
Console.WriteLine(canBuySword); // True
```

Trong các dự án C# và Unity, anh em nên giữ quy ước đặt tên cờ trạng thái bằng tiền tố khẳng định:

| Tiền tố | Mục đích | Ví dụ |
| --- | --- | --- |
| `is` | Trạng thái hiện tại | `isAlive`, `isGrounded`, `isPaused` |
| `has` | Quyền sở hữu hoặc dữ liệu | `hasKey`, `hasTarget`, `hasShield` |
| `can` | Khả năng thực hiện hành động | `canJump`, `canAttack`, `canBuySword` |

Tránh đặt tên phủ định kiểu `isNotDead` hay `disableGravity` nhé. Sau này kết hợp thêm dấu `!` thành `!isNotDead` đọc cực kỳ dễ lộn ngược logic.

## Kết hợp điều kiện và short-circuit

Dùng `&&` (và), `||` (hoặc), `!` (phủ định) để ghép điều kiện lại với nhau:

```csharp
bool hasKey = true;
bool hasLockpick = false;
bool isPoisoned = false;

bool canOpenChest = (hasKey || hasLockpick) && !isPoisoned;
Console.WriteLine(canOpenChest); // True
```

Về độ ưu tiên: `!` chạy trước, rồi tới `&&`, sau cùng mới tới `||`. Kinh nghiệm là hễ trộn `&&` với `||`, các bạn cứ bọc ngoặc tròn cho rõ ý, đừng trông chờ vào trí nhớ.

Nhắc lại cơ chế **short-circuit** (đánh giá ngắn mạch) của `&&` và `||`:

- Với `a && b`, nếu `a` là `false`, C# bỏ qua luôn `b`.
- Với `a || b`, nếu `a` là `true`, C# bỏ qua luôn `b`.

Làm Unity, anh em sẽ gặp mẫu này liên tục để vừa né lỗi null vừa tránh chạy mấy phép tính nặng không cần thiết:

```csharp
string? targetName = null;

// An toàn: targetName != null là false nên .Length không chạy
bool hasLongName = targetName != null && targetName.Length > 5;
Console.WriteLine(hasLongName); // False
```

Mẹo tối ưu nhỏ: cứ xếp điều kiện rẻ và dễ `false` nhất (check `null`, check cờ `bool`) nằm bên trái `&&`; mấy thứ tốn công hơn (tính khoảng cách, Raycast) đẩy sang bên phải nha.

## Viết gọn và đảo cờ

Anh em không cần so sánh biến `bool` với `true` hay `false` đâu:

```csharp
bool isAlive = true;
bool isPaused = false;

// Tránh viết: if (isAlive == true) hoặc if (isPaused == false)
if (isAlive && !isPaused)
{
    Console.WriteLine("Tiếp tục cập nhật gameplay"); // Tiếp tục cập nhật gameplay
}
```

Còn với những công tắc bật tắt (nút Pause, bật/tắt âm thanh, mở/đóng bảng túi đồ), đảo thẳng bằng dấu `!` cho gọn:

```csharp
bool isPaused = false;

isPaused = !isPaused;
Console.WriteLine(isPaused); // True

isPaused = !isPaused;
Console.WriteLine(isPaused); // False
```

Xong phần `bool` rồi, anh em mình mang nó đi điều khiển nhánh thực thi ở trang [if else](/docs/csharp/if-else) nhé.
