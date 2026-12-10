---
title: "Dictionary trong C#"
description: "Dictionary<TKey, TValue> trong C#: tra cứu O(1) theo khoá, phân biệt Add và indexer, dùng TryGetValue tránh double lookup và KeyNotFoundException."
section: "Collection"
order: 21
tags: ["Dictionary", "collection", "TryGetValue", "key"]
---

`Dictionary<TKey, TValue>` là bảng băm lưu dữ liệu theo cặp **khoá** (`TKey`) và **giá trị** (`TValue`), cho phép tra cứu, thêm, xoá theo khoá với độ phức tạp trung bình O(1). Thay vì quét toàn bộ [List](/docs/csharp/list) để tìm giá một vật phẩm hay cấu hình của một ID quái, bạn tra thẳng bằng khoá.

## Khởi tạo, `Add` và indexer `[]`

```csharp
Dictionary<string, int> prices = new Dictionary<string, int>
{
    ["Bình máu"] = 50,
    ["Kiếm sắt"] = 300,
    ["Khiên gỗ"] = 120
};

prices.Add("Cung gỗ", 180);
prices["Bình máu"] = 45; // cập nhật giá cũ

Console.WriteLine(prices.Count);        // 4
Console.WriteLine(prices["Bình máu"]);  // 45
```

`Add` và indexer `dict[key]` cư xử khác nhau hoàn toàn khi gặp khoá đã tồn tại hoặc chưa tồn tại:

| Thao tác | Khi khoá đã tồn tại | Khi khoá chưa tồn tại |
| --- | --- | --- |
| `dict.Add(k, v)` | Ném `ArgumentException` | Thêm cặp mới |
| `dict.TryAdd(k, v)` | Giữ nguyên, trả về `false` | Thêm cặp mới, trả về `true` |
| `dict[k] = v` | Ghi đè giá trị cũ | Thêm cặp mới |
| `var v = dict[k]` | Trả về giá trị | Ném `KeyNotFoundException` |

## Dùng `TryGetValue` thay vì đọc thẳng hoặc tra cứu hai lần

> **Lỗi hay gặp:** đọc `prices[itemName]` trực tiếp với dữ liệu đến từ input người chơi, file save hoặc config JSON. Nếu khoá không tồn tại, chương trình lập tức văng `KeyNotFoundException`.

Một lỗi hiệu năng khác cũng rất phổ biến là kiểm tra bằng `ContainsKey` rồi mới đọc bằng `[]`:

```csharp
Dictionary<string, int> prices = new Dictionary<string, int>
{
    ["Bình máu"] = 50,
    ["Kiếm sắt"] = 300
};

string wanted = "Kiếm sắt";

// Tránh: băm và tìm trong bảng hai lần liên tiếp
// if (prices.ContainsKey(wanted))
// {
//     int price = prices[wanted];
// }

// Chuẩn: chỉ tra cứu đúng một lần, an toàn tuyệt đối
if (prices.TryGetValue(wanted, out int price))
{
    Console.WriteLine($"{wanted} giá {price} vàng"); // Kiếm sắt giá 300 vàng
}
else
{
    Console.WriteLine($"Shop không bán {wanted}");
}
```

`TryGetValue` trả về `true` nếu tìm thấy và đổ giá trị ra biến `out` (xem thêm về `out` ở trang [tham số](/docs/csharp/tham-so)). Chỉ dùng `ContainsKey` khi bạn thực sự không cần lấy giá trị đi kèm.

## Duyệt và xoá

Duyệt `Dictionary` bằng [foreach](/docs/csharp/foreach). Từ C# 7 trở đi, bạn có thể tách trực tiếp `Key` và `Value` ngay trong câu `foreach`:

```csharp
Dictionary<string, int> prices = new Dictionary<string, int>
{
    ["Bình máu"] = 50,
    ["Kiếm sắt"] = 300,
    ["Khiên gỗ"] = 120
};

prices.Remove("Khiên gỗ"); // trả về true nếu xoá được, false nếu không có khoá

foreach (var (itemName, itemPrice) in prices)
{
    Console.WriteLine($"{itemName}: {itemPrice} vàng");
}
// Bình máu: 50 vàng
// Kiếm sắt: 300 vàng
```

Một vài điểm cần chú ý khi dùng `Dictionary` trong dự án Unity:

- **Không đảm bảo thứ tự:** Đừng viết logic dựa vào thứ tự phần tử khi duyệt `Dictionary`, đặc biệt sau khi đã thêm rồi xoá xen kẽ.
- **Không tự serialize trong Unity Inspector:** Unity mặc định không hiển thị `Dictionary<K, V>` trên Inspector. Mẫu thực tế là lưu một `List` hoặc mảng `struct` trên Inspector (ScriptableObject), sau đó đổ vào `Dictionary` một lần duy nhất trong `Awake()`/`OnEnable()` để tra cứu nhanh suốt gameplay.
- **Cấp sẵn capacity nếu biết số lượng:** giống `List<T>`, truyền `new Dictionary<int, string>(128)` giúp tránh phải rehash bảng nhiều lần lúc khởi tạo.
