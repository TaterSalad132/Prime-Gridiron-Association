# Security Specification — Professional Gridiron Association (The PGA)

## 1. Data Invariants
- All collections (`config`, `history`, `banter`) are strictly non-PII public editorial data readable by anyone with the link without logging in.
- Only a verified commissioner/league admin (`request.auth.token.email_verified == true` matching `tylersummerfield52215@gmail.com` or `shannonhorne2@gmail.com`, or present in `/admins/{uid}`) may create, update, or delete commissioner-managed documents.
- Every document ID must satisfy `^[a-zA-Z0-9_\-]+$` and `size() <= 64`.
- `config/league` holds a numeric `sleeperLeagueId` (`^[0-9]*$`, max 32 chars) and optional `leagueName` (max 120 chars).
- `history/{seasonId}` enforces valid year range (`1990..2100`), bounded strings, and immutable document `id`.
- `banter/{postId}` enforces bounded `content` list (`size() >= 1 && size() <= 40` with string first element), immutable `createdBy` / `createdAt`, and server timestamp `request.time`.

## 2. Dirty Dozen Attack Payloads (All Must Fail with PERMISSION_DENIED)
1. Unauthenticated write to `/config/league` attempting to hijack `sleeperLeagueId`.
2. Signed-in non-commissioner user writing to `/config/league`.
3. Spoofed email claim matching `tylersummerfield52215@gmail.com` or `shannonhorne2@gmail.com` with `email_verified: false`.
4. Shadow field injection (`isAdmin: true`) inside `/config/league` create/update.
5. Non-numeric string injection (`"abc;DROP TABLE"`) into `sleeperLeagueId`.
6. Unbounded 10KB string injected into `leagueName` or `notes`.
7. Malformed document ID (`"../../etc"` or 200-char string) on `/history/{seasonId}`.
8. Creating `/history/2026` with `updatedBy` spoofed to another UID.
9. Updating `/banter/{postId}` with `createdBy` modified (violates immutability).
10. Creating `/banter/{postId}` with empty `content: []` or 500-element `content` array.
11. Client-forged `updatedAt` timestamp not equal to `request.time`.
12. Reading or writing arbitrary unlisted collections (`/users`, `/secrets`, `/admins`).

## 3. Offseason Proposals & Ballot Votes Invariants
- `/proposals/{proposalId}` is publicly readable (`get`, `list`) with zero PII stored (only `createdBy` UID and public `submittedByName` label).
- Only verified signed-in users (`request.auth.token.email_verified == true`) may create a proposal, and non-commissioners must create with `kind == 'proposal'` and `status == 'proposed'`.
- Proposal creators may edit or delete only their own items while `status == 'proposed'`. Only the commissioner may promote an item to `'ballot'`, create directly as `'ballot'`, or finalize status to `'passed' | 'failed' | 'tabled'`.
- `/proposals/{proposalId}/votes/{voterUid}` keys each vote by the voter's UID (`voterUid == request.auth.uid`), preventing double-voting and identity spoofing, and verifies the parent proposal exists and has `status == 'ballot'`.
- Vote `choice` is restricted to `['yes', 'no', 'abstain']`, and all timestamps must equal `request.time`.

