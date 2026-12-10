---
title: "Nạp chồng hàm (overloading) trong C#"
description: "Cách viết nhiều hàm cùng tên khác tham số trong C#, quy tắc phân biệt chữ ký và phân biệt lúc nên nạp chồng với lúc dùng tham số mặc định."
section: "Hàm"
order: 24
tags: ["overloading", "nạp chồng", "hàm", "static class"]
---

Nạp chồng hàm (method overloading) cho phép khai báo nhiều hàm cùng tên trong cùng một class, miễn là danh sách tham số khác nhau. Trình biên dịch dựa vào đối số lúc gọi để chọn đúng phiên bản. `Console.WriteLine` trong .NET hay `Debug.Log`, `Object.Instantiate` trong Unity đều dựa trên cơ chế này.

## Viết hàm nạp chồng trong class

Hàm viết trực tiếp trong top-level statements là local function (xem trang [hàm](/docs/csharp/ham)), và C# không cho phép hai local function trùng tên trong cùng phạm vi (báo lỗi CS0128). Để nạp chồng, hãy đặt các hàm trong một class hoặc `static class` ở cuối file (sau phần code chạy top-level, tránh lỗi CS8803).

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

Lưu ý: trên máy dùng định dạng vùng Việt Nam, số thực `15.75` có thể in ra là `15,75`.

## Quy tắc phân biệt chữ ký

C# chỉ xét tên hàm và kiểu của danh sách tham số (gọi là method signature) để phân biệt các bản nạp chồng.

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

> **Lỗi hay gặp:** Viết hai hàm chỉ khác kiểu trả về sẽ báo CS0111 ("Type already defines a member with the same parameter types"). Tại thời điểm gọi `Loot.Roll(3)`, C# không thể dựa vào kiểu trả về để đoán bạn muốn gọi bản nào.

## Nạp chồng hay dùng giá trị mặc định?

Nếu hai phiên bản chạy cùng một logic và chỉ khác ở việc bỏ qua vài tham số cuối, [giá trị mặc định](/docs/csharp/tham-so) gọn và ít lặp code hơn. Ví dụ hai bản `Damage(int)` và `Damage(int, int)` ở trên có thể gộp thành một hàm `Damage(int baseDamage, int multiplier = 1)`.

Hãy dùng nạp chồng khi kiểu đầu vào khác hẳn nhau hoặc cách xử lý thực sự khác, chẳng hạn nhận `Vector3` thay vì `Transform`, hoặc nhận `int id` thay vì `string itemName`.

Trong Unity, mọi script kế thừa `MonoBehaviour` đều là class đầy đủ, nên bạn nạp chồng method trực tiếp bên trong script mà không cần bọc trong `static class`. Riêng các callback của Unity như `Start()`, `Update()`, `OnTriggerEnter(Collider other)` không nên nạp chồng tên vì Unity gọi chúng theo đúng chữ ký cố định.
