---
title: "Vòng lặp foreach trong C#"
description: "Dùng foreach duyệt mảng, List và Dictionary trong C#, lý do không thể sửa hoặc xoá phần tử khi đang foreach, cách xử lý và so sánh hiệu năng với for trong Unity."
section: "Collection"
order: 19
tags: ["foreach", "vòng lặp", "List", "mảng"]
---

`foreach` duyệt tuần tự từng phần tử của mảng, [List](/docs/csharp/list), [Dictionary](/docs/csharp/dictionary) hoặc bất kỳ collection nào cài đặt enumerator. Bạn không phải quản lý biến `i` hay điều kiện biên `Length`/`Count`.

## Duyệt mảng và `List<T>`

```csharp
string[] party = { "Aki", "Ren", "Mio" };

foreach (string hero in party)
{
    Console.WriteLine($"{hero} đã sẵn sàng");
}
// Aki đã sẵn sàng
// Ren đã sẵn sàng
// Mio đã sẵn sàng

List<int> damageLog = new List<int> { 12, 30, 7, 25 };
int totalDamage = 0;

foreach (int dmg in damageLog)
{
    totalDamage += dmg;
}
Console.WriteLine(totalDamage); // 74
```

Có thể thay kiểu tường minh bằng `var` (`foreach (var hero in party)`) khi kiểu phần tử đã rõ ràng từ tên biến collection.

## Biến lặp chỉ đọc (CS1656)

Biến nhận phần tử trong `foreach` là biến chỉ đọc. Gán lại trực tiếp như bên dưới sẽ bị chặn ngay lúc biên dịch với lỗi CS1656:

```csharp
int[] partyHp = { 40, 75, 10 };

// Lỗi CS1656: Cannot assign to 'hp' because it is a 'foreach iteration variable'
// foreach (int hp in partyHp)
// {
//     hp = 100;
// }

// Cần thay đổi phần tử trong mảng/List -> dùng for với index
for (int i = 0; i < partyHp.Length; i++)
{
    partyHp[i] = 100;
}
Console.WriteLine(partyHp[2]); // 100
```

Lưu ý phân biệt: với kiểu tham chiếu (class, ví dụ `Enemy`), bạn không gán lại biến lặp `enemy = new Enemy()`, nhưng vẫn sửa được thuộc tính bên trong đối tượng đó (`enemy.Hp = 100`).

## Không thêm hoặc xoá phần tử khi đang `foreach`

```csharp
List<string> enemies = new List<string> { "Slime", "Goblin", "Slime", "Bat" };

// Sẽ ném InvalidOperationException ngay sau khi xoá phần tử đầu tiên:
// foreach (string enemy in enemies)
// {
//     if (enemy == "Slime") enemies.Remove(enemy);
// }
```

> **Lỗi hay gặp:** gọi `Add`, `Remove`, `RemoveAt` hoặc `Clear` trên `List<T>` khi đang duyệt bằng `foreach` sẽ ném `System.InvalidOperationException: Collection was modified; enumeration operation may not execute`. `List<T>` giữ bộ đếm phiên bản nội bộ; mỗi lần thêm/xoá, bộ đếm tăng lên và enumerator lập tức dừng lại để tránh đọc sai bộ nhớ.

Cách sửa chuẩn trong gameplay code (ví dụ dọn quái chết khỏi danh sách đang hoạt động): chuyển sang [vòng lặp for](/docs/csharp/vong-lap-for) duyệt ngược từ `Count - 1` về `0`:

```csharp
List<string> enemies = new List<string> { "Slime", "Goblin", "Slime", "Bat" };

for (int i = enemies.Count - 1; i >= 0; i--)
{
    if (enemies[i] == "Slime")
    {
        enemies.RemoveAt(i);
    }
}

foreach (string enemy in enemies)
{
    Console.WriteLine(enemy);
}
// Goblin
// Bat
```

## Chọn `for` hay `foreach`

| Nhu cầu | Chọn | Ghi chú |
| --- | --- | --- |
| Chỉ đọc từng phần tử từ đầu đến cuối | `foreach` | Gọn, không thể lỗi off-by-one |
| Cần index `i`, duyệt ngược, nhảy bước hoặc sửa phần tử | `for` | Kiểm soát hoàn toàn vị trí |
| Xoá phần tử khỏi `List<T>` trong lúc duyệt | `for` ngược | Tránh `InvalidOperationException` và không bỏ sót phần tử |
| Chạy trong `Update()` của Unity | Cả hai đều ổn trên `T[]` và `List<T>` | `List<T>.GetEnumerator()` trả về `struct`, không gây cấp phát GC; chỉ tránh duyệt qua interface `IEnumerable<T>` trong vòng lặp nóng vì bị boxing |

Cả `for` và `foreach` đều hỗ trợ [break và continue](/docs/csharp/break-continue).
