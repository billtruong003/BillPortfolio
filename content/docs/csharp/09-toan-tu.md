---
title: "Toán tử trong C#"
description: "Tổng hợp toán tử số học, gán, tăng giảm, so sánh và logic trong C#, cùng bẫy chia số nguyên và cơ chế short-circuit."
section: "Cơ bản"
order: 9
tags: ["toán tử", "số học", "so sánh", "logic"]
---

Toán tử dùng để tính toán, gán giá trị, so sánh và kết hợp điều kiện logic trong biểu thức.

## Toán tử số học

| Toán tử | Phép toán | Ví dụ | Kết quả |
| --- | --- | --- | --- |
| `+` | Cộng | `100 + 20` | `120` |
| `-` | Trừ | `100 - 35` | `65` |
| `*` | Nhân | `12 * 3` | `36` |
| `/` | Chia | `20 / 4` | `5` |
| `%` | Chia lấy dư (modulo) | `17 % 5` | `2` |

Toán tử `%` thường dùng để lặp theo chu kỳ, xoay vòng chỉ số mảng hoặc kích hoạt kỹ năng mỗi N lượt:

```csharp
int turn = 9;
bool isBossHealTurn = turn % 3 == 0;
Console.WriteLine(isBossHealTurn); // True
```

### Chia số nguyên (`7 / 2 == 3`)

Khi cả hai toán hạng đều là kiểu nguyên (`int`, `long`), toán tử `/` thực hiện phép chia nguyên và bỏ phần dư, không làm tròn:

```csharp
Console.WriteLine(7 / 2);    // 3
Console.WriteLine(7.0 / 2);  // 3.5
Console.WriteLine(7f / 2);   // 3.5
```

> **Lỗi hay gặp:** tính tỉ lệ thanh máu kiểu `float ratio = hp / maxHp;` hoặc `int percent = hp / maxHp * 100;` khi cả `hp` và `maxHp` đều là `int`. Với `hp = 45`, `maxHp = 100`, phép `45 / 100` tính theo số nguyên ra `0` trước khi gán sang `float` hay nhân `100`, làm thanh máu UI tụt về 0% dù nhân vật vẫn còn máu.

Cách xử lý đúng là ép ít nhất một vế sang số thực (xem thêm tại [Ép kiểu](/docs/csharp/ep-kieu)) hoặc nhân trước khi chia với phép tính số nguyên:

```csharp
int hp = 45;
int maxHp = 100;

float fillAmount = (float)hp / maxHp; // 0.45 (dùng cho Image.fillAmount trong Unity)
int percent = hp * 100 / maxHp;       // 45
```

## Toán tử gán và tăng giảm

Các toán tử gán kết hợp rút gọn phép cập nhật tại chỗ:

```csharp
int gold = 100;
gold += 50; // 150
gold -= 30; // 120
gold *= 2;  // 240
gold /= 4;  // 60
```

Toán tử `++` (tăng 1) và `--` (giảm 1) có hai dạng đặt trước (prefix) và đặt sau (postfix):

- `level++`: trả về giá trị hiện tại rồi mới cộng 1.
- `++level`: cộng 1 trước rồi trả về giá trị mới.

```csharp
int level = 5;
Console.WriteLine(level++); // 5 (sau dòng này level = 6)
Console.WriteLine(++level); // 7
```

Để code dễ đọc và tránh nhầm thứ tự đánh giá, nên viết `level++;` thành một câu lệnh riêng thay vì nhét vào giữa biểu thức phức tạp.

## Toán tử so sánh

Mọi phép so sánh đều trả về `bool`:

| Toán tử | Ý nghĩa | Ví dụ (`hp = 30`) | Kết quả |
| --- | --- | --- | --- |
| `==` | Bằng | `hp == 30` | `True` |
| `!=` | Khác | `hp != 0` | `True` |
| `>` | Lớn hơn | `hp > 50` | `False` |
| `<` | Nhỏ hơn | `hp < 50` | `True` |
| `>=` | Lớn hơn hoặc bằng | `hp >= 30` | `True` |
| `<=` | Nhỏ hơn hoặc bằng | `hp <= 0` | `False` |

Lưu ý không nhầm giữa gán `=` và so sánh `==`: trong C#, viết `if (hp = 0)` bị compiler chặn bằng lỗi `CS0029` vì kết quả phép gán có kiểu `int`, không phải `bool`.

## Toán tử logic và short-circuit

| Toán tử | Ý nghĩa | Điều kiện đúng |
| --- | --- | --- |
| `&&` | AND (và) | Cả hai vế đều `true` |
| `\|\|` | OR (hoặc) | Ít nhất một vế `true` |
| `!` | NOT (phủ định) | Đảo `true` thành `false` và ngược lại |

```csharp
bool hasKey = true;
int level = 8;
bool isStunned = false;

Console.WriteLine(hasKey && level >= 10); // False
Console.WriteLine(hasKey || level >= 10); // True
Console.WriteLine(!isStunned);            // True
```

Cả `&&` và `||` đều hỗ trợ **short-circuit evaluation** (đánh giá ngắn mạch): nếu vế trái đã đủ quyết định kết quả (`false && ...` hoặc `true || ...`), vế phải sẽ không được thực thi. Nhờ đó, bạn có thể kiểm tra `null` ở vế trái để bảo vệ vế phải khỏi `NullReferenceException`:

```csharp
string? itemName = null;
bool isSword = itemName != null && itemName.Contains("Kiếm"); // False, không bị crash
```

Các biểu thức so sánh và logic được dùng trực tiếp trong cấu trúc rẽ nhánh ở trang [if else](/docs/csharp/if-else).
