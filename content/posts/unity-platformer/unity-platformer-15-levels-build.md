---
title: "Platformer #15: Nhiều màn, chọn nhân vật, HUD và build lên web"
date: "2026-09-29"
lang: vi
translationKey: unity-platformer-15-levels-build
series: "platformer"
order: 15
excerpt: "Biến các scene lab thành game hoàn chỉnh trên WebGL: 3 màn nối nhau bằng LevelCatalog, lưu tiến trình qua PlayerPrefs, màn chọn nhân vật dùng lại PlayerData, HUD đếm ngọc và thanh máu boss 9-slice, cùng checklist 6 điểm khi build WebGL."
coverImage: "/images/posts/unity-platformer/15/cover.webp"
category: "unity-dev"
tags: ["Unity", "Unity 6", "Platformer", "UI", "WebGL", "PlayerPrefs", "Tutorial"]
published: true
featured: false
---

Gần về đích rồi anh em ơi! Ở bài 15 này, mình sẽ ghép toàn bộ các scene lab rời rạc từ đầu series thành một game hoàn chỉnh chơi được ngay trên trình duyệt: chuỗi 3 màn nối tiếp có lưu tiến trình, màn chọn nhân vật xài lại `PlayerData` bài 7, HUD đếm ngọc cùng thanh máu boss giữ nguyên góc pixel, và phần cấu hình build WebGL để né mấy pha "bất ngờ" lúc xuất file.

![Màn chọn màn: ba ô màn 1, 2, 3 với màn 2 và 3 có ổ khoá; bên dưới là ba nhân vật, nhân vật thứ hai được chọn, tên hiện ở dưới là Nhẹ; dưới cùng là nút Xoá tiến trình](/images/posts/unity-platformer/15/level-select.webp)

## Ba màn từ các scene đã có

Nhân bản 3 mốc scene trước thành `Level1`, `Level2`, `Level3` (`Ctrl+D` trong Project), thêm nền bài 14 vào cả ba, và tạo thêm scene `LevelSelect`. Riêng màn 1 và 2 hạ hai cột giữa phòng xuống còn 4 ô như vách đấu trường để màn đầu không ép nhảy đôi lên đỉnh cột cao 21 ô:

| Màn | Nguồn | Nội dung |
|---|---|---|
| `Level1` | Căn phòng sau bài 9 | Ngọc, thùng gỗ, bẫy, cờ, cửa thoát, chưa có địch |
| `Level2` | Căn phòng sau bài 11 | Thêm Jumper, Charger, Cannon, Flyer |
| `Level3` | `Room_Boss` bài 12-13 | Đấu trường boss Brute, rung camera và âm thanh đầy đủ |

## LevelCatalog: quản lý màn và nhân vật bằng dữ liệu

Thay vì hardcode `LoadScene("Level2")` và gắn tay từng nút trên UI, gom danh sách màn và nhân vật vào một `ScriptableObject` (tương tự bảng wave ở [Shmup #7](/lab/unity-shmup-07-waves-asteroids/)). Tạo `Assets/_Platformer/Scripts/Core/LevelCatalog.cs`:

```csharp
using UnityEngine;

namespace Platformer.Core
{
    [CreateAssetMenu(menuName = "Platformer/Level Catalog", fileName = "LevelCatalog")]
    public sealed class LevelCatalog : ScriptableObject
    {
        [System.Serializable]
        public sealed class Entry
        {
            [Tooltip("Scene name exactly as it appears in Build Settings.")]
            public string sceneName;
            [Tooltip("Shown on the level-select button, 1..50 (the pack ships those as sprites).")]
            public int number = 1;
            [Tooltip("How many gems the room holds.")]
            public int gemCount = 5;
            [Tooltip("Playable without finishing the previous level.")]
            public bool alwaysUnlocked;
        }

        [SerializeField] private Entry[] levels = new Entry[0];

        [Tooltip("Playable characters (stage 07). The select screen lists them, every level applies the chosen one.")]
        [SerializeField] private Player.PlayerData[] characters = new Player.PlayerData[0];

        public int Count => levels.Length;
        public Entry this[int i] => levels[i];
        public int CharacterCount => characters.Length;
        public Player.PlayerData Character(int i) => characters[i];

        public int IndexOfScene(string sceneName)
        {
            for (int i = 0; i < levels.Length; i++)
                if (levels[i].sceneName == sceneName) return i;
            return -1;
        }
    }
}
```

Tạo asset qua **Create > Platformer > Level Catalog**, điền 3 màn (`Level1` bật `Always Unlocked`) và kéo 3 `PlayerData` bài 7 vào `Characters` (tên scene trong ảnh là quy ước đặt tên trong repo lab, dùng đúng tên scene bạn đã lưu):

![Inspector của LevelCatalog: Levels có ba mục, mục đầu Scene Name PLT_14_Level1, Number 1, Gem Count 5, Always Unlocked bật; Characters có Player_Balanced, Player_Light, Player_Heavy](/images/posts/unity-platformer/15/catalog-inspector.webp)

## GameProgress: static thay vì singleton

Tạo `Assets/_Platformer/Scripts/Core/GameProgress.cs`:

```csharp
using UnityEngine;

namespace Platformer.Core
{
    public static class GameProgress
    {
        private const string ClearedKey = "plt.cleared.";
        private const string GemsKey = "plt.gems.";
        private const string CharacterKey = "plt.character";

        public static bool IsCleared(int levelIndex) => PlayerPrefs.GetInt(ClearedKey + levelIndex, 0) == 1;

        public static int BestGems(int levelIndex) => PlayerPrefs.GetInt(GemsKey + levelIndex, 0);

        /// <summary>A level is open if it is the first, marked always-open, or the one before it is cleared.</summary>
        public static bool IsUnlocked(LevelCatalog catalog, int levelIndex)
        {
            if (catalog == null || levelIndex <= 0) return true;
            if (levelIndex >= catalog.Count) return false;
            if (catalog[levelIndex].alwaysUnlocked) return true;
            return IsCleared(levelIndex - 1);
        }

        public static void Clear(int levelIndex, int gems)
        {
            PlayerPrefs.SetInt(ClearedKey + levelIndex, 1);
            if (gems > BestGems(levelIndex)) PlayerPrefs.SetInt(GemsKey + levelIndex, gems);
            PlayerPrefs.Save();
        }

        /// <summary>Index into the catalog's character list, clamped so a shrunk list never breaks it.</summary>
        public static int SelectedCharacter(LevelCatalog catalog)
        {
            if (catalog == null || catalog.CharacterCount == 0) return 0;
            return Mathf.Clamp(PlayerPrefs.GetInt(CharacterKey, 0), 0, catalog.CharacterCount - 1);
        }

        public static void SelectCharacter(int index)
        {
            PlayerPrefs.SetInt(CharacterKey, index);
            PlayerPrefs.Save();
        }

        public static void ResetAll(int levelCount)
        {
            for (int i = 0; i < levelCount; i++)
            {
                PlayerPrefs.DeleteKey(ClearedKey + i);
                PlayerPrefs.DeleteKey(GemsKey + i);
            }
            PlayerPrefs.Save();
        }
    }
}
```

Trên WebGL, `PlayerPrefs` tự lưu vào IndexedDB của trình duyệt nên tải lại trang vẫn giữ nguyên tiến trình. Mình chọn `static class` thay vì `MonoBehaviour` singleton `DontDestroyOnLoad` vì toàn bộ trạng thái vốn đã nằm trong `PlayerPrefs` rồi, đỡ đẻ thêm một nguồn lỗi thứ tự khởi tạo cho mệt người.

## LevelRunner

Mỗi scene màn chơi có một `LevelRunner` gắn ở gốc scene (kéo `LevelCatalog`, `Room` và `ClearPanel` vào Inspector). Tạo `Assets/_Platformer/Scripts/Core/LevelRunner.cs`:

```csharp
using UnityEngine;
using UnityEngine.SceneManagement;

namespace Platformer.Core
{
    public sealed class LevelRunner : MonoBehaviour
    {
        [SerializeField] private LevelCatalog catalog;
        [SerializeField] private Level.RoomState room;
        [Tooltip("Optional. When set, the room only counts as finished once the boss is down too.")]
        [SerializeField] private Enemies.BossBrute boss;
        [SerializeField] private string levelSelectScene = "LevelSelect";

        [Header("Panel shown when the room is finished")]
        [SerializeField] private GameObject clearPanel;

        public int LevelIndex { get; private set; } = -1;
        public bool Finished { get; private set; }
        public bool BossDown { get; private set; }

        private void Awake()
        {
            if (room == null) room = FindFirstObjectByType<Level.RoomState>();
            if (boss == null) boss = FindFirstObjectByType<Enemies.BossBrute>();
            if (clearPanel != null) clearPanel.SetActive(false);
        }

        private void OnEnable()
        {
            if (room != null) room.RoomCompleted += OnRoomCompleted;
            if (boss != null) boss.Defeated += OnBossDefeated;
        }

        private void OnDisable()
        {
            if (room != null) room.RoomCompleted -= OnRoomCompleted;
            if (boss != null) boss.Defeated -= OnBossDefeated;
        }

        private void Start()
        {
            // Resolve which level this is from the scene name, so the scene does not have
            // to carry an index that can drift out of sync with the catalog.
            if (catalog != null) LevelIndex = catalog.IndexOfScene(SceneManager.GetActiveScene().name);
            ApplyCharacter();
        }

        /// <summary>
        /// Swap in the character picked on the select screen. In Start, not Awake: the motor
        /// applies its own default data in OnEnable, and Start runs after every OnEnable.
        /// </summary>
        private void ApplyCharacter()
        {
            if (catalog == null || catalog.CharacterCount == 0) return;
            var motor = FindFirstObjectByType<Player.PlayerMotor>();
            if (motor == null) return;
            motor.Apply(catalog.Character(GameProgress.SelectedCharacter(catalog)));
            var anim = motor.GetComponent<Player.PlayerAnimator>();
            if (anim != null) anim.ApplyData();
        }

        private void OnBossDefeated()
        {
            BossDown = true;
            TryFinish();
        }

        private void OnRoomCompleted() => TryFinish();

        private void TryFinish()
        {
            if (Finished) return;
            if (room == null || !room.Completed) return;
            if (boss != null && !BossDown) return;   // exit reached but the boss is still up

            Finished = true;
            if (LevelIndex >= 0) GameProgress.Clear(LevelIndex, room.GemsCollected);
            if (clearPanel != null) clearPanel.SetActive(true);
        }

        // ---- wired to buttons ----
        public void Restart() => SceneManager.LoadScene(SceneManager.GetActiveScene().name);

        public void BackToSelect() => SceneManager.LoadScene(levelSelectScene);

        public void NextLevel()
        {
            if (catalog == null || LevelIndex < 0 || LevelIndex + 1 >= catalog.Count) { BackToSelect(); return; }
            SceneManager.LoadScene(catalog[LevelIndex + 1].sceneName);
        }
    }
}
```

Giống `GameFeel`, `LevelRunner` chỉ nghe `RoomCompleted` và `BossBrute.Defeated` (màn có boss chỉ tính qua màn khi cả hai điều kiện xong). `LevelIndex` suy trực tiếp từ tên scene để không lệch với catalog. `ApplyCharacter()` gọi `motor.Apply` và `anim.ApplyData` trong `Start` thay vì `Awake`, vì `PlayerMotor.OnEnable` áp bộ `PlayerData` mặc định của prefab; chạy ở `Start` đảm bảo luôn ghi đè sau mọi `OnEnable`.

## HUD

### Canvas theo khung pixel

Tạo Canvas `HUD` (`Screen Space - Overlay`) với **Canvas Scaler**: `Scale With Screen Size`, Reference Resolution `512 × 288` (đúng khung camera bài 0), Match `1` (khoá chiều cao), Reference Pixels Per Unit `16` (để sprite UI 16 px bằng đúng 1 ô tilemap). Các khung trong thư mục `GUI` có cỡ `17 × 17` px với viền 6 px: mở Sprite Editor đặt Border `6, 6, 6, 6` rồi dùng Image Type `Sliced` để co giãn mà giữ nguyên bốn góc.

### Đếm ngọc (`HudGems`)

Tạo `Assets/_Platformer/Scripts/UI/HudGems.cs`:

```csharp
using TMPro;
using UnityEngine;

namespace Platformer.UI
{
    public sealed class HudGems : MonoBehaviour
    {
        [SerializeField] private Level.RoomState room;
        [SerializeField] private TMP_Text label;
        [SerializeField] private string format = "{0}/{1}";

        public string LastText { get; private set; } = "";

        private void Awake()
        {
            if (room == null) room = FindFirstObjectByType<Level.RoomState>();
            if (label == null) label = GetComponentInChildren<TMP_Text>();
        }

        private void OnEnable()
        {
            if (room != null) room.GemChanged += Refresh;
        }

        private void OnDisable()
        {
            if (room != null) room.GemChanged -= Refresh;
        }

        private void Start()
        {
            if (room != null) Refresh(room.GemsCollected, room.GemsTotal);
        }

        private void Refresh(int collected, int total)
        {
            LastText = string.Format(format, collected, total);
            if (label != null) label.text = LastText;
        }
    }
}
```

Anh em nhớ xoá `RoomLog` tạm của bài 9 khỏi `Room` đi nhé. Trong `HUD`, mình dựng `GemPlate` neo góc trên trái gồm `Image` Sliced (`Button_05`), icon ngọc `16 × 16` và `TMP_Text`, rồi gắn `HudGems` vào `HUD`. Nhờ `RoomState.Register` ở bài 9 phát `GemChanged` mỗi khi có viên ngọc đăng ký, HUD sẽ không bị kẹt ở `0/0` kể cả khi `Start` của nó chạy trước các viên ngọc.

![Góc trên trái màn chơi: khung xám nhạt với icon ngôi sao và chữ 4/5](/images/posts/unity-platformer/15/hud-gems.webp)

### Thanh máu boss (`BossHealthBar`)

Dùng `Image` kiểu `Filled` với `fillAmount` sẽ phá nát pixel art 9-slice vì Unity kéo giãn cả texture `17 × 17` rồi cắt ngang thay vì giữ viền 6 px. Cách đúng là dùng `Slider` điều chỉnh chiều rộng của một `Image` `Sliced`:

![Hai thanh máu phóng to cùng ở mức 2/3: trên là Image Filled với fillAmount 0.67, đầu trái thành một khối tối kéo giãn và cả thanh mất viền; dưới là Slider với Image Sliced, góc 6 pixel giữ nguyên cả hai đầu](/images/posts/unity-platformer/15/boss-bar-filled-vs-sliced.webp)

Tạo `Assets/_Platformer/Scripts/UI/BossHealthBar.cs`:

```csharp
using UnityEngine;
using UnityEngine.UI;

namespace Platformer.UI
{
    public sealed class BossHealthBar : MonoBehaviour
    {
        [SerializeField] private Enemies.BossBrute boss;
        [Tooltip("Slider driving the bar. Interactable is forced off: this is a readout, not a control.")]
        [SerializeField] private Slider slider;
        [Tooltip("The part that is shown and hidden. A CHILD object, never this one.")]
        [SerializeField] private GameObject root;
        [SerializeField, Min(0f)] private float drainTime = 0.25f;

        public float Shown { get; private set; } = 1f;

        private float target = 1f;
        private float vel;

        private void Awake()
        {
            if (boss == null) boss = FindFirstObjectByType<Enemies.BossBrute>();
            if (slider == null) slider = GetComponentInChildren<Slider>(true);
            if (root == gameObject)
            {
                Debug.LogError("BossHealthBar.root must be a child object, not this one.", this);
                root = null;
            }
            if (slider != null)
            {
                slider.interactable = false;
                slider.transition = Selectable.Transition.None;
                slider.minValue = 0f;
                slider.maxValue = 1f;
                slider.wholeNumbers = false;
                slider.value = 1f;
            }
            if (root != null) root.SetActive(false);
        }

        private void OnEnable()
        {
            if (boss != null) boss.HealthChanged += OnHealthChanged;
        }

        private void OnDisable()
        {
            if (boss != null) boss.HealthChanged -= OnHealthChanged;
        }

        private void OnHealthChanged(int current, int max)
        {
            target = max > 0 ? (float)current / max : 0f;
            if (target < 1f && root != null && !root.activeSelf) root.SetActive(true);
        }

        private void Update()
        {
            if (slider == null) return;
            Shown = Mathf.SmoothDamp(Shown, target, ref vel, drainTime);
            if (Mathf.Abs(Shown - target) < 0.001f) Shown = target;
            slider.value = Shown;
        }
    }
}
```

Cấu trúc trong `HUD` (`BossBar` neo giữa mép trên `200 × 16`, Slider đặt `Left To Right`, xoá `Handle Slide Area`, kéo `Body` vào cả `Slider` và `Root`):

```
BossBar            BossHealthBar, luôn bật
└── Body           Slider + Image nền (Button_05, Sliced), phần ẩn hiện
    └── Fill Area  thụt vào 3 px mỗi phía cho khớp khung
        └── Fill   Image (Button_15, Sliced), Slider kéo chiều rộng của cái này
```

Một cái bẫy UI khá phổ biến: anh em bắt buộc phải tách `Body` làm con thay vì gán `root = gameObject`. Nếu `BossBar` tự gọi `SetActive(false)` trong `Awake`, Unity chạy ngay `OnDisable` huỷ đăng ký `HealthChanged`, thế là thanh máu im bặt không bao giờ chịu hiện lại khi boss trúng đòn đâu nhé. Object lắng nghe sự kiện phải luôn bật, mình chỉ tắt phần hiển thị con thôi.

### Bảng qua màn

Tạo `ClearPanel` (tắt sẵn, `200 × 110` giữa màn hình) trong `HUD` gồm chữ "Qua màn!" và hai nút gắn vào `LevelRunner.NextLevel` và `LevelRunner.BackToSelect`. Lưu `HUD` thành prefab trong `Assets/_Platformer/Prefabs/UI/` rồi kéo vào cả 3 màn.

![Bảng Qua màn! giữa màn hình với hai nút Màn tiếp và Về bản đồ, góc trên trái hiện 5/5, nhân vật Nhẹ đứng cạnh chiếc cúp vàng](/images/posts/unity-platformer/15/clear-panel.webp)

## Màn chọn màn và chọn nhân vật

Tạo `Assets/_Platformer/Scripts/UI/LevelSelectScreen.cs`:

```csharp
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.SceneManagement;
using UnityEngine.UI;

namespace Platformer.UI
{
    public sealed class LevelSelectScreen : MonoBehaviour
    {
        [SerializeField] private Core.LevelCatalog catalog;
        [SerializeField] private RectTransform grid;
        [SerializeField] private Button buttonPrefab;

        [Header("Sprites from the GUI pack")]
        [SerializeField] private Sprite unlockedSprite;
        [SerializeField] private Sprite lockedSprite;
        [Tooltip("Number_01..Number_50, in order. Index 0 is the numeral 1.")]
        [SerializeField] private Sprite[] numberSprites;
        [SerializeField] private Sprite lockIcon;
        [SerializeField] private Sprite clearedIcon;

        [Header("Character select (PlayerData from stage 07)")]
        [SerializeField] private RectTransform characterRow;
        [SerializeField] private TMPro.TMP_Text characterLabel;

        public int Built { get; private set; }
        public int UnlockedCount { get; private set; }

        private readonly List<Button> spawned = new List<Button>();
        private readonly List<Button> characterButtons = new List<Button>();

        private void Start() => Rebuild();

        public void Rebuild()
        {
            BuildCharacters();
            foreach (var b in spawned) if (b != null) Destroy(b.gameObject);
            spawned.Clear();
            Built = 0; UnlockedCount = 0;
            if (catalog == null || grid == null || buttonPrefab == null) return;

            for (int i = 0; i < catalog.Count; i++)
            {
                var entry = catalog[i];
                var unlocked = Core.GameProgress.IsUnlocked(catalog, i);
                var cleared = Core.GameProgress.IsCleared(i);

                var btn = Instantiate(buttonPrefab, grid);
                btn.name = "Level_" + entry.number;
                btn.interactable = unlocked;

                var bg = btn.GetComponent<Image>();
                if (bg != null) bg.sprite = unlocked ? unlockedSprite : lockedSprite;

                // The number stays readable on a locked level: the player should be able
                // to see how far the game goes, not just how far they got.
                SetChild(btn, "Number", NumberSprite(entry.number), true);
                SetChild(btn, "Badge", unlocked ? (cleared ? clearedIcon : null) : lockIcon, true);

                if (unlocked)
                {
                    var scene = entry.sceneName;   // capture per iteration, not the loop variable
                    btn.onClick.AddListener(() => SceneManager.LoadScene(scene));
                    UnlockedCount++;
                }

                spawned.Add(btn);
                Built++;
            }
        }

        /// <summary>One button per character, same prefab as the levels: portrait in the middle, a mark on the chosen one.</summary>
        private void BuildCharacters()
        {
            foreach (var b in characterButtons) if (b != null) Destroy(b.gameObject);
            characterButtons.Clear();
            if (catalog == null || characterRow == null || buttonPrefab == null || catalog.CharacterCount == 0) return;

            var selected = Core.GameProgress.SelectedCharacter(catalog);
            for (int i = 0; i < catalog.CharacterCount; i++)
            {
                var data = catalog.Character(i);
                var btn = Instantiate(buttonPrefab, characterRow);
                btn.name = "Character_" + i;
                var bg = btn.GetComponent<Image>();
                if (bg != null) bg.sprite = unlockedSprite;
                SetChild(btn, "Number", data.portrait, true);
                SetChild(btn, "Badge", i == selected ? clearedIcon : null, true);

                var index = i;   // capture per iteration
                btn.onClick.AddListener(() => { Core.GameProgress.SelectCharacter(index); BuildCharacters(); });
                characterButtons.Add(btn);
            }
            if (characterLabel != null) characterLabel.text = catalog.Character(selected).displayName;
        }

        private Sprite NumberSprite(int number)
        {
            if (numberSprites == null) return null;
            var i = number - 1;
            return i >= 0 && i < numberSprites.Length ? numberSprites[i] : null;
        }

        private static void SetChild(Button btn, string childName, Sprite sprite, bool visible)
        {
            var t = btn.transform.Find(childName);
            if (t == null) return;
            var img = t.GetComponent<Image>();
            if (img == null) return;
            img.sprite = sprite;
            t.gameObject.SetActive(visible && sprite != null);
        }

        /// <summary>Wired to a "reset progress" button. Handy while testing, and honest to ship.</summary>
        public void ResetProgress()
        {
            if (catalog == null) return;
            Core.GameProgress.ResetAll(catalog.Count);
            Rebuild();
        }
    }
}
```

Cả nút màn lẫn nút nhân vật đều sinh động từ catalog bằng chung một prefab `48 × 48` (`Button_01` Sliced) có hai `Image` con tên `Number` (giữa) và `Badge` (góc dưới phải). Nhớ kỹ là phải copy `var scene = entry.sceneName;` và `var index = i;` trong vòng `for` nhé các bạn, vì lambda trong C# bắt theo biến chứ không theo giá trị, quên dòng này là bấm nút nào cũng nhảy vô cùng một màn đấy. Dựng scene `LevelSelect` với cùng Canvas Scaler như HUD, thêm `Grid` (Grid Layout Group `48 × 48`, spacing `12`, 5 cột), `CharacterRow` (Horizontal Layout Group, spacing `12`), `CharacterLabel` và nút "Xoá tiến trình" gắn vào `ResetProgress`.

## Tổng kết lỗi thứ tự khởi tạo

Bốn lỗi xuyên suốt series đều xuất phát từ việc giả định thứ tự `Awake`/`OnEnable` giữa các object khác nhau:

| Bài | Triệu chứng | Cách sửa |
|---|---|---|
| 8 | `SpriteSequence` NullReference khi địch bật lên | Lấy `SpriteRenderer` lúc cần thay vì chỉ trong `Awake` |
| 13 | Cú rung boss đầu tiên bị nuốt | Đọc máu boss trong `Start` |
| 15 | Bộ đếm ngọc đứng `0/0` | `RoomState.Register` phát `GemChanged` mỗi khi tổng đổi |
| 15 | Nhân vật đã chọn bị ghi đè về mặc định | Gọi `ApplyCharacter()` trong `Start` |

Unity chỉ đảm bảo hai điều: trên cùng một object thì `Awake` rồi tới `OnEnable`; còn `Start` của mọi object luôn chạy sau khi toàn bộ `Awake`/`OnEnable` trong scene đã xong.

## Build lên web

Phần build WebGL trong Unity hay có mấy quả bất ngờ lúc bấm Build xong mở trình duyệt lên mới thấy (trắng trang, lỗi header nén, hoặc khung hình bị giãn). Mình gom lại gọn thành hai phần dưới đây để anh em né hết từ đầu.

### Khoá khung nhìn bằng Windowbox

Không bật `Crop Frame = Windowbox` ở bài 0, `Pixel Perfect Camera` sẽ mở rộng khung nhìn khi độ phân giải trình duyệt không chia hết cho `512 × 288`:

| | Editor `1536 × 864` | Trình duyệt `1600 × 900` (không crop) | Trình duyệt `1600 × 900` (Windowbox) |
|---|---|---|---|
| Zoom | `3` | `3` | `3` |
| Khung nhìn | `32 × 18` unit | **`40 × 22.5` unit** (rộng thêm 25%) | `32 × 18` unit (viền đen 32 px mỗi bên) |

Chuyển sang WebGL trong **File > Build Profiles**, danh sách cỡ Game view được lưu riêng theo nền tảng nên cần thêm lại mục `1536 × 864` (`512 × 288 × 3`) để thử đúng khung trong Editor.

### Checklist 6 điểm trước khi Build

| # | Vị trí | Giá trị | Lỗi nếu cấu hình sai |
|---|---|---|---|
| 1 | **Build Profiles > Scene List** | `LevelSelect` đầu tiên, rồi `Level1`, `Level2`, `Level3` | Mở sai scene hoặc `LoadScene` lỗi runtime |
| 2 | **Player > Product Name** | `Platformer` | Xuất nhầm tên bộ file build (nếu repo chứa nhiều game), web tải về 404 |
| 3 | **Player > Publishing Settings > Compression Format** | `Disabled` | Host tĩnh thiếu header nén làm trình duyệt không giải được `.br`/`.gz` |
| 4 | **Player > Resolution and Presentation > WebGL Template** | `Default` | Trên Unity 6.3, đường dẫn template không tồn tại làm build đổ ở bước cuối (`Invalid WebGL template path`) |
| 5 | Thư mục output | Nằm ngoài `Assets` | Đặt trong `Assets` khiến Unity re-import toàn bộ bản build |
| 6 | Trang nhúng | Trỏ đúng 4 file trong `Build/` | Trang trắng, Console trình duyệt báo 404 |

Bản build nặng ~50 MB (`wasm` 41 MB, `data` 10.7 MB), nên host riêng thay vì đẩy vào git. Khi test tự động trên trình duyệt, lưu ý phải nhấn giữ phím qua nhiều frame (nhấn-nhả gọn giữa hai frame sẽ bị `PlayerMotor` bỏ sót vì đọc input theo từng frame).

## Kiểm tra

Khởi chạy từ `LevelSelect` sau khi xoá tiến trình: màn 1 mở, màn 2-3 khoá, nhân vật mặc định Cân bằng. Chọn nhân vật thứ hai đổi tên sang "Nhẹ"; vào màn 1 motor nhận đúng tốc độ chạy `10.5`, lực nhảy `30.95`, 2 lần nhảy và controller `Char2`. Nhặt đủ 5 ngọc -> HUD `5/5`, cửa mở, chạm cửa hiện `ClearPanel` và mở khoá màn 2 khi về bản đồ; màn 3 thanh máu boss ẩn ban đầu, hiện ra ở cú giẫm đầu tiên và tụt về `2/3` giữ nguyên góc 9-slice; tải lại trang giữ nguyên tiến trình và nhân vật, bấm "Xoá tiến trình" đặt lại từ đầu.

Game lên web chạy ngon rồi đấy, nhưng khoan ăn mừng vội nha anh em: người chơi thử đầu tiên mở lên lại báo không qua nổi màn 1! Bài 16 cũng là bài chốt series, mình sẽ chia sẻ ba công cụ audit giúp tóm gọn cả nhóm lỗi im lặng kiểu này.
