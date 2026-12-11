---
title: "Null trong C#: toán tử ?., ?? và kiểu int?"
description: "Xử lý null an toàn trong C# với ?., ??, ??=, kiểu nullable int? và bẫy == null giả (fake null) khi đối tượng Unity bị Destroy."
section: "Xử lý lỗi"
order: 33
tags: ["null", "NullReferenceException", "nullable", "?.", "??", "Unity"]
---

Bài cuối của bộ tài liệu C# rồi đây anh em, và cũng là bài nói về thứ từng làm không biết bao nhiêu dev Unity ngồi gỡ bug tới khuya: `NullReferenceException`.

Nói gọn thì `null` có nghĩa là một biến tham chiếu hiện chưa trỏ tới object nào trong bộ nhớ cả. Bạn gọi method hoặc đọc property trên một biến đang `null` là chương trình văng `NullReferenceException` ngay lúc chạy, dù code biên dịch vẫn xanh lét.

## Nullable reference types và bộ toán tử xử lý null

Từ .NET 6/8 trở đi, trình biên dịch bật sẵn chế độ kiểm tra nullable. Khai báo `Weapon? weapon = null;` là cách báo rõ biến này có thể mang giá trị `null`; nếu bạn gọi thẳng `weapon.Name` mà chưa kiểm tra, trình biên dịch sẽ hiện cảnh báo CS8602 ngay lúc build. Anh em đừng tắt hay bỏ qua cảnh báo này nhé, nó đang chỉ đúng chỗ dễ crash lúc chơi game đó.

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

Các kiểu giá trị như `int`, `float`, `bool` mặc định không nhận được `null` (`int bestTime = null;` sẽ báo lỗi CS0037). Thay vì dùng mấy giá trị quy ước kiểu `-1` hoặc `0` để đại diện cho "chưa có dữ liệu" (rất dễ gây lỗi so sánh về sau), bạn chỉ cần thêm dấu `?` sau tên kiểu để biến nó thành nullable value type (`Nullable<int>`):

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

Chú ý là đọc thẳng `bestTime.Value` khi `HasValue` đang là `false` sẽ ném `InvalidOperationException`. Vì vậy luôn kiểm tra `HasValue`, dùng pattern matching `if (bestTime is int seconds)`, hoặc cấp giá trị mặc định bằng `??` nha.

## Bẫy `== null` giả (fake null) trong Unity

Với mấy class C# thuần, `?.` và `??` đúng là trợ thủ đắc lực. Nhưng riêng với mọi lớp kế thừa `UnityEngine.Object` (`GameObject`, `Transform`, `MonoBehaviour`, `Collider`, `AudioClip`...), Unity **nạp chồng (overload) toán tử `==` và `!=`** theo cách rất đặc biệt. Chỗ này mình nhấn mạnh kỹ vì dev từ C# sang Unity dính bẫy hoài luôn.

Mỗi `MonoBehaviour` có hai nửa: một đối tượng C++ thực sự nằm trong engine Unity, và một lớp vỏ (wrapper) C# nhỏ nằm trên managed heap. Khi bạn gọi `Destroy(enemy)`:

1. Phần C++ bị hủy ở cuối frame.
2. Wrapper C# vẫn còn sống trong bộ nhớ cho tới khi Garbage Collector dọn, nên dưới góc nhìn của CLR thuần, biến `enemy` **không phải `null` thật**.
3. Toán tử `==` do Unity nạp chồng kiểm tra phần C++ bên dưới và trả về `true` cho `enemy == null` (để báo đối tượng đã chết).
4. Ngược lại, các toán tử `?.`, `??`, `??=` và pattern matching `is null` / `is not null` của C# **bỏ qua hoàn toàn operator `==` nạp chồng của Unity**, chỉ kiểm tra lớp wrapper C#.

Hậu quả lúc chạy game:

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

> **Lỗi hay gặp:** dùng `target?.DoSomething()`, `target ?? fallback` hay `if (target is not null)` trên `GameObject` / `MonoBehaviour` trong Unity. Sau khi đối tượng bị `Destroy` hoặc đổi scene, các biểu thức này vẫn tưởng đối tượng còn sống và dẫn tới `MissingReferenceException`. Với bất kỳ kiểu nào kế thừa `UnityEngine.Object`, anh em luôn kiểm tra bằng `if (target != null)` (hoặc `if (target)`). Chỉ dùng `?.` và `??` cho class C# thuần, chuỗi, collection hoặc delegate (`OnDeath?.Invoke()`).

## Tạm kết chặng C#

Đi tới tận đây là các bạn đã đi trọn cả 33 bài nền tảng C# rồi đó, từ biến, vòng lặp, collection cho tới OOP, interface và mấy cái bẫy thực chiến trong Unity. Cảm ơn anh em đã đồng hành cùng Bill xuyên suốt loạt tài liệu này.

Khi đã thấy tự tin đọc viết script C# rồi, nếu muốn lấn sân sang phần đồ họa và hiệu ứng trên GPU cho Unity 6 URP, anh em ghé tiếp bộ [Tài liệu HLSL cho Unity](/docs/hlsl) nhé. Hoặc nếu muốn xem và vọc thử mấy demo thực tế mình làm, mời các bạn dạo một vòng bên [Lab](/lab) nha!
