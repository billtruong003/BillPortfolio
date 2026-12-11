---
title: "Output và comment trong C#"
description: "Xuất dữ liệu bằng Console.WriteLine và Console.Write, các kiểu comment trong C# và tương đương Debug.Log trong Unity."
section: "Bắt đầu"
order: 4
tags: ["output", "Console.WriteLine", "comment", "Debug.Log"]
---

Khi làm việc trên console, gần như toàn bộ log và kết quả chạy của anh em đều đi qua lớp `Console`. Song song đó, comment là thứ dùng hằng ngày để chú thích ý đồ thiết kế hoặc tạm tắt một đoạn code lúc đang debug.

## Console.WriteLine và Console.Write

Hai phương thức này chỉ khác nhau đúng một điểm là ký tự xuống dòng ở cuối:

- `Console.WriteLine(...)`: in nội dung rồi xuống dòng mới. Nếu gọi không tham số `Console.WriteLine()`, nó sẽ in ra một dòng trống.
- `Console.Write(...)`: in nội dung và giữ con trỏ nằm ngay trên dòng hiện tại.

```csharp
Console.WriteLine("Nhiệm vụ: Diệt 10 Slime");
Console.Write("HP: ");
Console.Write(80);
Console.WriteLine("/100");
// Nhiệm vụ: Diệt 10 Slime
// HP: 80/100
```

Nếu anh em truyền biểu thức số không bọc nháy kép, C# sẽ tính toán trước rồi mới in kết quả. Còn đặt trong nháy kép thì nó chỉ là văn bản thuần thôi:

```csharp
Console.WriteLine(10 + 5);   // 15
Console.WriteLine("10 + 5"); // 10 + 5
```

Lưu ý nhỏ là quên dấu nháy kép quanh văn bản (như `Console.WriteLine(Game Over);`) sẽ gây lỗi biên dịch `CS0103` và `CS1003` vì compiler tưởng `Game` là tên một biến.

Muốn ghép biến vào chuỗi, các bạn có thể nối bằng `+` hoặc dùng chuỗi nội suy `$"..."` (gọn và ít lỗi hơn hẳn, xem kỹ hơn tại trang [Chuỗi](/docs/csharp/chuoi)):

```csharp
int gold = 250;
Console.WriteLine("Bạn có " + gold + " vàng");
Console.WriteLine($"Bạn có {gold} vàng");
```

## Comment trong C#

Trình biên dịch sẽ bỏ qua hoàn toàn comment khi build. C# hỗ trợ 3 dạng comment chính:

### 1. Comment một dòng (`//`)

Có hiệu lực từ dấu `//` cho tới hết dòng. Rất tiện để ghi chú ngắn hoặc tắt tạm một dòng lệnh khi test (trong VS Code bấm nhanh `Ctrl+/` hoặc `Cmd+/` nha).

```csharp
int maxHp = 100;
int hp = maxHp;
// Console.WriteLine($"[Debug] Initial HP: {hp}");
```

### 2. Comment nhiều dòng (`/* ... */`)

Hợp với các ghi chú dài hoặc lúc muốn khóa tạm cả một khối lệnh.

```csharp
/*
 * Công thức sát thương tạm thời cho prototype.
 * Sẽ thay bằng DamageCalculator khi có hệ thống kháng nguyên tố.
 */
int damage = 12;
```

### 3. XML documentation comment (`///`)

Đặt ngay trên khai báo lớp hoặc phương thức. Visual Studio, Rider và VS Code sẽ đọc phần này để hiện tooltip hướng dẫn mỗi khi anh em rê chuột lên tên hàm ở nơi khác.

```csharp
/// <summary>Tính lượng sát thương thực nhận sau khi trừ giáp.</summary>
int CalcFinalDamage(int rawDamage, int armor) => Math.Max(rawDamage - armor, 0);
```

Một thói quen tốt khi viết comment: chỉ cần giải thích **tại sao** logic đó tồn tại (ràng buộc game design, workaround bug của engine), đừng mô tả lại những gì bản thân dòng code đã tự nói rõ rồi.

## Tương đương trong Unity

Unity không hiển thị output của `Console.WriteLine` lên Console Window tiện như API riêng của engine. Lúc chuyển sang làm dự án Unity, anh em sẽ dùng lớp `UnityEngine.Debug`:

| Mục đích | .NET Console | Unity Engine |
| --- | --- | --- |
| Log thông tin thường | `Console.WriteLine(msg)` | `Debug.Log(msg)` |
| Cảnh báo vàng | `Console.Error.WriteLine(msg)` | `Debug.LogWarning(msg)` |
| Báo lỗi đỏ (có stack trace) | `Console.Error.WriteLine(msg)` | `Debug.LogError(msg)` |

Lưu ý về hiệu năng nhé: `Debug.Log` trong Unity vừa tạo chuỗi vừa ghi stack trace nên tốn CPU và GC không ít đâu. Anh em tránh đặt `Debug.Log` trong `Update()`, và trước khi build bản release nên bọc lại bằng cờ điều kiện (`#if UNITY_EDITOR` hoặc `[Conditional("UNITY_EDITOR")]`) cho sạch.
