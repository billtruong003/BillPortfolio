---
title: "Property trong C#: get và set"
description: "Thay cặp hàm Get/Set bằng property trong C#: backing field có kiểm tra, auto-property, property chỉ đọc và cách phối hợp với Unity Inspector."
section: "Hướng đối tượng"
order: 28
tags: ["property", "get", "set", "auto-property", "SerializeField"]
---

Property cho phép truy cập dữ liệu gọn như field (`player.Hp = 50`), nhưng bên dưới thực chất là hàm `get` (đọc) và `set` (ghi). Nhờ đó bạn vừa kiểm soát được tính hợp lệ của dữ liệu, vừa tránh viết hàng loạt cặp hàm `GetX()` / `SetX()` rườm rà như ở trang [access modifier](/docs/csharp/access-modifier).

## Property với backing field

Khi cần chặn giá trị sai hoặc chạy thêm logic mỗi lần gán, khai báo một field `private` làm nơi lưu trữ (backing field) và bọc bằng property `public`. Trong `set`, từ khóa `value` đại diện cho giá trị đang được gán vào.

```csharp
Player player = new Player();

player.Hp = 150;
Console.WriteLine(player.Hp); // 100

player.Hp -= 130;
Console.WriteLine(player.Hp); // 0

class Player
{
    private int hp = 100;

    public int Hp
    {
        get => hp;
        set => hp = Math.Clamp(value, 0, 100);
    }
}
```

Biểu thức `player.Hp -= 130` thực hiện `get` để lấy 100, trừ 130 ra -30, rồi chạy `set` và bị `Math.Clamp` (xem trang [Math](/docs/csharp/math)) chặn lại ở `0`.

## Các dạng property hay dùng

| Cú pháp | Hành vi | Dùng khi nào |
|---|---|---|
| `public int Price { get; set; }` | Auto-property đọc và ghi tự do | Dữ liệu đơn giản nhưng muốn giữ khả năng mở rộng sau này |
| `public string Name { get; }` | Chỉ gán lúc khai báo hoặc trong constructor | Thông tin cố định sau khi tạo object |
| `public int Gold { get; private set; }` | Ngoài chỉ đọc, trong class ghi được | Trạng thái thay đổi qua method (`AddGold`, `SpendGold`) |
| `public bool IsLowHp => Hp < 20;` | Computed property (tính động mỗi lần đọc) | Giá trị suy ra từ field/property khác |

```csharp
Player hero = new Player("Aki");
hero.AddGold(30);

Console.WriteLine($"{hero.Name}: {hero.Gold} vàng"); // Aki: 130 vàng
Console.WriteLine($"Sắp hết máu: {hero.IsLowHp}");   // Sắp hết máu: True

class Player
{
    public string Name { get; }
    public int Gold { get; private set; } = 100;
    public int Hp { get; set; } = 15;
    public bool IsLowHp => Hp < 20;

    public Player(string name)
    {
        Name = name;
    }

    public void AddGold(int amount)
    {
        if (amount > 0)
        {
            Gold += amount;
        }
    }
}
```

Cố gán `hero.Name = "Ren"` từ bên ngoài sẽ báo lỗi biên dịch CS0200 (read-only), còn gán `hero.Gold = 999` báo CS0272 vì `set` là `private`. Quy ước chung trong C#: dữ liệu công khai của class nên dùng property thay vì field `public`, để sau này cần thêm kiểm tra hoặc bắn event mà không phá code đang gọi.

## Trong Unity: Inspector không serialize property

Unity Inspector chỉ hiển thị **field** `public` hoặc field gắn `[SerializeField]`. Nếu bạn đổi một field sang auto-property `public int MaxHp { get; set; }`, ô nhập liệu trong Inspector sẽ biến mất ngay lập tức.

Mẫu chuẩn trong dự án Unity:

```csharp
using UnityEngine;

public class PlayerHealth : MonoBehaviour
{
    [SerializeField] private int maxHp = 100;
    private int currentHp;

    public int CurrentHp => currentHp;
    public int MaxHp => maxHp;
    public bool IsDead => currentHp <= 0;

    private void Awake()
    {
        currentHp = maxHp;
    }

    public void TakeDamage(int amount)
    {
        currentHp = Mathf.Max(currentHp - amount, 0);
    }
}
```

Nếu vẫn muốn dùng auto-property mà hiện được trong Inspector, C# và Unity hỗ trợ nhắm attribute vào backing field ẩn bằng cú pháp `[field: SerializeField] public int MaxHp { get; private set; } = 100;`. Cách này gọn, nhưng tên field lưu trong file scene/prefab sẽ là `<MaxHp>k__BackingField`, nên nếu sau này cần đổi tên biến hay viết custom editor thì mẫu backing field tường minh phía trên vẫn sạch và ổn định hơn.

## Bài tập

Viết class `Stamina` có property `Max` chỉ đọc (gán qua constructor) và property `Value` bọc một field `private` sao cho `set` luôn kẹp giá trị trong khoảng `0` đến `Max`. Khởi tạo `Stamina(50)`, gán `Value = 80` rồi in ra, sau đó trừ `60` và in ra.

<details>
<summary>Xem đáp án</summary>

```csharp
Stamina stamina = new Stamina(50);

stamina.Value = 80;
Console.WriteLine(stamina.Value); // 50

stamina.Value -= 60;
Console.WriteLine(stamina.Value); // 0

class Stamina
{
    private int current;

    public int Max { get; }

    public int Value
    {
        get => current;
        set => current = Math.Clamp(value, 0, Max);
    }

    public Stamina(int max)
    {
        Max = max;
    }
}
```

Tránh đặt tên backing field là `value`, vì trong khối `set`, từ khóa `value` đã đại diện cho giá trị truyền vào.

</details>
