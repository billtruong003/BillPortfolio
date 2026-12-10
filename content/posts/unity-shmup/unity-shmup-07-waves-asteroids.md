---
title: "Shmup #7: Wave Spawner bằng Coroutine và thiên thạch"
date: "2026-09-20"
updated: "2026-09-14"
lang: vi
translationKey: unity-shmup-07-waves-asteroids
series: "shmup"
order: 7
excerpt: "Xây dựng WaveSet, viết WaveSpawner dùng coroutine tái sử dụng PrefabPool, rồi thêm thiên thạch chỉ bằng mở rộng EnemyData."
coverImage: "/images/posts/unity-shmup/07/cover.webp"
category: "unity-dev"
tags: ["Unity", "Unity 6", "Shmup", "Tutorial"]
published: true
featured: false
---

Ok anh em, không vòng vo nữa, bắt đầu luôn nhé! Địch đã có từ bài 6, hôm nay mình viết `WaveSpawner` bằng Coroutine để thả từng đợt từ pool rồi thêm thiên thạch chỉ bằng dữ liệu.

## Mô tả wave bằng timeline

Lưu scene bài 6 thành `SEU_07_Waves` nha. Thay vì đặt tay từng con, ta mô tả đợt địch bằng lịch thời gian. Ví dụ một wave đặt `initialDelay = 1`, `count = 3`, `interval = 0.8`, `delayAfter = 2`:

- **1.0 s**: Spawn #1
- **1.8 s**: Spawn #2 (sau 0.8 s)
- **2.6 s**: Spawn #3 (sau 0.8 s)
- **4.6 s**: Bắt đầu wave tiếp theo (sau 2.0 s nghỉ `delayAfter`)

Chốt nhanh hai quy ước ngay từ đầu để code không bị nhập nhằng:

- `interval` chỉ tính **giữa hai lần spawn**; tới con cuối cùng của wave thì không chờ thêm `interval` nữa mà chuyển thẳng sang `delayAfter`.
- Một wave coi như xong ngay khi spawn đủ số lượng, không chờ người chơi bắn sạch hết địch trên màn hình (mốc thời gian thực tế có thể xê dịch vài mili giây do làm tròn theo frame).

## Dữ liệu lịch WaveSet

| Field | Ý nghĩa | Ví dụ |
|---|---|---|
| `enemy` | Loại địch trong đợt | InsectBasic |
| `count` | Tổng số lượng spawn | 3 |
| `interval` | Giây giữa hai lần spawn | 0.8 |
| `delayAfter` | Giây nghỉ sau lần spawn cuối | 2 |
| `loop` | Lặp lại toàn bộ danh sách | Tắt khi test 1 vòng |

**Assets/_ShootEmUp/Scripts/Data/WaveSet.cs**

```csharp
using System;
using UnityEngine;

namespace ShootEmUp.Data
{
    [CreateAssetMenu(menuName = "ShootEmUp/Wave Set", fileName = "Waves_New")]
    public sealed class WaveSet : ScriptableObject
    {
        [Serializable]
        public struct Wave
        {
            public EnemyData enemy;
            [Min(1)] public int count;
            [Tooltip("Seconds between two spawns inside this wave.")]
            [Min(0f)] public float interval;
            [Tooltip("Seconds to wait after the last spawn of this wave before the next wave starts.")]
            [Min(0f)] public float delayAfter;
        }

        public Wave[] waves = Array.Empty<Wave>();

        [Tooltip("Start again from the first wave when the last one is done.")]
        public bool loop = true;
    }
}
```

Struct `Wave` bắt buộc phải gắn `[Serializable]` thì Unity mới chịu hiện các phần tử mảng lên Inspector nha. Giờ tạo asset **Waves_Level1** trong `ScriptableObjects/Waves`, mới test thì chỉ cần điền 1 wave như bảng trên rồi tắt `Loop` cho dễ quan sát:

![WaveSet với một wave duy nhất](/images/posts/unity-shmup/07/waves_02_waveset-inspector.webp)

## Viết WaveSpawner bằng Coroutine

Hàm C# bình thường chạy một lèo xong trong đúng một frame, nên bạn không thể bảo nó dừng chờ 0.8 giây mà không làm treo cả game. Coroutine vẫn chạy trên luồng chính, nhưng hay ở chỗ nó được phép tạm nghỉ ngay dòng `yield return` rồi tự chạy tiếp ở frame đủ điều kiện (`WaitForSeconds` tính theo thời gian game).

**Assets/_ShootEmUp/Scripts/Enemies/WaveSpawner.cs**

```csharp
using System.Collections;
using BillLab.Common.Pooling;
using ShootEmUp.Core;
using ShootEmUp.Data;
using UnityEngine;

namespace ShootEmUp.Enemies
{
    public sealed class WaveSpawner : MonoBehaviour
    {
        [Tooltip("Pool of the generic enemy prefab.")]
        [SerializeField] private PrefabPool enemyPool;

        [Tooltip("Which waves to play, in order.")]
        [SerializeField] private WaveSet waveSet;

        [Tooltip("How far above the visible top edge enemies appear.")]
        [SerializeField] private float spawnMargin = 1.5f;

        [Tooltip("Keep spawns this far from the left/right edges so big asteroids are not half off-screen.")]
        [SerializeField] private float horizontalPadding = 1f;

        [Tooltip("Seconds before the first wave, so the player can get ready.")]
        [SerializeField] private float initialDelay = 1f;

        private Coroutine running;

        private void OnEnable()
        {
            running = StartCoroutine(Run());
        }

        private void OnDisable()
        {
            if (running != null) StopCoroutine(running);
        }

        private IEnumerator Run()
        {
            if (waveSet == null || waveSet.waves == null || waveSet.waves.Length == 0) yield break;
            yield return new WaitForSeconds(initialDelay);

            do
            {
                foreach (var wave in waveSet.waves)
                {
                    if (wave.enemy == null || wave.count < 1) continue;
                    for (var i = 0; i < wave.count; i++)
                    {
                        Spawn(wave.enemy);
                        if (i + 1 < wave.count) yield return new WaitForSeconds(Mathf.Max(0f, wave.interval));
                    }

                    yield return new WaitForSeconds(wave.delayAfter);
                }
                yield return null;
            }
            while (waveSet.loop);
        }

        private void Spawn(EnemyData data)
        {
            var bounds = ScreenBounds.Get();
            var x = Random.Range(bounds.xMin + horizontalPadding, bounds.xMax - horizontalPadding);
            var position = new Vector3(x, bounds.yMax + spawnMargin, 0f);

            var enemy = enemyPool.Get(position, Quaternion.identity);
            enemy.GetComponent<Enemy>().Apply(data);
        }
    }
}
```

- `if (i + 1 < wave.count)` tránh chờ thừa một `interval` sau con cuối cùng.
- `OnDisable` gọi `StopCoroutine`, để bài 8 chỉ cần `enabled = false` là dừng spawner (bật lại chạy từ đầu).
- Thoát sớm ở đầu `Run` và `yield return null` cuối `do…while` chặn vòng lặp vô hạn làm treo Editor nếu lỡ để `waveSet` rỗng hoặc đặt `interval = delayAfter = 0`.

## Tái sử dụng PrefabPool cho địch

Xóa ba con địch đặt tay từ bài 5 đi nhé. Tạo Empty **EnemyPool**, gắn lại `PrefabPool` từ `_Common` (không sửa một dòng code nào, thấy tách `_Common` hồi bài 4 tiện chưa!), cấu hình `Prefab = Enemy_Insect`, `Prewarm = 15`, `Max Size = 60`:

![PrefabPool cấu hình cho địch](/images/posts/unity-shmup/07/waves_05_enemypool-inspector.webp)

Tạo Empty **WaveSpawner**, gắn `WaveSpawner`:

![WaveSpawner trước khi nối reference](/images/posts/unity-shmup/07/waves_03_spawner-before-wire.webp)

Kéo `EnemyPool` (từ Hierarchy) và `Waves_Level1` (từ Project) vào hai ô tương ứng. Đặt `Initial Delay = 1`, `Spawn Margin = 1.5`, `Horizontal Padding = 1` để lát mấy cục thiên thạch bự không bị sinh ra lòi nửa người ngoài mép ngang:

![WaveSpawner sau khi nối đủ](/images/posts/unity-shmup/07/waves_04_spawner-after-wire.webp)

Bấm Play test gọn trước khi mở rộng thêm nha: đúng 3 con bay ra rồi dừng vì `Loop` đang tắt. Thử bỏ tick component `WaveSpawner` giữa chừng xem: sẽ không có con mới sinh thêm, còn mấy con đang bay vẫn bay nốt bình thường.

![Địch trong Hierarchy lúc wave đang chạy](/images/posts/unity-shmup/07/waves_06_hierarchy-in-play.webp)

## Thêm thiên thạch bằng dữ liệu thay vì class mới

Chép đè `EnemyData.cs`, `Enemy.cs` và `EnemyMover.cs` từ gói bài 7 (thêm `colliderRadius` và `rotationSpeed` rồi áp dụng trong `Apply`). Không cần tạo class `Asteroid` riêng vì mọi khác biệt giữa bọ và thiên thạch đều chỉnh bằng thông số được.

Tạo thêm ba `EnemyData` mới (giữ `Rotation Speed = 0` cho hai loại bọ):

| Asset | HP | Speed | Radius ở scale 1 | Rotation °/s | Score |
|---|---|---|---|---|---|
| Asteroid_Small | 1 | 4 | 0.4 | 90 | 5 |
| Asteroid_Medium | 3 | 2.5 | 0.55 | 45 | 15 |
| Asteroid_Large | 6 | 1.5 | 0.85 | 20 | 40 |

![EnemyData của thiên thạch](/images/posts/unity-shmup/07/waves_01_asteroid-data.webp)

Nếu sprite của bạn kích thước hay scale khác mẫu thì nhớ mở Scene view đo lại `colliderRadius` cho vừa vặn nha. Anh em cũng có thể đổi tên prefab `Enemy_Insect` thành `Enemy_Generic` ngay trong Project window cho đúng vai trò mới (Unity tự giữ nguyên mọi reference).

## Cấu hình lịch sáu wave

Cập nhật `Waves_Level1` theo bảng sau, test trọn một vòng thấy ổn hết rồi hãy bật `Loop`:

| Wave | Enemy | Count | Interval | Delay After |
|---|---|---|---|---|
| 1 | InsectBasic | 4 | 0.8 | 2 |
| 2 | Asteroid_Small | 6 | 0.5 | 2 |
| 3 | InsectFast | 4 | 0.6 | 2 |
| 4 | Asteroid_Medium | 3 | 1.0 | 2 |
| 5 | InsectBasic | 5 | 0.5 | 0.5 |
| 6 | Asteroid_Large | 1 | 0.8 | 3 |

Mỗi dòng chứa một `EnemyData`; muốn ghép hai loại ra sát rạt nhau thì chỉ việc đặt `delayAfter = 0` ở dòng trước (như wave 5 mình để `0.5` để nối nhanh sang cục thiên thạch khổng lồ ở wave 6).

![Lịch sáu wave đang chạy](/images/posts/unity-shmup/07/waves_07_waves.webp)

## Mã nguồn chặng này

[Tải script bài 7](/downloads/shmup/lesson-07.zip). Gói chỉ gồm code và assembly definition (không kèm scene, prefab hay sprite). Nâng cấp thì chép đè file cùng đường dẫn.

Địch và thiên thạch đã tràn xuống theo wave rồi, sang bài 8 dựng HUD, Game Over và Restart nha: [Shmup #8](/lab/unity-shmup-08-hud-game-loop).
