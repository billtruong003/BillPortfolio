---
title: "Enum trong C#"
description: "Khai báo enum cho trạng thái cố định, kết hợp với switch expression, kiểm soát giá trị số nguyên khi serialize và dùng [Flags] enum cho trạng thái kết hợp trong Unity."
section: "Hướng đối tượng"
order: 31
tags: ["enum", "Flags", "switch", "trạng thái", "state"]
---

Anh em có bao giờ mở lại code cũ của chính mình sau vài tháng rồi ngồi đoán xem `state == 3` hồi đó là đang nhảy hay đang chết chưa? **Enum** (enumeration) sinh ra để dẹp gọn chuyện đó. Nó định nghĩa một tập hữu hạn các hằng số có tên rõ ràng như `PlayerState.Running` thay cho chuỗi `"running"` hay con số `1`, vừa được trình biên dịch bắt ngay lỗi gõ sai, vừa có editor gợi ý tự động.

## Khai báo enum và dùng với `switch`

Enum không so sánh trực tiếp với chuỗi (`state == "Running"` sẽ báo CS0019), mà luôn so với giá trị thuộc chính kiểu enum đó. Khi viết trong file top-level statements, các bạn nhớ đặt khai báo `enum` ở cuối file sau phần code chạy để tránh lỗi CS8803 nha.

Enum đi chung với [switch](/docs/csharp/switch) expression nhìn cực kỳ gọn:

```csharp
PlayerState state = PlayerState.Running;

float speed = state switch
{
    PlayerState.Idle => 0f,
    PlayerState.Running => 6f,
    PlayerState.Jumping => 4f,
    PlayerState.Dead => 0f,
    _ => 0f
};

Console.WriteLine($"{state}: tốc độ {speed}"); // Running: tốc độ 6

enum PlayerState
{
    Idle,
    Running,
    Jumping,
    Dead
}
```

## Giá trị số nguyên bên dưới và bẫy serialization

Mặc định, mỗi thành viên enum ứng với một số `int` tăng dần từ `0` (`Idle = 0`, `Running = 1`, ...). Bạn có thể [ép kiểu](/docs/csharp/ep-kieu) qua lại giữa enum và `int`, hoặc gán số tường minh ngay lúc khai báo:

```csharp
Rarity rarity = Rarity.Epic;
int sellPrice = 10 * (int)rarity;
Console.WriteLine($"{rarity}: {sellPrice} vàng"); // Epic: 250 vàng

enum Rarity
{
    Common = 1,
    Rare = 5,
    Epic = 25,
    Legendary = 100
}
```

**Lưu ý thực chiến khi lưu game và làm Unity Prefab:** Unity lưu field enum vào file scene/prefab dưới dạng số nguyên bên dưới, không lưu tên chữ. Nếu ban đầu bạn có `Idle = 0, Running = 1, Dead = 2`, rồi vài tuần sau tiện tay chèn `Crouching` vào giữa `Idle` và `Running`, thì mọi Prefab cũ từng chọn `Dead` (số 2) sẽ tự nhiên lệch sang giá trị khác. Cách an toàn là luôn thêm phần tử mới vào cuối enum, hoặc gán số nguyên cố định ngay từ đầu.

## `[Flags]` enum: kết hợp nhiều trạng thái cùng lúc

Một nhân vật không thể vừa `Idle` vừa `Running`, nhưng hoàn toàn có thể vừa dính độc, vừa bị cháy, vừa bị choáng cùng lúc. Thay vì khai báo 5 biến `bool` rời rạc, anh em dùng enum gắn `[Flags]` với các giá trị là lũy thừa của 2 (`1 << 0`, `1 << 1`, `1 << 2`, ...):

```csharp
StatusEffect status = StatusEffect.Poisoned | StatusEffect.Burned;

Console.WriteLine(status);                             // Poisoned, Burned
Console.WriteLine(status.HasFlag(StatusEffect.Burned)); // True

// Thêm hiệu ứng
status |= StatusEffect.Stunned;

// Gỡ hiệu ứng
status &= ~StatusEffect.Poisoned;

bool isStunned = (status & StatusEffect.Stunned) != 0;
Console.WriteLine($"{status} | Stunned: {isStunned}"); // Burned, Stunned | Stunned: True

[Flags]
enum StatusEffect
{
    None = 0,
    Poisoned = 1 << 0, // 1
    Burned = 1 << 1,   // 2
    Stunned = 1 << 2,  // 4
    Frozen = 1 << 3    // 8
}
```

- Ghép nhiều cờ bằng toán tử OR bit (`|`).
- Gỡ cờ bằng `&= ~Flag`.
- Kiểm tra cờ bằng `HasFlag(...)` cho dễ đọc, hoặc dùng phép bit `(status & StatusEffect.Stunned) != 0` trong mấy vòng lặp nóng như `Update()` của Unity để tránh boxing ở một số bản runtime cũ.

## Trong Unity Inspector

Field kiểu enum bình thường (`[SerializeField] private Rarity itemRarity;`) sẽ hiện trên Inspector thành dropdown chọn một giá trị. Còn với `[Flags]` enum, Unity tự động đổi nó thành **multi-select dropdown** (có sẵn nút `Nothing` và `Everything`), cực kỳ tiện để game designer cấu hình nhóm kháng hiệu ứng hay nhóm mục tiêu cho kỹ năng mà không phải viết thêm custom editor nào cả.
