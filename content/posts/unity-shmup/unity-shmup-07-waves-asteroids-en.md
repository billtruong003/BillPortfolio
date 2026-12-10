---
title: "Shmup #7: Coroutine Wave Spawner and Data-Driven Asteroids"
date: "2026-09-20"
updated: "2026-09-19"
lang: en
translationKey: unity-shmup-07-waves-asteroids
series: "shmup"
order: 7
excerpt: "Build a ScriptableObject WaveSet, coroutine WaveSpawner, and pooled asteroids sharing one generic enemy prefab."
coverImage: "/images/posts/unity-shmup/07/cover.webp"
category: "unity-dev"
tags: ["Unity", "Unity 6", "Shmup", "Tutorial"]
published: true
featured: false
---

## Define the wave schedule first

Hand-placing three enemies at the top of the scene got us through testing, but a shoot 'em up needs waves that keep rolling in. Let's jump right in and replace those test bugs with a timed schedule. Save the scene as `SEU_07_Waves`.

Example single-wave timeline (`initialDelay = 1.0`, `count = 3`, `interval = 0.8`, `delayAfter = 2.0`):

| Time | Event |
|---|---|
| `1.0 s` | Spawn #1 |
| `1.8 s` | Spawn #2 |
| `2.6 s` | Spawn #3 |
| `4.6 s` | Next wave starts (after `2.0 s` `delayAfter`) |

`interval` applies **between spawns only**, never after the last spawn. Adding an extra `interval` after Spawn #3 is a classic off-by-one timing bug that quietly stretches the pause before the next wave to `5.4 s`. Waves advance once all enemies have spawned (waiting until the screen is clear would need an active-enemy counter). Coroutine waits align to frame boundaries, so slight millisecond jitter is completely normal.

## Create the WaveSet asset

| Field | Purpose | Test value |
|---|---|---|
| `enemy` | Enemy type for this wave | `Enemy_InsectBasic` |
| `count` | Number to spawn | `3` |
| `interval` | Seconds between spawns | `0.8` |
| `delayAfter` | Pause after final spawn | `2` |
| `loop` | Repeat list from wave 0 | `false` while testing |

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

`[Serializable]` exposes the `Wave` struct array in the Inspector. Create **`Waves_Level1`** in `ScriptableObjects/Waves` with the single test wave above and `loop = false`:

![A WaveSet holding a single wave](/images/posts/unity-shmup/07/waves_02_waveset-inspector.webp)

## Run the schedule with a coroutine

Coroutines execute on the main thread and yield control back to Unity between frames using `WaitForSeconds` (game time). That matches wave scheduling without blocking frames or spinning up background threads.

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

Key guards in `WaveSpawner`:

- **`if (i + 1 < wave.count)`**: waits `interval` only between spawns, skipping it after the final spawn.
- **`OnDisable`**: stops the active coroutine so lesson 8 can halt spawning cleanly via `enabled = false` (re-enabling restarts from wave 0).
- **Empty `waveSet` guard + `yield return null`**: prevents an infinite synchronous loop if `loop` is ticked on an empty or zero-count `WaveSet`. Without that `yield return null`, hitting Play on an empty looping list will freeze Unity solid. Ask me how I know.

## Reuse PrefabPool for enemies

Delete the three hand-placed enemies. Create an Empty named **EnemyPool**, attach `PrefabPool` from `_Common`, and set **Prefab = `Enemy_Insect`**, **Prewarm = 15**, **Max Size = 60**. Remember that `_Common` folder we set up back in lesson 0? This is the payoff: `PrefabPool` has zero game-specific dependencies, so it handles enemies without changing a single line of pooling code.

![PrefabPool configured for enemies](/images/posts/unity-shmup/07/waves_05_enemypool-inspector.webp)

Create an Empty named **WaveSpawner** and attach `WaveSpawner`:

![WaveSpawner before wiring](/images/posts/unity-shmup/07/waves_03_spawner-before-wire.webp)

Assign `EnemyPool` (from Hierarchy) and `Waves_Level1` (from Project), with **Initial Delay = 1**, **Spawn Margin = 1.5**, and **Horizontal Padding = 1**:

![WaveSpawner fully wired](/images/posts/unity-shmup/07/waves_04_spawner-after-wire.webp)

`ScreenBounds.Get()` spawns enemies above `yMax + spawnMargin` and keeps X inside `horizontalPadding` so wide asteroids never spawn clipped by screen borders.

## Verify exact counts first

Press Play and verify exactly three enemies spawn and then stop:

![Enemies in the Hierarchy while a wave runs](/images/posts/unity-shmup/07/waves_06_hierarchy-in-play.webp)

While spawning is active, uncheck `WaveSpawner` in the Inspector: active enemies should continue descending while no further spawns occur.

## Add asteroids as pure EnemyData assets

Overwrite `EnemyData`, `Enemy`, and `EnemyMover` with the lesson 7 package versions (adding `colliderRadius` and `rotationSpeed`). No new prefab and no `Asteroid` subclass needed: asteroids are just `EnemyData` assets with spin and bigger collider radii:

| Asset | HP | Speed | Radius (scale 1) | Rotation °/s | Score |
|---|---|---|---|---|---|
| `Asteroid_Small` | 1 | 4 | 0.4 | 90 | 5 |
| `Asteroid_Medium` | 3 | 2.5 | 0.55 | 45 | 15 |
| `Asteroid_Large` | 6 | 1.5 | 0.85 | 20 | 40 |

![The asteroid EnemyData assets](/images/posts/unity-shmup/07/waves_01_asteroid-data.webp)

Check collider radii against your sprites in Scene view, and keep `rotationSpeed = 0` on both insect assets. Optionally rename `Enemy_Insect.prefab` to `Enemy_Generic.prefab` (Unity preserves all GUID references).

## Six-wave level schedule

Populate `Waves_Level1` with six waves, then enable **Loop** after verifying one full pass:

| Wave | Enemy | Count | Interval | Delay After |
|---|---|---|---|---|
| 1 | `InsectBasic` | 4 | 0.8 | 2 |
| 2 | `Asteroid_Small` | 6 | 0.5 | 2 |
| 3 | `InsectFast` | 4 | 0.6 | 2 |
| 4 | `Asteroid_Medium` | 3 | 1.0 | 2 |
| 5 | `InsectBasic` | 5 | 0.5 | 0.5 |
| 6 | `Asteroid_Large` | 1 | 0.8 | 3 |

To interleave two enemy types in one encounter, place two consecutive rows with `delayAfter = 0` on the first.

![The six-wave schedule running](/images/posts/unity-shmup/07/waves_07_waves.webp)

Let a full pass of all six waves play out and make sure everything recycles cleanly through `EnemyPool`. Once it feels good, save the scene. In lesson 8, we turn this endless shooting gallery into an actual playable game with score, lives, and a Game Over loop.

## Source for this stage

[Download the lesson 7 scripts](/downloads/shmup/lesson-07.zip) (code and assembly definitions only; no scenes, prefabs, or artwork). When upgrading from an earlier lesson, overwrite files at the same paths.

Next: [Shmup #8](/lab/unity-shmup-08-hud-game-loop-en).
