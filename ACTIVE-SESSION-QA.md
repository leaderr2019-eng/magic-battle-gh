# Active session client RC1 — QA only

This branch is paired with `magic-battle-server` branch `qa/active-session-20261229`. The feature defaults **off**, and no production services have been changed. Run the server runbook first. Configure an isolated API/WS URL and `activeSessionPilot:true` in `index.html`; the client deliberately refuses gameplay if the server doesn't opt the synthetic ID in or the cloud save can't be loaded. Never use live players or real money for this RC.

- Before unlocking gameplay, authenticate the same existing server player ID and load the authoritative cloud save.
- A new authenticated tab/device automatically takes over. The old device displays “Сессия завершена” with the full-width button “Продолжить на этом устройстве”. Only that manual action clears the stale reload hint; an ordinary reload cannot reclaim a replaced session. The replaced tab is visibly blocked, including local persistence, cloud autosave, battle timer and API calls. Foreground, network recovery and the 10-second heartbeat only revalidate the existing token, never silently take over again.
- A stale save revision pauses instead of automatically overwriting newer server state. Original local snapshot is backed up; no local snapshot is uploaded upon takeover.
- Real payments, pending legacy acknowledgements and ads are intentionally disabled for opted-in testers, so the existing paid-credit and consume/ack workflows must be jointly tested in the next stage. Other accounts/builds are unchanged.

Test: `node test/active-session.test.js` (24 assertions, VM browser scripts + mocked server). Use two separate profiles/devices and test actual full game UI, battle completion, app suspend/resume and network interruption in the isolated QA deployment before enabling anything in production.

For the cross-platform follow-up see SESSION-PLATFORMS-RC2.md.
