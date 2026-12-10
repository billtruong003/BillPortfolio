---
title: "Câu lệnh switch trong C#"
description: "So sánh switch statement và switch expression trong C#: chọn nhánh theo giá trị, gộp case, pattern theo khoảng và cảnh báo thiếu nhánh mặc định."
section: "Điều khiển luồng"
order: 14
tags: ["switch", "case", "switch expression", "pattern matching"]
---

Khi anh em thấy mình đang viết một chuỗi `if / else if` dài ngoằng chỉ để so sánh cùng một biến (`int`, `string`, `char`, `enum` hay các khoảng giá trị), đó là lúc nên nghĩ tới `switch`. Trong C# hiện đại có hai dạng: **switch statement** để thực thi hành động, và **switch expression** để trả thẳng ra một giá trị rất gọn.

## Chọn nhanh dạng phù hợp

| Tình huống | Nên dùng |
| --- | --- |
| Mỗi nhánh gọi nhiều lệnh, thay đổi state (state machine, menu) | `switch` statement |
| Ánh xạ một giá trị sang giá trị khác (độ hiếm, sát thương, nhãn UI) | `switch` expression |
| Điều kiện phụ thuộc nhiều biến độc lập nhau | [if else](/docs/csharp/if-else) |

## Switch statement

```csharp
string command = "attack";

switch (command)
{
    case "attack":
        Console.WriteLine("Vung kiếm!"); // Vung kiếm!
        break;
    case "defend":
        Console.WriteLine("Giơ khiên");
        break;
    default:
        Console.WriteLine("Không hiểu lệnh");
        break;
}
```

Có hai quy tắc anh em cần nhớ:

- **Không tự rơi xuống case sau (no fall-through):** Khác với C/C++ hay JavaScript, C# cấm bỏ `break;` khi `case` đã có lệnh bên trong (báo ngay lỗi biên dịch CS0163). Mỗi `case` có thân bắt buộc kết thúc bằng `break;`, `return;`, hoặc `throw`.
- **Phân biệt hoa thường với `string`:** `"Attack"` sẽ không khớp `case "attack"`. Nếu dữ liệu do người chơi nhập vào, các bạn nhớ chuẩn hoá bằng `.ToLowerInvariant()` trước khi đưa vào `switch` nha.

### Gộp nhiều case

Khi nhiều giá trị dùng chung một xử lý, anh em cứ xếp các nhãn `case` trống liền nhau là được:

```csharp
char key = 'W';

switch (key)
{
    case 'w':
    case 'W':
        Console.WriteLine("Đi lên"); // Đi lên
        break;
    case 's':
    case 'S':
        Console.WriteLine("Đi xuống");
        break;
    default:
        Console.WriteLine("Đứng yên");
        break;
}
```

## Switch expression (C# 8+)

Lúc chỉ cần tính ra một kết quả thôi, `switch` expression gọn hơn rất nhiều, không cần gõ `case` hay `break`, và có thể nằm thẳng trong câu lệnh `return`:

```csharp
int rarity = 3;

string rarityName = rarity switch
{
    1 => "Thường",
    2 => "Hiếm",
    3 => "Sử thi",
    4 => "Huyền thoại",
    _ => "Không rõ"
};

Console.WriteLine(rarityName); // Sử thi
```

Chú ý vài điểm cú pháp nhỏ này nhé:

- Biến đứng trước từ khoá `switch`.
- Các nhánh ngăn nhau bằng dấu phẩy `,`, kết thúc cả khối bằng dấu `;`.
- Nhánh discard `_` đóng vai trò `default`. Nếu bỏ qua `_` mà chưa phủ hết mọi giá trị có thể xảy ra, trình biên dịch sẽ cảnh báo CS8509 và lúc chạy có thể ném `SwitchExpressionException` khi gặp giá trị lạ.

### Pattern theo khoảng và gộp giá trị

Từ C# 9, `switch` expression hỗ trợ luôn toán tử quan hệ (`<`, `<=`, `>`, `>=`) và tổ hợp `or`/`and`, viết bảng phân hạng hay trạng thái máu trong game cực kỳ thoáng mắt:

```csharp
int hp = 18;

string status = hp switch
{
    <= 0 => "Đã gục",
    < 30 => "Nguy kịch",
    < 70 => "Bị thương",
    _ => "Khỏe"
};

Console.WriteLine(status); // Nguy kịch

char input = 'W';
string move = input switch
{
    'w' or 'W' => "Lên",
    's' or 'S' => "Xuống",
    'a' or 'A' => "Trái",
    'd' or 'D' => "Phải",
    _ => "Đứng yên"
};

Console.WriteLine(move); // Lên
```

Giống như `else if`, các nhánh được kiểm tra từ trên xuống và dừng ở nhánh khớp đầu tiên. Điểm hay là nếu anh em lỡ đặt một nhánh rộng trước nhánh hẹp khiến nhánh sau không bao giờ chạm tới được, trình biên dịch sẽ báo ngay lỗi CS8510 ngay từ lúc build.
