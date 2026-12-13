# B GYM Firestore Security Specification (Phase 0)

## 1. Data Invariants
1. **Strict Ownership**: Every document in `/users/{userId}` and its subcollections (`sessions`, `weightLogs`, `achievements`, `aiRecommendations`, `scheduleOverrides`) is strictly private to the authenticated user whose `request.auth.uid == userId` and `request.auth.token.email_verified == true`.
2. **Identity Integrity**: Every document's `uid` / `userId` field must match both `userId` path segment and `request.auth.uid`, and cannot be altered after creation.
3. **Path ID Hardening**: Every `{userId}`, `{sessionId}`, `{logId}`, `{achievementId}`, `{recId}`, `{overrideId}` must match `^[a-zA-Z0-9_\-]+$` and be at most 128 characters.
4. **Strict Key & Bound Enforcement**: All writes validate required keys (`hasAll`), allowed keys (`hasOnly`), field types, string max lengths, numeric bounds, and array max sizes (`goals.size() <= 6`, `equipment.size() <= 25`, `exercises.size() <= 10`, `replacements.size() <= 10`).
5. **Temporal Integrity**: `createdAt` (and `updatedAt` / `earnedAt`) timestamps must equal server `request.time`, and `createdAt` is immutable on update.
6. **Terminal State Locking**: Once an `AIRecommendation` has `status` set to `accepted` or `rejected`, it cannot be changed back or modified.

## 2. Dirty Dozen Adversarial Payloads (Must Return PERMISSION_DENIED)
1. Unauthenticated read/write to `/users/userA`.
2. Authenticated `userB` reading or listing `/users/userA/sessions`.
3. Unverified email user (`email_verified: false`) writing `/users/userA`.
4. Identity spoofing: `userA` writing `/users/userA/sessions/s1` with `userId: "userB"`.
5. Ghost field injection: `userA` creating `/users/userA` with extra key `isAdmin: true`.
6. Path poisoning: `userA` writing `/users/userA/sessions/invalid$id!`.
7. Resource exhaustion: `userA` writing `notes` longer than 1000 chars in a `WorkoutSession`.
8. Unbounded array attack: `userA` writing 50 items to `equipment` in `UserProfile`.
9. Client timestamp forgery: `userA` creating a session with `createdAt` in the past instead of `request.time`.
10. Immutable field mutation: `userA` updating `createdAt` or `uid` on `/users/userA`.
11. Unwhitelisted update key: `userA` updating `/users/userA/aiRecommendations/r1` with `reason` instead of only `status`.
12. Terminal state bypass: `userA` changing an `AIRecommendation` from `accepted` back to `pending`.
