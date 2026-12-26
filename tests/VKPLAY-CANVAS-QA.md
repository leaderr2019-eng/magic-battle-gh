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
