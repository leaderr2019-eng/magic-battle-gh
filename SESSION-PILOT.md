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

## 18818-payment-qa — not a production release
Preserves 18817 Ice Assault recovery and existing non-pilot checkout.
An authenticated, enforced Pikabu pilot can use server-owned receipt checkout
only if the server advertises V2 readiness; the SDK payment window cannot open
otherwise. The client never grants/consumes locally before the server confirms.
Paid receipts can be recovered while the pilot is active; retain reconciliation
availability and settle pending receipts before any rollback to legacy clients.
A first cloud save is permitted only after the server authoritatively reports
absence and returns bootstrap permission; creation is fenced and revision zero.
Rewarded ads remain disabled in the pilot. Do not enable all players until
real-device payment/reward/new-account testing and staged rollout are complete.
