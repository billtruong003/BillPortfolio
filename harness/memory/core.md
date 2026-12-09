# BillPortfolio — Harness Core Memory

- **Architecture:** Next.js 14 static export (`output: "export"`, `trailingSlash: true`, `images.unoptimized: true`), Tailwind CSS 3, raw `three` for lightweight WebGL.
- **Visual Direction (REFA — Hybrid Classic 3D + Clean Lab):**
  - Homepage preserves `b06bfde` personal Technical Artist identity: `#050505` space canvas, ultra-fine **circular** soft starfield particles (NEVER square blocks), dramatic close-up 3D fox hologram (`#2A1805` core + `#FFB84D` Fresnel rim), 3-tab HUD Hero without a heavy navbar crowding the top, clean 2 CTAs (`Download CV` + `Play My Games`), social row.
  - Engine upgrade: raw `three` + `GLTFLoader` (zero `@react-three/fiber` / `@react-three/drei` / `<ContactShadows>` on Home & Arcade) so First Load JS stays small and PageSpeed stays high.
  - Typography: `Outfit` for English display/UI; `Be Vietnam Pro` strictly for `[lang="vi"]` so Vietnamese articles in `/lab` and `/docs` render cleanly in one typeface.
  - Dev Lab (`/lab`): zero emojis, zero AI blue-indigo `#4c6ef5` boxes, title above cover image, clean editorial dark `#0c0c0e` + amber `#FFB84D` accents.
- **Build & Verify:** `npx tsc --noEmit`, `npm run lint`, `npm run build` (205 static pages). Never push to `main` until Bill reviews local preview.
