# VK Play controls — v2 QA

The visual mode is enabled from a known VK Play host/referrer/ancestor or the
existing successful platform handshake. It does not change authentication,
network requests, saves, guide gates, cooldowns or battle rules.

Automated tests:
- `node --test tests/vkplay-ui.test.cjs` (Node 18+, no dependencies).
- Browser fixture: install Playwright outside the production deployment
  (`npm install --no-save playwright && npx playwright install chromium`), then
  `node tests/vkplay-ui-browser.cjs`. Runs against actual CSS and scale code with
  synthetic controls; does not launch a live battle or contact the server.

Manual Windows launcher regression after testing the branch build:
1. Close the game window and reopen. Ctrl+Shift+F8 displays read-only diagnostics.
   It must show `vkp-ui-2` and `CSS=v2`; otherwise HTML/JS/CSS may be cached.
2. Check `safe` and `stage zoom` (or `transform-fallback` for incompatible engines).
   If normal is reported inside the launcher, Ctrl+Shift+F9 forces visual mode
   for the current page only. No account/progress changes.
3. On an existing account beyond the first guided stage, open campaign and
   switch chapters: all 10 level buttons should be present, locked ones inert.
   On guide stage 0, only level 1 is intentionally visible.
4. Start a manual battle. During a hero's turn, check skill count/visibility,
   selection, cooldown and target clicks. During enemy/auto turns the skill row
   may be intentionally empty. Test switching heroes and several turns.
5. Windowed/fullscreen, resize, 100/125/150% Windows display scaling, several
   open/close cycles. Settings/modal must remain above HUD.
6. If a button disappears, capture a screen with the diagnostic overlay.
   For an available control, nonzero rect, visible display and hit imply the
   DOM is present; if it is invisible on screen anyway, the compositor is
   the likely next target. Report shows no account identifiers or save data.

Direct browser test with the branch build: append `?mb-ui-safe=1&mb-ui-debug=1`
to its URL (or use & for an existing query). This only tests visuals, not
VK Play's embedded renderer. A normal GitHub Pages main URL is not the branch.
