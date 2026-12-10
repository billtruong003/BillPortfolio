---
title: "Constructor trong C#"
description: "Cách viết constructor, dùng từ khóa this, nối constructor với : this(...) và lý do MonoBehaviour trong Unity dùng Awake/Start thay vì constructor."
section: "Hướng đối tượng"
order: 26
tags: ["constructor", "this", "class", "new", "MonoBehaviour"]
---

Ở bài trước anh em gán `Name` và `Hp` thủ công sau khi gọi `new`, nhưng làm vậy rất dễ quên field bắt buộc, để ra một con quái không có tên hoặc máu bằng 0. **Constructor** giải quyết đúng chuyện đó: nó là hàm tự chạy đúng một lần ngay khi object được tạo bằng `new`, giúp đảm bảo object vừa sinh ra đã có đủ dữ liệu hợp lệ.

## Khai báo constructor và từ khóa `this`

Constructor đặt trùng tên với class và không có kiểu trả về (kể cả `void`). Lưu ý một điểm hay gặp: một khi bạn đã tự viết ít nhất một constructor có tham số, trình biên dịch sẽ không tự sinh constructor rỗng nữa; gọi `new Hero()` lúc đó sẽ báo lỗi CS7036 trừ khi bạn tự khai báo thêm bản không tham số.

```csharp
Hero hero = new Hero("Aki", 100);
hero.PrintInfo(); // Aki: 100/100 máu

class Hero
{
    private readonly string name;
    private int hp;
    private readonly int maxHp;

    public Hero(string name, int maxHp)
    {
        this.name = name;
        this.maxHp = maxHp;
        this.hp = maxHp;
    }

    public void PrintInfo()
    {
        Console.WriteLine($"{name}: {hp}/{maxHp} máu");
    }
}
```

Khi field `private` trùng tên với tham số, `this.name` trỏ vào field của object hiện tại, còn `name` là tham số truyền vào. Nếu quên `this.` mà gõ `name = name;`, tham số chỉ tự gán lại cho chính nó (cảnh báo CS1717) còn field vẫn rỗng. Nhiều team Unity đặt thêm tiền tố `_` cho field private (`_name`, `_maxHp`) để khỏi phải gõ `this.` lặp đi lặp lại.

## Constructor chaining với `: this(...)`

Một class có thể có nhiều constructor khác tham số, giống [nạp chồng hàm](/docs/csharp/nap-chong-ham). Thay vì lặp đi lặp lại đoạn gán field và kiểm tra dữ liệu ở từng constructor, anh em cho mấy constructor ít tham số gọi chuyển tiếp sang constructor đầy đủ nhất bằng `: this(...)` nha:

```csharp
Enemy bat = new Enemy("Bat");
Enemy orc = new Enemy("Orc", 80);
Enemy eliteOrc = new Enemy("Orc Tinh Anh", 160, 2);

bat.PrintInfo();      // Bat: 20 máu, sát thương x1
orc.PrintInfo();      // Orc: 80 máu, sát thương x1
eliteOrc.PrintInfo(); // Orc Tinh Anh: 160 máu, sát thương x2

class Enemy
{
    public string Name { get; }
    public int Hp { get; }
    public int DamageMultiplier { get; }

    public Enemy(string name, int hp, int damageMultiplier)
    {
        Name = name;
        Hp = hp;
        DamageMultiplier = damageMultiplier;
    }

    public Enemy(string name, int hp) : this(name, hp, 1) { }

    public Enemy(string name) : this(name, 20) { }

    public void PrintInfo()
    {
        Console.WriteLine($"{Name}: {Hp} máu, sát thương x{DamageMultiplier}");
    }
}
```

Nhờ gom hết về constructor 3 tham số như vầy, sau này cần thêm bước kiểm tra `hp > 0`, bạn chỉ phải sửa đúng một chỗ.

## Vì sao `MonoBehaviour` trong Unity không dùng constructor

Đây là chỗ rất nhiều bạn mới từ C# thuần sang Unity hay nhầm. Với class kế thừa `MonoBehaviour`, anh em đừng viết constructor để khởi tạo logic game vì ba lý do kỹ thuật sau:

1. **Chưa có dữ liệu từ Inspector**: lúc constructor chạy, hệ thống serialization của Unity chưa kịp đổ các giá trị bạn chỉnh trong Inspector vào field. Đọc `maxHp` ở đây sẽ chỉ thấy giá trị mặc định trong code.
2. **Không gọi được Unity API**: Unity có thể gọi constructor trên background thread (khi load scene hoặc serialize trong Editor), trong khi các API như `GetComponent`, `Transform`, `Instantiate` chỉ cho phép chạy trên main thread.
3. **Bị gọi lại ngoài dự đoán**: trong Editor, Unity khởi tạo lại đối tượng nhiều lần mỗi khi biên dịch lại script hoặc mở Inspector.

Thay vì constructor, `MonoBehaviour` dùng hai hàm vòng đời quen thuộc:

- `Awake()`: chạy trước tiên khi component được tạo. Hợp để khởi tạo trạng thái nội bộ (`currentHp = maxHp`) và cache component trên chính GameObject đó (`GetComponent<Rigidbody>()`).
- `Start()`: chạy ngay trước frame `Update` đầu tiên, sau khi mọi `Awake()` đã chạy xong. Hợp để đăng ký sự kiện hoặc lấy tham chiếu sang script ở GameObject khác.

```csharp
using UnityEngine;

public class EnemyUnit : MonoBehaviour
{
    [SerializeField] private int maxHp = 100;
    private int currentHp;
    private Rigidbody rb;

    private void Awake()
    {
        currentHp = maxHp;
        rb = GetComponent<Rigidbody>();
    }
}
```

Còn với các class C# thuần trong dự án Unity như `ItemStack`, `SaveData`, `DamageContext` hay các lớp dịch vụ không gắn lên `GameObject`, constructor vẫn phát huy tối đa tác dụng như bình thường nhé.
