---
title: "Ép kiểu trong C#"
description: "Chuyển đổi kiểu ngầm và tường minh giữa các kiểu số, hiện tượng cắt phần thập phân, khác biệt giữa cast (int), Convert.ToInt32 và int.Parse."
section: "Cơ bản"
order: 7
tags: ["ép kiểu", "casting", "Convert", "int.Parse"]
---

Vì C# kiểm tra kiểu khá chặt, anh em sẽ gặp cảnh phải chuyển đổi qua lại giữa các kiểu dữ liệu suốt: ép `float`/`double` sang `int` để hiển thị lên HUD, hoặc đổi `string` thành số lúc đọc file cấu hình và dữ liệu nhập. Nếu cần ôn lại miền giá trị từng kiểu, các bạn mở lại trang [Kiểu dữ liệu](/docs/csharp/kieu-du-lieu) nha.

## Ép kiểu ngầm (Implicit conversion)

Khi chuyển từ kiểu có miền giá trị nhỏ sang kiểu lớn hơn mà không làm mất độ lớn, C# tự động làm ngầm cho mình theo chuỗi mở rộng: `int -> long -> float -> double`.

```csharp
int gold = 250;
long bankGold = gold;       // int -> long
double goldAsDouble = gold; // int -> double

Console.WriteLine(bankGold);     // 250
Console.WriteLine(goldAsDouble); // 250
```

## Ép kiểu tường minh (Explicit cast)

Ở chiều ngược lại, dữ liệu có nguy cơ bị hao hụt (mất phần thập phân hoặc tràn miền giá trị), nên trình biên dịch bắt anh em phải viết rõ tên kiểu đích trong cặp ngoặc tròn để xác nhận là mình cố ý:

```csharp
double rawDamage = 9.7;
int damage = (int)rawDamage;
Console.WriteLine(damage); // 9
```

Một điểm rất dễ dính bẫy: ép kiểu `(int)` chỉ **cắt cụt (truncate)** về phía số `0`, chứ không hề làm tròn nhé:

```csharp
Console.WriteLine((int)9.7);  // 9
Console.WriteLine((int)9.99); // 9
Console.WriteLine((int)-9.7); // -9
```

Khi tính toán gameplay, thói quen cast thẳng `(int)` rất dễ làm hụt sát thương hoặc tụt nhẹ phần trăm hiển thị. Nếu muốn làm tròn tử tế rồi mới ép, anh em gọi `Math.Round` trước (chi tiết hơn có ở trang [Math và Random](/docs/csharp/math)):

```csharp
double rawDamage = 9.7;
int damage = (int)Math.Round(rawDamage);
Console.WriteLine(damage); // 10
```

## So sánh `(int)`, `Convert.ToInt32` và `int.Parse`

Cả ba cách đều đưa giá trị về `int`, nhưng hành vi khác nhau khá rõ:

| Cách chuyển | Đầu vào phù hợp | Hành vi với số thực | Khi đầu vào là `null` hoặc sai định dạng |
| --- | --- | --- | --- |
| `(int)x` | Kiểu số (`float`, `double`, `long`...) | Cắt bỏ phần thập phân | Không dùng được với `string` (lỗi biên dịch `CS0030`) |
| `Convert.ToInt32(x)` | Số, `string`, `bool`, `object` | Làm tròn về số chẵn gần nhất ở đuôi `.5` | `null` trả về `0`; chuỗi sai ném `FormatException` |
| `int.Parse(s)` | Chỉ `string` | Ném `FormatException` nếu chuỗi có dấu `.` | Ném `ArgumentNullException` hoặc `FormatException` |

Anh em để ý quy tắc làm tròn nửa-chẵn (banker's rounding) của `Convert.ToInt32` và `Math.Round` nha:

```csharp
Console.WriteLine(Convert.ToInt32(2.5)); // 2
Console.WriteLine(Convert.ToInt32(3.5)); // 4
Console.WriteLine(Convert.ToInt32(9.7)); // 10
```

Nếu game của các bạn cần kiểu làm tròn truyền thống (`2.5 -> 3`), cứ truyền thêm `Math.Round(2.5, MidpointRounding.AwayFromZero)`.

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

> **Lỗi hay gặp:** viết `(int)"50"` để đổi chuỗi sang số. Trình biên dịch sẽ báo ngay `CS0030: Cannot convert type 'string' to 'int'`. Cú pháp ép kiểu `(type)` chỉ chạy giữa các kiểu số (hoặc trong cây kế thừa class). Với chuỗi, anh em phải dùng `int.Parse`, `int.TryParse` hoặc `Convert.ToInt32`. Tương tự, gán thẳng `int x = 9.7;` mà không cast cũng bị báo `CS0266`.

Còn khi dữ liệu đến từ người chơi hoặc file bên ngoài (rất dễ rỗng hoặc gõ sai định dạng), anh em tránh dùng `int.Parse` kẻo chương trình văng `FormatException`. Cách parse an toàn hơn với `int.TryParse` nằm ngay ở trang [Nhập dữ liệu](/docs/csharp/nhap-du-lieu) nhé.
