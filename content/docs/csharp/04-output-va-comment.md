---
title: "Output và comment trong C#"
description: "Xuất dữ liệu bằng Console.WriteLine và Console.Write, các kiểu comment trong C# và tương đương Debug.Log trong Unity."
section: "Bắt đầu"
order: 4
tags: ["output", "Console.WriteLine", "comment", "Debug.Log"]
---

Trong chương trình console, toàn bộ log và kết quả chạy được xuất qua lớp `Console`. Song song đó, comment giúp chú thích ý định thiết kế hoặc tạm vô hiệu hóa một đoạn lệnh khi debug.

## Console.WriteLine và Console.Write

Sự khác biệt duy nhất giữa hai phương thức là ký tự xuống dòng ở cuối:

- `Console.WriteLine(...)`: in nội dung rồi xuống dòng mới. Gọi không tham số `Console.WriteLine()` sẽ in một dòng trống.
- `Console.Write(...)`: in nội dung và giữ con trỏ trên cùng dòng hiện tại.

```csharp
Console.WriteLine("Nhiệm vụ: Diệt 10 Slime");
Console.Write("HP: ");
Console.Write(80);
Console.WriteLine("/100");
// Nhiệm vụ: Diệt 10 Slime
// HP: 80/100
```

Truyền biểu thức số không có dấu nháy kép thì C# tính toán trước rồi mới in kết quả. Nếu đặt trong dấu nháy kép, nó chỉ là chuỗi văn bản thuần:

```csharp
Console.WriteLine(10 + 5);   // 15
Console.WriteLine("10 + 5"); // 10 + 5
```

Quên dấu nháy kép quanh văn bản (ví dụ `Console.WriteLine(Game Over);`) sẽ gây lỗi biên dịch `CS0103` và `CS1003` vì trình biên dịch hiểu `Game` là một định danh biến.

Để ghép biến vào chuỗi, bạn có thể nối bằng `+` hoặc dùng chuỗi nội suy `$"..."` (gọn và ít lỗi hơn, xem chi tiết tại [Chuỗi](/docs/csharp/chuoi)):

```csharp
int gold = 250;
Console.WriteLine("Bạn có " + gold + " vàng");
Console.WriteLine($"Bạn có {gold} vàng");
```

## Comment trong C#

Trình biên dịch bỏ qua hoàn toàn comment khi sinh mã thực thi. C# hỗ trợ 3 dạng comment:

### 1. Comment một dòng (`//`)

Áp dụng từ dấu `//` tới hết dòng. Dùng để ghi chú ngắn hoặc tắt tạm một dòng lệnh khi thử nghiệm (phím tắt nhanh trong VS Code: `Ctrl+/` hoặc `Cmd+/`).

```csharp
int maxHp = 100;
int hp = maxHp;
// Console.WriteLine($"[Debug] Initial HP: {hp}");
```

### 2. Comment nhiều dòng (`/* ... */`)

Dùng cho ghi chú dài hoặc tạm khóa một khối lệnh.

```csharp
/*
 * Công thức sát thương tạm thời cho prototype.
 * Sẽ thay bằng DamageCalculator khi có hệ thống kháng nguyên tố.
 */
int damage = 12;
```

### 3. XML documentation comment (`///`)

Đặt ngay trên khai báo lớp hoặc phương thức. Visual Studio, Rider và VS Code đọc phần này để hiển thị tooltip hướng dẫn khi bạn rê chuột lên tên hàm ở nơi khác.

```csharp
/// <summary>Tính lượng sát thương thực nhận sau khi trừ giáp.</summary>
int CalcFinalDamage(int rawDamage, int armor) => Math.Max(rawDamage - armor, 0);
```

Nguyên tắc viết comment sạch: chỉ giải thích **tại sao** logic tồn tại (ràng buộc game design, workaround bug engine), không mô tả lại những gì code đã tự thể hiện.

## Tương đương trong Unity

Unity không hiển thị output của `Console.WriteLine` lên Console Window một cách hữu ích như API riêng của engine. Khi chuyển sang Unity, bạn sẽ dùng lớp `UnityEngine.Debug`:

| Mục đích | .NET Console | Unity Engine |
| --- | --- | --- |
| Log thông tin thường | `Console.WriteLine(msg)` | `Debug.Log(msg)` |
| Cảnh báo vàng | `Console.Error.WriteLine(msg)` | `Debug.LogWarning(msg)` |
| Báo lỗi đỏ (có stack trace) | `Console.Error.WriteLine(msg)` | `Debug.LogError(msg)` |

Lưu ý hiệu năng: `Debug.Log` trong Unity tạo chuỗi và ghi stack trace tốn CPU/GC đáng kể. Tránh gọi `Debug.Log` bên trong `Update()` và nên bọc bằng cờ điều kiện (`#if UNITY_EDITOR` hoặc `[Conditional("UNITY_EDITOR")]`) trước khi build bản release.
