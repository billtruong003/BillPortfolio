---
title: "Nạp chồng hàm (overloading) trong C#"
description: "Cách viết nhiều hàm cùng tên khác tham số trong C#, quy tắc phân biệt chữ ký và phân biệt lúc nên nạp chồng với lúc dùng tham số mặc định."
section: "Hàm"
order: 24
tags: ["overloading", "nạp chồng", "hàm", "static class"]
---

Anh em có để ý `Console.WriteLine` trong .NET hay `Debug.Log`, `Object.Instantiate` trong Unity không? Cùng một tên hàm nhưng bạn đưa `int`, `string`, `float` hay truyền thêm tham số vào đều chạy mượt. Đằng sau đó chính là cơ chế **nạp chồng hàm** (method overloading): khai báo nhiều hàm cùng tên trong cùng một class, miễn là danh sách tham số khác nhau, để trình biên dịch tự nhìn đối số lúc gọi mà chọn đúng bản phù hợp.

## Viết hàm nạp chồng trong class

Nhớ lại ở trang [hàm](/docs/csharp/ham): hàm viết thẳng trong top-level statements thực chất là local function, mà C# không cho hai local function trùng tên trong cùng phạm vi (báo lỗi CS0128). Vì vậy khi thử trên console, anh em đặt các hàm vào một class hoặc `static class` ở cuối file (đặt sau phần code chạy top-level để tránh lỗi CS8803 nha).

```csharp
Console.WriteLine(Combat.Damage(10));     // 10
Console.WriteLine(Combat.Damage(10, 3));  // 30
Console.WriteLine(Combat.Damage(10.5f));  // 15.75
Console.WriteLine(Combat.Damage("Boss")); // 99

static class Combat
{
    public static int Damage(int baseDamage)
    {
        return baseDamage;
    }

    public static int Damage(int baseDamage, int multiplier)
    {
        return baseDamage * multiplier;
    }

    public static float Damage(float baseDamage)
    {
        return baseDamage * 1.5f;
    }

    public static int Damage(string targetType)
    {
        return targetType == "Boss" ? 99 : 5;
    }
}
```

Lưu ý nhỏ: nếu máy các bạn đang để định dạng vùng Việt Nam, số thực `15.75` có thể in ra là `15,75` nhé.

## Quy tắc phân biệt chữ ký

C# chỉ nhìn vào tên hàm và kiểu của danh sách tham số (gọi là method signature) để phân biệt các bản nạp chồng.

| Thay đổi giữa hai hàm | Có nạp chồng được không? | Ví dụ |
|---|---|---|
| Khác số lượng tham số | Có | `Damage(int)` và `Damage(int, int)` |
| Khác kiểu tham số | Có | `Damage(int)` và `Damage(float)` |
| Khác thứ tự kiểu tham số | Có | `Spawn(string, int)` và `Spawn(int, string)` |
| Chỉ khác kiểu trả về | Không | `int Roll(int)` và `float Roll(int)` |
| Chỉ khác tên tham số | Không | `Roll(int luck)` và `Roll(int bonus)` |

```csharp
static class Loot
{
    public static int Roll(int luck) => luck * 2;
    public static float Roll(int luck) => luck * 2.5f; // CS0111
}
```

> **Lỗi hay gặp:** viết hai hàm chỉ khác kiểu trả về sẽ báo CS0111 ("Type already defines a member with the same parameter types"). Ngay tại chỗ gọi `Loot.Roll(3)`, C# không thể dựa vào kiểu trả về để đoán bạn muốn gọi bản nào.

## Nạp chồng hay dùng giá trị mặc định?

Nếu hai phiên bản chạy chung một logic và chỉ khác ở chỗ bỏ qua vài tham số phía sau, dùng [giá trị mặc định](/docs/csharp/tham-so) sẽ gọn và ít lặp code hơn nhiều. Chẳng hạn hai bản `Damage(int)` và `Damage(int, int)` ở trên có thể gộp thành một hàm duy nhất: `Damage(int baseDamage, int multiplier = 1)`.

Anh em nên dùng nạp chồng khi kiểu đầu vào khác hẳn nhau hoặc cách xử lý thực sự khác, ví dụ nhận `Vector3` thay vì `Transform`, hay nhận `int id` thay vì `string itemName`.

Trong Unity, mọi script kế thừa `MonoBehaviour` đều là class đầy đủ nên bạn nạp chồng method thẳng trong script luôn, không cần bọc trong `static class`. Chỉ tránh nạp chồng tên mấy callback của Unity như `Start()`, `Update()`, `OnTriggerEnter(Collider other)` vì Unity tìm và gọi chúng theo đúng chữ ký cố định.
