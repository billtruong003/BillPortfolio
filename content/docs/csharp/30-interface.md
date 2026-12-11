---
title: "Interface trong C#"
description: "Định nghĩa hợp đồng hành vi bằng interface trong C#, cài đặt nhiều interface trên một class và mẫu IDamageable / IInteractable thực chiến trong Unity."
section: "Hướng đối tượng"
order: 30
tags: ["interface", "IDamageable", "IInteractable", "OOP", "is"]
---

Nếu hỏi trong mấy công cụ OOP của C#, thứ nào mình dùng nhiều nhất khi viết gameplay Unity thì chắc chắn là **interface** đó anh em.

Interface định nghĩa một hợp đồng hành vi: nó liệt kê những method hay property mà một class cam kết phải có, còn cài đặt bên trong thế nào thì tùy từng class tự lo. Khác với [kế thừa](/docs/csharp/ke-thua) (mô tả quan hệ "là một"), interface mô tả khả năng ("làm được gì"). Con slime, cái thùng gỗ với cánh cửa sắt chẳng có họ hàng gì với nhau, nhưng cả ba đều cài `IDamageable` được để kiếm hay đạn cứ thế gây sát thương chung một kiểu.

## Khai báo và cài đặt nhiều interface

Theo quy ước của .NET, tên interface bắt đầu bằng chữ `I`. Một class chỉ kế thừa được một class cha, nhưng cài đặt bao nhiêu interface cũng được, ngăn cách bằng dấu phẩy. Nếu có cả class cha, class cha luôn đứng đầu tiên (ví dụ `class Boss : Enemy, IDamageable, IInteractable`).

```csharp
IDamageable[] targets = [new Slime(), new Chest()];

foreach (IDamageable target in targets)
{
    target.TakeDamage(15);
}
// Slime còn 15 máu
// Rương rung lắc nhưng không vỡ

if (targets[1] is IInteractable interactable)
{
    interactable.Interact(); // Mở rương: nhận 200 vàng
}

interface IDamageable
{
    void TakeDamage(int amount);
}

interface IInteractable
{
    void Interact();
}

class Slime : IDamageable
{
    private int hp = 30;

    public void TakeDamage(int amount)
    {
        hp -= amount;
        Console.WriteLine($"Slime còn {hp} máu");
    }
}

class Chest : IDamageable, IInteractable
{
    public void TakeDamage(int amount)
    {
        Console.WriteLine("Rương rung lắc nhưng không vỡ");
    }

    public void Interact()
    {
        Console.WriteLine("Mở rương: nhận 200 vàng");
    }
}
```

Mấy quy tắc cơ bản các bạn nhớ nhanh nhé:

- Không khởi tạo trực tiếp interface bằng `new IDamageable()` được (báo lỗi CS0144).
- Class đã nhận cài đặt interface thì phải viết đủ mọi thành viên của nó kèm modifier `public`; thiếu hàm báo CS0535, thiếu `public` báo CS0737.
- Toán tử `is` (`if (obj is IInteractable interactable)`) vừa kiểm tra đối tượng có hỗ trợ interface hay không, vừa ép kiểu an toàn gọn trong đúng một dòng.

## Mẫu `IDamageable` và `IInteractable` trong Unity

Đây là một trong những kỹ thuật tách phụ thuộc cực kỳ sướng tay trong Unity. Viên đạn hay hitbox kiếm không cần viết một chuỗi `GetComponent<Slime>()`, `GetComponent<Boss>()`, `GetComponent<WoodenCrate>()` nối dài bằng `if`/`else`. Nó chỉ cần hỏi collider vừa chạm trúng có cài `IDamageable` hay không là xong:

```csharp
using UnityEngine;

public interface IDamageable
{
    void TakeDamage(int amount);
}

public interface IInteractable
{
    string Prompt { get; }
    void Interact(GameObject interactor);
}

public class Projectile : MonoBehaviour
{
    [SerializeField] private int damage = 20;

    private void OnTriggerEnter(Collider other)
    {
        if (other.TryGetComponent(out IDamageable target))
        {
            target.TakeDamage(damage);
            Destroy(gameObject);
        }
    }
}
```

Y hệt vậy, một script `PlayerInteractor` bắn raycast trước mặt nhân vật rồi gọi `hit.collider.TryGetComponent(out IInteractable interactable)` sẽ tự động nói chuyện được với NPC, mở rương đồ, mở cửa hay gạt công tắc mà không bao giờ phải quay lại sửa code của người chơi mỗi khi game thêm vật thể tương tác mới.

## Bài tập

Anh em viết thử interface `IHealable` có method `Heal(int amount)`. Cho class `Hero` (máu bắt đầu `40`, tối đa `100`) và class `Plant` (in `"Cây mọc thêm {amount} lá"`) cài đặt interface này. Tạo mảng `IHealable[]` chứa cả hai rồi gọi `Heal(30)` trong vòng lặp nhé.

<details>
<summary>Xem đáp án</summary>

```csharp
IHealable[] healables = [new Hero(), new Plant()];

foreach (IHealable target in healables)
{
    target.Heal(30);
}
// Hero hồi máu, hiện có 70
// Cây mọc thêm 30 lá

interface IHealable
{
    void Heal(int amount);
}

class Hero : IHealable
{
    private int hp = 40;
    private const int MaxHp = 100;

    public void Heal(int amount)
    {
        hp = Math.Min(hp + amount, MaxHp);
        Console.WriteLine($"Hero hồi máu, hiện có {hp}");
    }
}

class Plant : IHealable
{
    public void Heal(int amount)
    {
        Console.WriteLine($"Cây mọc thêm {amount} lá");
    }
}
```

</details>
