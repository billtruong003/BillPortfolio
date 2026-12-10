---
title: "Chuỗi (string) trong C#"
description: "Khai báo, chuỗi nội suy $\"\", các phương thức xử lý string phổ biến, tính bất biến (immutable) và lưu ý cấp phát bộ nhớ GC trong Unity."
section: "Cơ bản"
order: 11
tags: ["chuỗi", "string", "interpolation", "StringBuilder"]
---

Kiểu `string` biểu diễn một chuỗi ký tự UTF-16 bất biến (`immutable`). Đây là kiểu tham chiếu (reference type) dùng cho tên nhân vật, hội thoại, đường dẫn asset và text hiển thị trên UI.

## Literal, ký tự thoát và chuỗi nguyên văn

```csharp
string heroName = "Aki";
string dialogue = "Bà lão nói: \"Hãy cẩn thận với rồng.\"";
string multiLine = "Dòng 1\nDòng 2";
string filePath = @"D:\Builds\Game\save.json"; // Verbatim string: không cần gõ \\
```

## Nối chuỗi `+` và chuỗi nội suy `$"..."`

Ưu tiên dùng chuỗi nội suy (`$""`) thay vì nối nhiều mảnh bằng `+`: dễ đọc, tránh sót khoảng trắng và hỗ trợ format số trực tiếp trong cặp `{ }`:

```csharp
string heroName = "Aki";
int hp = 72;
int maxHp = 100;
double dps = 123.456;

Console.WriteLine($"{heroName}: {hp}/{maxHp} HP (thiếu {maxHp - hp})");
Console.WriteLine($"DPS: {dps:F1}");    // DPS: 123.5 (1 chữ số thập phân)
Console.WriteLine($"Gold: {12500:N0}"); // Gold: 12,500 (tách hàng nghìn theo locale)
```

Khi dùng dấu `+` giữa chuỗi và số, C# đánh giá từ trái sang phải: `"Tổng: " + 10 + 5` sẽ biến `10` thành chuỗi trước rồi nối `5`, ra `"Tổng: 105"`. Muốn cộng số trước thì bọc ngoặc `"Tổng: " + (10 + 5)`, hoặc dùng `$"{10 + 5}"`.

## Thuộc tính và phương thức thường dùng

| Thành phần | Công dụng | Ví dụ | Kết quả |
| --- | --- | --- | --- |
| `.Length` | Số lượng ký tự (thuộc tính, không có `()`) | `"Dragon".Length` | `6` |
| `.Trim()` | Bỏ khoảng trắng đầu và cuối chuỗi | `"  Aki  ".Trim()` | `"Aki"` |
| `.ToUpper()` / `.ToLower()` | Chuyển toàn bộ sang hoa / thường | `"boss".ToUpper()` | `"BOSS"` |
| `.Contains(...)` | Kiểm tra có chứa chuỗi con không | `"Kiếm lửa".Contains("lửa")` | `True` |
| `.Replace(old, new)` | Thay thế mọi đoạn khớp | `"HP: 0".Replace("0", "100")` | `"HP: 100"` |
| `.Substring(start, len)` | Cắt chuỗi từ vị trí `start` (đếm từ 0) | `"LV05-BOSS".Substring(0, 4)` | `"LV05"` |
| `.Split(sep)` | Tách chuỗi thành mảng | `"a,b,c".Split(',')` | `["a", "b", "c"]` |

Một số chi tiết thực chiến cần nhớ:

- **So sánh không phân biệt hoa thường:** thay vì tạo chuỗi mới bằng `answer.ToLower() == "yes"`, hãy dùng `string.Equals(answer, "yes", StringComparison.OrdinalIgnoreCase)` hoặc `item.Contains("lửa", StringComparison.OrdinalIgnoreCase)` để vừa chính xác theo chuẩn Unicode vừa không tạo rác bộ nhớ.
- **Cắt chuỗi hiện đại (C# 8+):** ngoài `Substring` (ném `ArgumentOutOfRangeException` nếu vượt `Length`), bạn có thể dùng range operator ngắn gọn hơn:

```csharp
string code = "LV05-BOSS";
Console.WriteLine(code[..4]); // LV05
Console.WriteLine(code[5..]); // BOSS
```

## Tính bất biến (Immutable)

Một đối tượng `string` sau khi tạo ra **không thể thay đổi nội dung tại chỗ**. Mọi phương thức biến đổi (`Trim`, `ToUpper`, `Replace`, `Substring`) đều trả về một chuỗi mới, giữ nguyên chuỗi gốc:

```csharp
string heroName = "aki";
heroName.ToUpper();            // Kết quả bị bỏ qua!
Console.WriteLine(heroName);   // aki

heroName = heroName.ToUpper(); // Gán lại để giữ chuỗi mới
Console.WriteLine(heroName);   // AKI
```

Bạn đọc được từng ký tự qua chỉ số (`heroName[0]` trả về `'A'`), nhưng không ghi trực tiếp được (`heroName[0] = 'B';` gây lỗi biên dịch `CS0200`).

## Lưu ý trong Unity: cấp phát bộ nhớ (GC Allocation)

Vì `string` là bất biến, mỗi lần nối chuỗi bằng `+` hoặc nội suy `$"HP: {hp}"` đều cấp phát một đối tượng `string` mới trên heap. Trong ứng dụng console chạy một lần thì không đáng kể, nhưng trong Unity nếu đặt lệnh đó trong `Update()` (chạy 60-120 lần mỗi giây), bộ nhớ rác sẽ tích tụ nhanh và gây giật khung hình khi Garbage Collector (GC) kích hoạt.

Hai cách tránh GC allocation khi cập nhật UI trong Unity:

1. **Chỉ cập nhật text khi giá trị thực sự thay đổi** (event-driven hoặc cache giá trị cũ `_lastHp != hp`), không format chuỗi mỗi frame trong `Update()`.
2. **Dùng `StringBuilder`** (hoặc `TMP_Text.SetText("HP: {0}", hp)` của TextMeshPro) khi cần ghép chuỗi nhiều lần trong vòng lặp:

```csharp
using System.Text;

var sb = new StringBuilder();
sb.Append("Inventory: ");
sb.Append("Kiếm gỗ, ");
sb.Append("Bình máu");
Console.WriteLine(sb.ToString()); // Inventory: Kiếm gỗ, Bình máu
```
