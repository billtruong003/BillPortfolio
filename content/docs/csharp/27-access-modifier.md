---
title: "Access modifier trong C#: public, private, protected"
description: "Phạm vi truy cập của public, private, protected, internal trong C#, nguyên tắc đóng gói dữ liệu và cách dùng [SerializeField] private thay cho field public trong Unity."
section: "Hướng đối tượng"
order: 27
tags: ["access modifier", "public", "private", "protected", "SerializeField"]
---

Access modifier quyết định phần code nào được phép đọc, ghi hoặc gọi một field, method hay class. Chọn đúng phạm vi truy cập giúp khoanh vùng lỗi nhanh: nếu số vàng của người chơi bị âm, bạn chỉ cần kiểm tra vài method được phép chạm vào biến vàng thay vì lục cả dự án.

## Bảng phạm vi truy cập

| Modifier | Trong cùng class | Class con | Cùng assembly (project) | Mọi nơi |
|---|---|---|---|---|
| `private` | Có | Không | Không | Không |
| `protected` | Có | Có | Không | Không |
| `internal` | Có | Nếu cùng assembly | Có | Không |
| `public` | Có | Có | Có | Có |

Nếu không ghi modifier cho field hoặc method trong class, C# mặc định là `private`. Tuy vậy, ghi rõ `private` giúp code dễ đọc ngay khi lướt qua.

## Đóng gói bằng `private` và mở cổng qua `public`

Nếu để `public int Gold`, bất kỳ script nào trong game cũng có thể viết `player.Gold = -500`. Cách làm an toàn là giữ field `private` và chỉ mở các method `public` có kiểm tra ràng buộc.

```csharp
PlayerWallet wallet = new PlayerWallet();

wallet.AddGold(50);
Console.WriteLine(wallet.GetGold());   // 150

bool paid = wallet.SpendGold(400);
Console.WriteLine(paid);               // False
Console.WriteLine(wallet.GetGold());   // 150

class PlayerWallet
{
    private int gold = 100;

    public int GetGold() => gold;

    public void AddGold(int amount)
    {
        if (amount > 0)
        {
            gold += amount;
        }
    }

    public bool SpendGold(int amount)
    {
        if (amount <= 0 || amount > gold)
        {
            return false;
        }

        gold -= amount;
        return true;
    }
}
```

Khi code ngoài cố truy cập `wallet.gold`, trình biên dịch chặn ngay với lỗi CS0122. Đây là hàng rào bảo vệ để mọi thay đổi trạng thái phải đi qua đúng luật của class.

## `protected`: chia sẻ riêng cho class con

`protected` đóng kín với thế giới bên ngoài như `private`, nhưng cho phép class kế thừa (xem trang [kế thừa](/docs/csharp/ke-thua)) đọc và sửa.

```csharp
Boss boss = new Boss();
boss.Enrage(); // Boss nổi giận! Máu còn 250

class Enemy
{
    protected int hp = 500;
}

class Boss : Enemy
{
    public void Enrage()
    {
        hp /= 2;
        Console.WriteLine($"Boss nổi giận! Máu còn {hp}");
    }
}
```

Code bên ngoài gọi `boss.hp = 0` vẫn bị CS0122 chặn, nhưng `Boss` tự điều chỉnh `hp` của nó bình thường.

## Trong Unity: `[SerializeField] private` thay vì `public`

Thói quen phổ biến của người mới làm Unity là khai báo `public float moveSpeed = 5f;` chỉ để biến hiện lên Inspector cho dễ chỉnh. Cái giá phải trả là mọi script khác trong project đều tự do gán lại `moveSpeed`, làm mất kiểm soát khi dự án lớn dần.

Chuẩn kỹ thuật trong Unity là giữ field `private` và gắn attribute `[SerializeField]`. Inspector vẫn hiển thị và lưu dữ liệu bình thường, còn code bên ngoài không thể sửa trực tiếp. Nếu script khác cần đọc giá trị, mở thêm một [property](/docs/csharp/property) chỉ đọc.

```csharp
using UnityEngine;

public class PlayerMovement : MonoBehaviour
{
    [SerializeField] private float moveSpeed = 5f;
    [SerializeField] private float jumpForce = 8f;

    public float MoveSpeed => moveSpeed;

    public void ApplySpeedBoost(float multiplier)
    {
        if (multiplier > 0f)
        {
            moveSpeed *= multiplier;
        }
    }
}
```

Quy tắc đơn giản khi viết script mới: mặc định mọi field đều `private` (thêm `[SerializeField]` nếu cần chỉnh ở Inspector), và chỉ để `public` những method hoặc property thực sự là giao tiếp chính thức của component đó.
