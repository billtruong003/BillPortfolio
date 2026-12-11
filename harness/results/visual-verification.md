# Visual Verification Report — Portfolio A-Refined (`feat/portfolio-a-refined`)

- **Target Preview URL:** `http://localhost:3000/` (Next.js 14.2.35 production static export `out/`, 205/205 pages)
- **Viewports Audited:** Desktop `1440×900` (6 routes/states) & Mobile `390×844` (3 routes)
- **Console errors: 0**
- **Failed network requests: 0**
- **Horizontal overflow: 0**

## Production Build & Bundle Summary (`npm run build`)
| Route | Page Size | First Load JS |
|---|---:|---:|
| `/` (Home — raw Three.js Hero3D + circular Starfield + 3-tab HUD) | 19.8 kB | **340 kB** |
| `/arcade` (Unified SiteNav + raw Three.js LiveBackground + GameArcade) | 13.6 kB | **324 kB** |
| `/lab` (De-AI Dev Lab index + raw Three.js LiveBackground) | 7.77 kB | **312 kB** |
| `/lab/[slug]` (Static article + Be Vietnam Pro for VI) | 3.41 kB | **112 kB** |
| `/docs` & `/docs/[track]` (Vietnamese Docs + DocsTabs flush under SiteNav) | 2.11 kB | **106 kB** |
| `/docs/[track]/[slug]` (Static Vietnamese Doc page) | 2.87 kB | **107 kB** |
| Shared JS chunks | — | 87.5 kB |

## Desktop `1440×900` Audit Matrix
| Route / State | Key Findings | Overflow | Errors |
|---|---|---:|---:|
| `/` (Hero, `scrollY=0`) | Pure `b06bfde` atmospheric Hero; `SiteNav` hidden at top (`visible: false`); `BILL TRUONG` in Outfit; close-up dark-bronze + burning-amber fox hologram poster fallback in SwiftShader headless Chromium (live raw Three.js hardware WebGL mounts on real GPU); 2 crisp CTAs (`Download CV` + `Play My Games`), socials, `COORD / ALTITUDE`. | 0 | 0 |
| `/` (Scrolled `#productions`) | `SiteNav` slides cleanly into view with 5 links + `Contact`; all Impactful Products cards load cleanly including `APPLAYDU` (`/image/life/gameloftscreen.webp`, zero ORB error); `L.U.C.Y` widget reveals cleanly bottom-right in dark-glass frame. | 0 | 0 |
| `/lab/` | Zero AI emojis (`🎮🍎🚀🏃💻🎨📚` = 0); clean `01 // DEV LAB`, `Build games with Unity 6`, `Tiếng Việt / English` toggle, sharp numbered Series cards (`01 · UNITY 6 · 2D` .. `05 · IOS · SWIFTUI`), unified `SiteNav`. | 0 | 0 |
| `/lab/shader-dissolve-transition-urp/` | Title & metadata positioned **above** cover image (`h1.y = 201 < cover.y = 450.5`); Vietnamese diacritics rendered cleanly via `[lang="vi"]` (`Be Vietnam Pro`); breadcrumb + clean inline tags. | 0 | 0 |
| `/arcade/` (re-verified after polish) | Unified `SiteNav` + slim top bar (`10 WEBGL BUILDS` / `STUDIO GAMES PORTAL ↗`) flowing cleanly into `Game Arcade` with zero duplicate header; UTF-8 mojibake (`â€”`, `MÃ¨o`) fixed to clean `—` and `Mèo Sen`. | 0 | 0 |
| `/docs/` | `DocsTabs` aligned flush directly beneath `SiteNav` (`headerBottom=57`, `tabsTop=56`, 1px border overlap); Vietnamese `Be Vietnam Pro` active (`lang="vi"`); sharp numbered track cards (`01 · C#` .. `05 · Giải thuật`). | 0 | 0 |

## Mobile `390×844` Audit Matrix
| Route | Key Findings | Overflow | Errors |
|---|---|---:|---:|
| `/` (Hero) | Zero horizontal overflow (`384px` viewport width), zero topbar clutter, clean stacked CTAs (`Download CV` + `Play My Games`), fox hologram framed below fold cleanly. | 0 | 0 |
| `/lab/` | Single-row header (`57px <= 64px`) with hamburger toggle, clean stacked `Tiếng Việt / English` toggle and sharp Series cards. | 0 | 0 |
| `/lab/shader-dissolve-transition-urp/` | Title + excerpt + tags render above cover image (`h1.y = 201 < cover.y = 635.5`), crisp Vietnamese typography, zero horizontal overflow. | 0 | 0 |

## Live Raw Three.js 3D & Starfield Verification (`T-REFA-06`)
- **canvasCount: 2** (`LiveBackground` circular radial-sprite starfield + `Hero3D` raw Three.js `GLTFLoader` hologram)
- **Console errors: 0**
- **Failed network requests: 0** (`GET /models/hero-model.glb` HTTP `200`, 277 KB quantized GLB)
- **Interactive 3D drag-to-orbit test (`1440×900`):**
  - Before drag: `Hero3D` canvas `616×720` mounted live, fox hologram framed cleanly from ears to feet over glowing circular golden starfield.
  - After 220px horizontal pointer drag: fox hologram smoothly rotated in real-time 3D from front view to left-facing profile.

## Live Moving Starfield & Redesigned Hero Tabs (`T-REFA-07`)
- **Moving Starfield (`LiveBackground.tsx`):** Matched `b06bfde` physics (`group.rotation.z = PI/4`, continuous `points.rotation.x -= dt/15` & `points.rotation.y -= dt/20`, `fov 75`, `z = 1`, `4000` desktop circular stars, gentle mouse parallax) and removed `prefers-reduced-motion` animation freeze. Confirmed visible starfield & 3D fox drift across 3 timed captures (`2.5s` → `+1.5s` → `+0.6s`).
- **Hero Tabs (`Hero.tsx`):** Replaced misaligned Framer Motion `layoutId` vertical icon rail and `SYSTEM_CAPABILITIES v.2.6.0` / `RUNTIME_LOGS` AI boilerplate with a pixel-aligned monochrome-amber horizontal tab strip (`01 Profile`, `02 What I Build`, `03 Highlights`) verified across all 3 tabs at `1440×900` (`Console errors: 0`, `Failed requests: 0`, `Horizontal overflow: 0`).

## QA Polish Applied & Re-verified
1. Removed redundant `Playable WebGL Builds` header block from `app/arcade/page.tsx` after spotting a double header above `GameArcade.tsx`, replacing it with a slim `10 WEBGL BUILDS | STUDIO GAMES PORTAL ↗` sub-bar — re-captured and visually confirmed at `1440×900`.
2. Fixed double-encoded UTF-8 mojibake (`â€”` → `—`, `MÃ¨o Sen` → `Mèo Sen`) across all entries in `public/webgl-games/registry.json` — re-verified in live DOM at `http://localhost:3000/arcade/`.
