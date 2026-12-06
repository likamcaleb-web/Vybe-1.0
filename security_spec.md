# VYBE Firestore Security Specification

## 1. Data Invariants

1. **Identity & PII Isolation**: Public creator profiles (`/users_public/{userId}`) contain zero PII (`email`, phone, address). Private PII and preferences live exclusively in `/users_private/{userId}`, readable and writable only by `request.auth.uid == userId`.
2. **Author Integrity**: Posts, comments, stories, and moderation reports cannot be created with a forged `authorId` or `reporterId`; incoming author UIDs must equal `request.auth.uid`.
3. **Immutable Ownership & Creation Time**: `uid`, `authorId`, `followerId`, `senderId`, `reporterId`, and `createdAt` cannot be modified after creation. `createdAt` must equal `request.time` on creation, and `updatedAt` must equal `request.time` on updates.
4. **Master Gate for Subcollections**: Comments and likes require the parent `/posts/{postId}` document to exist. Messages require the parent `/conversations/{conversationId}` document to exist and `request.auth.uid` to be in `participantIds` (bounded to exactly 2 participants).
5. **Private Conversation Confidentiality**: Conversations and messages are readable and writable strictly by their 2 participants (`request.auth.uid in resource.data.participantIds`), never exposed to unauthenticated or third-party users.
6. **Follow & Notification Scoping**: Follow records can only be created by `followerId == request.auth.uid` and deleted by `followerId` or `followingId`. Notifications can only be read/updated by `recipientId == request.auth.uid`.
7. **Resource & Path Guarding**: All document IDs are validated against `^[a-zA-Z0-9_-]+$` (`<= 256` chars), and every string and array field enforces strict `.size()` caps.

## 2. The "Dirty Dozen" Adversarial Payloads

1. **Shadow Field Injection on Public Profile**: Creating `/users_public/{uid}` with extra field `isAdmin: true` -> `PERMISSION_DENIED` (`keys().hasOnly(...)`).
2. **PII Leak Attempt**: Reading `/users_private/{otherUid}` as a signed-in non-owner -> `PERMISSION_DENIED`.
3. **Author Spoofing on Post**: Creating `/posts/{postId}` with `authorId: "victim_uid"` while signed in as `attacker_uid` -> `PERMISSION_DENIED`.
4. **Private Conversation Eavesdropping**: Listing or getting `/conversations/{convId}/messages/{msgId}` when caller is not in `participantIds` -> `PERMISSION_DENIED`.
5. **Blanket List Scraping on Notifications**: Querying `/notifications` without scoping to `recipientId == request.auth.uid` -> `PERMISSION_DENIED`.
6. **Unverified Email Write**: Attempting to create a post or comment when `request.auth.token.email_verified == false` -> `PERMISSION_DENIED`.
7. **Timestamp Forgery**: Creating a post with a backdated client timestamp instead of `request.time` -> `PERMISSION_DENIED`.
8. **Immutable Field Tampering**: Updating `/posts/{postId}` to change `authorId` or `createdAt` -> `PERMISSION_DENIED`.
9. **ID Poisoning**: Creating a document at `/posts/` with a 1500-character or special-character document ID -> `PERMISSION_DENIED` (`isValidId`).
10. **Payload Bomb**: Creating a post with a `caption` exceeding 2000 characters -> `PERMISSION_DENIED`.
11. **Orphaned Comment Write**: Creating a comment under `/posts/nonexistent_post/comments/c1` -> `PERMISSION_DENIED` (`exists()` parent gate).
12. **Report Status Escalation**: Creating `/reports/{reportId}` with `status: "reviewed"` or updating someone else's report -> `PERMISSION_DENIED`.
