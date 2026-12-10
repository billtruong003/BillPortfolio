---
title: "Hàm (method) trong C#"
description: "Hàm trong C#: khai báo void và kiểu trả về, return sớm, expression-bodied method, lỗi CS0161 và khác biệt giữa local function top-level với method trong class Unity."
section: "Hàm"
order: 22
tags: ["hàm", "method", "return", "void"]
---

Đến phần Hàm rồi nhé các bạn. Khi logic trong file bắt đầu dài ra, gom từng nhóm công việc vào hàm (method) riêng là cách nhanh nhất để tái sử dụng code và giữ luồng chính dễ đọc. Trong C#, tên hàm viết theo chuẩn `PascalCase` và thường bắt đầu bằng động từ cho rõ hành động (`CalculateDamage`, `ApplyHeal`, `IsLowHp`).

## Hàm `void` và hàm trả về giá trị

- Dùng `void` khi hàm chỉ làm một việc (in log, phát âm thanh, cập nhật biến trạng thái) rồi xong, không cần trả kết quả gì ra ngoài.
- Khai báo kiểu cụ thể (`int`, `bool`, `string`...) khi hàm tính toán và gửi kết quả về qua `return`.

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

Chi tiết về truyền dữ liệu, giá trị mặc định, `ref` và `out` anh em xem tiếp ở trang [tham số](/docs/csharp/tham-so) nha.

## Thoát sớm với `return`

`return` dừng hàm ngay lập tức và trả quyền điều khiển về chỗ gọi. Với hàm `void`, bạn có thể viết `return;` (không kèm giá trị) ở đầu hàm làm guard clause để chặn mấy trạng thái không hợp lệ ngay từ cửa, tránh lồng quá nhiều tầng `if`/`else`:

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

Mấy hàm ngắn ngủn chỉ có đúng một biểu thức trả về hoặc một lệnh đơn, C# cho viết gọn bằng `=>` thay vì phải mở ngoặc `{ return ...; }`:

```csharp
Console.WriteLine(IsLowHp(15));        // True
Console.WriteLine(GetCritDamage(20));  // 40

bool IsLowHp(int hp) => hp < 20;
int GetCritDamage(int baseDamage) => baseDamage * 2;
```

## Mọi nhánh đều phải trả về giá trị (CS0161)

Nếu hàm khai báo kiểu trả về khác `void`, trình biên dịch bắt buộc mọi đường đi có thể xảy ra bên trong đều phải kết thúc bằng `return` (hoặc `throw`). Bỏ sót nhánh cuối là dính ngay lỗi CS0161 (`not all code paths return a value`):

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

## Local function ở top-level so với Method trong class Unity

Các ví dụ độc lập trong bộ tài liệu này viết theo kiểu top-level statements của .NET 8 (đặt thẳng trong `Program.cs`, không cần khai báo `class`). Lúc đó, mọi hàm bạn viết thực chất là **local function** nằm trong hàm `Main` ẩn của chương trình.

| Đặc điểm | Local function (top-level `Program.cs`) | Method trong `class` / `MonoBehaviour` (Unity) |
| --- | --- | --- |
| Access modifier (`public`, `private`) | Không dùng được | Dùng để kiểm soát phạm vi truy cập |
| Nạp chồng cùng tên ([overload](/docs/csharp/nap-chong-ham)) | Không hỗ trợ | Hỗ trợ đầy đủ |
| Thứ tự gọi trong file | Gọi trước hoặc sau dòng khai báo đều được | Gọi lẫn nhau tự do trong class |
| Gắn sự kiện Unity (`Update`, `OnClick`) | Không áp dụng | `public void` gắn được trực tiếp trên Unity Inspector |

Cú pháp thân hàm, tham số và `return` giữa hai chỗ giống hệt nhau. Sang trang [class và object](/docs/csharp/class-va-object), anh em chỉ cần đặt hàm vào trong thân class rồi thêm access modifier phù hợp là dùng y chang trong Unity.
