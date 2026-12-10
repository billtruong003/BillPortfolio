---
title: "Kiểu bool trong C#"
description: "Kiểu bool trong C#: true/false, biểu thức so sánh, short-circuit với && và ||, đặt tên cờ trạng thái và đảo cờ."
section: "Cơ bản"
order: 12
tags: ["bool", "true false", "cờ trạng thái"]
---

`bool` chỉ nhận một trong hai giá trị: `true` hoặc `false`. Mọi nhánh `if` và điều kiện dừng vòng lặp trong C# đều yêu cầu đúng kiểu `bool`.

## Khai báo và kiểm tra kiểu chặt

```csharp
bool isAlive = true;
bool isPaused = false;

Console.WriteLine(isAlive);  // True
Console.WriteLine(isPaused); // False
```

Trong code viết chữ thường `true`/`false`; khi gọi `ToString()` hoặc `Console.WriteLine`, .NET in ra `True`/`False`.

Khác với C, C++ hay JavaScript, C# không tự ép số hoặc chuỗi sang `bool`:

```csharp
// Đều báo lỗi biên dịch CS0029:
// bool isAlive = 1;
// bool isPaused = "false";
```

Muốn kiểm tra một số khác 0 hay chuỗi khác rỗng, phải viết rõ phép so sánh (`hp > 0`, `!string.IsNullOrEmpty(name)`).

## Biểu thức so sánh và đặt tên cờ

Giá trị `bool` phần lớn sinh ra từ phép so sánh (`==`, `!=`, `>`, `<`, `>=`, `<=`, xem thêm ở [toán tử](/docs/csharp/toan-tu)). Tách biểu thức phức tạp thành biến có tên rõ nghĩa giúp đọc logic game nhanh hơn nhiều:

```csharp
int hp = 0;
int gold = 120;
int swordPrice = 100;

bool isDead = hp <= 0;
bool canBuySword = gold >= swordPrice;

Console.WriteLine(isDead);      // True
Console.WriteLine(canBuySword); // True
```

Quy ước đặt tên cờ trạng thái trong C# và Unity thường bắt đầu bằng tiền tố khẳng định:

| Tiền tố | Mục đích | Ví dụ |
| --- | --- | --- |
| `is` | Trạng thái hiện tại | `isAlive`, `isGrounded`, `isPaused` |
| `has` | Quyền sở hữu hoặc dữ liệu | `hasKey`, `hasTarget`, `hasShield` |
| `can` | Khả năng thực hiện hành động | `canJump`, `canAttack`, `canBuySword` |

Tránh đặt tên phủ định như `isNotDead` hay `disableGravity`. Khi kết hợp thêm dấu `!`, `!isNotDead` gây rối mắt và dễ đảo ngược logic.

## Kết hợp điều kiện và short-circuit

Dùng `&&` (và), `||` (hoặc), `!` (phủ định) để ghép điều kiện:

```csharp
bool hasKey = true;
bool hasLockpick = false;
bool isPoisoned = false;

bool canOpenChest = (hasKey || hasLockpick) && !isPoisoned;
Console.WriteLine(canOpenChest); // True
```

Lưu ý độ ưu tiên: `!` chạy trước, rồi tới `&&`, cuối cùng là `||`. Khi trộn `&&` với `||`, luôn bọc ngoặc tròn để không phụ thuộc trí nhớ.

`&&` và `||` dùng cơ chế **short-circuit** (đánh giá ngắn mạch):

- Với `a && b`, nếu `a` là `false`, C# không chạy `b`.
- Với `a || b`, nếu `a` là `true`, C# không chạy `b`.

Trong code Unity, bạn gặp mẫu này liên tục để tránh lỗi null và né phép tính nặng:

```csharp
string? targetName = null;

// An toàn: targetName != null là false nên .Length không chạy
bool hasLongName = targetName != null && targetName.Length > 5;
Console.WriteLine(hasLongName); // False
```

Đặt điều kiện rẻ và dễ `false` nhất (như check `null`, check `bool` cờ) ở bên trái `&&`; phép tính nặng hơn (tính khoảng cách, Raycast) để bên phải.

## Viết gọn và đảo cờ

Không so sánh biến `bool` với `true` hay `false`:

```csharp
bool isAlive = true;
bool isPaused = false;

// Tránh viết: if (isAlive == true) hoặc if (isPaused == false)
if (isAlive && !isPaused)
{
    Console.WriteLine("Tiếp tục cập nhật gameplay"); // Tiếp tục cập nhật gameplay
}
```

Với các công tắc bật tắt (nút Pause, bật/tắt âm thanh, mở/đóng bảng túi đồ), đảo trực tiếp bằng `!`:

```csharp
bool isPaused = false;

isPaused = !isPaused;
Console.WriteLine(isPaused); // True

isPaused = !isPaused;
Console.WriteLine(isPaused); // False
```

Tiếp theo: dùng `bool` để điều khiển nhánh thực thi ở trang [if else](/docs/csharp/if-else).
