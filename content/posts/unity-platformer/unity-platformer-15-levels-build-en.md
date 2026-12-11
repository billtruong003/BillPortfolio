---
title: "Platformer #15: Multiple Levels, Character Select, HUD, and WebGL Build"
date: "2026-09-29"
lang: en
translationKey: unity-platformer-15-levels-build
series: "platformer"
order: 15
excerpt: "Turn the lab scenes into a complete WebGL game: three chained levels driven by LevelCatalog, progress saved via PlayerPrefs, a character select screen reusing PlayerData, a gem counter and 9-slice boss health bar HUD, and a 6-point WebGL build checklist."
coverImage: "/images/posts/unity-platformer/15/cover.webp"
category: "unity-dev"
tags: ["Unity", "Unity 6", "Platformer", "UI", "WebGL", "PlayerPrefs", "Tutorial"]
published: true
featured: false
---

We're almost at the finish line! In lesson 15, we'll stitch all the standalone lab scenes we've built into a complete game you can play right in the browser: three sequential levels with saved progress, a character select screen reusing lesson 7's `PlayerData`, a HUD with a gem counter and a boss health bar that preserves its pixel corners, plus the WebGL build settings that save you from nasty surprises after hitting Build.

![Level select screen: three buttons for levels 1, 2, and 3 with locks on levels 2 and 3; below them are three characters with the second one selected (labeled Light / Nhẹ); at the bottom is the Reset Progress button](/images/posts/unity-platformer/15/level-select.webp)

## Three levels from our existing scenes

Duplicate three earlier milestone scenes as `Level1`, `Level2`, and `Level3` (`Ctrl+D` in Project), drop lesson 14's background into all three, and create a new `LevelSelect` scene. In levels 1 and 2, lower the two mid-room columns down to 4 tiles just like the boss arena ledge so Level 1 doesn't force double-jumping over a 21-tile wall:

| Level | Source | Contents |
|---|---|---|
| `Level1` | Room after lesson 9 | Gems, crates, traps, checkpoints, exit, no enemies yet |
| `Level2` | Room after lesson 11 | Adds Jumper, Charger, Cannon, and Flyer |
| `Level3` | `Room_Boss` from lessons 12-13 | Brute boss arena with full camera shake and audio |

## LevelCatalog: driving levels and characters from data

Instead of hardcoding `LoadScene("Level2")` and wiring every UI button by hand, pack the level list and playable characters into a single `ScriptableObject` (just like the wave table in [Shmup #7](/lab/unity-shmup-07-waves-asteroids-en/)). Create `Assets/_Platformer/Scripts/Core/LevelCatalog.cs`:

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

Create the asset via **Create > Platformer > Level Catalog**, fill in the 3 levels (enable `Always Unlocked` on `Level1`), and drag the 3 `PlayerData` assets from lesson 7 into `Characters` (the scene names in the screenshot follow the lab repo's naming convention; use the exact scene names you saved):

![Inspector of LevelCatalog: Levels has three entries, first entry Scene Name PLT_14_Level1, Number 1, Gem Count 5, Always Unlocked checked; Characters has Player_Balanced, Player_Light, Player_Heavy](/images/posts/unity-platformer/15/catalog-inspector.webp)

## GameProgress: static class instead of a singleton

Create `Assets/_Platformer/Scripts/Core/GameProgress.cs`:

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

On WebGL, `PlayerPrefs` persists automatically to the browser's IndexedDB, so reloading the page keeps your progress intact. I picked a plain `static class` over a `DontDestroyOnLoad` singleton `MonoBehaviour` because all state already lives in `PlayerPrefs`, saving us from yet another initialization-order headache.

## LevelRunner

Place one `LevelRunner` at the root of each level scene (assign `LevelCatalog`, `Room`, and `ClearPanel` in the Inspector). Create `Assets/_Platformer/Scripts/Core/LevelRunner.cs`:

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

Just like `GameFeel`, `LevelRunner` only subscribes to `RoomCompleted` and `BossBrute.Defeated` (boss rooms require both conditions before finishing). `LevelIndex` is looked up from the active scene name so it can never drift out of sync with the catalog. `ApplyCharacter()` calls `motor.Apply` and `anim.ApplyData` inside `Start` rather than `Awake`, because `PlayerMotor.OnEnable` loads the prefab's default `PlayerData`; running in `Start` guarantees our chosen character always wins after every `OnEnable`.

## HUD

### Pixel-grid Canvas

Create a `HUD` Canvas (`Screen Space - Overlay`) with **Canvas Scaler** set to `Scale With Screen Size`, Reference Resolution `512 × 288` (matching lesson 0's camera frame), Match `1` (lock height), and Reference Pixels Per Unit `16` (so a 16 px UI sprite equals exactly 1 tilemap cell). The frames in the `GUI` folder are `17 × 17` px with a 6 px border: open the Sprite Editor, set Border to `6, 6, 6, 6`, and use Image Type `Sliced` so panels stretch cleanly while keeping crisp 9-slice corners.

### Gem counter (`HudGems`)

Create `Assets/_Platformer/Scripts/UI/HudGems.cs`:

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

Remember to remove lesson 9's temporary `RoomLog` from `Room`. Inside `HUD`, build a top-left `GemPlate` holding a Sliced `Image` (`Button_05`), a `16 × 16` gem icon, and a `TMP_Text`, then attach `HudGems` to `HUD`. Because lesson 9's `RoomState.Register` fires `GemChanged` every time a gem registers itself, the HUD will never get stuck at `0/0` even if its `Start` runs before the gems do.

![Top-left corner of the game screen: light gray panel with a star icon and 4/5 text](/images/posts/unity-platformer/15/hud-gems.webp)

### Boss health bar (`BossHealthBar`)

Using a `Filled` `Image` with `fillAmount` wrecks 9-slice pixel art because Unity stretches the entire `17 × 17` texture and clips it instead of preserving the 6 px borders. The right way is driving a `Sliced` `Image`'s width with a `Slider`:

![Two zoomed-in health bars both at 2/3: top is Image Filled with fillAmount 0.67, stretching the left cap into a muddy block and losing the border; bottom is a Slider with a Sliced Image keeping crisp 6-pixel corners on both ends](/images/posts/unity-platformer/15/boss-bar-filled-vs-sliced.webp)

Create `Assets/_Platformer/Scripts/UI/BossHealthBar.cs`:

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

Hierarchy inside `HUD` (`BossBar` anchored top-center at `200 × 16`, Slider set to `Left To Right`, delete `Handle Slide Area`, drag `Body` into both `Slider` and `Root`):

```
BossBar            BossHealthBar, always active
└── Body           Slider + background Image (Button_05, Sliced), toggled on/off
    └── Fill Area  inset 3 px on every side to fit inside the frame
        └── Fill   Image (Button_15, Sliced), driven in width by the Slider
```

Watch out for a super common UI trap here: `Body` must be a child object rather than assigning `root = gameObject`. If `BossBar` calls `SetActive(false)` on itself in `Awake`, Unity immediately fires `OnDisable` and unsubscribes from `HealthChanged`, so the bar stays dead silent and never pops up when the boss gets hit. Always keep the event listener active and only toggle its visual child.

### Clear panel

Add a disabled `ClearPanel` (`200 × 110`, centered) inside `HUD` with a "Level Clear!" heading and two buttons wired to `LevelRunner.NextLevel` and `LevelRunner.BackToSelect`. Save `HUD` as a prefab in `Assets/_Platformer/Prefabs/UI/` and drop it into all 3 levels.

![Level Clear panel centered on screen with Next Level and Level Select buttons, top-left HUD showing 5/5, and the Light character standing beside the golden trophy](/images/posts/unity-platformer/15/clear-panel.webp)

## Level select and character select screen

Create `Assets/_Platformer/Scripts/UI/LevelSelectScreen.cs`:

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

Both level buttons and character buttons spawn dynamically from the catalog using the same `48 × 48` prefab (`Button_01` Sliced) containing two child `Image` objects named `Number` (centered) and `Badge` (bottom-right). Don't skip copying `var scene = entry.sceneName;` and `var index = i;` inside the `for` loops: C# lambdas capture variables rather than values, so without those locals every button ends up loading the same scene. Build the `LevelSelect` scene with the same Canvas Scaler as the HUD, adding `Grid` (Grid Layout Group `48 × 48`, spacing `12`, 5 columns), `CharacterRow` (Horizontal Layout Group, spacing `12`), `CharacterLabel`, and a "Reset Progress" button hooked up to `ResetProgress`.

## Summary of initialization-order bugs

Four separate bugs across this series all came from assuming `Awake`/`OnEnable` execution order between different objects:

| Lesson | Symptom | Fix |
|---|---|---|
| 8 | `SpriteSequence` NullReference when an enemy enables | Fetch `SpriteRenderer` lazily when needed instead of only in `Awake` |
| 13 | First boss camera shake swallowed | Read initial boss health in `Start` |
| 15 | Gem counter stuck at `0/0` | Have `RoomState.Register` emit `GemChanged` whenever the total changes |
| 15 | Chosen character overwritten by the default | Call `ApplyCharacter()` in `Start` |

Unity only guarantees two things: on a single object, `Awake` runs before `OnEnable`; and every object's `Start` runs only after every `Awake` and `OnEnable` in the scene has finished.

## Building for WebGL

Unity WebGL builds love springing surprises only after you open them in a browser (blank white pages, missing compression headers, or stretched viewports). Here are the two things to lock down up front so your build works on the first try.

### Locking the viewport with Windowbox

Without `Crop Frame = Windowbox` from lesson 0, `Pixel Perfect Camera` expands the visible area whenever the browser resolution isn't an exact multiple of `512 × 288`:

| | Editor `1536 × 864` | Browser `1600 × 900` (no crop) | Browser `1600 × 900` (Windowbox) |
|---|---|---|---|
| Zoom | `3` | `3` | `3` |
| Viewport | `32 × 18` units | **`40 × 22.5` units** (25% wider) | `32 × 18` units (32 px black bars on each side) |

When switching to WebGL under **File > Build Profiles**, Unity stores Game view resolution presets per platform, so re-add a `1536 × 864` (`512 × 288 × 3`) preset to keep previewing the exact frame in the Editor.

### 6-point pre-build checklist

| # | Location | Value | What breaks if misconfigured |
|---|---|---|---|
| 1 | **Build Profiles > Scene List** | `LevelSelect` first, then `Level1`, `Level2`, `Level3` | Launches the wrong scene or throws runtime `LoadScene` errors |
| 2 | **Player > Product Name** | `Platformer` | Outputs wrong build filenames (in multi-game repos), causing 404s on load |
| 3 | **Player > Publishing Settings > Compression Format** | `Disabled` | Static hosts without custom headers fail to serve `.br`/`.gz` archives |
| 4 | **Player > Resolution and Presentation > WebGL Template** | `Default` | On Unity 6.3, a missing template path fails the build at the final step (`Invalid WebGL template path`) |
| 5 | Output folder | Outside `Assets` | Building inside `Assets` forces Unity to re-import the entire build |
| 6 | Host HTML page | Points to all 4 files inside `Build/` | Blank page with 404s in the browser console |

The finished build is ~50 MB (`wasm` 41 MB, `data` 10.7 MB), so host it separately instead of committing it to git. One bonus note if you write automated browser tests: hold movement/jump keys across multiple frames, because a quick press-and-release squeezed between two frames gets missed by `PlayerMotor`'s per-frame input polling.

## Verification

Launch from `LevelSelect` after resetting progress: Level 1 is unlocked, Levels 2-3 are locked, and the default character is Balanced. Clicking the second character updates the label to "Light"; loading Level 1 applies run speed `10.5`, jump velocity `30.95`, 2 jumps, and the `Char2` controller. Collecting all 5 gems updates the HUD to `5/5`, opens the exit, shows `ClearPanel` on arrival, and unlocks Level 2 back on the select screen. In Level 3, the boss health bar starts hidden, pops up on the first stomp, and drains smoothly to `2/3` with crisp 9-slice corners. Reloading the browser preserves progress and character selection, and clicking "Reset Progress" wipes everything cleanly back to start.

Our game is live on the web, yet don't celebrate just yet: our very first playtester opened it and couldn't even beat Level 1! In lesson 16, the series finale, I'll share three audit tools that catch an entire family of silent bugs like that.
