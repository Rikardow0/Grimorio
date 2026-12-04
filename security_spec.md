# Security Specification — Grimorio Google-Only Profiles

## 1. Data Invariants & Master Source of Truth
1. **Google-Only Verified Identity**: Every read and write across `/users/{userId}` and all subcollections strictly requires `request.auth != null && request.auth.token.email_verified == true && request.auth.uid == userId`.
2. **PII Isolation**: `/users/{userId}` stores the owner's email and avatar. Blanket reads and `allow list` on `/users` are strictly forbidden; only `isVerifiedOwner(userId)` may `get`, `create`, or `update` their own account document.
3. **Master Gate Relational Integrity**:
   - `/users/{userId}/profiles/{profileId}` can only be accessed if parent `/users/$(userId)` exists and belongs to `request.auth.uid`.
   - `/users/{userId}/profiles/{profileId}/sections/{sectionId}` and `/days/{dayId}` can only be accessed if parent `/users/$(userId)/profiles/$(profileId)` exists and belongs to `request.auth.uid`.
4. **Strict Keys & Immutability**:
   - Every create checks `keys().hasAll(...)` and `keys().hasOnly(...)` to block shadow/ghost fields.
   - Every update begins with `isValid[Entity](incoming())`, locks immutable fields (`ownerId`, `createdAt`, `profileId`, `sectionKey`, `dayKey`), requires `updatedAt == request.time`, and restricts mutated keys with `affectedKeys().hasOnly(...)`.
5. **Path Hardening & Bounded Strings**: All document IDs satisfy `isValidId(id)` (`^[a-zA-Z0-9_-]+$`, `<= 128` chars); `sectionId` must be one of `core`, `med`, `mes`, `tbl`; `dayId` must match `^[0-9]{4}-[0-9]{2}-[0-9]{2}$`.

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated Read**: Anonymous client attempts `get(/users/uid_a)` -> DENIED (`request.auth == null`).
2. **Unverified Email Spoofing**: Authenticated user with `email_verified: false` attempts `create(/users/uid_a)` -> DENIED.
3. **Cross-Tenant PII Leak**: User B attempts `get(/users/uid_a)` -> DENIED (`request.auth.uid != userId`).
4. **User Enumeration / Collection Scrape**: User A attempts `list(/users)` -> DENIED (`allow list: if false`).
5. **Identity Spoofing on Create**: User A attempts `create(/users/uid_a/profiles/p1)` with `ownerId: "uid_b"` -> DENIED (`ownerId != request.auth.uid`).
6. **Shadow Field Injection**: User A attempts `create(/users/uid_a/profiles/p1)` with ghost field `isAdmin: true` -> DENIED (`keys().hasOnly(...)`).
7. **Orphaned Profile Write**: User A attempts `create(/users/uid_a/profiles/p1)` before `/users/uid_a` exists -> DENIED (Master Gate `exists(/users/uid_a)`).
8. **Immutable Field Tampering**: User A attempts `update(/users/uid_a/profiles/p1)` changing `ownerId` or `createdAt` -> DENIED.
9. **Client Timestamp Forgery**: User A attempts `create` or `update` with client-supplied `updatedAt != request.time` -> DENIED.
10. **ID Poisoning / Resource Exhaustion**: User A attempts `create(/users/uid_a/profiles/<200-char-invalid-id>)` or `name` > 60 chars -> DENIED (`isValidId` + `.size()` check).
11. **Invalid Section Partition**: User A attempts `create(/users/uid_a/profiles/p1/sections/evil)` -> DENIED (`sectionId in ['core','med','mes','tbl']`).
12. **Cross-Profile Day Injection**: User A attempts `create(/users/uid_a/profiles/p1/days/2026-12-04)` with `profileId: "p2"` or `dayKey: "invalid"` -> DENIED (`profileId == profileId && dayKey == dayId`).
