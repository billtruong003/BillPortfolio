---
title: "Class và object trong C#"
description: "Khai báo class, tạo object bằng new, hiểu cơ chế tham chiếu của reference type và phân biệt MonoBehaviour với class dữ liệu thuần trong Unity."
section: "Hướng đối tượng"
order: 25
tags: ["class", "object", "field", "method", "OOP"]
---

Class gom dữ liệu (field) và hành vi (method) của một thực thể vào một kiểu duy nhất. Object là từng thực thể cụ thể được tạo ra từ class đó trong bộ nhớ.

## Khai báo class và tạo object với `new`

Mỗi object tạo bằng `new` giữ một bản sao dữ liệu riêng biệt. Khi `slime` nhận sát thương, máu của `goblin` không bị ảnh hưởng.

```csharp
Enemy slime = new Enemy { Name = "Slime", Hp = 30 };
Enemy goblin = new() { Name = "Goblin", Hp = 55 };

slime.TakeDamage(12);  // Slime mất 12 máu, còn 18
goblin.TakeDamage(20); // Goblin mất 20 máu, còn 35

Console.WriteLine(slime.Hp);  // 18
Console.WriteLine(goblin.Hp); // 35

class Enemy
{
    public string Name = "";
    public int Hp;

    public void TakeDamage(int amount)
    {
        Hp -= amount;
        Console.WriteLine($"{Name} mất {amount} máu, còn {Hp}");
    }
}
```

Một vài điểm cần chú ý trong đoạn code trên:

- Cú pháp `new() { ... }` là target-typed `new` kèm object initializer, giúp gán field gọn hơn thay vì viết từng dòng sau khi khởi tạo.
- Field `Name` gán sẵn `""` để .NET 8 không phát cảnh báo nullable cho kiểu tham chiếu.
- Trong file dùng top-level statements, toàn bộ dòng code chạy phải đặt phía trên khai báo `class`, `enum`, `interface`; đặt ngược lại sẽ gặp lỗi CS8803.
- Từ khóa `public` mở quyền truy cập từ bên ngoài (chi tiết ở trang [access modifier](/docs/csharp/access-modifier)).

## Class là reference type

Với `int` hay `float`, gán `a = b` sẽ sao chép giá trị sang ô nhớ mới. Với class, biến chỉ lưu địa chỉ trỏ tới object trên heap. Gán `target = boss` không tạo con quái thứ hai, mà cho hai biến trỏ cùng vào một object.

```csharp
Enemy boss = new() { Name = "Rồng Lửa", Hp = 500 };
Enemy target = boss;

target.Hp = 0;
Console.WriteLine(boss.Hp); // 0

class Enemy
{
    public string Name = "";
    public int Hp;
}
```

Cơ chế này giải thích vì sao truyền một object vào [hàm](/docs/csharp/ham) rồi sửa field bên trong thì thay đổi vẫn giữ nguyên sau khi hàm kết thúc. Trong game, đây là điều bạn muốn khi truyền `PlayerHealth` hay `Inventory` cho hệ thống khác xử lý, nhưng cũng là nguồn bug nếu bạn vô tình tưởng mình đang sửa một bản copy.

## Trong Unity: `MonoBehaviour` và class dữ liệu thuần

Trong dự án Unity thực tế, bạn sẽ làm việc với hai nhóm class rõ rệt:

- **Class kế thừa `MonoBehaviour`**: gắn trực tiếp lên `GameObject`. Không bao giờ khởi tạo bằng `new` vì Unity cần tự tạo phần native C++ phía sau. Muốn thêm lúc chạy game, dùng `gameObject.AddComponent<Enemy>()` hoặc sinh từ Prefab qua `Instantiate(enemyPrefab)`.
- **Class C# thuần (POCO)**: không kế thừa `MonoBehaviour`, dùng cho dữ liệu và logic thuần như `DamageInfo`, `InventorySlot`, `PathNode`. Những class này tạo bình thường bằng `new`, dễ viết unit test và nhẹ hơn rất nhiều so với việc gắn thêm component lên `GameObject`.

Gán dữ liệu thủ công sau khi `new` vẫn dễ quên field bắt buộc. Trang [constructor](/docs/csharp/constructor) trình bày cách ép object luôn có dữ liệu hợp lệ ngay từ lúc sinh ra.
