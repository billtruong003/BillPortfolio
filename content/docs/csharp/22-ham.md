---
title: "Hàm (method) trong C#"
description: "Hàm trong C#: khai báo void và kiểu trả về, return sớm, expression-bodied method, lỗi CS0161 và khác biệt giữa local function top-level với method trong class Unity."
section: "Hàm"
order: 22
tags: ["hàm", "method", "return", "void"]
---

Hàm (method) đóng gói một khối logic đặt theo tên để tái sử dụng và giữ luồng code chính dễ đọc. Trong C#, tên hàm viết theo quy ước `PascalCase` và thường bắt đầu bằng động từ (`CalculateDamage`, `ApplyHeal`, `IsLowHp`).

## Hàm `void` và hàm trả về giá trị

- Dùng `void` khi hàm chỉ thực hiện hành động (in log, phát âm thanh, cập nhật biến trạng thái) và không trả kết quả.
- Khai báo kiểu cụ thể (`int`, `bool`, `string`...) khi hàm tính toán và trả kết quả về qua `return`.

```csharp
ShowLevelUp();

int bonus = GetDailyBonus(streakDays: 3);
Console.WriteLine($"Nhận {bonus} vàng"); // Nhận 250 vàng

void ShowLevelUp()
{
    Console.WriteLine("LÊN CẤP: Máu +10, Tấn công +2");
}

int GetDailyBonus(int streakDays)
{
    int baseGold = 100;
    return baseGold + streakDays * 50;
}
```

Chi tiết về cách truyền dữ liệu, giá trị mặc định, `ref` và `out` nằm ở trang [tham số](/docs/csharp/tham-so).

## Thoát sớm với `return`

`return` chấm dứt hàm ngay lập tức và trả quyền điều khiển về nơi gọi. Với hàm `void`, bạn viết `return;` (không kèm giá trị) để làm guard clause chặn các trạng thái không hợp lệ ở đầu hàm:

```csharp
ApplyHeal(currentHp: 0, amount: 30);  // không hồi máu cho mục tiêu đã gục
ApplyHeal(currentHp: 45, amount: 30); // Hồi lên 75 máu

void ApplyHeal(int currentHp, int amount)
{
    if (currentHp <= 0 || amount <= 0)
    {
        return;
    }

    int nextHp = Math.Min(100, currentHp + amount);
    Console.WriteLine($"Hồi lên {nextHp} máu");
}
```

## Expression-bodied method (`=>`)

Với những hàm ngắn chỉ gồm đúng một biểu thức trả về hoặc một lệnh đơn, C# cho phép viết gọn bằng `=>` thay vì mở `{ return ...; }`:

```csharp
Console.WriteLine(IsLowHp(15));        // True
Console.WriteLine(GetCritDamage(20));  // 40

bool IsLowHp(int hp) => hp < 20;
int GetCritDamage(int baseDamage) => baseDamage * 2;
```

## Mọi nhánh đều phải trả về giá trị (CS0161)

Nếu hàm khai báo kiểu trả về khác `void`, trình biên dịch bắt buộc mọi đường đi có thể xảy ra trong hàm đều phải kết thúc bằng `return` (hoặc `throw`). Thiếu nhánh cuối sẽ báo lỗi CS0161 (`not all code paths return a value`):

```csharp
Console.WriteLine(GetRank(620)); // Bạc
Console.WriteLine(GetRank(90));  // Đồng

string GetRank(int score)
{
    if (score >= 1000) return "Vàng";
    if (score >= 500) return "Bạc";
    return "Đồng"; // bắt buộc có đường về cho các trường hợp còn lại
}
```

## Local function ở top-level vs Method trong class Unity

Các ví dụ độc lập trong tài liệu này viết theo dạng top-level statements của .NET 8 (nằm thẳng trong `Program.cs` mà không khai báo `class`). Khi đó, mọi hàm bạn viết thực chất là **local function** bên trong hàm `Main` ẩn của chương trình.

| Đặc điểm | Local function (top-level `Program.cs`) | Method trong `class` / `MonoBehaviour` (Unity) |
| --- | --- | --- |
| Access modifier (`public`, `private`) | Không dùng được | Dùng để kiểm soát phạm vi truy cập |
| Nạp chồng cùng tên ([overload](/docs/csharp/nap-chong-ham)) | Không hỗ trợ | Hỗ trợ đầy đủ |
| Thứ tự gọi trong file | Gọi trước hoặc sau dòng khai báo đều được | Gọi lẫn nhau tự do trong class |
| Gắn sự kiện Unity (`Update`, `OnClick`) | Không áp dụng | `public void` gắn được trực tiếp trên Unity Inspector |

Cú pháp thân hàm, tham số và `return` giữa hai nơi giống nhau hoàn toàn. Khi chuyển sang làm việc với `class` ở trang [class và object](/docs/csharp/class-va-object), bạn chỉ đặt hàm vào bên trong thân class và thêm access modifier phù hợp.
