---
title: "Class và object trong C#"
description: "Khai báo class, tạo object bằng new, hiểu cơ chế tham chiếu của reference type và phân biệt MonoBehaviour với class dữ liệu thuần trong Unity."
section: "Hướng đối tượng"
order: 25
tags: ["class", "object", "field", "method", "OOP"]
---

Chào mừng anh em sang phần Hướng đối tượng (OOP). Nói thật với các bạn là hồi mới học lập trình, mình cũng hơi ngán nghe chữ OOP vì cảm giác lý thuyết nhiều. Nhưng cứ gắn nó vào làm game Unity là thấy mọi thứ rất tự nhiên: mỗi con quái, nhân vật hay món đồ đều có dữ liệu riêng (tên, máu) và hành động riêng (nhận sát thương, tấn công).

Trong C#, **class** là bản thiết kế gom dữ liệu (field) và hành vi (method) lại thành một kiểu duy nhất, còn **object** là từng thực thể cụ thể được tạo ra từ class đó trong bộ nhớ.

## Khai báo class và tạo object với `new`

Mỗi object tạo bằng `new` giữ một bản dữ liệu riêng biệt. Khi `slime` mất máu, `goblin` bên cạnh không bị ảnh hưởng gì cả:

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

Có mấy chi tiết nhỏ trong đoạn code trên anh em lưu ý nha:

- Cú pháp `new() { ... }` là target-typed `new` kèm object initializer, giúp gán field gọn trong một cụm thay vì viết từng dòng sau khi khởi tạo.
- Field `Name` gán sẵn `""` để .NET 8 không hiện cảnh báo nullable cho kiểu tham chiếu.
- Trong file dùng top-level statements, toàn bộ dòng code chạy phải đặt phía trên khai báo `class`, `enum`, `interface`; đặt ngược lại sẽ báo lỗi CS8803.
- Từ khóa `public` mở quyền truy cập từ bên ngoài (tụi mình sẽ nói kỹ ở trang [access modifier](/docs/csharp/access-modifier)).

## Class là reference type

Với `int` hay `float`, gán `a = b` sẽ sao chép giá trị sang ô nhớ mới. Còn với class, biến chỉ giữ địa chỉ trỏ tới object trên heap. Gán `target = boss` không hề sinh thêm con rồng thứ hai, mà cho cả hai biến cùng trỏ vào một object duy nhất:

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

Hiểu chỗ này rồi thì anh em sẽ thấy ngay vì sao truyền một object vào [hàm](/docs/csharp/ham) rồi sửa field bên trong thì ra ngoài hàm dữ liệu vẫn đổi theo. Trong game, đây đúng là thứ mình cần khi truyền `PlayerHealth` hay `Inventory` cho hệ thống khác xử lý, nhưng cũng rất dễ thành bug nếu bạn vô tình tưởng mình đang sửa một bản copy riêng.

## Trong Unity: `MonoBehaviour` và class dữ liệu thuần

Khi làm dự án Unity thực tế, bạn sẽ thường xuyên chia code thành hai nhóm class khá rõ:

- **Class kế thừa `MonoBehaviour`**: gắn trực tiếp lên `GameObject`. Không bao giờ khởi tạo bằng `new` vì Unity cần tự dựng phần native C++ phía sau. Muốn thêm lúc game đang chạy, dùng `gameObject.AddComponent<Enemy>()` hoặc sinh từ Prefab qua `Instantiate(enemyPrefab)`.
- **Class C# thuần (POCO)**: không kế thừa `MonoBehaviour`, dùng cho dữ liệu và logic thuần như `DamageInfo`, `InventorySlot`, `PathNode`. Mấy class này tạo bằng `new` bình thường, rất dễ viết unit test và nhẹ hơn nhiều so với việc gắn thêm component lên `GameObject`.

Gán từng field thủ công sau khi `new` vẫn rất dễ quên dữ liệu bắt buộc. Qua trang [constructor](/docs/csharp/constructor), mình sẽ cùng anh em xem cách ép object luôn có dữ liệu hợp lệ ngay từ lúc mới tạo nhé.
