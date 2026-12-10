/**
 * Dirty Dozen Security Rule Verification Matrix for LEVEL Academy
 * Maps each attack vector from security_spec.md to the exact rule invariant in firestore.rules.
 */

export interface SecurityRuleTestCase {
  id: string;
  targetPath: string;
  operation: "get" | "list" | "create" | "update" | "delete";
  expectedOutcome: "PERMISSION_DENIED";
  payload: Record<string, unknown>;
  enforcedBy: string;
}

export const DIRTY_DOZEN_CASES: SecurityRuleTestCase[] = [
  {
    id: "DD-01-role-escalation",
    targetPath: "/users/student_uid_1",
    operation: "create",
    expectedOutcome: "PERMISSION_DENIED",
    payload: {
      uid: "student_uid_1",
      name: "Student Attacker",
      role: "instructor",
      purchasedCourseIds: [],
    },
    enforcedBy: "incoming().role == 'student'",
  },
  {
    id: "DD-02-free-course-injection",
    targetPath: "/users/student_uid_1",
    operation: "update",
    expectedOutcome: "PERMISSION_DENIED",
    payload: {
      purchasedCourseIds: ["computer", "office", "ai"],
    },
    enforcedBy: "incoming().purchasedCourseIds == existing().purchasedCourseIds && affectedKeys().hasOnly(...)",
  },
  {
    id: "DD-03-shadow-field-injection",
    targetPath: "/users/student_uid_1",
    operation: "create",
    expectedOutcome: "PERMISSION_DENIED",
    payload: {
      uid: "student_uid_1",
      name: "Shadow User",
      role: "student",
      purchasedCourseIds: [],
      isVip: true,
    },
    enforcedBy: "data.keys().hasOnly(...)",
  },
  {
    id: "DD-04-cross-user-pii-read",
    targetPath: "/users/victim_uid/private/info",
    operation: "get",
    expectedOutcome: "PERMISSION_DENIED",
    payload: {},
    enforcedBy: "isOwner(userId) || isAdmin()",
  },
  {
    id: "DD-05-unscoped-orders-list",
    targetPath: "/paymentOrders",
    operation: "list",
    expectedOutcome: "PERMISSION_DENIED",
    payload: {},
    enforcedBy: "isAdmin() || (isSignedIn() && resource.data.ownerUid == request.auth.uid)",
  },
  {
    id: "DD-06-self-confirmed-payment",
    targetPath: "/paymentOrders/ord_fake_1",
    operation: "create",
    expectedOutcome: "PERMISSION_DENIED",
    payload: {
      id: "ord_fake_1",
      ownerUid: "student_uid_1",
      status: "confirmed",
    },
    enforcedBy: "incoming().status == 'pending'",
  },
  {
    id: "DD-07-status-shortcut-update",
    targetPath: "/paymentOrders/ord_real_1",
    operation: "update",
    expectedOutcome: "PERMISSION_DENIED",
    payload: {
      status: "confirmed",
    },
    enforcedBy: "allow update: if isAdmin()",
  },
  {
    id: "DD-08-unverified-admin-spoof",
    targetPath: "/courses/computer",
    operation: "update",
    expectedOutcome: "PERMISSION_DENIED",
    payload: {
      oneTimePrice: "0 som",
    },
    enforcedBy: "isVerifiedUser() requires request.auth.token.email_verified == true",
  },
  {
    id: "DD-09-orphan-comment",
    targetPath: "/lessons/non_existent/comments/c_1",
    operation: "create",
    expectedOutcome: "PERMISSION_DENIED",
    payload: {
      lessonId: "non_existent",
      message: "Orphan comment",
    },
    enforcedBy: "exists(/databases/$(database)/documents/lessons/$(lessonId))",
  },
  {
    id: "DD-10-fake-instructor-reply",
    targetPath: "/lessons/computer-1/comments/c_1",
    operation: "update",
    expectedOutcome: "PERMISSION_DENIED",
    payload: {
      replyText: "Access granted by fake admin",
    },
    enforcedBy: "affectedKeys().hasOnly(['message', 'updatedAt']) for non-admin",
  },
  {
    id: "DD-11-id-poisoning",
    targetPath: `/courses/${"x".repeat(200)}`,
    operation: "create",
    expectedOutcome: "PERMISSION_DENIED",
    payload: {
      id: "x".repeat(200),
    },
    enforcedBy: "isValidId(courseId) restricts size <= 128 and regex ^[a-zA-Z0-9_\\-]+$",
  },
  {
    id: "DD-12-negative-progress-timestamp",
    targetPath: "/users/student_uid_1/progress/computer-1",
    operation: "create",
    expectedOutcome: "PERMISSION_DENIED",
    payload: {
      watchedSeconds: -120,
      updatedAt: "2099-01-01T00:00:00Z",
    },
    enforcedBy: "watchedSeconds >= 0 && updatedAt == request.time",
  },
  {
    id: "DD-13-student-quiz-question-injection",
    targetPath: "/quizQuestions/q_hacked_1",
    operation: "create",
    expectedOutcome: "PERMISSION_DENIED",
    payload: {
      id: "q_hacked_1",
      courseId: "computer",
      prompt: "Unauthorized student question?",
      options: ["A", "B", "C", "D"],
      correctIndex: 0,
      explanation: "",
      difficulty: "easy",
      active: true,
      authorUid: "student_uid_1",
      authorName: "Student",
      authorRole: "instructor",
    },
    enforcedBy: "isQuizModerator() restricts writes to isAdmin() or verified role == 'instructor'",
  },
];
