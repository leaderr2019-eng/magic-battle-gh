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
