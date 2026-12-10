---
title: "Access modifier trong C#: public, private, protected"
description: "Phạm vi truy cập của public, private, protected, internal trong C#, nguyên tắc đóng gói dữ liệu và cách dùng [SerializeField] private thay cho field public trong Unity."
section: "Hướng đối tượng"
order: 27
tags: ["access modifier", "public", "private", "protected", "SerializeField"]
---

Lúc dự án mới có vài file, để biến `public` hết thấy cũng tiện. Nhưng tới lúc game lớn dần, đột nhiên thấy số vàng của người chơi bị âm mà không biết script nào vừa sửa nó, lúc đó mới thấy giá trị của access modifier.

Access modifier quyết định phần code nào được phép đọc, ghi hoặc gọi một field, method hay class. Khoanh vùng truy cập chặt ngay từ đầu giúp anh em lần ra bug rất nhanh, vì chỉ cần kiểm tra đúng vài method được phép chạm vào biến đó thay vì lục tung cả project.

## Bảng phạm vi truy cập

| Modifier | Trong cùng class | Class con | Cùng assembly (project) | Mọi nơi |
|---|---|---|---|---|
| `private` | Có | Không | Không | Không |
| `protected` | Có | Có | Không | Không |
| `internal` | Có | Nếu cùng assembly | Có | Không |
| `public` | Có | Có | Có | Có |

Nếu không ghi modifier cho field hoặc method trong class, C# mặc định là `private`. Tuy nhiên mình vẫn khuyên các bạn ghi rõ `private` ra cho dễ đọc ngay khi lướt qua file.

## Đóng gói bằng `private` và mở cổng qua `public`

Nếu để `public int Gold`, bất kỳ script nào trong game cũng có thể gõ `player.Gold = -500`. Cách làm an toàn là giữ field `private` bên trong, chỉ mở các method `public` có kiểm tra điều kiện đàng hoàng:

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

Khi code ngoài cố đụng trực tiếp vào `wallet.gold`, trình biên dịch chặn ngay bằng lỗi CS0122. Có hàng rào này rồi thì mọi thay đổi trạng thái bắt buộc phải đi qua đúng luật mà class quy định.

## `protected`: chia sẻ riêng cho class con

`protected` đóng kín với bên ngoài y như `private`, nhưng mở cửa riêng cho class kế thừa (xem ở trang [kế thừa](/docs/csharp/ke-thua)) đọc và sửa:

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

Bên ngoài gọi `boss.hp = 0` vẫn bị CS0122 chặn lại, còn bên trong `Boss` vẫn tự chỉnh `hp` của nó bình thường.

## Trong Unity: `[SerializeField] private` thay vì `public`

Một thói quen cực kỳ phổ biến của anh em mới làm Unity là khai báo `public float moveSpeed = 5f;` chỉ để biến hiện ra trên Inspector cho dễ chỉnh. Cái giá phải trả là mọi script khác trong project đều tự do gán đè `moveSpeed`, rất dễ loạn khi nhiều người cùng làm.

Cách viết chuẩn trong Unity là giữ field `private` và gắn thêm attribute `[SerializeField]`. Inspector vẫn hiển thị và lưu dữ liệu bình thường, còn code bên ngoài không sửa bừa được. Nếu script khác cần đọc giá trị, mở thêm một [property](/docs/csharp/property) chỉ đọc là đẹp:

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

Mình hay giữ một nguyên tắc đơn giản khi viết script mới: mặc định mọi field đều `private` (thêm `[SerializeField]` nếu cần chỉnh ngoài Inspector), và chỉ để `public` những method hay property thật sự là đầu mối giao tiếp chính thức của component đó nha.
