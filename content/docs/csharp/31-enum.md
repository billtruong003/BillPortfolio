---
title: "Enum trong C#"
description: "Khai báo enum cho trạng thái cố định, kết hợp với switch expression, kiểm soát giá trị số nguyên khi serialize và dùng [Flags] enum cho trạng thái kết hợp trong Unity."
section: "Hướng đối tượng"
order: 31
tags: ["enum", "Flags", "switch", "trạng thái", "state"]
---

Enum (enumeration) định nghĩa một tập hữu hạn các hằng số có tên rõ ràng. Dùng `PlayerState.Running` thay cho chuỗi `"running"` hay con số `1` giúp trình biên dịch bắt ngay lỗi gõ nhầm, editor gợi ý tự động và không bao giờ phải đoán số `3` nghĩa là gì sau vài tháng quay lại đọc code.

## Khai báo enum và dùng với `switch`

Enum không so sánh trực tiếp với chuỗi (`state == "Running"` báo CS0019), mà luôn so với các giá trị thuộc chính kiểu enum đó. Khi đặt trong file top-level statements, khai báo `enum` nằm ở cuối file sau phần code chạy để tránh CS8803.

Enum kết hợp rất gọn với [switch](/docs/csharp/switch) expression:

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

Mặc định, mỗi thành viên enum tương ứng một số `int` tăng dần từ `0` (`Idle = 0`, `Running = 1`, ...). Bạn có thể [ép kiểu](/docs/csharp/ep-kieu) qua lại giữa enum và `int`, hoặc gán số tường minh ngay khi khai báo.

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

**Lưu ý thực chiến khi lưu game và làm Unity Prefab:** Unity lưu field enum vào file scene/prefab dưới dạng số nguyên bên dưới, không lưu tên chữ. Nếu bạn có `Idle = 0, Running = 1, Dead = 2` rồi sau này chèn `Crouching` vào giữa `Idle` và `Running`, mọi Prefab cũ từng chọn `Dead` (số 2) sẽ đột ngột biến thành `Running` hoặc lệch sang giá trị sai. Quy tắc an toàn là luôn thêm phần tử mới vào cuối enum, hoặc gán số nguyên cố định ngay từ đầu.

## `[Flags]` enum: kết hợp nhiều trạng thái cùng lúc

Một nhân vật không thể vừa `Idle` vừa `Running`, nhưng hoàn toàn có thể vừa bị trúng độc, vừa bị thiêu đốt, vừa bị làm choáng. Thay vì khai báo 5 biến `bool` rời rạc, hãy dùng enum gắn `[Flags]` với các giá trị là lũy thừa của 2 (`1 << 0`, `1 << 1`, `1 << 2`, ...).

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
- Kiểm tra cờ bằng `HasFlag(...)` cho dễ đọc, hoặc dùng phép bit `(status & StatusEffect.Stunned) != 0` trong các vòng lặp nóng như `Update()` của Unity để tránh boxing ở một số bản runtime cũ.

## Trong Unity Inspector

Field kiểu enum bình thường (`[SerializeField] private Rarity itemRarity;`) hiển thị trong Inspector thành dropdown chọn một giá trị. Với `[Flags]` enum, Unity tự động hiển thị thành **multi-select dropdown** (có sẵn nút `Nothing` và `Everything`), rất tiện để designer cấu hình nhóm kháng hiệu ứng hay nhóm mục tiêu cho kỹ năng mà không cần viết custom editor.
