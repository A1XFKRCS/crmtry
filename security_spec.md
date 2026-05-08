# Security Specification for LeadConnect CRM

## 1. Data Invariants
- Leads must have an `ownerId` matching a valid user.
- Timestamps (`createdAt`, `updatedAt`, `lastActivityAt`) must be server-generated.
- Deal `value` must be a non-negative number.
- `status` must be one of the predefined pipeline stages.
- Users can only read/write their own user profile data.
- All users must be email-verified.

## 2. The "Dirty Dozen" Payloads (Anti-Patterns)
1. **Identity Spoofing**: Creating a lead with someone else as `ownerId`.
2. **Privilege Escalation**: Updating own user record to `role: 'Admin'`.
3. **Ghost Field Injection**: Adding `isVerified: true` to a lead document.
4. **Invalid State Transition**: Changing lead status to `Won` without a `value`. (Maybe not strictly rule-enforced, but good to think about).
5. **PII Leak**: A non-authenticated user trying to list all emails.
6. **Immutable Field Write**: Attempting to change `createdAt` on update.
7. **Orphaned Write**: Creating an activity for a non-existent lead.
8. **Resource Poisoning**: Providing a 1MB string for a lead's name.
9. **Status Shortcut**: Jumping from `New` to `Negotiation` (if we had strict sequencing, but we'll stick to basic schema).
10. **Malicious ID**: Using `../admin/leads` as a document ID.
11. **Client-Trusted Timestamp**: Sending a fake `createdAt` from the past.
12. **Negative Value**: Setting a deal value to `-5000`.

## 3. Test Runner (Draft)
```ts
// firestore.rules.test.ts
// This file would be used with @firebase/rules-unit-testing
// We will verify that all above payloads return PERMISSION_DENIED.
```
