---
title: "Null trong C#: toán tử ?., ?? và kiểu int?"
description: "Xử lý null an toàn trong C# với ?., ??, ??=, kiểu nullable int? và bẫy == null giả (fake null) khi đối tượng Unity bị Destroy."
section: "Xử lý lỗi"
order: 33
tags: ["null", "NullReferenceException", "nullable", "?.", "??", "Unity"]
---

`null` biểu thị một biến tham chiếu chưa trỏ tới object nào trong bộ nhớ. Gọi method hoặc đọc property trên một biến đang `null` sẽ ném `NullReferenceException` ngay lúc chạy, loại lỗi phổ biến nhất trong cả C# lẫn Unity.

## Nullable reference types và bộ toán tử xử lý null

Từ .NET 6/8 trở đi, trình biên dịch bật sẵn kiểm tra nullable. Khai báo `Weapon? weapon = null;` cho biết biến có thể mang giá trị `null`; nếu bạn gọi thẳng `weapon.Name` mà không kiểm tra, trình biên dịch sẽ cảnh báo CS8602 ngay lúc build. Đừng tắt hay bỏ qua cảnh báo này vì nó đang chỉ đúng chỗ có nguy cơ crash lúc chơi.

| Cú pháp | Ý nghĩa | Ví dụ |
|---|---|---|
| `x != null` / `x is not null` | Kiểm tra null tường minh với [if](/docs/csharp/if-else) | `if (weapon != null) weapon.Swing();` |
| `x?.Member` | Gọi nếu khác null, nếu null thì trả về null | `string? name = weapon?.Name;` |
| `a ?? b` | Lấy `a`, nếu `a` là null thì dùng giá trị dự phòng `b` | `string label = name ?? "Tay không";` |
| `x ??= value` | Chỉ gán khi `x` đang là null (khởi tạo lười) | `questLog ??= new List<string>();` |

```csharp
Weapon? weapon = null;

Console.WriteLine(weapon?.Name ?? "Tay không"); // Tay không
weapon?.Swing();                                // không làm gì, không lỗi

weapon = new Weapon();
weapon?.Swing();                                // Vung Kiếm gỗ

List<string>? questLog = null;
questLog ??= [];
questLog.Add("Hạ 10 con slime");
Console.WriteLine(questLog.Count);              // 1

class Weapon
{
    public string Name { get; set; } = "Kiếm gỗ";

    public void Swing()
    {
        Console.WriteLine($"Vung {Name}");
    }
}
```

## Nullable value types: `int?`, `float?`, `bool?`

Các kiểu giá trị như `int`, `float`, `bool` mặc định không nhận được `null` (`int bestTime = null;` báo CS0037). Thay vì dùng giá trị giả như `-1` hoặc `0` để biểu thị "chưa có dữ liệu" (rất dễ gây lỗi so sánh về sau), hãy thêm `?` sau tên kiểu để biến nó thành nullable value type (`Nullable<int>`).

```csharp
int? bestTime = null;

Console.WriteLine(bestTime.HasValue); // False
Console.WriteLine(bestTime ?? 0);     // 0

bestTime = 95;
if (bestTime.HasValue)
{
    Console.WriteLine($"Kỷ lục: {bestTime.Value} giây"); // Kỷ lục: 95 giây
}

int newTime = 88;
if (bestTime is null || newTime < bestTime)
{
    bestTime = newTime;
}
Console.WriteLine(bestTime); // 88
```

Đọc `bestTime.Value` khi `HasValue` đang là `false` sẽ ném `InvalidOperationException`, vì vậy luôn kiểm tra `HasValue`, dùng pattern matching `if (bestTime is int seconds)` hoặc cung cấp giá trị mặc định bằng `??`.

## Bẫy `== null` giả (fake null) trong Unity

Với các class C# thuần, `?.` và `??` là bạn thân. Nhưng với mọi lớp kế thừa `UnityEngine.Object` (`GameObject`, `Transform`, `MonoBehaviour`, `Collider`, `AudioClip`...), Unity **nạp chồng (overload) toán tử `==` và `!=`** theo cách rất đặc biệt.

Mỗi `MonoBehaviour` có hai nửa: một đối tượng C++ thực sự nằm trong engine Unity, và một wrapper C# nhỏ nằm trên managed heap. Khi bạn gọi `Destroy(enemy)`:

1. Phần C++ bị hủy ở cuối frame.
2. Wrapper C# vẫn còn sống trong bộ nhớ cho tới khi Garbage Collector dọn, nên dưới góc nhìn của CLR thuần, biến `enemy` **không phải `null` thật**.
3. Toán tử `==` do Unity nạp chồng kiểm tra phần C++ bên dưới và trả về `true` cho `enemy == null` (để báo đối tượng đã chết).
4. Ngược lại, các toán tử `?.`, `??`, `??=` và pattern matching `is null` / `is not null` của C# **bỏ qua hoàn toàn operator `==` nạp chồng của Unity**, chỉ kiểm tra wrapper C#.

Hậu quả thực tế:

```csharp
// Script Unity minh họa
// Giả sử target là một Enemy (MonoBehaviour) vừa bị Destroy(target.gameObject)

// SAI: ?. thấy wrapper C# chưa null nên vẫn gọi TakeDamage -> ném MissingReferenceException
target?.TakeDamage(10);

// SAI: ?? tưởng target còn sống nên KHÔNG lấy fallbackTarget
Enemy activeTarget = target ?? fallbackTarget;

// ĐÚNG: chạy qua operator != nạp chồng của UnityEngine.Object
if (target != null)
{
    target.TakeDamage(10);
}
```

> **Lỗi hay gặp:** Dùng `target?.DoSomething()`, `target ?? fallback` hay `if (target is not null)` trên `GameObject` / `MonoBehaviour` trong Unity. Sau khi đối tượng bị `Destroy` hoặc đổi scene, các biểu thức này vẫn coi đối tượng là còn sống và dẫn tới `MissingReferenceException`. Với bất kỳ kiểu nào kế thừa `UnityEngine.Object`, luôn kiểm tra bằng `if (target != null)` (hoặc `if (target)`). Chỉ dùng `?.` và `??` cho class C# thuần, chuỗi, collection hoặc delegate (`OnDeath?.Invoke()`).
