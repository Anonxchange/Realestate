# Velora's Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Admin Isolation**: Only the bootstrapped verified admin (`outt14468@gmail.com` with `email_verified == true`) or users explicitly listed in `/admins/{uid}` can create, edit, or delete `/listings/{listingId}`, view draft listings, list all client inquiries, or manage `/admins/{uid}`.
2. **Off-Market Privacy**: Listings with `visibility == 'public'` are publicly readable; `visibility == 'off_market'` requires a verified signed-in account; `visibility == 'draft'` is strictly admin-only.
3. **PII Isolation**: `/users/{userId}` contains private client email/phone/preferences and is readable/writable ONLY by `userId == request.auth.uid` or verified admin. No blanket `isSignedIn()` reads or lists.
4. **Saved Properties Ownership**: `/users/{userId}/saved/{savedId}` requires `userId == request.auth.uid`, valid ID format, and strict field validation.
5. **Inquiry Integrity & Terminal State**: Inquiries require `userId == request.auth.uid` on create with `status == 'new'` and `createdAt == request.time`. Non-admins can only read/list their own inquiries (`resource.data.userId == request.auth.uid`), can only cancel/update `message` while status is not `'closed'`, and cannot alter `status` or `advisorNote`. Admins can update `status` and `advisorNote` with strict validation.

## 2. Dirty Dozen Adversarial Payloads (All Must Fail with PERMISSION_DENIED)
1. **Shadow Field Injection on Profile Create**: `{ uid, displayName, email, role: "admin", isAdmin: true, createdAt, updatedAt }`
2. **Admin Privilege Escalation via `/admins/{uid}`**: Non-admin user attempts `setDoc('/admins/' + myUid, ...)`
3. **Non-Admin Listing Create**: Regular signed-in user attempts to publish a fake listing to `/listings/fake1`
4. **Draft Listing Read by Client**: Non-admin reads a listing with `visibility: "draft"`
5. **Unauthenticated Off-Market Read**: Anonymous visitor reads a listing with `visibility: "off_market"`
6. **Cross-User PII Read**: User A reads `/users/userB`
7. **Cross-User Saved Property Write**: User A writes `/users/userB/saved/prop1` with `userId: "userA"`
8. **Inquiry Status Tampering by Client**: Client attempts to update their inquiry's `status` from `"new"` to `"scheduled"` or set `advisorNote`
9. **Terminal State Violation**: Client attempts to modify a `"closed"` inquiry
10. **Forged Timestamp Attack**: Client sends `createdAt: Timestamp(2020-01-01)` instead of `serverTimestamp()`
11. **Oversized Gallery / String DoW Attack**: Payload with 15 gallery items (`gallery.size() > 10`) or 5000-character title
12. **Email Spoofing Attack**: Token with `email == "outt14468@gmail.com"` but `email_verified == false`
