---
title: "Math và Random trong C#"
description: "Các hàm toán học trong System.Math, sinh số ngẫu nhiên bằng Random.Shared và đối chiếu với UnityEngine.Mathf, UnityEngine.Random."
section: "Cơ bản"
order: 10
tags: ["Math", "Mathf", "Random", "Clamp"]
---

Lớp `System.Math` cung cấp các hàm toán học chuẩn của .NET, còn `Random.Shared` (từ .NET 6) là bộ sinh số ngẫu nhiên an toàn cho đa luồng dùng ngay mà không cần `new Random()`.

## Giới hạn giá trị: `Max`, `Min` và `Clamp`

Trong logic game, chỉ số như HP, năng lượng hay âm lượng luôn cần bị chặn trong một khoảng hợp lệ thay vì để âm hoặc vượt trần:

```csharp
int hp = 20;
hp = Math.Max(hp - 35, 0);        // 0 (chặn dưới)

int maxHp = 100;
hp = Math.Min(90 + 25, maxHp);    // 100 (chặn trên)

int volume = Math.Clamp(-5, 0, 10); // 0 (chặn cả hai đầu)
```

Thứ tự tham số của `Math.Clamp` luôn là `(value, min, max)`. Nếu truyền `min > max` (ví dụ `Math.Clamp(hp, 100, 0)`), chương trình sẽ ném `ArgumentException`.

## Trị tuyệt đối, căn bậc hai, lũy thừa và làm tròn

```csharp
// Khoảng cách 1D
int distance1D = Math.Abs(3 - 10); // 7

// Khoảng cách 2D (Pythagoras)
double dx = 3, dy = 4;
double distance2D = Math.Sqrt(dx * dx + dy * dy); // 5

// Đường cong EXP theo cấp độ
int level = 5;
double expNeeded = 100 * Math.Pow(1.5, level - 1); // 506.25

// Làm tròn: Round (gần nhất), Floor (xuống), Ceiling (lên)
double dps = 123.4567;
Console.WriteLine(Math.Round(dps, 2)); // 123.46
Console.WriteLine(Math.Floor(dps));    // 123
Console.WriteLine(Math.Ceiling(dps));  // 124
```

`Math.Sqrt`, `Math.Pow`, `Math.Round`, `Math.Floor` và `Math.Ceiling` đều trả về `double`. Khi cần `int`, ép kiểu tường minh như `(int)Math.Round(dps)` (xem thêm trang [Ép kiểu](/docs/csharp/ep-kieu)).

## Số ngẫu nhiên với `Random.Shared`

Hai phương thức dùng nhiều nhất:

- `Random.Shared.Next(min, max)`: trả về số nguyên trong nửa khoảng `[min, max)` (**bao gồm `min`, không bao gồm `max`**). Để tung xúc xắc 1 đến 6, phải truyền `Next(1, 7)`.
- `Random.Shared.NextDouble()`: trả về `double` trong `[0.0, 1.0)`, dùng để kiểm tra xác suất phần trăm.

```csharp
int enemyHp = 50;
int baseAttack = 10;
double critChance = 0.2; // 20%

int damage = baseAttack + Random.Shared.Next(-2, 3); // 8 đến 12
bool isCrit = Random.Shared.NextDouble() < critChance;
if (isCrit)
{
    damage *= 2;
}

enemyHp = Math.Max(enemyHp - damage, 0);
Console.WriteLine($"{(isCrit ? "CHÍ MẠNG! " : "")}Gây {damage} sát thương, quái còn {enemyHp} HP");
```

Toán tử điều kiện `? :` được giải thích ở trang [if else](/docs/csharp/if-else).

## `System.Math` và `UnityEngine.Mathf`

Trong Unity, hầu hết thông số là `float`, nên bạn sẽ dùng **`UnityEngine.Mathf`** thay cho `System.Math` để tránh ép kiểu liên tục giữa `float` và `double`, đồng thời có thêm các hàm chuyên cho game như `Lerp`, `MoveTowards`, `Approximately`:

| Tác vụ | .NET Console (`System`) | Unity (`UnityEngine`) |
| --- | --- | --- |
| Kẹp giá trị | `Math.Clamp(v, min, max)` | `Mathf.Clamp(v, min, max)` hoặc `Mathf.Clamp01(v)` |
| Làm tròn sang `int` | `(int)Math.Round(v)` | `Mathf.RoundToInt(v)`, `Mathf.FloorToInt(v)`, `Mathf.CeilToInt(v)` |
| Căn bậc hai | `Math.Sqrt(double)` | `Mathf.Sqrt(float)` |
| Số nguyên ngẫu nhiên | `Random.Shared.Next(min, max)` (loại `max`) | `UnityEngine.Random.Range(int min, int max)` (loại `max`) |
| Số thực ngẫu nhiên | `Random.Shared.NextDouble()` | `UnityEngine.Random.Range(float min, float max)` (**bao gồm cả `max`**) |

Chú ý xung đột tên: nếu file Unity có cả `using System;` và `using UnityEngine;`, gọi `Random.Range` sẽ báo lỗi mơ hồ `CS0104` vì trùng tên `System.Random` và `UnityEngine.Random`. Khi đó ghi rõ `UnityEngine.Random.Range(...)` hoặc khai báo alias `using Random = UnityEngine.Random;`.

## Bài tập

Một bình máu hồi ngẫu nhiên từ 15 đến 30 máu (bao gồm cả 30). Nhân vật đang có `80/100` HP. Tính lượng máu sau khi hồi (không vượt quá `100`) và in ra lượng hồi cùng HP mới.

<details>
<summary>Xem đáp án</summary>

```csharp
int hp = 80;
int maxHp = 100;

int heal = Random.Shared.Next(15, 31); // 31 vì cận trên bị loại trừ
hp = Math.Clamp(hp + heal, 0, maxHp);

Console.WriteLine($"Hồi {heal} máu, hiện có {hp}/{maxHp} HP");
```

</details>
