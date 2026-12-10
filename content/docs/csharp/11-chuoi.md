---
title: "Chuỗi (string) trong C#"
description: "Khai báo, chuỗi nội suy $\"\", các phương thức xử lý string phổ biến, tính bất biến (immutable) và lưu ý cấp phát bộ nhớ GC trong Unity."
section: "Cơ bản"
order: 11
tags: ["chuỗi", "string", "interpolation", "StringBuilder"]
---

Tên nhân vật, lời thoại NPC, đường dẫn file save hay text hiển thị lên UI đều đi qua `string`. Trong C#, `string` là kiểu tham chiếu biểu diễn chuỗi ký tự UTF-16 và có một đặc tính cực kỳ quan trọng mà anh em cần nắm kỹ: nó là **bất biến (`immutable`)**.

## Literal, ký tự thoát và chuỗi nguyên văn

```csharp
string heroName = "Aki";
string dialogue = "Bà lão nói: \"Hãy cẩn thận với rồng.\"";
string multiLine = "Dòng 1\nDòng 2";
string filePath = @"D:\Builds\Game\save.json"; // Verbatim string: không cần gõ \\
```

## Nối chuỗi `+` và chuỗi nội suy `$"..."`

Anh em cứ ưu tiên dùng chuỗi nội suy (`$""`) thay vì cộng từng mảnh bằng dấu `+`: vừa dễ đọc, không bị sót khoảng trắng, lại format số ngay trong cặp `{ }` được luôn:

```csharp
string heroName = "Aki";
int hp = 72;
int maxHp = 100;
double dps = 123.456;

Console.WriteLine($"{heroName}: {hp}/{maxHp} HP (thiếu {maxHp - hp})");
Console.WriteLine($"DPS: {dps:F1}");    // DPS: 123.5 (1 chữ số thập phân)
Console.WriteLine($"Gold: {12500:N0}"); // Gold: 12,500 (tách hàng nghìn theo locale)
```

Nhớ một mẹo nhỏ khi dùng `+` giữa chuỗi và số nhé: C# tính từ trái sang phải, nên `"Tổng: " + 10 + 5` sẽ biến `10` thành chuỗi trước rồi ghép thêm `5`, ra `"Tổng: 105"`. Muốn cộng số trước thì bọc ngoặc `"Tổng: " + (10 + 5)`, hoặc viết gọn bằng `$"{10 + 5}"`.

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

Vài chi tiết thực chiến các bạn nên nhớ thêm:

- **So sánh không phân biệt hoa thường:** thay vì tạo chuỗi mới bằng `answer.ToLower() == "yes"`, anh em dùng `string.Equals(answer, "yes", StringComparison.OrdinalIgnoreCase)` hoặc `item.Contains("lửa", StringComparison.OrdinalIgnoreCase)` để vừa chuẩn Unicode vừa đỡ sinh rác bộ nhớ.
- **Cắt chuỗi gọn hơn (C# 8+):** ngoài `Substring` (ném `ArgumentOutOfRangeException` nếu vượt `Length`), anh em có thể dùng range operator khá tiện:

```csharp
string code = "LV05-BOSS";
Console.WriteLine(code[..4]); // LV05
Console.WriteLine(code[5..]); // BOSS
```

## Tính bất biến (Immutable)

Một đối tượng `string` đã tạo ra rồi thì **không sửa trực tiếp nội dung tại chỗ được**. Mọi phương thức biến đổi (`Trim`, `ToUpper`, `Replace`, `Substring`) đều trả về một chuỗi mới và giữ nguyên chuỗi gốc:

```csharp
string heroName = "aki";
heroName.ToUpper();            // Kết quả bị bỏ qua!
Console.WriteLine(heroName);   // aki

heroName = heroName.ToUpper(); // Gán lại để giữ chuỗi mới
Console.WriteLine(heroName);   // AKI
```

Anh em đọc từng ký tự theo chỉ số (`heroName[0]` ra `'A'`) thì thoải mái, nhưng không gán đè được đâu (`heroName[0] = 'B';` sẽ báo lỗi biên dịch `CS0200`).

## Lưu ý trong Unity: cấp phát bộ nhớ (GC Allocation)

Chính vì `string` bất biến, mỗi lần anh em nối chuỗi bằng `+` hay nội suy `$"HP: {hp}"` là hệ thống lại cấp phát thêm một đối tượng `string` mới trên heap. Chạy console một lần thì chẳng thấm vào đâu, nhưng trong Unity mà đặt dòng đó trong `Update()` (chạy 60-120 lần mỗi giây), rác bộ nhớ sẽ dồn rất nhanh và làm game khựng khung hình mỗi lần Garbage Collector (GC) quét dọn.

Hai thói quen tốt để tránh GC allocation khi cập nhật UI trong Unity:

1. **Chỉ cập nhật text khi giá trị thực sự đổi** (dùng event hoặc cache giá trị cũ `_lastHp != hp`), tuyệt đối đừng format chuỗi mỗi frame trong `Update()`.
2. **Dùng `StringBuilder`** (hoặc `TMP_Text.SetText("HP: {0}", hp)` của TextMeshPro) khi cần ghép chuỗi nhiều lần trong vòng lặp:

```csharp
using System.Text;

var sb = new StringBuilder();
sb.Append("Inventory: ");
sb.Append("Kiếm gỗ, ");
sb.Append("Bình máu");
Console.WriteLine(sb.ToString()); // Inventory: Kiếm gỗ, Bình máu
```
