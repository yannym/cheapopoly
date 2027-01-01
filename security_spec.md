# Firestore Security Specification

## 1. Data Invariants
1. A room (`monopoly_rooms/{roomCode}`) can only be created by an authenticated, email-verified user whose `request.auth.uid` matches `hostId` and is the sole initial entry in `memberIds` (`size() == 1`).
2. `roomCode` must match `^[A-Z0-9]{4,8}$` and equal `data.code`.
3. `createdAt` and `updatedAt` must equal `request.time` on creation; `createdAt`, `hostId`, and `code` are immutable on updates, and `updatedAt` must equal `request.time`.
4. Only waiting rooms (`status == 'waiting'`) may accept new players (`memberIds.size() < 6`), and only non-members may join via `isJoinAction()`, adding only their own `request.auth.uid`.
5. Only the host (`hostId == request.auth.uid`) can transition `status` from `'waiting'` to `'playing'`, and only when at least 2 players are present.
6. Only current room members (`request.auth.uid in existing().memberIds`) can perform gameplay updates while `existing().status == 'playing'`, and they cannot alter `hostId`, `code`, `memberIds`, `rules`, or `createdAt`.
7. Once `existing().status == 'finished'`, all updates are permanently blocked (terminal state lock).
8. `allow list` strictly requires `request.auth.uid in resource.data.memberIds` so users cannot scrape all rooms.
9. `allow get` allows reading a room only if it is `'waiting'` (to join by invite code) or the caller is in `resource.data.memberIds`.

## 2. Dirty Dozen Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated Create**: Create `/monopoly_rooms/ABCD` with `auth: null`.
2. **Unverified Email Write**: Create `/monopoly_rooms/ABCD` with `email_verified: false`.
3. **Host Spoofing**: Create `/monopoly_rooms/ABCD` with `hostId: "victim_uid"` while authenticated as `"attacker_uid"`.
4. **ID Poisoning**: Create `/monopoly_rooms/invalid_1500_char_id...` violating `^[A-Z0-9]{4,8}$`.
5. **Shadow Field Injection**: Create or update `/monopoly_rooms/ABCD` with an extra ghost key `"isAdmin": true`.
6. **Client Timestamp Spoofing**: Create `/monopoly_rooms/ABCD` with `createdAt` set to a client-chosen past date instead of `request.time`.
7. **Capacity Overflow Join**: Join a room that already has 6 players (`memberIds.size() == 6`).
8. **Non-Host Start Game**: Non-host member attempts to flip `status` from `'waiting'` to `'playing'`.
9. **Outsider Move Injection**: Authenticated non-member attempts to update `players` or `properties` in an active `'playing'` room.
10. **Immutable Field Tampering**: Room member attempts to overwrite `hostId` or `memberIds` during a gameplay move.
11. **Terminal State Mutation**: Room member attempts to update a room after `status` has reached `'finished'`.
12. **Blanket Room Scraping**: Authenticated user runs a `list` query on `monopoly_rooms` without filtering to rooms where `memberIds` contains their UID.
