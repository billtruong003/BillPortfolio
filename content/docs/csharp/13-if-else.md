---
title: "Câu lệnh if else trong C#"
description: "Rẽ nhánh trong C# với if, else if, else, guard clause để tránh lồng khối sâu, thứ tự kiểm tra ngưỡng và toán tử ba ngôi."
section: "Điều khiển luồng"
order: 13
tags: ["if", "else", "guard clause", "toán tử ba ngôi"]
---

Từ bài này, anh em bắt đầu điều khiển luồng chạy của chương trình, mở đầu bằng `if` dựa trên biểu thức [bool](/docs/csharp/bool). Trong code gameplay thực tế, cách viết `if` gọn hay rối sẽ quyết định trực tiếp việc một hàm dài có dễ đọc và dễ bảo trì về sau hay không.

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

C# cho phép bỏ ngoặc nhọn `{ }` nếu nhánh chỉ có đúng một câu lệnh, nhưng đi làm thực tế các bạn vẫn nên giữ `{ }` nhé. Sau này có ai thêm dòng thứ hai mà quên bọc ngoặc là dòng mới sẽ chạy vô điều kiện ngay. Một lỗi nữa cũng hay dính là gõ thừa dấu `;` sát sau ngoặc tròn `if (hp <= 0);` khiến câu `if` kết thúc bằng một lệnh rỗng (cảnh báo CS0642), làm khối `{ }` bên dưới lúc nào cũng chạy.

## Thứ tự ngưỡng trong `else if`

Chuỗi `if / else if / else` kiểm tra lần lượt từ trên xuống và dừng ngay ở nhánh đúng đầu tiên. Vì vậy với các khoảng giá trị lồng nhau, anh em phải đặt điều kiện hẹp nhất (hoặc ưu tiên cao nhất) lên trên trước:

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

Thử nghĩ xem, nếu đảo `hp < maxHp * 0.2` lên trước `hp <= 0`, nhân vật hết sạch máu (`0`) sẽ lọt vào nhánh "Nguy kịch" và nhánh "Đã gục" không bao giờ được chạy tới luôn.

Hệ thống xếp hạng điểm cũng theo đúng nguyên tắc đó: xét ngưỡng cao nhất trước (`>= 10000`), rồi hạ dần (`>= 8000`, `>= 5000`), cuối cùng mới tới `else`.

## Guard clause: tránh `if` lồng nhau quá sâu

Trong hàm `Update()` hay các hàm xử lý combat của Unity, viết `if` lồng 3-4 tầng tạo ra hình mũi tên đọc rất mệt:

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

Cách viết sạch hơn nhiều là dùng **guard clause** (chặn các điều kiện không hợp lệ rồi `return` sớm ngay đầu hàm). Phần logic chính lúc này nằm thẳng một cấp ở cuối, nhìn vào hiểu ngay:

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

Dùng guard clause còn sướng ở chỗ sau này thêm hay bớt điều kiện chặn mới cũng không phải đẩy thụt lề cả hàm.

## Toán tử ba ngôi (`? :`)

Khi chỉ cần chọn nhanh giữa hai giá trị ngắn thay vì chạy cả khối lệnh:

```csharp
int hp = 35;
string status = hp > 0 ? "Còn sống" : "Đã gục";
Console.WriteLine(status); // Còn sống

bool isCrit = true;
int damage = isCrit ? 24 : 12;
Console.WriteLine(damage); // 24
```

Anh em chỉ nên dùng `? :` cho biểu thức đơn giản gói gọn trên một dòng nha. Hễ có từ 3 nhánh trở lên hoặc phải lồng `? :` bên trong `? :`, cứ chuyển sang `else if` hoặc [switch expression](/docs/csharp/switch) cho dễ đọc.

## Bài tập

Thử viết đoạn code xếp độ hiếm vật phẩm theo `roll` (1 đến 100): từ 96 trở lên là `"Huyền thoại"`, từ 80 là `"Hiếm"`, từ 50 là `"Thường"`, còn lại là `"Rác"`. Anh em chạy thử với `roll = 83` nhé.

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
