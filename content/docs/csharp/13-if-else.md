---
title: "Câu lệnh if else trong C#"
description: "Rẽ nhánh trong C# với if, else if, else, guard clause để tránh lồng khối sâu, thứ tự kiểm tra ngưỡng và toán tử ba ngôi."
section: "Điều khiển luồng"
order: 13
tags: ["if", "else", "guard clause", "toán tử ba ngôi"]
---

`if` rẽ nhánh thực thi dựa trên một biểu thức [bool](/docs/csharp/bool). Trong gameplay code, cách viết `if` quyết định trực tiếp việc hàm dài có dễ đọc và bảo trì hay không.

## Cú pháp cơ bản

```csharp
int gold = 80;
int swordPrice = 100;

if (gold >= swordPrice)
{
    Console.WriteLine("Đã mua kiếm");
}
else
{
    Console.WriteLine($"Thiếu {swordPrice - gold} vàng"); // Thiếu 20 vàng
}
```

C# cho phép bỏ `{ }` nếu nhánh chỉ có một câu lệnh, nhưng trong dự án thực tế nên giữ ngoặc nhọn. Thêm dòng thứ hai sau này mà quên bọc `{ }` sẽ làm dòng mới chạy vô điều kiện. Tương tự, đừng gõ nhầm dấu `;` ngay sau ngoặc tròn `if (hp <= 0);` vì nó kết thúc câu `if` bằng một lệnh rỗng (cảnh báo CS0642) khiến khối `{ }` bên dưới luôn chạy.

## Thứ tự ngưỡng trong `else if`

Chuỗi `if / else if / else` kiểm tra từ trên xuống và dừng ngay tại nhánh đúng đầu tiên. Với các khoảng giá trị lồng nhau, điều kiện hẹp nhất (hoặc ưu tiên cao nhất) phải đặt trước:

```csharp
int hp = 0;
int maxHp = 100;

if (hp <= 0)
{
    Console.WriteLine("Đã gục"); // Đã gục
}
else if (hp < maxHp * 0.2)
{
    Console.WriteLine("Nguy kịch");
}
else
{
    Console.WriteLine("Ổn");
}
```

Nếu đảo `hp < maxHp * 0.2` lên trên `hp <= 0`, nhân vật hết máu (`0`) sẽ rơi vào nhánh "Nguy kịch" và nhánh "Đã gục" không bao giờ được chạm tới.

Cùng nguyên tắc cho hệ thống xếp hạng điểm: xét ngưỡng cao nhất trước (`>= 10000`), rồi hạ dần (`>= 8000`, `>= 5000`), cuối cùng mới tới `else`.

## Guard clause: tránh `if` lồng nhau quá sâu

Trong hàm `Update()` hoặc hàm xử lý combat của Unity, viết `if` lồng 3-4 tầng tạo ra hình mũi tên rất khó theo dõi:

```csharp
// Khó đọc khi nhiều điều kiện
void AttackNested(bool isAlive, bool isStunned, int stamina)
{
    if (isAlive)
    {
        if (!isStunned)
        {
            if (stamina >= 10)
            {
                Console.WriteLine("Tung đòn đánh!");
            }
        }
    }
}
```

Chuyển sang **guard clause** (chặn điều kiện không hợp lệ và `return` sớm ngay đầu hàm). Logic chính nằm thẳng một cấp ở cuối:

```csharp
Attack(isAlive: true, isStunned: false, stamina: 25); // Tung đòn đánh!

void Attack(bool isAlive, bool isStunned, int stamina)
{
    if (!isAlive) return;
    if (isStunned) return;
    if (stamina < 10) return;

    Console.WriteLine("Tung đòn đánh!");
}
```

Guard clause giúp thêm hoặc bớt điều kiện chặn mới mà không phải đẩy thụt lề cả hàm.

## Toán tử ba ngôi (`? :`)

Khi chỉ cần chọn giữa hai giá trị ngắn thay vì chạy cả khối lệnh:

```csharp
int hp = 35;
string status = hp > 0 ? "Còn sống" : "Đã gục";
Console.WriteLine(status); // Còn sống

bool isCrit = true;
int damage = isCrit ? 24 : 12;
Console.WriteLine(damage); // 24
```

Chỉ dùng `? :` cho biểu thức đơn giản trên một dòng. Nếu có từ 3 nhánh trở lên hoặc cần lồng `? :` bên trong `? :`, chuyển sang `else if` hoặc [switch expression](/docs/csharp/switch).

## Bài tập

Viết đoạn code xếp độ hiếm vật phẩm theo `roll` (1 đến 100): từ 96 trở lên là `"Huyền thoại"`, từ 80 là `"Hiếm"`, từ 50 là `"Thường"`, còn lại là `"Rác"`. Thử với `roll = 83`.

<details>
<summary>Xem đáp án</summary>

```csharp
int roll = 83;

if (roll >= 96)
{
    Console.WriteLine("Huyền thoại");
}
else if (roll >= 80)
{
    Console.WriteLine("Hiếm"); // Hiếm
}
else if (roll >= 50)
{
    Console.WriteLine("Thường");
}
else
{
    Console.WriteLine("Rác");
}
```

</details>
