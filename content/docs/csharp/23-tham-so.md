---
title: "Tham số của hàm trong C#"
description: "Cách truyền dữ liệu vào hàm trong C#: tham số mặc định, named arguments, truyền giá trị, ref, out và mẫu TryGetComponent trong Unity."
section: "Hàm"
order: 23
tags: ["tham số", "parameter", "ref", "out", "named arguments"]
---

Hàm mà không có đầu vào thì chỉ làm được đúng một việc cố định. Tham số (parameter) giúp anh em truyền dữ liệu vào [hàm](/docs/csharp/ham) linh hoạt hơn: thay vì viết riêng `AttackSlime()` rồi lại `AttackBoss()`, chỉ cần một hàm `Attack` nhận mục tiêu và lượng sát thương từ nơi gọi.

## Các cách truyền tham số trong C#

| Cú pháp | Ý nghĩa | Khi nào dùng |
|---|---|---|
| `int damage` | Truyền bản sao (value) | Mặc định cho hầu hết trường hợp |
| `int damage = 10` | Có giá trị mặc định | Tham số ít khi thay đổi |
| `level: 5` | Named argument | Hàm nhiều tham số cùng kiểu, tránh truyền nhầm thứ tự |
| `ref int hp` | Truyền tham chiếu, sửa biến gốc | Cần cập nhật trực tiếp biến của chỗ gọi |
| `out int result` | Tham số xuất kết quả | Hàm cần trả về trạng thái kèm dữ liệu (mẫu `TryXxx`) |

## Khai báo, giá trị mặc định và named arguments

Mỗi tham số khai báo gồm kiểu và tên, ngăn cách bởi dấu phẩy. Nhớ một quy tắc nhỏ: tham số có giá trị mặc định luôn phải đặt sau các tham số bắt buộc, đặt ngược lại trình biên dịch sẽ báo lỗi CS1737.

```csharp
Attack("Slime");             // Chém Slime, gây 10 sát thương
Attack("Boss", 40);          // Chém Boss, gây 40 sát thương

SpawnEnemy("Bat", count: 3, level: 5);
SpawnEnemy(level: 10, name: "Golem");

void Attack(string target, int damage = 10)
{
    Console.WriteLine($"Chém {target}, gây {damage} sát thương");
}

void SpawnEnemy(string name, int level = 1, int count = 1)
{
    Console.WriteLine($"Sinh {count} {name} cấp {level}");
}
```

Gọi theo tên tham số (named arguments) đặc biệt sướng khi hàm nhận nhiều `int` hay `bool` nối đuôi nhau. Đọc `SpawnEnemy("Bat", count: 3, level: 5)` hiểu ngay từng số là gì, khỏi phải bấm mở định nghĩa hàm xem lại.

## Truyền giá trị và `ref`

Với các kiểu giá trị như `int`, `float`, `bool`, C# sao chép giá trị sang một bản copy khi đưa vào hàm. Bạn sửa tham số bên trong thoải mái, biến gốc bên ngoài vẫn đứng yên.

```csharp
int hp = 100;
TakeDamageCopy(hp, 30);
Console.WriteLine(hp); // 100

hp = TakeDamageReturn(hp, 30);
Console.WriteLine(hp); // 70

TakeDamageRef(ref hp, 20);
Console.WriteLine(hp); // 50

void TakeDamageCopy(int currentHp, int damage)
{
    currentHp -= damage;
}

int TakeDamageReturn(int currentHp, int damage)
{
    return currentHp - damage;
}

void TakeDamageRef(ref int currentHp, int damage)
{
    currentHp -= damage;
}
```

Khi dùng `ref`, biến phải có giá trị trước và cả chỗ khai báo lẫn chỗ gọi đều phải ghi từ khóa `ref` (quên `ref` lúc gọi sẽ báo CS1620). Kinh nghiệm thực tế là anh em vẫn nên ưu tiên trả kết quả qua `return` cho luồng dữ liệu dễ theo dõi; chỉ dùng `ref` khi thật sự cần sửa trực tiếp biến ngoài hoặc tránh sao chép `struct` kích thước lớn.

## Trả nhiều kết quả với `out`

`out` rất tiện khi hàm muốn vừa trả về cờ `bool` báo thành công/thất bại, vừa kèm theo dữ liệu kết quả. Khác với `ref`, biến truyền vào `out` không cần gán trước, nhưng thân hàm bắt buộc phải gán giá trị cho nó trước khi thoát. Các bạn đã gặp kiểu này ở `int.TryParse` bên trang [nhập dữ liệu](/docs/csharp/nhap-du-lieu) rồi đó.

```csharp
if (TryBuy(250, 180, out int goldLeft))
{
    Console.WriteLine($"Mua xong, còn {goldLeft} vàng"); // Mua xong, còn 70 vàng
}

bool TryBuy(int gold, int price, out int remaining)
{
    if (gold < price)
    {
        remaining = gold;
        return false;
    }

    remaining = gold - price;
    return true;
}
```

### Trong Unity

Mẫu `TryXxx` kết hợp `out` xuất hiện khắp nơi trong Unity API vì vừa tránh cấp phát thừa, vừa gọn hơn việc gọi `GetComponent` rồi kiểm tra `null` thủ công:

```csharp
// Script Unity minh họa
if (other.TryGetComponent(out Rigidbody rb))
{
    rb.AddForce(Vector3.up * 5f, ForceMode.Impulse);
}

if (Physics.Raycast(origin, direction, out RaycastHit hit, 50f))
{
    Debug.Log($"Trúng {hit.collider.name}");
}
```

## Bài tập

Anh em thử viết hàm `Heal` nhận máu hiện tại, máu tối đa và lượng hồi (mặc định `25`), trả về máu sau khi hồi nhưng không vượt quá máu tối đa. Gọi thử với máu `60/100` dùng mặc định, và `90/100` hồi `50` bằng named argument nha.

<details>
<summary>Xem đáp án</summary>

```csharp
Console.WriteLine(Heal(60, 100));             // 85
Console.WriteLine(Heal(90, 100, amount: 50)); // 100

int Heal(int currentHp, int maxHp, int amount = 25)
{
    return Math.Min(currentHp + amount, maxHp);
}
```

</details>
