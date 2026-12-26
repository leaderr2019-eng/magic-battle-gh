# VK Play v3 canvas fallback

The UI marker VK UI 3 is painted on the game canvas (campaign and battle,
desktop outside VK Games/Pikabu). Click DIAG to see DOM counts, painted count,
training guide, platform activation and the CSS build. CANVAS ON/OFF is a
visual-only toggle; the original action handlers remain authoritative.
The safe platform mode enables canvas controls by default; the direct browser
query ?mb-ui-safe=1&mb-canvas-ui=1&mb-ui-debug=1 forces the test.

The fallback renders level coins, boss, abilities and battle right-side
buttons using the existing nodes, position and images. Locked/disabled/cooldown
controls remain inert; hidden guide controls remain hidden. Modal/tutorial
overlays are not bypassed. The engine is not changed.

Check the live marker before testing VK Play. If it is absent after verified
Pages deployment, the launcher may have cached an older HTML/JS version or be
using another configured URL. Do not delete browser/app storage or game data.
Confirm the exact launch URL and use an approved cache-only refresh or a
versioned query parameter on the test launch URL.

## Release v3.1

- By default both on-canvas diagnostic controls are hidden and their former
  click zones do not intercept input. Automatic rendering mode is unchanged.
- Settings → Graphics cycles Auto / Compatible (Canvas) / Standard (DOM).
  The selection is page-session only and never modifies saves.
- To reveal developer tools inside the launcher, rapidly click the Settings
  title five times. Repeat to hide; it closes Settings. Alternatively use
  ?mb-canvas-debug=1 (or the existing ?mb-ui-debug=1).
- In safe DOM and Canvas mode skills have transparent backgrounds; selected
  skills use a plain gold outline and cooldowns preserve their numeric label.
  No CSS filters, transforms or animations are reintroduced.
- Stable v3 checkpoint: branch backup/vkplay-canvas-v3-stable-20261226,
  commit 04b0d688a7e839ee59aa5ec1b39d845734498ba5.
