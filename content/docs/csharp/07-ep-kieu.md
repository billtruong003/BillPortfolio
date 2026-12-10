---
title: "Ép kiểu trong C#"
description: "Chuyển đổi kiểu ngầm và tường minh giữa các kiểu số, hiện tượng cắt phần thập phân, khác biệt giữa cast (int), Convert.ToInt32 và int.Parse."
section: "Cơ bản"
order: 7
tags: ["ép kiểu", "casting", "Convert", "int.Parse"]
---

Vì C# kiểm tra kiểu chặt chẽ, bạn thường xuyên cần chuyển giá trị giữa các kiểu dữ liệu: từ `float`/`double` sang `int` để hiển thị HUD, hoặc từ `string` sang số khi đọc cấu hình hay dữ liệu nhập. Nếu chưa nắm rõ từng kiểu, xem lại trang [Kiểu dữ liệu](/docs/csharp/kieu-du-lieu).

## Ép kiểu ngầm (Implicit conversion)

Khi chuyển từ kiểu có miền giá trị nhỏ sang kiểu lớn hơn mà không làm mất độ lớn, C# tự thực hiện ngầm theo chuỗi mở rộng: `int -> long -> float -> double`.

```csharp
int gold = 250;
long bankGold = gold;       // int -> long
double goldAsDouble = gold; // int -> double

Console.WriteLine(bankGold);     // 250
Console.WriteLine(goldAsDouble); // 250
```

## Ép kiểu tường minh (Explicit cast)

Chiều ngược lại có nguy cơ mất dữ liệu (như cắt bỏ phần thập phân hoặc tràn miền giá trị), nên trình biên dịch bắt buộc bạn viết rõ tên kiểu đích trong cặp ngoặc tròn:

```csharp
double rawDamage = 9.7;
int damage = (int)rawDamage;
Console.WriteLine(damage); // 9
```

Ép kiểu `(int)` **cắt cụt (truncate)** về phía số `0`, không làm tròn:

```csharp
Console.WriteLine((int)9.7);  // 9
Console.WriteLine((int)9.99); // 9
Console.WriteLine((int)-9.7); // -9
```

Trong tính toán gameplay, lỗi này dễ làm hụt sát thương hoặc hụt phần trăm hiển thị. Nếu muốn làm tròn thay vì cắt cụt, gọi `Math.Round` trước khi ép (chi tiết tại trang [Math và Random](/docs/csharp/math)):

```csharp
double rawDamage = 9.7;
int damage = (int)Math.Round(rawDamage);
Console.WriteLine(damage); // 10
```

## So sánh `(int)`, `Convert.ToInt32` và `int.Parse`

Ba cách chuyển về `int` có hành vi khác nhau rõ rệt:

| Cách chuyển | Đầu vào phù hợp | Hành vi với số thực | Khi đầu vào là `null` hoặc sai định dạng |
| --- | --- | --- | --- |
| `(int)x` | Kiểu số (`float`, `double`, `long`...) | Cắt bỏ phần thập phân | Không dùng được với `string` (lỗi biên dịch `CS0030`) |
| `Convert.ToInt32(x)` | Số, `string`, `bool`, `object` | Làm tròn về số chẵn gần nhất ở đuôi `.5` | `null` trả về `0`; chuỗi sai ném `FormatException` |
| `int.Parse(s)` | Chỉ `string` | Ném `FormatException` nếu chuỗi có dấu `.` | Ném `ArgumentNullException` hoặc `FormatException` |

Lưu ý về quy tắc làm tròn nửa-chẵn (banker's rounding) của `Convert.ToInt32` và `Math.Round`:

```csharp
Console.WriteLine(Convert.ToInt32(2.5)); // 2
Console.WriteLine(Convert.ToInt32(3.5)); // 4
Console.WriteLine(Convert.ToInt32(9.7)); // 10
```

Nếu cần quy tắc làm tròn truyền thống (`2.5 -> 3`), dùng `Math.Round(2.5, MidpointRounding.AwayFromZero)`.

## Chuyển giữa số, `bool` và `string`

```csharp
// Số sang chuỗi
int hp = 80;
string hpText = hp.ToString();

// Chuỗi sang số (chỉ dùng Parse khi chắc chắn đầu vào hợp lệ)
string rawBonus = "50";
int bonusGold = int.Parse(rawBonus);
Console.WriteLine(100 + bonusGold); // 150

// Số sang bool với Convert (khác 0 -> true)
bool isAlive = Convert.ToBoolean(hp); // True
```

> **Lỗi hay gặp:** viết `(int)"50"` để đổi chuỗi sang số. Trình biên dịch báo `CS0030: Cannot convert type 'string' to 'int'`. Cú pháp ép kiểu `(type)` chỉ áp dụng giữa các kiểu số (hoặc trong cây kế thừa class). Với chuỗi, phải dùng `int.Parse`, `int.TryParse` hoặc `Convert.ToInt32`. Tương tự, gán thẳng `int x = 9.7;` không có cast sẽ báo `CS0266`.

Khi đầu vào đến từ người dùng hoặc file ngoài (có thể rỗng hoặc sai định dạng), tránh `int.Parse` vì dễ gây crash `FormatException`. Cách parse an toàn bằng `int.TryParse` được trình bày ở trang [Nhập dữ liệu](/docs/csharp/nhap-du-lieu).
