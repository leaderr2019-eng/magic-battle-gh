# 2.7.0 client pilot — transactional clan donations

This branch is NOT a production release. The released client and purchase flows remain unchanged.

## Configure only an isolated staging build

- Deploy the server RC3 branch, with economy-v2.sql applied to a test database (not production).
- Set the client MB_NET_CONFIG.apiUrl to the isolated server and economyDonationV2: true.
- Use a synthetic account with id econ_test_* and its own cloud key, allowGuests: true for the synthetic test.
- Do not enable ECONOMY_PILOT_IDS / ECONOMY_REQUIRE_V2 for existing accounts. This client only wires donations; the other authoritative actions still need UI integration.

## New donation path

Sync current save, lock cloud writes, journal the transaction (origin, account, clan, count, base revision, stable random transaction ID) before sending. Apply the server save and revision, preserve UI preferences and identity, and persist the result before deleting the journal. During unresolved receipt recovery, do not upload the pre-operation save or continue spending. Restart retries the exact same request. Confirmed stale response refreshes from the server without a second debit; uncertain network errors retain the journal. There is no local donation fallback for the staging path.

Server and client both clamp clan XP to 1600 at level 20 (actual experience until that cap). The cloud startup comparison now includes the server payment credit revision, and the restore guard rejects an older payment revision.

## Verification

Run node test/economy-client.js (Node >= 18). The test exercises a mocked API and persistent client storage, not a real browser, real PostgreSQL or real store purchase. Server RC tests independently cover the transactional donation RPC via REST mock.

Before release: real SQL migration integration and concurrency, account switch/two tabs, UI lock under background SDK callbacks, restoring old local progress, platform purchase reconciliation, ad and other economy action UI integration, and actual test builds on each store. Never enable the pilot for ordinary players until these gates pass.
