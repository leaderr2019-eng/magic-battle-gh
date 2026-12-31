# Loading illustrations (2026-12-31)

Fixed startup illustration: `07-lich.webp`. Before each new battle, the
seven optimized 1920×1080 WebP illustrations rotate randomly without immediate
repetition. Display time is at least 3 real seconds after image loading/paint
(or a bounded failure fallback); battle assets load concurrently. The game
start, mid-battle waves, battle speed, purchase/session/cloud logic remain
unchanged. Only a separate cosmetic preference is written by the loader.

Run `node tests/loading-art.test.cjs`, `node tests/loading-duration.test.cjs`,
and `node TEST_BATTLE_MUSIC.js`. The duration test runs the real preparation
block on a virtual clock, including temporary session uncertainty and
replacement. The old embedded-logo artwork is retained for compatibility.
