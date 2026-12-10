---
title: "Vòng lặp while trong C#"
description: "Vòng lặp while và do while trong C#: lặp theo điều kiện chưa biết trước số lần, chặn vòng lặp vô hạn làm treo Unity Editor và dùng giới hạn an toàn."
section: "Điều khiển luồng"
order: 15
tags: ["vòng lặp", "while", "do while", "vòng lặp vô hạn"]
---

Khi anh em cần lặp lại một khối lệnh nhưng chưa biết trước chính xác sẽ lặp bao nhiêu lượt (đánh tới khi quái gục, random vị trí spawn tới khi gặp ô trống, hay hỏi nhập liệu tới lúc đúng), `while` là lựa chọn phù hợp nhất. Còn nếu biết rõ số lần lặp từ đầu rồi thì dùng [vòng lặp for](/docs/csharp/vong-lap-for) sẽ gọn hơn nhé.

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

Điều kiện `enemyHp > 0` được kiểm tra **trước** mỗi lượt. Nên nếu ngay từ đầu `enemyHp == 0`, thân vòng lặp sẽ không chạy lần nào. (`Math.Max` dùng để kẹp máu không bị âm, xem lại trang [Math](/docs/csharp/math) nha.)

## do while

Khác với `while`, `do while` kiểm tra điều kiện ở **cuối** vòng nên thân vòng lặp chắc chắn chạy ít nhất một lần. Nó hợp với những việc phải làm thử một lần trước rồi mới có kết quả để xét:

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

Anh em nhớ dấu `;` ở cuối `while (roll != 6);` là bắt buộc nhé (thiếu là báo lỗi CS1002).

| Tiêu chí | `while` | `do while` |
| --- | --- | --- |
| Thời điểm kiểm tra điều kiện | Trước khi vào thân vòng | Sau khi chạy xong thân vòng |
| Số lần chạy tối thiểu | 0 | 1 |
| Tình huống điển hình | Đọc queue, xử lý khi còn máu | Tung xúc xắc, hỏi nhập liệu ít nhất 1 lần |

## Vòng lặp vô hạn và treo Unity Editor

Nếu biến nằm trong điều kiện không bao giờ tiến về `false`, vòng lặp sẽ chạy mãi không dừng:

```csharp
int enemyHp = 30;
while (enemyHp > 0)
{
    Console.WriteLine("Chém!");
    // Quên cập nhật enemyHp -> lặp vô hạn
}
```

> **Lỗi hay gặp:** vòng lặp vô hạn không báo lỗi biên dịch. Ở app console anh em còn bấm `Ctrl+C` để ngắt được, chứ trong Unity toàn bộ code `MonoBehaviour` chạy trên main thread. Một vòng `while` kẹt vô hạn sẽ làm treo cứng cả Unity Editor, bay sạch thay đổi chưa lưu trong Scene và chỉ còn nước tắt bằng Task Manager.

### Mẹo thực chiến: đặt ngưỡng `maxAttempts`

Lúc viết `while` cho procedural generation hoặc tìm điểm spawn không bị va chạm trong Unity, sẽ có lúc bản đồ kín chỗ khiến điều kiện không bao giờ thoả. Các bạn cứ luôn kẹp thêm một biến đếm giới hạn số lần thử để tự bảo vệ mình nhé:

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

Khi điều kiện thoát nằm tự nhiên ở giữa vòng (chẳng hạn nhận lệnh từ người chơi xong mới quyết định có dừng hay không), viết `while (true)` đi kèm `break` thường sáng sủa hơn hẳn việc tạo thêm một biến cờ `bool` phụ:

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

Cách ngắt vòng và bỏ qua lượt chi tiết hơn sẽ nằm ở trang [break và continue](/docs/csharp/break-continue) nha.
