---
title: "Math và Random trong C#"
description: "Các hàm toán học trong System.Math, sinh số ngẫu nhiên bằng Random.Shared và đối chiếu với UnityEngine.Mathf, UnityEngine.Random."
section: "Cơ bản"
order: 10
tags: ["Math", "Mathf", "Random", "Clamp"]
---

Làm game thì gần như không tránh khỏi toán học, từ kẹp thanh máu, đo khoảng cách cho tới roll tỉ lệ chí mạng. Trong .NET, lớp `System.Math` cung cấp các hàm toán chuẩn, còn `Random.Shared` (từ .NET 6) là bộ sinh số ngẫu nhiên an toàn cho đa luồng mà anh em gọi dùng thẳng được luôn, không cần tự `new Random()`.

## Giới hạn giá trị: `Max`, `Min` và `Clamp`

Trong logic game, mấy chỉ số như HP, năng lượng hay âm lượng luôn cần bị kẹp trong một khoảng hợp lệ để không bị âm hoặc tràn trần:

```csharp
int hp = 20;
hp = Math.Max(hp - 35, 0);        // 0 (chặn dưới)

int maxHp = 100;
hp = Math.Min(90 + 25, maxHp);    // 100 (chặn trên)

int volume = Math.Clamp(-5, 0, 10); // 0 (chặn cả hai đầu)
```

Nhớ thứ tự tham số của `Math.Clamp` luôn là `(value, min, max)` nha. Nếu lỡ truyền `min > max` (ví dụ `Math.Clamp(hp, 100, 0)`), chương trình sẽ ném `ArgumentException` ngay lúc chạy.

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

Các hàm `Math.Sqrt`, `Math.Pow`, `Math.Round`, `Math.Floor` và `Math.Ceiling` đều trả về `double`. Lúc cần `int`, anh em ép kiểu tường minh kiểu `(int)Math.Round(dps)` nhé (xem lại trang [Ép kiểu](/docs/csharp/ep-kieu)).

## Số ngẫu nhiên với `Random.Shared`

Hai hàm anh em sẽ đụng nhiều nhất là:

- `Random.Shared.Next(min, max)`: trả về số nguyên trong nửa khoảng `[min, max)` (**lấy `min`, nhưng không lấy `max`**). Muốn tung xúc xắc từ 1 đến 6 thì phải viết `Next(1, 7)` nha.
- `Random.Shared.NextDouble()`: trả về `double` trong `[0.0, 1.0)`, rất tiện để kiểm tra xác suất phần trăm.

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

Toán tử điều kiện `? :` trong dòng in cuối sẽ được nói kỹ hơn ở trang [if else](/docs/csharp/if-else).

## `System.Math` và `UnityEngine.Mathf`

Sang Unity, hầu hết thông số đều là `float`, nên anh em sẽ dùng **`UnityEngine.Mathf`** thay cho `System.Math` để khỏi phải ép qua lại giữa `float` và `double` liên tục, lại có thêm bộ hàm chuyên cho game như `Lerp`, `MoveTowards`, `Approximately`:

| Tác vụ | .NET Console (`System`) | Unity (`UnityEngine`) |
| --- | --- | --- |
| Kẹp giá trị | `Math.Clamp(v, min, max)` | `Mathf.Clamp(v, min, max)` hoặc `Mathf.Clamp01(v)` |
| Làm tròn sang `int` | `(int)Math.Round(v)` | `Mathf.RoundToInt(v)`, `Mathf.FloorToInt(v)`, `Mathf.CeilToInt(v)` |
| Căn bậc hai | `Math.Sqrt(double)` | `Mathf.Sqrt(float)` |
| Số nguyên ngẫu nhiên | `Random.Shared.Next(min, max)` (loại `max`) | `UnityEngine.Random.Range(int min, int max)` (loại `max`) |
| Số thực ngẫu nhiên | `Random.Shared.NextDouble()` | `UnityEngine.Random.Range(float min, float max)` (**bao gồm cả `max`**) |

Một lỗi cực hay gặp trong Unity: nếu đầu file script có cả `using System;` lẫn `using UnityEngine;`, lúc gọi `Random.Range` compiler sẽ báo lỗi mơ hồ `CS0104` vì trùng tên giữa `System.Random` và `UnityEngine.Random`. Gặp ca này các bạn cứ viết rõ `UnityEngine.Random.Range(...)` hoặc khai báo alias `using Random = UnityEngine.Random;` là xong.

## Bài tập

Một bình máu hồi ngẫu nhiên từ 15 đến 30 máu (bao gồm cả 30). Nhân vật đang có `80/100` HP. Anh em thử tính lượng máu sau khi hồi (nhớ kẹp không vượt quá `100`) rồi in ra lượng hồi cùng HP mới nha.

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
