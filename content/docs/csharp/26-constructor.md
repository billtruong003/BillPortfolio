---
title: "Constructor trong C#"
description: "Cách viết constructor, dùng từ khóa this, nối constructor với : this(...) và lý do MonoBehaviour trong Unity dùng Awake/Start thay vì constructor."
section: "Hướng đối tượng"
order: 26
tags: ["constructor", "this", "class", "new", "MonoBehaviour"]
---

Constructor là hàm chạy tự động đúng một lần khi object được tạo bằng `new`. Mục đích của nó là đảm bảo object vừa sinh ra đã có đủ dữ liệu hợp lệ, không rơi vào trạng thái nửa vời như quái không có tên hoặc máu bằng 0.

## Khai báo constructor và từ khóa `this`

Constructor trùng tên với class và không có kiểu trả về (kể cả `void`). Khi bạn đã tự viết ít nhất một constructor có tham số, trình biên dịch sẽ không tự sinh constructor rỗng nữa; gọi `new Hero()` sẽ báo lỗi CS7036 trừ khi bạn tự khai báo thêm bản không tham số.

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

Khi field `private` trùng tên với tham số, `this.name` trỏ vào field của object hiện tại, còn `name` là tham số truyền vào. Nếu quên `this.` và viết `name = name;`, tham số chỉ tự gán cho chính nó (cảnh báo CS1717) còn field vẫn rỗng. Nhiều team Unity đặt tiền tố `_` cho field private (`_name`, `_maxHp`) để khỏi phải gõ `this.` lặp lại.

## Constructor chaining với `: this(...)`

Một class có thể có nhiều constructor khác nhau về tham số, giống [nạp chồng hàm](/docs/csharp/nap-chong-ham). Thay vì lặp lại logic gán field và kiểm tra dữ liệu ở từng constructor, hãy để các constructor ít tham số gọi sang constructor đầy đủ nhất bằng `: this(...)`.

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

Mọi nhánh khởi tạo đều đi qua constructor 3 tham số. Sau này cần thêm kiểm tra `hp > 0`, bạn chỉ cần sửa đúng một chỗ.

## Vì sao `MonoBehaviour` trong Unity không dùng constructor

Đây là điểm khác biệt quan trọng giữa C# thuần và Unity. Với class kế thừa `MonoBehaviour`, bạn không viết constructor để khởi tạo logic game vì ba lý do kỹ thuật:

1. **Chưa có dữ liệu từ Inspector**: khi constructor chạy, hệ thống serialization của Unity chưa đổ các giá trị bạn chỉnh trong Inspector vào field. Đọc `maxHp` trong constructor sẽ chỉ thấy giá trị mặc định trong code.
2. **Không gọi được Unity API**: constructor có thể bị Unity gọi trên background thread (khi load scene hoặc serialize trong Editor), trong khi các API như `GetComponent`, `Transform`, `Instantiate` chỉ được phép chạy trên main thread.
3. **Bị gọi lại ngoài dự đoán**: trong Editor, Unity khởi tạo lại đối tượng nhiều lần mỗi khi biên dịch lại script hoặc mở Inspector.

Thay vì constructor, `MonoBehaviour` dùng hai hàm vòng đời:

- `Awake()`: chạy trước tiên khi component được tạo. Dùng để khởi tạo trạng thái nội bộ (`currentHp = maxHp`) và cache các component trên chính GameObject đó (`GetComponent<Rigidbody>()`).
- `Start()`: chạy ngay trước frame `Update` đầu tiên, sau khi mọi `Awake()` đã xong. Dùng để đăng ký sự kiện hoặc lấy tham chiếu sang script ở GameObject khác.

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

Constructor vẫn phát huy tối đa giá trị cho các class C# thuần trong dự án Unity như `ItemStack`, `SaveData`, `DamageContext` hay các lớp dịch vụ không gắn lên `GameObject`.
