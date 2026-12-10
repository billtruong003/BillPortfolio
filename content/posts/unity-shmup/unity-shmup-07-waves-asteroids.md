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

## Mô tả wave bằng timeline

Thay vì đặt tay ba con địch trong scene, ta mô tả đợt địch bằng lịch thời gian. Lưu scene bài 6 thành `SEU_07_Waves`. Ví dụ một wave có `initialDelay = 1`, `count = 3`, `interval = 0.8`, `delayAfter = 2`:

- **1.0 s**: Spawn #1
- **1.8 s**: Spawn #2 (sau 0.8 s)
- **2.6 s**: Spawn #3 (sau 0.8 s)
- **4.6 s**: Bắt đầu wave tiếp theo (sau 2.0 s nghỉ `delayAfter`)

Hai quy ước cần chốt từ đầu:

- `interval` chỉ nằm **giữa hai lần spawn**; sau con cuối cùng không chờ thêm `interval` mà chuyển thẳng sang `delayAfter`.
- Một wave kết thúc ngay khi spawn đủ số lượng, không chờ người chơi diệt hết địch (các mốc thời gian thực tế có thể lệch vài mili giây do làm tròn theo frame).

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

Struct `Wave` bắt buộc có `[Serializable]` để Unity hiển thị các phần tử mảng trong Inspector. Tạo asset **Waves_Level1** trong `ScriptableObjects/Waves`, trước mắt chỉ điền 1 wave như bảng trên và tắt `Loop`:

![WaveSet với một wave duy nhất](/images/posts/unity-shmup/07/waves_02_waveset-inspector.webp)

## Viết WaveSpawner bằng Coroutine

Hàm thông thường chạy trọn trong một frame, nên không thể dừng chờ 0.8 giây mà không đóng băng game. Coroutine chạy trên luồng chính nhưng được phép tạm dừng tại `yield return` và tiếp tục ở frame thỏa điều kiện (`WaitForSeconds` tính theo thời gian game).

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

- `if (i + 1 < wave.count)` ngăn chờ thừa một `interval` sau con cuối cùng.
- `OnDisable` gọi `StopCoroutine`, nhờ đó bài 8 có thể tắt spawner bằng `enabled = false` (bật lại sẽ chạy lịch từ đầu).
- Điều kiện thoát sớm ở đầu `Run` và `yield return null` ở cuối `do…while` tránh vòng lặp vô hạn làm treo Editor khi `waveSet` rỗng hoặc mọi wave có `interval = delayAfter = 0`.

## Tái sử dụng PrefabPool cho địch

Xóa ba con địch đặt tay từ bài 5. Tạo Empty **EnemyPool**, gắn `PrefabPool` (từ `_Common`, không cần sửa một dòng code nào), cấu hình `Prefab = Enemy_Insect`, `Prewarm = 15`, `Max Size = 60`:

![PrefabPool cấu hình cho địch](/images/posts/unity-shmup/07/waves_05_enemypool-inspector.webp)

Tạo Empty **WaveSpawner**, gắn `WaveSpawner`:

![WaveSpawner trước khi nối reference](/images/posts/unity-shmup/07/waves_03_spawner-before-wire.webp)

Kéo `EnemyPool` (từ Hierarchy) và `Waves_Level1` (từ Project) vào hai ô tương ứng. Đặt `Initial Delay = 1`, `Spawn Margin = 1.5`, `Horizontal Padding = 1` (tránh thiên thạch lớn xuất hiện lòi nửa người ngoài mép ngang):

![WaveSpawner sau khi nối đủ](/images/posts/unity-shmup/07/waves_04_spawner-after-wire.webp)

Bấm Play và kiểm chứng trước khi mở rộng: đúng 3 con spawn rồi dừng (`Loop` đang tắt). Thử bỏ tick component `WaveSpawner` giữa chừng: không có con mới sinh ra, các con đang bay vẫn bay tiếp.

![Địch trong Hierarchy lúc wave đang chạy](/images/posts/unity-shmup/07/waves_06_hierarchy-in-play.webp)

## Thêm thiên thạch bằng dữ liệu thay vì class mới

Thay `EnemyData.cs`, `Enemy.cs` và `EnemyMover.cs` bằng bản bài 7 trong gói source (thêm `colliderRadius` và `rotationSpeed` rồi áp dụng trong `Apply`). Không cần tạo class `Asteroid` riêng vì toàn bộ khác biệt giữa bọ và thiên thạch đều biểu diễn được bằng thông số.

Tạo ba `EnemyData` mới (giữ `Rotation Speed = 0` cho hai loại bọ):

| Asset | HP | Speed | Radius ở scale 1 | Rotation °/s | Score |
|---|---|---|---|---|---|
| Asteroid_Small | 1 | 4 | 0.4 | 90 | 5 |
| Asteroid_Medium | 3 | 2.5 | 0.55 | 45 | 15 |
| Asteroid_Large | 6 | 1.5 | 0.85 | 20 | 40 |

![EnemyData của thiên thạch](/images/posts/unity-shmup/07/waves_01_asteroid-data.webp)

Chỉnh lại `colliderRadius` theo Scene view nếu sprite của bạn khác kích thước/scale. Có thể đổi tên prefab `Enemy_Insect` thành `Enemy_Generic` trong Project window để đúng vai trò (Unity tự giữ reference).

## Cấu hình lịch sáu wave

Cập nhật `Waves_Level1` theo bảng sau rồi bật `Loop` sau khi đã kiểm tra trọn một vòng:

| Wave | Enemy | Count | Interval | Delay After |
|---|---|---|---|---|
| 1 | InsectBasic | 4 | 0.8 | 2 |
| 2 | Asteroid_Small | 6 | 0.5 | 2 |
| 3 | InsectFast | 4 | 0.6 | 2 |
| 4 | Asteroid_Medium | 3 | 1.0 | 2 |
| 5 | InsectBasic | 5 | 0.5 | 0.5 |
| 6 | Asteroid_Large | 1 | 0.8 | 3 |

Mỗi dòng chứa một `EnemyData`; muốn ghép hai loại sát nhau thì đặt `delayAfter = 0` ở dòng trước (như wave 5 dùng `0.5` để nối nhanh sang thiên thạch lớn ở wave 6).

![Lịch sáu wave đang chạy](/images/posts/unity-shmup/07/waves_07_waves.webp)

## Mã nguồn chặng này

[Tải script bài 7](/downloads/shmup/lesson-07.zip). Gói chỉ gồm code và assembly definition (không kèm scene, prefab hay sprite). Nâng cấp từ bài trước thì chép đè file cùng đường dẫn.

Tiếp theo: [Shmup #8](/lab/unity-shmup-08-hud-game-loop).
