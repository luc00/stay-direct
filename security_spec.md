# Security Specification — Stay Direct

## 1. Data Invariants
- Only the verified site owner (`lucquixada@gmail.com` with `email_verified == true`) can create, update, or delete documents in `/areaLinks/{linkId}`.
- Any visitor (signed in or signed out) may read valid catalog documents in `/areaLinks` (`purpose in ['buy', 'rent', 'short_term']`). No PII (email, phone, address) is stored in `/areaLinks`.
- Every link document requires `title`, `url` (`^https?://.+`), `hostname`, `purpose`, `area`, `city`, `country`, `ownerId` (`== request.auth.uid`), `createdAt` (`== request.time`), and `updatedAt` (`== request.time`).
- `ownerId` and `createdAt` are immutable after creation.
- Document IDs must match `^[a-zA-Z0-9_-]+$` and be at most 128 characters.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. Unauthenticated `create` on `/areaLinks/lnk_1`.
2. Signed-in non-owner (`other@gmail.com`, verified) `create` on `/areaLinks/lnk_2`.
3. Spoofed owner email (`lucquixada@gmail.com`, `email_verified: false`) `create` on `/areaLinks/lnk_3`.
4. Owner `create` with `javascript:alert(1)` URL.
5. Owner `create` with ghost/shadow field `{ isAdmin: true }`.
6. Owner `create` spoofing `ownerId` to another UID.
7. Owner `create` with client-forged `createdAt` timestamp (not `request.time`).
8. Owner `create` with invalid `purpose: "admin"`.
9. Owner `create` with 1.5 KB document ID (`invalid$id!...`).
10. Owner `update` attempting to mutate immutable `ownerId` or `createdAt`.
11. Owner `update` sending oversized `title` (> 140 chars) or `note` (> 280 chars).
12. Non-owner `delete` on `/areaLinks/lnk_1`.
