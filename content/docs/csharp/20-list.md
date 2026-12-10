---
title: "List trong C#"
description: "List<T> trong C#: các thao tác Add, Remove, RemoveAt, Contains, Count và tối ưu bộ nhớ trong Unity bằng capacity cùng tái sử dụng danh sách."
section: "Collection"
order: 20
tags: ["List", "collection", "Add", "Remove", "capacity"]
---

Trong game thực tế, hiếm khi nào số lượng dữ liệu đứng yên một chỗ. Quái spawn thêm, đạn bay rồi biến mất, người chơi nhặt đồ rồi lại bán đi. Lúc đó [mảng](/docs/csharp/mang) cố định sẽ hơi gò bó, và `List<T>` là thứ anh em sẽ đụng tới gần như mỗi ngày.

Bên dưới `List<T>` thực chất vẫn là một mảng nội bộ tự nhân đôi sức chứa mỗi khi đầy. Nó nằm trong namespace `System.Collections.Generic` (project .NET 8 đã `global using` sẵn, còn trong script Unity thì các bạn nhớ giữ dòng `using System.Collections.Generic;` ở đầu file nha).

## Khởi tạo và thao tác cốt lõi

```csharp
List<string> inventory = new List<string> { "Kiếm gỗ", "Bình máu" };
inventory.Add("Chìa khoá đồng");
inventory[0] = "Kiếm sắt";

Console.WriteLine(inventory.Count); // 3
Console.WriteLine(inventory[0]);    // Kiếm sắt
```

Nhớ một điểm nhỏ hay gõ nhầm: đếm số phần tử của `List<T>` dùng thuộc tính `Count`, không phải `Length` như mảng (gõ `inventory.Length` là trình biên dịch báo CS1061 ngay).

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

Xem thử một đoạn kết hợp tìm, chèn và xoá nhé:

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

Muốn xoá nhiều phần tử thoả điều kiện trong lúc duyệt, anh em dùng `for` chạy ngược (xem lại ở trang [foreach](/docs/csharp/foreach)) hoặc gọi gọn `inventory.RemoveAll(x => x == "Bình máu")`.

## Hiệu năng `List<T>` trong Unity

Có hai thói quen nhỏ mà mình luôn giữ khi viết gameplay trong Unity, giúp giảm kha khá GC allocation:

1. **Cấp sẵn `capacity` khi ước lượng được kích thước:** `new List<int>()` lúc đầu rỗng, rồi cứ đầy lại cấp mảng mới cỡ 4, 8, 16, 32, 64... và chép dữ liệu cũ sang. Nếu biết trước một wave tối đa tầm 64 con quái, cứ truyền sẵn `new List<int>(64)` để đỡ cấp phát rác giữa chừng.
2. **Tái sử dụng danh sách bằng `Clear()` thay vì `new` mỗi frame:** đừng viết `var nearby = new List<int>();` trong `Update()` nhé. Khai báo một field `List` dùng chung cho class, đầu mỗi frame gọi `nearby.Clear()` rồi nạp lại dữ liệu. `Clear()` vẫn giữ nguyên mảng nội bộ nên không tạo rác cho Garbage Collector.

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

Còn nếu danh sách lớn và bạn cần kiểm tra tồn tại liên tục (`Contains` trên hàng trăm phần tử mỗi frame), chuyển sang `HashSet<T>` hoặc [Dictionary](/docs/csharp/dictionary) để tra cứu O(1) thay vì quét tuyến tính O(n) nha.

## Bài tập

Kho đồ có tối đa 3 ô, đang chứa `"Kiếm gỗ"` và `"Bình máu"`. Anh em thử duyệt mảng `{ "Khiên", "Nhẫn bạc" }` để nhặt lần lượt từng món: nếu kho đã đầy thì in `"Kho đầy, bỏ lại {tên}"`, ngược lại thêm vào kho và in `"Nhặt được {tên}"`. Cuối cùng in ra `Count`.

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
