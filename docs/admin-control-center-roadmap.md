# LEVEL Academy — Admin Control Center Roadmap

This document records the staged plan for upgrading the existing admin panel without replacing the current application architecture.

## Existing architecture (reviewed 2026-12-08)

- Admin UI: `app/admin/page.tsx` (large client-side page; approximately 186 KB).
- Data models and local persistence: `lib/academy-data.ts`.
- Firestore synchronization: `lib/firebase-sync.ts`.
- Firebase client/auth setup: `lib/firebase-client.ts`.
- Firestore authorization: `firestore.rules`.
- Existing UI areas include overview, courses, accounts, payments, and tools.
- Existing data features include payment orders, promo codes, bundles, gift vouchers, corporate requests, announcements, referrals, exports, and course/lesson management.
- The current admin UI checks the owner through the verified Google account email. Firestore rules additionally recognize documents in `admins/{uid}`.

## Important security finding

The repository also contains a separate username/password admin implementation in `lib/admin-auth.ts` and `app/api/auth/admin/route.ts`. Its initial-claim state and fallback session signing key are held in process memory. That state is not durable across server restarts or multiple server instances. The admin page currently uses Firebase Google authentication rather than this separate endpoint. Do not extend the legacy mechanism as the source of truth. Before changing or removing it, verify all route consumers and deployment behavior.

## Upgrade principles

1. Preserve the existing Next.js, React, Firebase and Firestore architecture.
2. Do not replace the existing admin page wholesale.
3. Keep the current owner account as the highest-privilege account.
4. Enforce authorization in Firestore rules and trusted server-side code, not only by hiding UI controls.
5. Avoid storing passwords, private contact details, payment receipts, or tokens in audit events.
6. Make sensitive operations traceable and provide confirmation for destructive actions.
7. Keep existing local fallback behavior where appropriate, but clearly distinguish local-only data from cloud-persisted data.
8. Validate changes with TypeScript, ESLint, production build, and Firestore security-rule tests before merging.

## Delivery phases

### Phase 1 — Access control and audit foundation
- Reconcile the Firebase owner/admin model with the unused legacy admin-auth route.
- Define explicit roles and permission capabilities.
- Add a safe admin-management workflow with owner-only role assignment and revocation.
- Add append-only audit events for sensitive admin actions.
- Update Firestore rules and security tests in the same change set.

### Phase 2 — Dashboard
- Build a reliable overview from Firestore-backed data.
- Show students, active enrollments, payments, revenue, pending reviews, and recent activity.
- Include 7-day / 30-day comparisons only when the underlying data supports them.
- Show loading, empty, stale, and error states distinctly.

### Phase 3 — Student management
- Search and filter students.
- View account, purchased courses, payment history, quiz progress, and certificates.
- Support safe course-access changes and account status actions with audit entries.

### Phase 4 — Course and learning management
- Improve course, module, lesson, video, and quiz workflows.
- Add validation, draft states, and safe deletion/restore strategy where supported.
- Preserve existing course IDs and stored data formats.

### Phase 5 — Payments and finance
- Improve payment review queue, receipt inspection, confirmation/rejection, refunds/adjustments if supported, and reconciliation.
- Ensure only authorized roles can view receipts or change payment status.
- Keep financial totals derived from canonical Firestore records.

### Phase 6 — Reports and operations
- Add date-filtered CSV reports and summary exports.
- Add system health / sync status, recent admin activity, and operational settings.
- Document deployment environment variables and recovery procedures.

## Acceptance checklist

- Existing student and teacher flows remain functional.
- Owner cannot be accidentally demoted or removed.
- Unauthorized users cannot perform privileged actions by calling Firestore directly.
- Admin role changes and sensitive operations are auditable.
- No secret or PII is exposed in client logs or audit records.
- `npm run lint` and `npm run build` pass.
- Firestore rules tests cover role escalation, privilege bypass, cross-user access, and unauthorized financial changes.
