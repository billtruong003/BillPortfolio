---
title: "Shmup #8: Vòng lặp ván chơi, HUD, Game Over và Restart"
date: "2026-09-21"
updated: "2026-09-14"
lang: vi
translationKey: unity-shmup-08-hud-game-loop
series: "shmup"
order: 8
excerpt: "Phân vai Health, GameSession và HudView; nối event điểm số, dừng gameplay khi hết máu và tải lại scene bằng nút Restart."
coverImage: "/images/posts/unity-shmup/08/cover.webp"
category: "unity-dev"
tags: ["Unity", "Unity 6", "Shmup", "Tutorial"]
published: true
featured: false
---

## Ba trạng thái của một ván chơi

Lưu scene bài 7 thành `SEU_08_HUD`. Vòng đời một ván đi qua ba trạng thái:

- **Playing**: nhận input, spawn địch, cộng điểm, bắt đầu với `0` điểm và `3` HP.
- **Game Over**: khóa điều khiển, tắt collider tàu, dừng `WaveSpawner`, hiện bảng kết quả. Đạn và địch còn trên màn hình vẫn bay nốt, điểm số bị chốt.
- **Restart**: tải lại scene hiện tại để bắt đầu ván mới.

Ta **không** dùng `Time.timeScale = 0` cho Game Over vì nó đóng băng cả nền sao lẫn hiệu ứng. Chỉ tắt các `Behaviour` làm thay đổi trạng thái gameplay.

## Phân tách dữ liệu và giao diện

| Thành phần | Dữ liệu sở hữu | Đầu ra |
|---|---|---|
| `Health` | `Current`, `Max`, `IsDead` | `Changed`, `Damaged`, `Died` |
| `Enemy` | `Data` của instance | `Killed` (kèm chính `Enemy`) |
| `GameSession` | `Score`, `IsOver` | `ScoreChanged`, `GameOver` |
| `HudView` | Reference tới widget | Cập nhật Text và Panel |
| `RestartButton` | Thao tác click | Gọi `GameSession.Restart` |

Luồng sự kiện đi một chiều: `Enemy.Health.Died` → `Enemy.Killed` → `GameSession.Score` → `HudView`.

`Health` không biết điểm số, `GameSession` không biết UI, còn `HudView` chỉ lắng nghe để vẽ lại. Nếu xóa toàn bộ Canvas HUD, logic ván chơi vẫn chạy đúng.

Cập nhật `Enemy.cs` từ gói bài 8: khi `Health.Died` bắn (trước lúc trả địch về pool), `Enemy` phát static event `Killed` kèm chính tham chiếu `Enemy` để các hệ thống sau (tính điểm, rơi pickup ở bài 9, nổ ở bài 10) đọc được cả `Data` lẫn vị trí chết. Vì là static event, mọi listener bắt buộc phải gỡ đăng ký trong `OnDisable` để tránh giữ reference của scene cũ sau khi Restart.

## Viết và nối GameSession

**Assets/_ShootEmUp/Scripts/Core/GameSession.cs**

```csharp
using System;
using ShootEmUp.Combat;
using ShootEmUp.Data;
using ShootEmUp.Enemies;
using UnityEngine;
using UnityEngine.SceneManagement;

namespace ShootEmUp.Core
{
    public sealed class GameSession : MonoBehaviour
    {
        [Tooltip("The ship. Its Health decides when the run ends.")]
        [SerializeField] private Health player;

        [Tooltip("Objects switched off on game over (spawner, player controls).")]
        [SerializeField] private Behaviour[] disableOnGameOver;

        public int Score { get; private set; }
        public bool IsOver { get; private set; }

        public event Action<int> ScoreChanged;
        public event Action GameOver;

        private void OnEnable()
        {
            Enemy.Killed += OnEnemyKilled;
            player.Died += OnPlayerDied;
        }

        private void OnDisable()
        {
            Enemy.Killed -= OnEnemyKilled;
            player.Died -= OnPlayerDied;
        }

        public void Restart()
        {
            SceneManager.LoadScene(SceneManager.GetActiveScene().buildIndex);
        }

        private void OnEnemyKilled(Enemy enemy)
        {
            if (IsOver) return;
            Score += enemy.Data.scoreValue;
            ScoreChanged?.Invoke(Score);
        }

        private void OnPlayerDied(Health _)
        {
            if (IsOver) return;
            IsOver = true;
            foreach (var b in disableOnGameOver) b.enabled = false;
            GameOver?.Invoke();
        }
    }
}
```

- Cờ `IsOver` vừa chặn kích hoạt Game Over hai lần, vừa chặn cộng điểm muộn từ những viên đạn đang bay sau khi tàu chết.
- `disableOnGameOver` dùng kiểu `Behaviour[]` thay vì `GameObject[]` để chỉ tắt từng component mà vẫn giữ sprite tàu hiện trên màn hình.

Tạo Empty **GameSession**, gắn script và nối reference:

![GameSession trước khi nối reference](/images/posts/unity-shmup/08/hud_03_gamesession-before-wire.webp)

| Field | Reference |
|---|---|
| Player | `Health` của `Player` |
| Disable On Game Over [0] | `PlayerMovement` |
| [1] | `PlayerShooting` |
| [2] | `WaveSpawner` |
| [3] | `PolygonCollider2D` của `Player` |

![GameSession sau khi nối đủ bốn phần tử](/images/posts/unity-shmup/08/hud_05_gamesession-after-wire.webp)

Đưa collider của tàu vào danh sách (nếu có nhiều collider con thì thêm hết) để địch không tiếp tục kích hoạt va chạm sau khi chết. Đồng thời xác nhận `Health` của `Player` vẫn để `Remove On Death = false`.

## Dựng Canvas HUD

![HUD với điểm ở góc trái và máu ở góc phải](/images/posts/unity-shmup/08/hud_08_game-view-hud.webp)

1. Tạo **GameObject → UI → Canvas**, đặt tên `HUD`. Render Mode: **Screen Space - Overlay**. Canvas Scaler: **Scale With Screen Size**, Reference Resolution `1080 × 1920`, `Match = 0.5`. Đồng ý import **TMP Essentials** khi tạo TMP Text đầu tiên.
2. Kiểm tra `EventSystem`: nếu dùng `StandaloneInputModule`, bấm **Replace with InputSystemUIInputModule** (module này đã có sẵn action UI mặc định, không cần thêm map UI vào `ShmupControls`).
3. Dựng cây widget như bảng dưới:

![Cây Canvas HUD trong Hierarchy](/images/posts/unity-shmup/08/hud_01_hierarchy.webp)

| Object | Anchor / Pivot | Pos / Size | Text |
|---|---|---|---|
| ScoreText | (0,1) / (0,1) | (40,−40) / (600,70) | 48, căn trái |
| HealthText | (1,1) / (1,1) | (−40,−40) / (400,70) | 48, căn phải |
| GameOverPanel | stretch hai chiều | offset bốn cạnh = 0 | Image đen alpha 0.75 |
| Title (con panel) | giữa / giữa | (0,200) / (900,160) | GAME OVER, 120 |
| FinalScoreText | giữa / giữa | (0,40) / (900,80) | 56 |
| RestartButton | giữa / giữa | (0,−160) / (480,130) | con TMP Label, RESTART |

Anchor quy định điểm bám trên object cha, còn Pivot là tâm của chính widget (đặt cả hai ở `(0,1)` giúp `ScoreText` luôn neo góc trên trái khi đổi tỉ lệ màn hình). Dựng xong thì **tắt `GameOverPanel`** (giữ nguyên Canvas `HUD` đang bật).

![GameOverPanel với ba object con](/images/posts/unity-shmup/08/hud_06_gameoverpanel.webp)

## Viết và nối HudView

Thêm reference **Unity.TextMeshPro** và **UnityEngine.UI** vào `ShootEmUp.asmdef` (đã cấu hình sẵn trong gói bài 8).

**Assets/_ShootEmUp/Scripts/UI/HudView.cs**

```csharp
using ShootEmUp.Combat;
using ShootEmUp.Core;
using TMPro;
using UnityEngine;

namespace ShootEmUp.UI
{
    public sealed class HudView : MonoBehaviour
    {
        [Header("Sources")]
        [SerializeField] private GameSession session;
        [SerializeField] private Health playerHealth;

        [Header("Widgets")]
        [SerializeField] private TMP_Text scoreText;
        [SerializeField] private TMP_Text healthText;
        [SerializeField] private GameObject gameOverPanel;
        [SerializeField] private TMP_Text finalScoreText;

        private void OnEnable()
        {
            session.ScoreChanged += OnScoreChanged;
            session.GameOver += OnGameOver;
            playerHealth.Changed += OnHealthChanged;

            OnScoreChanged(session.Score);
            OnHealthChanged(playerHealth);
            gameOverPanel.SetActive(session.IsOver);
            if (session.IsOver) OnGameOver();
        }

        private void Start()
        {
            OnScoreChanged(session.Score);
            OnHealthChanged(playerHealth);
        }

        private void OnDisable()
        {
            session.ScoreChanged -= OnScoreChanged;
            session.GameOver -= OnGameOver;
            playerHealth.Changed -= OnHealthChanged;
        }
        public void OnRestartClicked()
        {
            session.Restart();
        }

        private void OnScoreChanged(int score)
        {
            scoreText.text = $"SCORE {score:000000}";
        }

        private void OnHealthChanged(Health health)
        {
            healthText.text = $"HP {new string('|', health.Current)}{new string('.', health.Max - health.Current)}";
        }

        private void OnGameOver()
        {
            finalScoreText.text = $"FINAL SCORE {session.Score}";
            gameOverPanel.SetActive(true);
        }
    }
}
```

`HudView` vừa đăng ký event vừa đọc trực tiếp trạng thái khởi đầu trong `OnEnable` và `Start`, đảm bảo màn hình hiện ngay `SCORE 000000` cùng 3 vạch máu ngay khi vào ván mà không phải chờ sự kiện đầu tiên.

Gắn `HudView` lên `HUD` và nối đủ 6 reference (`Session` và `Player Health` từ Hierarchy, 4 widget từ cây `HUD`):

![HudView trước khi nối sáu reference](/images/posts/unity-shmup/08/hud_02_hudview-before-wire.webp)

![HudView sau khi nối đủ](/images/posts/unity-shmup/08/hud_04_hudview-after-wire.webp)

Nối nút Restart: chọn `RestartButton`, trong **On Click ()** bấm `+`, kéo object `HUD` vào ô object và chọn **HudView → OnRestartClicked**:

![On Click của RestartButton trỏ tới HudView.OnRestartClicked](/images/posts/unity-shmup/08/hud_07_restart-button-onclick.webp)

Cuối cùng, mở **File → Build Profiles → Scene List** và thêm `SEU_08_HUD` vào danh sách. Nếu scene chưa có trong Build Profiles, `SceneManager.LoadScene(buildIndex)` sẽ báo lỗi ngay khi bấm Restart.

## Kiểm tra trọn vòng đời ván chơi

1. Vừa vào Play Mode: hiển thị `SCORE 000000` và `HP |||`.
2. Bắn hạ `InsectBasic` cộng 10 điểm; địch trôi khỏi đáy cộng 0 điểm.

![Điểm tăng dần trong lúc chơi](/images/posts/unity-shmup/08/hud_10_score-to-gameover.webp)

3. Nhận đủ 3 hit: hiện `GameOverPanel`, không điều khiển được tàu, địch đâm tàu không báo hit, spawner dừng và `Player` vẫn còn trong Hierarchy.

![Màn hình Game Over với điểm cuối](/images/posts/unity-shmup/08/hud_09_game-over.webp)

![Tàu còn nguyên trong Hierarchy sau khi chết](/images/posts/unity-shmup/08/hud_11_player-health-keep.webp)

4. Bấm **Restart** ba lần liên tiếp và chơi thử: điểm về 0, máu đầy 3, mỗi con địch giết chỉ cộng điểm đúng 1 lần. Nếu điểm bị nhân đôi sau Restart, kiểm tra lại `OnDisable` của các listener; nếu báo Missing reference tới tàu, kiểm tra `Remove On Death`.

## Mã nguồn chặng này

[Tải script bài 8](/downloads/shmup/lesson-08.zip). Gói chỉ gồm code và assembly definition (không kèm scene, prefab hay sprite). Nâng cấp từ bài trước thì chép đè file cùng đường dẫn.

Tiếp theo: [Shmup #9](/lab/unity-shmup-09-pickups-shield).
