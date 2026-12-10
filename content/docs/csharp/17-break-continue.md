---
title: "Break và continue trong C#"
description: "Điều khiển luồng giữa vòng lặp với break và continue trong C#: dừng tìm kiếm sớm, lọc nhanh phần tử, bẫy continue trong while và thoát nhiều vòng lồng nhau."
section: "Điều khiển luồng"
order: 17
tags: ["break", "continue", "vòng lặp"]
---

Đôi khi vòng lặp không cần phải chạy hết từ đầu tới cuối: tìm thấy món đồ rồi thì dừng luôn cho đỡ phí, hoặc gặp quái đã gục thì bỏ qua cho nhanh. Lúc đó anh em dùng `break` và `continue` để can thiệp ngay giữa vòng (`for`, `while`, `do while`, `foreach`):

| Lệnh | Tác dụng | Dùng được ở đâu |
| --- | --- | --- |
| `break` | Thoát hẳn vòng lặp (hoặc `switch`) ngay lập tức | Vòng lặp và [switch](/docs/csharp/switch) |
| `continue` | Bỏ qua phần còn lại của lượt hiện tại, sang lượt tiếp theo | Chỉ trong vòng lặp (viết ở ngoài báo CS0139) |

## `break`: dừng ngay khi đạt mục tiêu

Anh em dùng `break` mỗi khi chỉ cần tìm kết quả đầu tiên thoả điều kiện (tìm mục tiêu gần nhất, kiểm tra trong túi có chìa khoá chưa...) để khỏi duyệt thừa phần còn lại:

```csharp
int keyChest = 4;

for (int chest = 1; chest <= 10; chest++)
{
    Console.WriteLine($"Mở rương {chest}");
    if (chest == keyChest)
    {
        Console.WriteLine("Tìm thấy chìa khoá!");
        break;
    }
}
Console.WriteLine("Rời hầm ngục");
// Mở rương 1
// Mở rương 2
// Mở rương 3
// Mở rương 4
// Tìm thấy chìa khoá!
// Rời hầm ngục
```

Các rương từ 5 đến 10 không bị động tới nữa. `break` cũng chính là cách thoát chuẩn của vòng `while (true)` (xem thêm ở [vòng lặp while](/docs/csharp/vong-lap-while)).

## `continue`: giữ thân vòng lặp phẳng

`continue` đóng vai trò y như guard clause nhưng nằm bên trong vòng lặp. Thay vì bọc cả đoạn xử lý dài ngoằng vào `if (enemyHp[i] > 0) { ... }`, anh em gạt ngay các trường hợp không hợp lệ ở đầu vòng:

```csharp
int[] enemyHp = { 30, 0, 12, 0, 45 };

for (int i = 0; i < enemyHp.Length; i++)
{
    if (enemyHp[i] <= 0)
    {
        continue;
    }

    Console.WriteLine($"Bắn quái {i}, máu {enemyHp[i]}");
}
// Bắn quái 0, máu 30
// Bắn quái 2, máu 12
// Bắn quái 4, máu 45
```

## Bẫy `continue` trong vòng `while`

Trong `for`, phần bước nhảy (`i++`) luôn chạy kể cả khi gặp `continue`. Nhưng với `while`, anh em phải tự viết lệnh tăng biến đếm; nếu đặt dòng tăng biến **sau** `continue`, biến đếm sẽ kẹt cứng ở một giá trị và tạo ra vòng lặp vô hạn ngay:

```csharp
// Sai: khi wave == 2, continue nhảy qua wave++ -> kẹt vô hạn
// int wave = 0;
// while (wave < 5)
// {
//     if (wave == 2) continue;
//     wave++;
// }

// Đúng: tăng biến đếm trước khi xét continue (hoặc đổi sang for)
int wave = 0;
while (wave < 5)
{
    wave++;
    if (wave == 3)
    {
        continue;
    }
    Console.WriteLine($"Wave {wave}");
}
// Wave 1
// Wave 2
// Wave 4
// Wave 5
```

## Thoát vòng lặp lồng nhau

Nhớ là `break` chỉ thoát đúng **một tầng** vòng lặp gần nhất chứa nó thôi nhé. Vòng ngoài vẫn chạy tiếp bình thường:

```csharp
for (int floor = 1; floor <= 2; floor++)
{
    for (int room = 1; room <= 3; room++)
    {
        if (room == 2)
        {
            break; // chỉ thoát vòng room
        }
        Console.WriteLine($"Tầng {floor}, phòng {room}");
    }
}
// Tầng 1, phòng 1
// Tầng 2, phòng 1
```

Khi cần thoát hẳn cả 2-3 tầng vòng lặp (ví dụ tìm một ô thoả điều kiện trên bản đồ lưới 2D), cách gọn nhất là tách đoạn duyệt ra thành một [hàm](/docs/csharp/ham) rồi `return` ngay khi tìm thấy. Cách này dễ đọc hơn nhiều so với việc dựng cờ `bool found = true` để `break` từng tầng một.

## Bài tập

Cho mảng điểm các lượt chơi `{ 120, -1, 300, 80, -1, 950, 40 }`. Giá trị `-1` là lượt lỗi cần bỏ qua. Anh em thử cộng dồn các lượt hợp lệ, dừng ngay khi tổng đạt từ `1000` trở lên rồi in ra tổng cuối cùng nha.

<details>
<summary>Xem đáp án</summary>

```csharp
int[] scores = { 120, -1, 300, 80, -1, 950, 40 };
int total = 0;

for (int i = 0; i < scores.Length; i++)
{
    if (scores[i] == -1)
    {
        continue;
    }

    total += scores[i];

    if (total >= 1000)
    {
        break;
    }
}

Console.WriteLine(total); // 1450
```

Cộng `120 + 300 + 80 = 500`, cộng thêm `950` thành `1450 >= 1000` nên `break`; lượt `40` không được cộng.

</details>
