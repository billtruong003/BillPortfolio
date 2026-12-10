---
title: "List trong C#"
description: "List<T> trong C#: các thao tác Add, Remove, RemoveAt, Contains, Count và tối ưu bộ nhớ trong Unity bằng capacity cùng tái sử dụng danh sách."
section: "Collection"
order: 20
tags: ["List", "collection", "Add", "Remove", "capacity"]
---

`List<T>` là mảng động (bên dưới vẫn là một mảng nội bộ tự nhân đôi kích thước khi đầy). Dùng `List<T>` thay cho [mảng](/docs/csharp/mang) khi số lượng phần tử thay đổi lúc chạy: kho đồ, danh sách quái đang sống, hàng đợi buff/debuff.

`List<T>` thuộc namespace `System.Collections.Generic` (project .NET 8 đã `global using` sẵn; trong script Unity nhớ giữ `using System.Collections.Generic;` ở đầu file).

## Khởi tạo và thao tác cốt lõi

```csharp
List<string> inventory = new List<string> { "Kiếm gỗ", "Bình máu" };
inventory.Add("Chìa khoá đồng");
inventory[0] = "Kiếm sắt";

Console.WriteLine(inventory.Count); // 3
Console.WriteLine(inventory[0]);    // Kiếm sắt
```

Đếm phần tử của `List<T>` dùng thuộc tính `Count`, không phải `Length` như mảng (gõ `inventory.Length` sẽ báo lỗi biên dịch CS1061).

### Bảng tra nhanh các phương thức hay dùng

| Phương thức | Tác dụng | Độ phức tạp | Lưu ý |
| --- | --- | --- | --- |
| `Add(item)` | Thêm vào cuối | O(1) trung bình | O(n) khi mảng nội bộ đầy và phải cấp phát lại |
| `Insert(index, item)` | Chèn tại vị trí bất kỳ | O(n) | Phải dịch toàn bộ phần tử phía sau sang phải |
| `Remove(item)` | Xoá phần tử đầu tiên khớp giá trị | O(n) | Trả về `bool`; không tìm thấy trả `false`, không ném lỗi |
| `RemoveAt(index)` | Xoá theo chỉ số | O(n) | Index sai ném `ArgumentOutOfRangeException` |
| `Contains(item)` | Kiểm tra tồn tại | O(n) | Với `string`, mặc định phân biệt hoa thường |
| `IndexOf(item)` | Trả về index đầu tiên khớp | O(n) | Không thấy trả `-1` |
| `Clear()` | Đặt `Count = 0` | O(n) | Giữ nguyên `Capacity` đã cấp phát, không tạo mảng mới |

Ví dụ kết hợp tìm, chèn và xoá:

```csharp
List<string> inventory = new List<string> { "Bình máu", "Kiếm gỗ", "Bình máu" };

bool used = inventory.Remove("Bình máu"); // chỉ xoá bình đầu tiên
Console.WriteLine($"Đã dùng: {used}, còn: {inventory.Count}"); // Đã dùng: True, còn: 2

inventory.Insert(0, "Bản đồ");
Console.WriteLine(inventory.IndexOf("Kiếm gỗ")); // 1

if (inventory.Contains("Kiếm gỗ"))
{
    inventory.RemoveAt(1);
}

Console.WriteLine(string.Join(", ", inventory)); // Bản đồ, Bình máu
```

Muốn xoá nhiều phần tử thoả điều kiện khi đang duyệt, dùng `for` chạy ngược (xem trang [foreach](/docs/csharp/foreach)) hoặc `inventory.RemoveAll(x => x == "Bình máu")`.

## Hiệu năng `List<T>` trong Unity

Hai thói quen nhỏ nhưng giảm đáng kể GC allocation trong game:

1. **Cấp sẵn `capacity` khi ước lượng được kích thước:** `new List<int>()` bắt đầu rỗng, rồi mỗi lần đầy sẽ cấp mảng mới kích thước 4, 8, 16, 32, 64... và chép dữ liệu cũ sang. Nếu biết trước một wave tối đa khoảng 64 con quái, truyền sẵn `new List<int>(64)` để tránh cấp phát rác trung gian.
2. **Tái sử dụng danh sách bằng `Clear()` thay vì `new` mỗi frame:** Đừng viết `var nearby = new List<int>();` bên trong `Update()`. Khai báo một field `List` dùng chung cho class, đầu mỗi frame gọi `nearby.Clear()` rồi nạp lại dữ liệu. `Clear()` giữ nguyên mảng nội bộ nên không tạo rác cho Garbage Collector.

```csharp
// Cấp sẵn sức chứa 32 phần tử
List<int> activeBullets = new List<int>(32);
Console.WriteLine($"Count: {activeBullets.Count}, Capacity: {activeBullets.Capacity}");
// Count: 0, Capacity: 32

activeBullets.Add(10);
activeBullets.Add(20);
activeBullets.Clear();

// Sau Clear(), Count về 0 nhưng Capacity vẫn giữ 32 để tái sử dụng
Console.WriteLine($"Count: {activeBullets.Count}, Capacity: {activeBullets.Capacity}");
// Count: 0, Capacity: 32
```

Nếu danh sách lớn và bạn cần kiểm tra tồn tại liên tục (`Contains` trên hàng trăm phần tử mỗi frame), chuyển sang `HashSet<T>` hoặc [Dictionary](/docs/csharp/dictionary) để tra cứu O(1) thay vì quét tuyến tính O(n).

## Bài tập

Kho đồ có tối đa 3 ô, đang chứa `"Kiếm gỗ"` và `"Bình máu"`. Lần lượt nhặt các món trong mảng `{ "Khiên", "Nhẫn bạc" }`. Nếu kho đã đầy thì in `"Kho đầy, bỏ lại {tên}"`, ngược lại thêm vào kho và in `"Nhặt được {tên}"`. Cuối cùng in `Count`.

<details>
<summary>Xem đáp án</summary>

```csharp
List<string> inventory = new List<string>(3) { "Kiếm gỗ", "Bình máu" };
const int MaxSlots = 3;

string[] loot = { "Khiên", "Nhẫn bạc" };

foreach (string item in loot)
{
    if (inventory.Count >= MaxSlots)
    {
        Console.WriteLine($"Kho đầy, bỏ lại {item}");
        continue;
    }

    inventory.Add(item);
    Console.WriteLine($"Nhặt được {item}");
}
// Nhặt được Khiên
// Kho đầy, bỏ lại Nhẫn bạc

Console.WriteLine(inventory.Count); // 3
```

</details>
