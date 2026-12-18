# BenchTag Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Strict Per-User Isolation**: Every document under `/users/{userId}`, `/users/{userId}/items/{itemId}`, `/users/{userId}/comps/{compId}`, and `/users/{userId}/events/{eventId}` is readable and writable exclusively by `request.auth.uid == userId` with `request.auth.token.email_verified == true` on writes.
2. **Master Gate**: Subcollection creates and updates verify the parent `/users/{userId}` document exists and belongs to `request.auth.uid`.
3. **Immutable Ownership & Timestamps**: `userId`, `id`, and `createdAt` can never be mutated after creation; `createdAt` on create and `updatedAt` on create/update must equal `request.time`.
4. **Terminal State Locking**: Once a `WoodItem` reaches `status == 'sold'`, its record is locked against further edits to protect historical profit records (makers duplicate it to start a new batch).
5. **Volumetric & Schema Guardrails**: Every string has explicit `.size()` bounds matching `firebase-blueprint.json`, every array (`collections`, `readyChannels`) is strictly bounded in size and element type, and no unknown shadow fields are permitted (`hasOnly`).

## 2. The "Dirty Dozen" Adversarial Payloads (All Must Return PERMISSION_DENIED)
1. **Cross-Tenant Profile Read**: User B attempts `get` on `/users/userA`.
2. **Cross-Tenant Item List**: User B attempts `list` on `/users/userA/items`.
3. **Unverified Email Write**: User A with `email_verified: false` attempts `create` on `/users/userA/items/item1`.
4. **Shadow Field Injection (Profile)**: User A attempts to add `isAdmin: true` on `/users/userA`.
5. **Shadow Field Injection (Item)**: User A attempts to update `/users/userA/items/item1` with extra key `verifiedBySystem: true`.
6. **Identity Spoofing**: User A attempts to create `/users/userA/items/item1` with `userId: "userB"`.
7. **ID Poisoning**: User A attempts to create `/users/userA/items/invalid$id!with*badchars` or a 200-char ID.
8. **Client Timestamp Forgery**: User A creates `/users/userA/comps/comp1` with a backdated `createdAt` != `request.time`.
9. **Immutable Field Tampering**: User A updates `/users/userA/items/item1` trying to alter `createdAt` or `userId`.
10. **Terminal State Violation**: User A attempts to edit `marketplacePrice` on an item whose existing `status` is `'sold'`.
11. **Array Exhaustion**: User A updates `/users/userA` with `collections` containing 20 entries (> 15 max).
12. **Orphan Subcollection Write**: User A attempts to create `/users/userA/items/item1` before `/users/userA` parent profile exists.
