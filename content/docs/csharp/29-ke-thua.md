---
title: "Kế thừa trong C#"
description: "Kế thừa trong C#: tái sử dụng logic từ class cha, gọi constructor cha bằng base, đa hình với virtual/override và cân nhắc giữa kế thừa với composition trong Unity."
section: "Hướng đối tượng"
order: 29
tags: ["kế thừa", "inheritance", "base", "virtual", "override"]
---

Kế thừa (inheritance) cho phép một class con (derived class) thừa hưởng dữ liệu và hành vi từ một class cha (base class), rồi mở rộng hoặc thay đổi phần đặc thù của riêng nó. Thay vì copy field `Name`, `Hp` và hàm `TakeDamage` sang từng loại quái, bạn đặt phần chung vào `Enemy` rồi cho `Slime` và `Boss` kế thừa.

## Kế thừa và truyền tham số lên cha bằng `base`

Dấu `:` dùng để khai báo kế thừa (`class Slime : Enemy`). Nếu class cha có [constructor](/docs/csharp/constructor) nhận tham số và không có constructor rỗng, class con bắt buộc phải gọi lên cha bằng `: base(...)` (thiếu sẽ báo CS7036).

```csharp
Boss boss = new Boss();
boss.TakeDamage(120); // Rồng Lửa còn 380 máu

class Enemy
{
    public string Name { get; }
    public int Hp { get; protected set; }

    public Enemy(string name, int hp)
    {
        Name = name;
        Hp = hp;
    }

    public void TakeDamage(int amount)
    {
        Hp = Math.Max(Hp - amount, 0);
        Console.WriteLine($"{Name} còn {Hp} máu");
    }
}

class Boss : Enemy
{
    public Boss() : base("Rồng Lửa", 500) { }
}
```

`protected set` cho phép class con như `Boss` tự điều chỉnh `Hp`, trong khi code bên ngoài chỉ được đọc (xem [access modifier](/docs/csharp/access-modifier)).

## Đa hình với `virtual` và `override`

Đánh dấu một method ở class cha là `virtual` để cho phép class con ghi đè bằng `override`. Bên trong bản `override`, bạn có thể gọi `base.Attack()` nếu muốn giữ lại hành vi của cha rồi bồi thêm logic mới.

```csharp
Enemy[] wave = [new Slime(), new Boss(), new Enemy("Bù nhìn", 10)];

foreach (Enemy enemy in wave)
{
    enemy.Attack();
}
// Slime nhảy lên đè người chơi!
// Rồng Lửa tấn công!
// Rồng Lửa phun lửa khắp bản đồ!
// Bù nhìn tấn công!

class Enemy
{
    public string Name { get; }
    public int Hp { get; protected set; }

    public Enemy(string name, int hp)
    {
        Name = name;
        Hp = hp;
    }

    public virtual void Attack()
    {
        Console.WriteLine($"{Name} tấn công!");
    }
}

class Slime : Enemy
{
    public Slime() : base("Slime", 30) { }

    public override void Attack()
    {
        Console.WriteLine($"{Name} nhảy lên đè người chơi!");
    }
}

class Boss : Enemy
{
    public Boss() : base("Rồng Lửa", 500) { }

    public override void Attack()
    {
        base.Attack();
        Console.WriteLine($"{Name} phun lửa khắp bản đồ!");
    }
}
```

Mảng `Enemy[]` chứa được mọi class con của `Enemy`. Khi vòng lặp gọi `enemy.Attack()`, runtime tự định tuyến đến đúng phiên bản `override` của từng đối tượng thực tế mà hệ thống spawn wave không cần `if`/`else` kiểm tra từng loại quái.

> **Lỗi hay gặp:** Ghi `override` ở class con khi method của cha chưa có `virtual` (hoặc `abstract`) sẽ báo lỗi CS0506. Ngược lại, nếu cha có `virtual` mà con quên ghi `override`, C# chỉ cảnh báo CS0114 (method hiding) và khi gọi qua biến kiểu `Enemy`, nó sẽ chạy bản của cha thay vì bản của con.

## Đơn kế thừa và cách dùng trong Unity

C# chỉ hỗ trợ đơn kế thừa: mỗi class có tối đa một class cha (viết `class FlyingSlime : Slime, Bat` báo CS1721). Khi một đối tượng cần kết hợp nhiều khả năng độc lập như vừa nhận sát thương vừa tương tác được, hãy dùng [interface](/docs/csharp/interface).

Trong Unity, mọi script gắn lên GameObject đều đã kế thừa `MonoBehaviour`. Bạn vẫn có thể tạo một tầng chung gọn gàng như `public abstract class EnemyBase : MonoBehaviour`, rồi cho `Slime : EnemyBase` và `Boss : EnemyBase`. Tuy nhiên, đừng xây cây kế thừa sâu 4 hay 5 tầng (ví dụ `Entity -> Character -> Enemy -> FlyingEnemy -> FireFlyingEnemy`). Kiến trúc Unity được thiết kế cho **composition**: tách hành vi thành các component nhỏ độc lập (`Health`, `PatrolMovement`, `FireBreathAttack`) rồi ghép chúng lên Prefab sẽ dễ bảo trì hơn rất nhiều.
