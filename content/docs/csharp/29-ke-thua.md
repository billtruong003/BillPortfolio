---
title: "Kế thừa trong C#"
description: "Kế thừa trong C#: tái sử dụng logic từ class cha, gọi constructor cha bằng base, đa hình với virtual/override và cân nhắc giữa kế thừa với composition trong Unity."
section: "Hướng đối tượng"
order: 29
tags: ["kế thừa", "inheritance", "base", "virtual", "override"]
---

Làm game kiểu gì anh em cũng gặp cảnh nhiều loại quái có chung một mớ dữ liệu và hành vi: tên, máu, hàm nhận sát thương. Thay vì copy lặp đi lặp lại sang từng file `Slime`, `Goblin`, `Boss`, **kế thừa** (inheritance) cho phép bạn gom phần chung vào một class cha (base class) như `Enemy`, rồi cho các class con (derived class) thừa hưởng lại và viết thêm phần riêng của tụi nó.

## Kế thừa và truyền tham số lên cha bằng `base`

Trong C#, dấu `:` dùng để khai báo kế thừa (`class Slime : Enemy`). Nếu class cha có [constructor](/docs/csharp/constructor) nhận tham số và không có constructor rỗng, class con bắt buộc phải gọi lên cha bằng `: base(...)` (quên sẽ báo lỗi CS7036):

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

Ở đây `protected set` giúp class con như `Boss` tự điều chỉnh được `Hp`, còn code bên ngoài vẫn chỉ đọc được thôi (xem lại ở trang [access modifier](/docs/csharp/access-modifier)).

## Đa hình với `virtual` và `override`

Đánh dấu một method ở class cha là `virtual` để mở quyền cho class con ghi đè bằng `override`. Bên trong bản `override`, bạn vẫn có thể gọi `base.Attack()` nếu muốn giữ lại hành vi gốc của cha rồi bồi thêm chiêu mới:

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

Điểm hay nhất ở đây là mảng `Enemy[]` ôm được tất cả class con của `Enemy`. Khi vòng lặp gọi `enemy.Attack()`, runtime tự chạy đúng bản `override` của từng loại quái mà hệ thống spawn wave không cần một dây `if`/`else` kiểm tra xem con nào là Slime, con nào là Boss.

> **Lỗi hay gặp:** viết `override` ở class con khi method của cha chưa gắn `virtual` (hoặc `abstract`) sẽ báo lỗi CS0506. Ngược lại, nếu cha có `virtual` mà con quên ghi `override`, C# chỉ hiện cảnh báo CS0114 (method hiding); tới lúc bạn gọi qua biến kiểu `Enemy`, nó sẽ chạy bản của cha thay vì bản của con.

## Đơn kế thừa và cách dùng trong Unity

C# chỉ hỗ trợ đơn kế thừa: mỗi class có tối đa một class cha (viết `class FlyingSlime : Slime, Bat` sẽ báo CS1721). Khi một đối tượng cần ghép nhiều khả năng độc lập như vừa nhận sát thương vừa tương tác được, anh em chuyển sang dùng [interface](/docs/csharp/interface) nhé.

Trong Unity, mọi script gắn lên GameObject vốn đã kế thừa `MonoBehaviour`. Bạn vẫn có thể dựng một tầng cha gọn gàng như `public abstract class EnemyBase : MonoBehaviour`, rồi cho `Slime : EnemyBase` và `Boss : EnemyBase`. Tuy nhiên, đừng xây cây kế thừa sâu 4 hay 5 tầng (kiểu `Entity -> Character -> Enemy -> FlyingEnemy -> FireFlyingEnemy`). Kiến trúc Unity sinh ra cho **composition**: tách từng hành vi thành các component nhỏ độc lập (`Health`, `PatrolMovement`, `FireBreathAttack`) rồi ghép lên Prefab sẽ nhẹ đầu và dễ bảo trì hơn rất nhiều.
