---
title: "Shmup #8: Game Loop, Score, HUD, and Clean Restart"
date: "2026-09-21"
updated: "2026-09-19"
lang: en
translationKey: unity-shmup-08-hud-game-loop
series: "shmup"
order: 8
excerpt: "Implement GameSession state transitions, event-driven TMP HUD, Game Over flow, and leak-free scene restarts."
coverImage: "/images/posts/unity-shmup/08/cover.webp"
category: "unity-dev"
tags: ["Unity", "Unity 6", "Shmup", "Tutorial"]
published: true
featured: false
---

## Define the run state machine first

Waves are rolling in and lasers are popping bugs, which means we're super close to an actual game. What's missing is a score counter, a proper Game Over screen, and a clean Restart button.

Save the scene as `SEU_08_HUD`. A run cycles through three states without ever touching `Time.timeScale`:

| State | Behavior |
|---|---|
| **Playing** | Accept input, spawn waves, accumulate score |
| **Game Over** | Disable player controls, collider, and spawner; lock score; show panel |
| **Restart** | Reload the active scene for a clean reset |

Leaving `Time.timeScale` at `1` keeps the starfield and in-flight objects moving smoothly behind the Game Over overlay instead of freezing the screen.

## State ownership and one-way event flow

| Component | Owns | Emits / Updates |
|---|---|---|
| `Health` | `Current`, `Max`, `IsDead` | `Changed`, `Damaged`, `Died` |
| `Enemy` | Instance `EnemyData` | Static `Killed(Enemy)` |
| `GameSession` | `Score`, `IsOver` | `ScoreChanged`, `GameOver` |
| `HudView` | UI references | Score text, HP text, Game Over panel |
| `RestartButton` | Click event | Calls `HudView.OnRestartClicked()` |

Event flow stays strictly one-way:

`Enemy.Health.Died → Enemy.Killed → GameSession.Score → HudView`

`Health` knows nothing about scoring, `GameSession` knows nothing about UI, and `HudView` only subscribes and renders. Passing the `Enemy` instance in `Enemy.Killed` exposes both `Data` and death position before pool return (reused by lessons 9 and 10).

Overwrite `Enemy.cs` with the lesson 8 version, which subscribes to `Health.Died` and raises static `Enemy.Killed`. Watch out here: because `Killed` is static, forgetting to unsubscribe in `OnDisable` is a classic Unity leak across scene reloads (restart twice and suddenly every bug awards triple points).

## Implement GameSession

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

Checking `IsOver` in both handlers prevents duplicate Game Over triggers and stops stray in-flight bullets from incrementing the final score. Typing `disableOnGameOver` as `Behaviour[]` disables individual components while keeping the ship GameObject visible.

Create an Empty named **GameSession**, attach `GameSession`, and wire its references:

![GameSession before wiring](/images/posts/unity-shmup/08/hud_03_gamesession-before-wire.webp)

| Field | Reference |
|---|---|
| `Player` | `Player` (`Health`) |
| `Disable On Game Over [0]` | `PlayerMovement` |
| `[1]` | `PlayerShooting` |
| `[2]` | `WaveSpawner` |
| `[3]` | `Player` (`PolygonCollider2D`) |

![GameSession wired with four elements](/images/posts/unity-shmup/08/hud_05_gamesession-after-wire.webp)

Disabling the ship's collider (and any child colliders) prevents dead-ship collisions after Game Over. Confirm `Player.Health` still has **Remove On Death = false** so references never break.

## Build the HUD Canvas

![The HUD with score at the top left and health at the top right](/images/posts/unity-shmup/08/hud_08_game-view-hud.webp)

Create **GameObject → UI → Canvas** named `HUD` (**Screen Space - Overlay**). Set **Canvas Scaler** to **Scale With Screen Size**, **Reference Resolution = 1080 × 1920**, **Match = 0.5**. Import TMP Essentials when creating your first TMP Text.

On `EventSystem`, make sure it uses **InputSystemUIInputModule** (Unity still likes dropping a legacy `StandaloneInputModule` onto new canvases, so hit **Replace** right away or your Restart button will sit there ignoring clicks). Its built-in UI actions handle mouse and gamepad clicks without adding a UI map to `ShmupControls`.

Build this hierarchy:

![The HUD Canvas tree in the Hierarchy](/images/posts/unity-shmup/08/hud_01_hierarchy.webp)

| Object | Anchor / Pivot | Pos / Size | Style |
|---|---|---|---|
| `ScoreText` | (0,1) / (0,1) | (40,−40) / (600,70) | 48 pt, left aligned |
| `HealthText` | (1,1) / (1,1) | (−40,−40) / (400,70) | 48 pt, right aligned |
| `GameOverPanel` | Stretch both | Offsets = 0 | Black Image, alpha 0.75 |
| `Title` (panel child) | Center / Center | (0,200) / (900,160) | `GAME OVER`, 120 pt |
| `FinalScoreText` | Center / Center | (0,40) / (900,80) | 56 pt |
| `RestartButton` | Center / Center | (0,−160) / (480,130) | TMP Label child: `RESTART` |

Anchor attaches a widget to its parent; pivot sets the widget's local origin. Keep `GameOverPanel` disabled by default (leave the `HUD` Canvas enabled):

![GameOverPanel with its three children](/images/posts/unity-shmup/08/hud_06_gameoverpanel.webp)

## Wire HudView and RestartButton

Ensure `ShootEmUp.asmdef` references **Unity.TextMeshPro** and **UnityEngine.UI** (already set in the lesson 8 package).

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

`HudView` syncs initial values in `OnEnable` and `Start` (in addition to subscribing to events) so `SCORE 000000` and full HP display immediately on frame 1.

Attach `HudView` to `HUD` and wire all six references:

![HudView before wiring its six references](/images/posts/unity-shmup/08/hud_02_hudview-before-wire.webp)

![HudView fully wired](/images/posts/unity-shmup/08/hud_04_hudview-after-wire.webp)

On `RestartButton`, add an **On Click ()** entry, drag `HUD` into the target slot, and select **HudView → OnRestartClicked**:

![The RestartButton's On Click pointing at HudView.OnRestartClicked](/images/posts/unity-shmup/08/hud_07_restart-button-onclick.webp)

Open **File → Build Profiles → Scene List** and add `SEU_08_HUD` so `SceneManager.LoadScene` resolves its build index cleanly (skip this and Restart will throw an error in the Console).

## Verify all three states

1. **Playing**: `SCORE 000000` and full HP render immediately; killing `InsectBasic` adds 10 points; enemies escaping off-screen add 0.

![Score climbing during play](/images/posts/unity-shmup/08/hud_10_score-to-gameover.webp)

2. **Game Over**: after 3 hits, controls lock, `WaveSpawner` stops, `Player`'s collider disables, `GameOverPanel` displays the final score, and `Player` stays in the Hierarchy.

![The Game Over screen with the final score](/images/posts/unity-shmup/08/hud_09_game-over.webp)

![The ship still present in the Hierarchy after death](/images/posts/unity-shmup/08/hud_11_player-health-keep.webp)

3. **Restart**: restart three consecutive times. Score must reset to 0, HP must refill, and kills must never double-score (double-scoring is the dead giveaway that a static event listener wasn't unsubscribed in `OnDisable`).

Once all three restarts behave cleanly, save your scene. You've got a complete playable loop now! Meet me in lesson 9 to add heal, shield, and rapid-fire pickups.

## Source for this stage

[Download the lesson 8 scripts](/downloads/shmup/lesson-08.zip) (code and assembly definitions only; no scenes, prefabs, or artwork). When upgrading from an earlier lesson, overwrite files at the same paths.

Next: [Shmup #9](/lab/unity-shmup-09-pickups-shield-en).
