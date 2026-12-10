---
title: "Câu lệnh switch trong C#"
description: "So sánh switch statement và switch expression trong C#: chọn nhánh theo giá trị, gộp case, pattern theo khoảng và cảnh báo thiếu nhánh mặc định."
section: "Điều khiển luồng"
order: 14
tags: ["switch", "case", "switch expression", "pattern matching"]
---

`switch` thay thế chuỗi `if / else if` dài khi bạn rẽ nhánh dựa trên cùng một biến (`int`, `string`, `char`, `enum` hoặc khoảng giá trị). C# cung cấp hai dạng: **switch statement** để thực thi hành động, và **switch expression** để trả về một giá trị.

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

Một vài quy tắc cần nhớ:

- **Không tự rơi xuống case sau (no fall-through):** Khác C/C++ hay JavaScript, C# cấm bỏ `break;` khi `case` đã có lệnh bên trong (lỗi biên dịch CS0163). Mỗi `case` có thân phải kết thúc bằng `break;`, `return;`, hoặc `throw`.
- **Phân biệt hoa thường với `string`:** `"Attack"` không khớp `case "attack"`. Nếu dữ liệu do người chơi nhập, chuẩn hoá bằng `.ToLowerInvariant()` trước khi đưa vào `switch`.

### Gộp nhiều case

Khi nhiều giá trị dùng chung một xử lý, xếp các nhãn `case` trống liền nhau:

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

Khi chỉ cần tính ra một kết quả, `switch` expression gọn hơn nhiều, không cần `case` hay `break`, và có thể viết trực tiếp trong biểu thức `return`:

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

Lưu ý cú pháp:

- Biến đứng trước từ khoá `switch`.
- Các nhánh ngăn nhau bằng dấu phẩy `,`, kết thúc cả khối bằng dấu `;`.
- Nhánh discard `_` đóng vai trò `default`. Nếu bỏ qua `_` mà chưa phủ hết mọi giá trị có thể có, trình biên dịch cảnh báo CS8509 và runtime sẽ ném `SwitchExpressionException` khi gặp giá trị lạ.

### Pattern theo khoảng và gộp giá trị

Từ C# 9, `switch` expression hỗ trợ toán tử quan hệ (`<`, `<=`, `>`, `>=`) và tổ hợp `or`/`and`, rất tiện cho bảng phân hạng hoặc trạng thái máu trong game:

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

Giống `else if`, các nhánh được kiểm tra từ trên xuống và dừng ở nhánh khớp đầu tiên. Nếu bạn đặt một nhánh rộng trước một nhánh hẹp hơn khiến nhánh sau không bao giờ khớp được, trình biên dịch sẽ báo lỗi CS8510 ngay lúc build.
