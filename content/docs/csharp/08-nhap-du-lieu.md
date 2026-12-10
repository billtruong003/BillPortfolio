---
title: "Nhập dữ liệu từ bàn phím trong C#"
description: "Đọc input bằng Console.ReadLine(), xử lý kiểu nullable string?, chuyển sang số an toàn bằng TryParse và lưu ý CultureInfo với số thực."
section: "Cơ bản"
order: 8
tags: ["nhập dữ liệu", "Console.ReadLine", "int.TryParse"]
---

Trong ứng dụng console, `Console.ReadLine()` đọc một dòng văn bản từ bàn phím cho tới khi người dùng nhấn Enter. Vấn đề chính khi xử lý input không phải là đọc chuỗi, mà là chuyển chuỗi sang số an toàn mà không làm sập chương trình.

## Đọc chuỗi với `Console.ReadLine()`

```csharp
Console.Write("Nhập tên nhân vật: ");
string? heroName = Console.ReadLine();
Console.WriteLine($"Chào mừng, {heroName}!");
// Nhập tên nhân vật: Aki
// Chào mừng, Aki!
```

Dùng `Console.Write` cho prompt để con trỏ nhập nằm ngay trên cùng dòng.

Kiểu trả về của `Console.ReadLine()` là `string?` (nullable string) vì luồng nhập có thể kết thúc và trả về `null` (ví dụ khi redirect file hoặc nhấn `Ctrl+Z` / `Ctrl+D`). Nếu bỏ dấu `?`, trình biên dịch .NET 8 sẽ phát cảnh báo `CS8600`.

## Parse an toàn với `TryParse`

Mọi dữ liệu đọc từ `ReadLine()` đều là `string`. Bạn không thể nhân chia trực tiếp chuỗi `"3"` với số `15` (lỗi `CS0019`).

Dùng `int.Parse(Console.ReadLine()!)` sẽ ném `FormatException` và dừng chương trình ngay nếu người dùng gõ chữ (`"ba"`), gõ kèm đơn vị (`"3 bình"`) hoặc bấm Enter trống. Trong thực tế, hãy mặc định dùng `int.TryParse`:

```csharp
Console.Write("Mua bao nhiêu bình máu? ");
string? input = Console.ReadLine();

if (int.TryParse(input, out int amount))
{
    Console.WriteLine($"Tổng: {amount * 15} vàng");
}
else
{
    Console.WriteLine("Vui lòng nhập một số nguyên hợp lệ.");
}
```

`int.TryParse` trả về `true` nếu chuyển đổi thành công (đồng thời gán kết quả vào biến `out int amount`) và trả về `false` nếu thất bại. Nó xử lý được cả đầu vào `null` nên không cần toán tử `!`.

## Lặp lại cho tới khi input hợp lệ

Kết hợp `TryParse` với vòng lặp `while` (xem chi tiết tại [Vòng lặp while](/docs/csharp/vong-lap-while)) để buộc người dùng nhập đúng miền giá trị:

```csharp
int level;
Console.Write("Chọn level (1-10): ");
while (!int.TryParse(Console.ReadLine(), out level) || level < 1 || level > 10)
{
    Console.Write("Không hợp lệ, nhập lại (1-10): ");
}

Console.WriteLine($"Vào level {level}");
```

## Parse số thực và vấn đề dấu thập phân

Với số thực (`float.TryParse`, `double.TryParse`), định dạng dấu `.` hay `,` phụ thuộc vào ngôn ngữ hệ điều hành. Trên Windows đặt vùng Việt Nam (`vi-VN`), chuỗi `"1.5"` có thể bị parse sai hoặc thất bại.

Để parse nhất quán dấu chấm thập phân trên mọi máy (đặc biệt khi đọc file save, JSON, CSV hoặc input số kỹ thuật), truyền thêm `CultureInfo.InvariantCulture`:

```csharp
using System.Globalization;

string rawSpeed = "5.5";
if (float.TryParse(rawSpeed, NumberStyles.Float, CultureInfo.InvariantCulture, out float speed))
{
    Console.WriteLine(speed); // 5.5
}
```

Trong Unity, khi đọc text từ `TMP_InputField.text` (ô nhập giá trị trên UI như số lượng giao dịch, sensitivity chuột), bạn cũng áp dụng đúng mẫu `int.TryParse` / `float.TryParse` này thay vì `Parse`.

## Bài tập

Hỏi người chơi nhập số vàng hiện có. Nếu là số nguyên hợp lệ và không âm, in ra số bình máu mua được (mỗi bình 15 vàng). Ngược lại, in `"Số vàng không hợp lệ"`.

<details>
<summary>Xem đáp án</summary>

```csharp
Console.Write("Bạn có bao nhiêu vàng? ");

if (int.TryParse(Console.ReadLine(), out int gold) && gold >= 0)
{
    int potions = gold / 15;
    Console.WriteLine($"Mua được {potions} bình máu");
}
else
{
    Console.WriteLine("Số vàng không hợp lệ");
}
// Ví dụ input 100 -> Mua được 6 bình máu
```

</details>
