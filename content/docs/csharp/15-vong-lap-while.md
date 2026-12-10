---
title: "Vòng lặp while trong C#"
description: "Vòng lặp while và do while trong C#: lặp theo điều kiện chưa biết trước số lần, chặn vòng lặp vô hạn làm treo Unity Editor và dùng giới hạn an toàn."
section: "Điều khiển luồng"
order: 15
tags: ["vòng lặp", "while", "do while", "vòng lặp vô hạn"]
---

`while` chạy lặp lại một khối lệnh chừng nào điều kiện còn đúng. Dùng nó khi chưa biết trước số lượt lặp: đánh tới khi quái gục, random vị trí spawn tới khi tìm được ô trống, hoặc đọc input cho tới khi hợp lệ. Nếu biết trước số lần lặp, dùng [vòng lặp for](/docs/csharp/vong-lap-for).

## while

```csharp
int enemyHp = 30;
int attack = 12;

while (enemyHp > 0)
{
    enemyHp = Math.Max(0, enemyHp - attack);
    Console.WriteLine($"Chém! Máu quái còn {enemyHp}");
}
Console.WriteLine("Quái đã gục");
// Chém! Máu quái còn 18
// Chém! Máu quái còn 6
// Chém! Máu quái còn 0
// Quái đã gục
```

Điều kiện `enemyHp > 0` được kiểm tra **trước** mỗi lượt. Nếu ngay từ đầu `enemyHp == 0`, thân vòng lặp không chạy lần nào. (`Math.Max` dùng để kẹp máu không âm, xem trang [Math](/docs/csharp/math).)

## do while

`do while` kiểm tra điều kiện ở **cuối** vòng nên thân vòng lặp luôn chạy ít nhất một lần. Hợp với các tác vụ phải chạy thử trước mới có kết quả để xét:

```csharp
int roll;
int tries = 0;

do
{
    roll = Random.Shared.Next(1, 7);
    tries++;
    Console.WriteLine($"Tung được {roll}");
} while (roll != 6);

Console.WriteLine($"Ra 6 sau {tries} lần");
```

Dấu `;` ở cuối `while (roll != 6);` là bắt buộc (thiếu sẽ báo lỗi CS1002).

| Tiêu chí | `while` | `do while` |
| --- | --- | --- |
| Thời điểm kiểm tra điều kiện | Trước khi vào thân vòng | Sau khi chạy xong thân vòng |
| Số lần chạy tối thiểu | 0 | 1 |
| Tình huống điển hình | Đọc queue, xử lý khi còn máu | Tung xúc xắc, hỏi nhập liệu ít nhất 1 lần |

## Vòng lặp vô hạn và treo Unity Editor

Nếu biến trong điều kiện không bao giờ tiến tới trạng thái `false`, vòng lặp chạy mãi:

```csharp
int enemyHp = 30;
while (enemyHp > 0)
{
    Console.WriteLine("Chém!");
    // Quên cập nhật enemyHp -> lặp vô hạn
}
```

> **Lỗi hay gặp:** vòng lặp vô hạn không báo lỗi biên dịch. Ở app console bạn còn bấm `Ctrl+C` để ngắt, nhưng trong Unity mọi code `MonoBehaviour` chạy trên main thread. Một vòng `while` kẹt vô hạn sẽ làm treo cứng toàn bộ Unity Editor, mất sạch thay đổi chưa lưu trong Scene và buộc phải tắt bằng Task Manager.

### Mẹo thực chiến: đặt ngưỡng `maxAttempts`

Khi viết `while` cho procedural generation hoặc tìm điểm spawn không bị va chạm trong Unity, đôi khi bản đồ kín chỗ nên điều kiện không bao giờ thoả. Luôn kẹp thêm biến đếm giới hạn số lần thử:

```csharp
const int MaxAttempts = 20;
int attempts = 0;
int spawnX = -1;

while (attempts < MaxAttempts)
{
    attempts++;
    int candidate = Random.Shared.Next(0, 10);
    if (candidate >= 7) // giả lập ô hợp lệ
    {
        spawnX = candidate;
        break;
    }
}

Console.WriteLine(spawnX >= 0 ? $"Spawn tại x = {spawnX}" : "Không tìm được vị trí");
```

## Vòng lặp thoát giữa bằng `while (true)`

Khi điều kiện thoát nằm tự nhiên ở giữa vòng (ví dụ nhận lệnh từ người chơi rồi mới quyết định dừng), viết `while (true)` kết hợp `break` sẽ rõ hơn là tạo thêm cờ `bool` phụ:

```csharp
int stamina = 25;

while (true)
{
    if (stamina < 10)
    {
        Console.WriteLine("Hết thể lực, dừng hành động");
        break;
    }

    stamina -= 10;
    Console.WriteLine($"Lướt! Thể lực còn {stamina}");
}
// Lướt! Thể lực còn 15
// Lướt! Thể lực còn 5
// Hết thể lực, dừng hành động
```

Chi tiết cách ngắt và bỏ qua lượt xem ở trang [break và continue](/docs/csharp/break-continue).
