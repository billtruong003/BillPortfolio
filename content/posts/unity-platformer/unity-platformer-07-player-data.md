---
title: "Platformer #7: Ba nhân vật, ba cảm giác, một prefab"
date: "2026-09-29"
lang: vi
translationKey: unity-platformer-07-player-data
series: "platformer"
order: 7
excerpt: "Tách 19 con số cảm giác điều khiển ra khỏi motor thành một ScriptableObject. Ba asset cho ba nhân vật: một chạy nhanh nhảy cao, một nặng trượt dài không có double jump. Đổi asset là đổi cả hình lẫn tay cầm."
coverImage: "/images/posts/unity-platformer/07/cover.webp"
category: "unity-dev"
tags: ["Unity", "Unity 6", "Platformer", "ScriptableObject", "Tutorial"]
published: true
featured: false
---

Bộ art CraftPix cho mình tới ba nhân vật lận, mà chỉ đổi mỗi sprite thì hơi phí. Sang bài 7, anh em mình tách toàn bộ 19 con số cảm giác điều khiển ra `ScriptableObject` để dùng đúng một prefab duy nhất nhưng lái thành ba tính cách hoàn toàn khác nhau: Cân bằng, Nhẹ chạy nhanh nhảy cao, và Nặng trượt dài, nhảy thấp, không có double jump.

![Ba nhân vật đứng cạnh nhau trong game: Cân bằng, Nhẹ, Nặng](/images/posts/unity-platformer/07/three-chars.webp)

## Vì sao tách số ra khỏi motor

Hiện tại mọi thông số vẫn đang nằm cứng trên Inspector của `PlayerMotor`. Tới bài 15 game có 3 màn chơi: nhân bản thành 3 nhân vật × 3 màn sẽ đẻ ra 9 bộ số, mỗi lần muốn chỉnh lại tốc độ chạy mà phải mở 9 chỗ gõ tay là rất dễ quên sót. Tách dữ liệu ra `ScriptableObject` asset giúp mọi scene trỏ chung một nguồn duy nhất: sửa asset một lần là tất cả màn tự cập nhật. (Pattern giống asset + `Apply` gọi trong `OnEnable` của series shmup, nhưng ở đây thay đổi trực tiếp game feel như độ trượt khi phanh hay lực bật tường.)

## PlayerData

Tạo `Assets/_Platformer/Scripts/Player/PlayerData.cs`:

```csharp
using UnityEngine;

namespace Platformer.Player
{
    [CreateAssetMenu(menuName = "Platformer/Player Data", fileName = "Player_New")]
    public sealed class PlayerData : ScriptableObject
    {
        [Header("Look")]
        public string displayName = "Runner";
        public RuntimeAnimatorController animator;
        public Sprite portrait;

        [Header("Run")]
        [Min(0f)] public float moveSpeed = 9f;
        [Min(0.01f)] public float accelTime = 0.12f;
        [Min(0.01f)] public float decelTime = 0.08f;
        [Range(0f, 1f)] public float airControl = 0.7f;

        [Header("Jump (design numbers)")]
        [Min(0.1f)] public float jumpHeight = 5.5f;
        [Min(0.05f)] public float timeToApex = 0.4f;
        [Min(1f)] public float fallGravityMultiplier = 1.6f;
        [Range(0f, 1f)] public float jumpCutMultiplier = 0.4f;
        [Min(0f)] public float maxFallSpeed = 32f;

        [Header("Air jumps")]
        [Range(1, 3)] public int maxJumps = 2;
        [Range(0.2f, 1.5f)] public float airJumpHeightScale = 0.85f;

        [Header("Wall")]
        public bool canWallJump = true;
        [Min(0f)] public float wallSlideSpeed = 4f;
        [Range(0.2f, 1.5f)] public float wallJumpHeightScale = 0.9f;
        [Min(0f)] public float wallJumpPush = 10f;
        [Min(0f)] public float wallJumpLock = 0.15f;

        [Header("Forgiveness")]
        [Min(0f)] public float coyoteTime = 0.1f;
        [Min(0f)] public float jumpBufferTime = 0.1f;
        [Min(0f)] public float wallCoyoteTime = 0.1f;

        public float Gravity => 2f * jumpHeight / (timeToApex * timeToApex);
        public float JumpVelocity => Gravity * timeToApex;
    }
}
```

Nhóm **Look** chứa phần hiển thị (tên, Animator Controller, sprite chân dung cho màn chọn nhân vật bài 15). 19 field còn lại giữ đúng tên và giá trị mặc định từ bài 2 tới bài 4; riêng kích thước các hộp dò đất và tường giữ lại trên motor vì chúng phụ thuộc collider mà cả ba nhân vật đều dùng chung. `[CreateAssetMenu]` thêm lệnh tạo asset vào menu Create của Project window, còn `Gravity` và `JumpVelocity` là property tính sẵn (Inspector không hiển thị nhưng code khác và debugger đọc trực tiếp được).

## Tạo ba asset nhân vật

Trong `Assets/_Platformer/ScriptableObjects/Players`, dùng **Create > Platformer > Player Data** tạo ba asset: `Player_Balanced`, `Player_Light` và `Player_Heavy`:

![Project window: thư mục ScriptableObjects/Players chứa Player_Balanced, Player_Heavy, Player_Light](/images/posts/unity-platformer/07/project-players.webp)

`Player_Balanced` giữ nguyên mặc định. Điền `Player_Light` và `Player_Heavy` theo bảng sau (ô không liệt kê giữ mặc định), đồng thời kéo controller tương ứng vào **Animator** và sprite `Idle_0` vào **Portrait**:

| Nhóm | Số | Cân bằng | Nhẹ | Nặng | Với tay người chơi |
|---|---|---|---|---|---|
| Look | Display Name | Cân bằng | Nhẹ | Nặng | tên hiện ở màn chọn |
| Run | Move Speed | 9 | 10.5 | 7.5 | tốc độ tối đa |
| | Accel / Decel Time | 0.12 / 0.08 | 0.08 / 0.06 | 0.20 / 0.15 | Nặng khởi động chậm, dừng chậm |
| | Air Control | 0.7 | 0.9 | 0.5 | đổi hướng giữa không trung dễ hay khó |
| Jump | Jump Height / Time To Apex | 5.5 / 0.4 | 6.5 / 0.42 | 4.5 / 0.33 | cao bao nhiêu, lên đỉnh nhanh hay chậm |
| | Fall Gravity Multiplier | 1.6 | 1.4 | 2.0 | rơi nhanh hơn lên bao nhiêu lần |
| | Jump Cut Multiplier | 0.4 | 0.35 | 0.5 | nhả sớm thì cú nhảy mất bao nhiêu đà |
| | Max Fall Speed | 32 | 30 | 36 | tốc độ rơi tối đa |
| Air jumps | Max Jumps | 2 | 2 | **1** | Nặng không có double jump |
| | Air Jump Height Scale | 0.85 | 1.0 | 0.85 | cú thứ hai cao bằng mấy phần cú đầu |
| Wall | Wall Slide Speed | 4 | 8 | 2.5 | Nhẹ bám tường kém, Nặng bám tốt |
| | Wall Jump Height Scale | 0.9 | 0.8 | 1.0 | cú bật tường cao bao nhiêu |
| | Wall Jump Push / Lock | 10 / 0.15 | 8 / 0.12 | 12 / 0.20 | lực hất ra khỏi tường, thời gian khoá hướng |
| Forgiveness | Coyote / Buffer / Wall Coyote | 0.1 / 0.1 / 0.1 | 0.12 / 0.12 / 0.08 | 0.08 / 0.1 / 0.12 | mức tha thứ khi bấm sớm, bấm muộn |

![Inspector của Player_Heavy: Display Name Nặng, Animator Player_Char3, Move Speed 7.5, Accel 0.2, Decel 0.15, Air Control 0.5, Jump Height 4.5, Time To Apex 0.33, Fall Gravity Multiplier 2, Max Jumps 1, Wall Slide Speed 2.5, Wall Jump Push 12, Wall Jump Lock 0.2](/images/posts/unity-platformer/07/playerdata-heavy.webp)

Trọng lực tính ra từ công thức tự tách rõ cảm giác: Cân bằng `68.75`, Nhẹ `73.70`, Nặng `82.64 unit/s²`. Kết hợp với `fallGravityMultiplier = 2.0`, cú nhảy của Nặng vừa thấp vừa rơi dứt khoát.

### Dựng Controller cho Char2 và Char3

Cắt 5 sheet nhiều frame của `Char2` và `Char3` giống bài 6 (`32 × 32`, `Bottom Center`). Để clip mới không rơi nhầm vào `Player_Char1`:
1. Tạo Animator Controller `Player_Char2` trong `Animation/Player/Char2`, tạm kéo vào ô Controller của `Player`.
2. Mở cửa sổ Animation và tạo 7 clip với tên khớp tuyệt đối `Idle`, `Run`, `Jump`, `Fall`, `Double_Jump`, `Wall_Jump`, `Hit` (vì `PlayerAnimator` gọi `Animator.Play` theo đúng tên state).
3. Lặp lại cho `Player_Char3`, sau đó trả ô Controller trên `Player` về `Player_Char1` để Scene view hiện nhân vật mặc định.

## Nối `PlayerData` vào Motor và Animator

### `PlayerMotor.cs`

Thêm field `data`, property `Data`, và gọi `Apply` trong `OnEnable`:

```csharp
[Header("Character")]
[SerializeField] private PlayerData data;
```

```csharp
public PlayerData Data => data;
```

```csharp
private void OnEnable()
{
    moveAction.Enable(); jumpAction.Enable();
    if (data != null) Apply(data);
}

public void Apply(PlayerData d)
{
    data = d;
    moveSpeed = d.moveSpeed; accelTime = d.accelTime; decelTime = d.decelTime; airControl = d.airControl;
    jumpHeight = d.jumpHeight; timeToApex = d.timeToApex; fallGravityMultiplier = d.fallGravityMultiplier;
    jumpCutMultiplier = d.jumpCutMultiplier; maxFallSpeed = d.maxFallSpeed;
    maxJumps = d.maxJumps; airJumpHeightScale = d.airJumpHeightScale;
    canWallJump = d.canWallJump; wallSlideSpeed = d.wallSlideSpeed; wallJumpHeightScale = d.wallJumpHeightScale;
    wallJumpPush = d.wallJumpPush; wallJumpLock = d.wallJumpLock; wallCoyoteTime = d.wallCoyoteTime;
    coyoteTime = d.coyoteTime; jumpBufferTime = d.jumpBufferTime;
}
```

Giữ các field riêng rồi chép qua `Apply` thay vì đọc thẳng `data.*` giúp motor vẫn chạy được trong scene test khi `data == null` và tránh thông số bị đổi giữa chừng một cú nhảy nếu asset bị sửa trong Play mode. Đổi lại, mỗi lần thêm một tham số cảm giác mới cần nhớ cập nhật đủ ba chỗ: `PlayerData`, field motor và `Apply`.

### `PlayerAnimator.cs`

Thêm `ApplyData()` và gọi trong `Awake` để nạp controller từ asset, đặt lại `Current = State.Idle` và phát `IdleHash` để frame `LateUpdate` sau suy lại trạng thái từ đầu:

```csharp
private void Awake()
{
    animator = GetComponent<Animator>();
    sprite = GetComponent<SpriteRenderer>();
    motor = GetComponent<PlayerMotor>();
    ApplyData();
    animator.Play(IdleHash);
}

public void ApplyData()
{
    var d = motor != null ? motor.Data : null;
    if (d != null && d.animator != null && animator.runtimeAnimatorController != d.animator)
    {
        animator.runtimeAnimatorController = d.animator;
        Current = State.Idle;
        animator.Play(IdleHash, 0, 0f);
    }
}
```

Kéo `Player_Balanced` vào ô **Data** trên `Player` nhé. Kinh nghiệm nhỏ cho anh em: nếu đổi asset nhân vật rồi bấm Play mà thấy không khác gì cả, chỗ đầu tiên cần ngó lại luôn là ô này xem có đang bị bỏ trống `None (Player Data)` hay không nha:

![Inspector Player Motor: nhóm Character với Data là Player_Balanced, bên dưới là các field Run, Jump như cũ](/images/posts/unity-platformer/07/motor-data-field.webp)

## Prefab dùng chung và đổi nhân vật lúc chạy

Kéo `Player` từ Hierarchy thả vào `Assets/_Platformer/Prefabs` để biến thành prefab dùng chung cho mọi màn chơi (object trong scene chuyển sang biểu tượng màu xanh). Từ đây collider, Rigidbody, motor và animator đều nằm gọn trong prefab, sửa một chỗ là mọi màn cùng cập nhật; nhân vật nào ra sân chỉ phụ thuộc đúng vào ô Data:

![Hierarchy: Player có biểu tượng xanh của prefab](/images/posts/unity-platformer/07/hierarchy-prefab.webp)

![Inspector: dòng Prefab Player với các nút Overrides, Select, Open](/images/posts/unity-platformer/07/prefab-inspector.webp)

Hai hàm `Apply` và `ApplyData` gọi được bất cứ lúc nào lúc runtime mà không cần load lại scene (màn chọn nhân vật bài 15 dùng đúng hai dòng này):

```csharp
motor.Apply(lightData);
playerAnimator.ApplyData();
```

## Đo thực tế ba nhân vật trên cùng một kịch bản

Cho cả ba chạy cùng kịch bản: chạy 1 giây, nhả phím, đứng yên rồi nhảy giữ hết cỡ:

![Hai đồ thị: vận tốc sau khi thả phím, Nặng giảm chậm nhất trượt 0.49; độ cao cú nhảy, Nhẹ 6.19, Cân bằng 5.23, Nặng 4.23](/images/posts/unity-platformer/07/three-chars-graphs.webp)

| Thông số đo | Cân bằng | Nhẹ | Nặng |
|---|---|---|---|
| Tốc độ tối đa | 9.00 | 10.50 | 7.50 |
| Trượt sau khi thả | 0.27 u trong 0.08 s | 0.21 u trong 0.06 s | 0.49 u trong 0.16 s |
| Độ cao nhảy | 5.23 | 6.19 | 4.23 |
| Thời gian trên không | 0.72 s | 0.78 s | 0.56 s |

Mọi độ cao đo được đều hụt đúng nửa bước vật lý như bài 3 (`6.5 -> 6.19`, `4.5 -> 4.23`). Khác biệt rõ nhất nằm ở cách vượt màn: Nặng mất double jump (`maxJumps = 1`) và nhảy chỉ đạt `4.23 < 5` nên không lên thẳng bệ 1 được, nhưng bù lại bám tường (`2.5 unit/s`) và bật tường (`12 unit/s`, lock `0.2 s`) mạnh nhất, leo khe cuối phòng rất nhàn. Ngược lại, Nhẹ trượt tường nhanh (`8 unit/s`) nhưng áp đảo bằng độ cao `6.19` và double jump cao bằng 100% cú đầu.

## Kiểm tra

- `Player_Balanced`: chạy khớp cuối bài 6.
- Đổi sang `Player_Light`: sprite vàng, tốc độ cao, nhảy vượt hẳn mặt bệ 1.
- Đổi sang `Player_Heavy`: con cáo, trượt rõ khi phanh, bấm nhảy lần hai trên không vô tác dụng, nhảy sát bệ 1 không tới (`4.23 < 5`), nhưng vào khe leo bật tường rất chắc.

Prefab nhân vật giờ vừa gọn vừa đổi tính cách trong một nốt nhạc rồi. Sang bài 8, anh em mình cho căn phòng có độ nguy hiểm thật sự: thêm bẫy, checkpoint và chuỗi chết/hồi sinh `0.8 s` không cần load lại scene kèm `1.2 s` bất tử chống vòng lặp chết nhé.
