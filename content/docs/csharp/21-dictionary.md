---
title: "Dictionary trong C#"
description: "Dictionary<TKey, TValue> trong C#: tra cứu O(1) theo khoá, phân biệt Add và indexer, dùng TryGetValue tránh double lookup và KeyNotFoundException."
section: "Collection"
order: 21
tags: ["Dictionary", "collection", "TryGetValue", "key"]
---

Dùng [List](/docs/csharp/list) để giữ một danh sách thứ tự thì ổn rồi, nhưng thử tưởng tượng shop trong game có vài trăm món đồ và bạn chỉ muốn hỏi giá của `"Kiếm sắt"`. Nếu cứ quét `List` từ đầu tới cuối thì vừa dài vừa chậm.

`Dictionary<TKey, TValue>` giải quyết gọn chuyện đó. Nó là bảng băm lưu dữ liệu theo cặp **khoá** (`TKey`) và **giá trị** (`TValue`), cho phép tra cứu, thêm, xoá theo khoá với độ phức tạp trung bình O(1). Đưa đúng khoá vào là lấy ra kết quả ngay.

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

`Add` và indexer `dict[key]` cư xử khá khác nhau tuỳ khoá đã có hay chưa, anh em xem bảng này cho dễ nhớ:

| Thao tác | Khi khoá đã tồn tại | Khi khoá chưa tồn tại |
| --- | --- | --- |
| `dict.Add(k, v)` | Ném `ArgumentException` | Thêm cặp mới |
| `dict.TryAdd(k, v)` | Giữ nguyên, trả về `false` | Thêm cặp mới, trả về `true` |
| `dict[k] = v` | Ghi đè giá trị cũ | Thêm cặp mới |
| `var v = dict[k]` | Trả về giá trị | Ném `KeyNotFoundException` |

## Dùng `TryGetValue` thay vì đọc thẳng hoặc tra cứu hai lần

> **Lỗi hay gặp:** đọc thẳng `prices[itemName]` khi `itemName` đến từ input người chơi, file save hoặc config JSON. Chỉ cần khoá không có trong bảng là chương trình văng `KeyNotFoundException` ngay lập tức.

Một kiểu viết nữa cũng khá hay gặp là kiểm tra `ContainsKey` rồi mới lấy bằng `[]`: làm vậy thực chất là băm và tra bảng hai lần liên tiếp. Anh em dùng `TryGetValue` cho vừa gọn vừa chuẩn:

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

`TryGetValue` trả về `true` nếu tìm thấy và đổ luôn giá trị ra biến `out` (chi tiết về `out` mình sẽ nói kỹ hơn ở trang [tham số](/docs/csharp/tham-so)). Chỉ dùng `ContainsKey` khi bạn thật sự chỉ muốn hỏi "có hay không" mà không cần lấy giá trị đi kèm nhé.

## Duyệt và xoá

Duyệt `Dictionary` thì cứ dùng [foreach](/docs/csharp/foreach). Từ C# 7 trở đi, bạn tách thẳng `Key` và `Value` ngay trong câu `foreach` nhìn rất sạch:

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

Vài lưu ý thực tế khi mang `Dictionary` vào dự án Unity:

- **Không đảm bảo thứ tự:** đừng viết logic phụ thuộc vào thứ tự duyệt `Dictionary`, nhất là sau khi đã thêm rồi xoá xen kẽ nhiều lần.
- **Không tự serialize trên Unity Inspector:** mặc định Unity không hiện `Dictionary<K, V>` ngoài Inspector. Cách tụi mình hay làm trong dự án là lưu một `List` hoặc mảng `struct` trên Inspector (thường nằm trong ScriptableObject), rồi đổ sang `Dictionary` đúng một lần trong `Awake()`/`OnEnable()` để tra cứu nhanh suốt gameplay.
- **Cấp sẵn capacity nếu biết số lượng:** giống `List<T>`, truyền `new Dictionary<int, string>(128)` giúp tránh rehash bảng nhiều lần lúc khởi tạo.
