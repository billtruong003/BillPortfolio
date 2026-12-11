---
title: "Nhập dữ liệu từ bàn phím trong C#"
description: "Đọc input bằng Console.ReadLine(), xử lý kiểu nullable string?, chuyển sang số an toàn bằng TryParse và lưu ý CultureInfo với số thực."
section: "Cơ bản"
order: 8
tags: ["nhập dữ liệu", "Console.ReadLine", "int.TryParse"]
---

Trên ứng dụng console, `Console.ReadLine()` sẽ đọc một dòng văn bản từ bàn phím cho tới lúc người dùng bấm Enter. Cái hay gây rắc rối ở phần này không phải là chuyện đọc chuỗi, mà là làm sao đổi chuỗi đó sang số an toàn để chương trình không bị sập giữa chừng.

## Đọc chuỗi với `Console.ReadLine()`

```csharp
Console.Write("Nhập tên nhân vật: ");
string? heroName = Console.ReadLine();
Console.WriteLine($"Chào mừng, {heroName}!");
// Nhập tên nhân vật: Aki
// Chào mừng, Aki!
```

Ở dòng nhắc nhập, anh em dùng `Console.Write` thay vì `WriteLine` để con trỏ đứng ngay trên cùng một dòng cho tự nhiên nhé.

Kiểu trả về của `Console.ReadLine()` là `string?` (nullable string) vì luồng nhập vẫn có khả năng kết thúc và trả về `null` (như khi redirect file hoặc bấm `Ctrl+Z` / `Ctrl+D`). Nếu bỏ dấu `?`, trình biên dịch .NET 8 sẽ nhắc cảnh báo `CS8600`.

## Parse an toàn với `TryParse`

Mọi thứ đọc từ `ReadLine()` đều ra `string`. Anh em không thể lấy chuỗi `"3"` đem nhân với số `15` được (compiler báo lỗi `CS0019` ngay).

Còn nếu gọi `int.Parse(Console.ReadLine()!)`, chỉ cần người chơi lỡ gõ chữ (`"ba"`), gõ thêm đơn vị (`"3 bình"`) hay bấm Enter trống là chương trình văng `FormatException` lập tức. Trong thực tế, các bạn cứ tập thói quen mặc định dùng `int.TryParse` nha:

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

`int.TryParse` trả về `true` nếu chuyển đổi ngon lành (đồng thời nhét kết quả vào biến `out int amount`) và trả về `false` nếu thất bại. Nó xử lý luôn cả trường hợp `null` nên anh em cũng không cần toán tử `!`.

## Lặp lại cho tới khi input hợp lệ

Anh em có thể kết hợp `TryParse` với vòng lặp `while` (xem kỹ hơn ở trang [Vòng lặp while](/docs/csharp/vong-lap-while)) để hỏi lại cho tới khi người chơi nhập đúng khoảng giá trị mong muốn:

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

Với số thực (`float.TryParse`, `double.TryParse`), chuyện máy hiểu dấu `.` hay `,` lại phụ thuộc vào ngôn ngữ hệ điều hành. Trên Windows đặt vùng Việt Nam (`vi-VN`), chuỗi `"1.5"` rất hay bị parse sai hoặc báo lỗi.

Để parse nhất quán dấu chấm thập phân trên mọi máy (đặc biệt là lúc đọc file save, JSON, CSV hay các thông số kỹ thuật), anh em truyền thêm `CultureInfo.InvariantCulture` vào nhé:

```csharp
using System.Globalization;

string rawSpeed = "5.5";
if (float.TryParse(rawSpeed, NumberStyles.Float, CultureInfo.InvariantCulture, out float speed))
{
    Console.WriteLine(speed); // 5.5
}
```

Sau này làm Unity, mỗi lần đọc text từ `TMP_InputField.text` (ô nhập liệu trên UI như số lượng giao dịch, sensitivity chuột...), anh em cũng áp dụng đúng mẫu `int.TryParse` / `float.TryParse` này thay vì `Parse` nha.

## Bài tập

Thử viết đoạn code hỏi người chơi nhập số vàng đang có: nếu là số nguyên hợp lệ và không âm, in ra số bình máu mua được (mỗi bình 15 vàng). Ngược lại, in `"Số vàng không hợp lệ"`.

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
