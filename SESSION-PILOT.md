# Production-compatible Pikabu session pilot
Base: production main b15e64d; server 2.8.6-session-compat.1.
Only authenticated Pikabu profiles negotiate the server allowlist. Other platforms and
guest mode keep the existing behavior; no V2 checkout/reconciliation integration is shipped.
Legacy Pikabu purchase/notification code stays intact for non-pilot players.
The single pilot refuses real purchases and rewarded ads. Do not opt in other players yet.
An existing pilot always loads the authoritative save, backs up the old local copy,
and pauses on lost session, revision conflict or interrupted connection. It never writes
an initial save during takeover. Manual continuation is required after replacement.
Deployment order:
1. Confirm production session status: protocol 1 and storageReady, compatibility.
2. Publish client with enforcement still off; confirm actual Pikabu SDK serves new script
   version 18816-pilot1 and normal users/purchases are unaffected.
3. Only after the owner has synced and closed old clients, allowlist the confirmed
   existing pilot playerId. No real purchases during test. Check two actual devices,
   reload, stale writes, network interruption, progress after transfer, purchased items.
4. Rollback: turn off MB_ACTIVE_SESSION_MODE (compatibility); pilot can explicitly
   continue in compatibility mode. Do not delete session or player save rows.
5. Wider activation requires actual platform purchase/ads verification, signed Android
   upgrade, Yandex archive and VK tests, and durable write-behind/crash marker review.
   A stale busy marker must not be cleared while a write may be in flight.

## Ice Assault interruption recovery (18817-pilot2)
Only an enforced existing pilot uses the `_iceRunV1` journal. An attempt debit,
each consecutive completed wave, and final settlement wait for a revisioned cloud
PUT; the final reward/refund and journal removal are one save write. A takeover
loads the authoritative journal and settles it before opening the hub. Zero-wave
interruption restores the paid ticket (not gems, not the daily purchase counter),
or the same-day free ticket; normal defeat/explicit surrender is not a refund.
The next wave is never started before the previous checkpoint is acknowledged.
A wave still in progress or whose write never reached the server is not credited.
This event is still client-simulated; these changes are not server-authoritative
combat verification. Retrying before wave 1 on interruption may reroll combat RNG;
it cannot create paid tickets, gems, XP or points. Old incomplete attempts with
no journal have no recoverable wave count. No real-payment paths are changed.
Before rolling back this client, settle any active pilot journal, or retain this
client while keeping the pilot limited. Do not expand before real-device checks.

## 18819-confirm-qa: explicit device takeover
When registered ownership exists, the protected client asks Yes/No before
transferring. No returns before cloud restore, gameplay or save; manual retry
requires a new page. Yes confirms the exact generation returned by the guarded
server RPC; a newer generation causes a new confirmation. The new distinct API
endpoint fails closed against servers that still automatically transfer.
The earlier Ice Assault interrupted-run settlement is unchanged after Yes.
Previous registrations can outlive closed tabs, so the prompt can reappear
after closure. No policy, monetization, or all-player rollout change.
Deploy the additive RPC then server (legacy gate off), then client; explicitly
gate legacy starts only after actual pilot client availability and validation.
