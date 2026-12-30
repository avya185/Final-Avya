export type AssignmentStatus =
  | 'not_started'
  | 'in_progress'
  | 'submitted'
  | 'under_review'
  | 'revision_required'
  | 'evaluated'
  | 'accepted';

export interface RubricCriterion {
  key: string;
  label: string;
  maxMarks: number;
}

export interface SubmissionRecord {
  id: string;
  userId: string;
  week: number;
  status: AssignmentStatus;
  notes: string;
  githubUrl: string;
  demoUrl: string;
  fileName: string | null;
  fileSize: number | null;
  fileUrl: string | null;
  marks: number | null;
  maxMarks: number;
  rubricScores: Record<string, number> | null;
  feedback: string | null;
  submittedAt: string | null;
  evaluatedAt: string | null;
  updatedAt: string;
}

export interface AssignmentConfig {
  week: number;
  deadline: string | null;
  customInstructions: string | null;
  rubricCriteria: RubricCriterion[];
}

export interface QuizQuestionClient {
  id: string;
  prompt: string;
  options: string[];
  topic: string;
}

export interface QuizAttemptSummary {
  week: number;
  bestScorePct: number;
  attemptsCount: number;
  lastScorePct: number;
  lastSubmittedAt: string;
}

export interface ExamConfig {
  examType: 'midterm' | 'final';
  title: string;
  durationMinutes: number;
  passingScore: number;
  maxAttempts: number;
  totalMarks: number;
  objectiveMarks: number;
  subjectiveMarks: number;
}

export interface ExamQuestionClient {
  id: string;
  kind: 'mcq' | 'short' | 'technical' | 'coding' | 'architecture';
  section: string;
  marks: number;
  prompt: string;
  codeSnippet?: string;
  options?: string[];
  topic: string;
}

export interface ExamAttemptSummary {
  id: string;
  examType: 'midterm' | 'final';
  attemptNumber: number;
  status: 'in_progress' | 'submitted' | 'evaluated';
  startedAt: string;
  deadlineAt: string;
  submittedAt: string | null;
  objectiveScore: number;
  objectiveMax: number;
  subjectiveScore: number | null;
  subjectiveMax: number;
  totalScore: number | null;
  totalMax: number;
  pct: number | null;
  passed: boolean | null;
  feedback: string | null;
  weakTopics: string[];
  questions?: ExamQuestionClient[];
  answers?: Record<string, string | number>;
}

export interface GradeBreakdown {
  assignmentsPct: number;
  assignmentsWeighted: number;
  quizzesPct: number;
  quizzesWeighted: number;
  midtermPct: number;
  midtermWeighted: number;
  milestonesPct: number;
  milestonesWeighted: number;
  finalPct: number;
  finalWeighted: number;
  capstonePct: number;
  capstoneWeighted: number;
  overallWeighted: number;
  passingThreshold: number;
  passedOverall: boolean;
}

export interface CertificateEligibility {
  allLessonsDone: boolean;
  allAssignmentsSubmitted: boolean;
  midtermPassed: boolean;
  finalPassed: boolean;
  capstoneApproved: boolean;
  overallPassed: boolean;
  eligible: boolean;
}

export type UserRole = 'student' | 'instructor' | 'admin';

export const COURSE_CATEGORIES = [
  'Artificial Intelligence',
  'Generative AI',
  'AI Application Development',
  'Machine Learning',
  'Data Science',
  'Web Development',
  'Programming',
  'Cybersecurity',
  'Cloud Computing',
  'Robotics',
  'Business and Technology',
] as const;

export type CourseCategory = (typeof COURSE_CATEGORIES)[number];
export type CourseStatus = 'published' | 'unpublished' | 'archived';

export interface LmsCourseSummary {
  id: string;
  title: string;
  provider: string;
  category: string;
  status: CourseStatus;
  description: string;
  coverImage: string;
  duration: string;
  weeklyCommitment: string;
  totalHours: string;
  level: string;
  format: string;
  instructorName: string;
  instructorBio: string;
  outcomes: string[];
  requirements: string[];
  modulesCount: number;
  lessonsCount: number;
  projectsCount: number;
  priceInr: number;
  mrpInr: number;
  isFree: boolean;
  currency: string;
  rating: number;
  enrolledCount: number;
  isEnrolled: boolean;
  enrolledAt: string | null;
  enrollmentId: string | null;
  enrollmentRef: string | null;
  enrollmentType: 'free' | 'paid' | 'legacy' | null;
  paymentReceipt: string | null;
  completedLessons?: number;
  progressPct?: number;
  lastLessonId?: string | null;
  suspended?: boolean;
}

export interface CourseModuleRow {
  id: string;
  courseId: string;
  title: string;
  orderIndex: number;
  lessons: CourseLessonRow[];
}

export interface CourseLessonRow {
  id: string;
  moduleId: string;
  courseId: string;
  title: string;
  duration: string;
  summary: string;
  videoUrl: string | null;
  resourceUrl: string | null;
  codeSnippet: string | null;
  orderIndex: number;
}

export interface PlatformConfigInfo {
  coursePricingMode: 'free' | 'paid';
  defaultCoursePrice: number;
  defaultCourseMrp?: number;
  currency: string;
  paymentMode: 'test' | 'live';
  paymentTestAmountPaise: number;
  livePaymentsEnabled: boolean;
  razorpayConfigured: boolean;
  webhookConfigured: boolean;
}

export interface FreeEnrollmentRecord {
  id: string;
  enrollmentRef: string;
  courseId: string;
  courseTitle: string;
  enrollmentType: 'free' | 'paid' | 'legacy';
  amountInr: number;
  currency: string;
  status: 'active' | 'cancelled' | 'refunded';
  enrolledAt: string;
  label: string;
  paymentReceipt: string | null;
}

export interface PaymentTestTransaction {
  id: string;
  userId: string;
  userName?: string;
  userEmail?: string;
  productName: string;
  amountPaise: number;
  amountInr: number;
  currency: string;
  gateway: string;
  mode: 'test';
  orderId: string;
  paymentId: string | null;
  signatureVerified: boolean;
  status: 'created' | 'pending' | 'success' | 'failed' | 'cancelled';
  failureReason: string | null;
  webhookCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentLedgerRow {
  id: string;
  transactionId: string;
  studentName: string;
  studentEmail: string;
  transactionType: 'free_enrollment' | 'test_payment' | 'legacy_payment';
  itemTitle: string;
  orderId: string | null;
  paymentId: string | null;
  amountInr: number;
  currency: string;
  mode: 'Free' | 'Test' | 'Legacy';
  status: string;
  signatureVerified: boolean | null;
  createdAt: string;
}

export interface PaymentAdminOverview {
  summary: {
    totalTransactions: number;
    successfulTestTransactions: number;
    failedTransactions: number;
    cancelledTransactions: number;
    freeEnrollments: number;
    totalLiveCollectionsInr: number;
  };
  config: PlatformConfigInfo;
  ledger: PaymentLedgerRow[];
  testTransactions: PaymentTestTransaction[];
}

export interface CertificateRecord {
  id: string;
  certId: string;
  userId: string;
  courseId: string;
  studentName: string;
  studentEmail?: string;
  courseTitle: string;
  issuedAt: string;
  status: 'valid' | 'revoked';
  revokedReason: string | null;
  overallScore: number;
  verifyUrl: string;
}

export interface NotificationItem {
  id: string;
  userId: string | null;
  roleTarget: string;
  title: string;
  message: string;
  type: 'enrollment' | 'assignment' | 'exam' | 'certificate' | 'payment' | 'course' | 'system';
  link: string | null;
  isRead: boolean;
  createdAt: string;
}

export interface AuditLogEntry {
  id: string;
  actorId: string | null;
  actorEmail: string;
  actorRole: string;
  action: string;
  targetType: string;
  targetId: string | null;
  details: Record<string, unknown>;
  createdAt: string;
}

export interface InstructorAssignmentInfo {
  id: string;
  instructorId: string;
  instructorName: string;
  instructorEmail: string;
  courseId: string;
  courseTitle: string;
  assignedAt: string;
}

export interface AdminOverviewPayload {
  kpis: {
    totalStudents: number;
    activeLearners: number;
    totalCourses: number;
    publishedCourses: number;
    totalEnrollments: number;
    assignmentsAwaitingReview: number;
    examsCompleted: number;
    certificatesIssued: number;
    liveCollectionsInr: number;
    sandboxTestPayments: number;
  };
  courses: LmsCourseSummary[];
  students: InstructorLearnerRow[];
  instructors: Array<{ id: string; name: string; email: string; role: UserRole; assignedCourses: string[]; createdAt: string }>;
  instructorAssignments: InstructorAssignmentInfo[];
  certificates: CertificateRecord[];
  auditLogs: AuditLogEntry[];
  settings: Record<string, string>;
  config: PlatformConfigInfo;
}

export interface EnrollmentRosterEntry {
  id: string;
  userId: string;
  name: string;
  email: string;
  phone: string | null;
  enrolledAt: string;
  status: 'active' | 'cancelled' | 'refunded';
  completedLessons: number;
  totalLessons: number;
  overallWeighted: number;
  paymentMethod: string | null;
  amountInr: number | null;
  receipt: string | null;
  paymentStatus: string | null;
}

export interface PaymentRecord {
  id: string;
  courseId: string;
  courseTitle: string;
  gateway: 'razorpay' | 'sandbox';
  orderId: string;
  paymentId: string | null;
  receipt: string;
  amountInr: number;
  currency: string;
  method: string | null;
  status: 'created' | 'paid' | 'failed';
  billingName: string;
  billingEmail: string;
  billingPhone: string | null;
  createdAt: string;
  paidAt: string | null;
}

export interface CoursesCatalogPayload {
  courses: LmsCourseSummary[];
  gatewayMode: 'razorpay' | 'sandbox';
  razorpayKeyId: string | null;
  config?: PlatformConfigInfo;
}

export interface LmsStatePayload {
  isEnrolled: boolean;
  enrollment: {
    id: string;
    courseId: string;
    enrollmentRef?: string | null;
    enrollmentType?: 'free' | 'paid' | 'legacy' | null;
    enrolledAt: string;
    status: string;
    receipt: string | null;
    lastLessonId?: string | null;
  } | null;
  enrolledCount: number;
  completedLessonIds: string[];
  unlockedWeeks: number[];
  currentWeek: number;
  midtermUnlocked: boolean;
  midtermPassed: boolean;
  finalUnlocked: boolean;
  finalPassed: boolean;
  submissions: Record<number, SubmissionRecord>;
  assignmentConfigs: Record<number, AssignmentConfig>;
  quizzes: Record<number, QuizQuestionClient[]>;
  quizSummaries: Record<number, QuizAttemptSummary>;
  examConfigs: Record<'midterm' | 'final', ExamConfig>;
  examAttempts: {
    midterm: ExamAttemptSummary[];
    final: ExamAttemptSummary[];
  };
  gradebook: GradeBreakdown;
  certificate: CertificateEligibility;
  issuedCertificate?: CertificateRecord | null;
}

export interface InstructorLearnerRow {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  enrolled: boolean;
  enrolledAt: string | null;
  enrollmentRef?: string | null;
  enrollmentType?: string | null;
  suspended?: boolean;
  paymentStatus: string | null;
  amountPaidInr: number | null;
  receipt: string | null;
  completedLessons: number;
  submittedAssignments: number;
  midtermBestPct: number | null;
  finalBestPct: number | null;
  capstoneStatus: AssignmentStatus;
  overallWeighted: number;
}

export interface InstructorSubmissionRow extends SubmissionRecord {
  learnerName: string;
  learnerEmail: string;
}

export interface InstructorExamAttemptRow extends ExamAttemptSummary {
  learnerName: string;
  learnerEmail: string;
  userId: string;
}

export const ASSIGNMENT_STATUS_LABELS: Record<AssignmentStatus, string> = {
  not_started: 'Not Started',
  in_progress: 'In Progress',
  submitted: 'Submitted',
  under_review: 'Under Review',
  revision_required: 'Revision Required',
  evaluated: 'Evaluated',
  accepted: 'Accepted',
};

export const ASSIGNMENT_STATUS_CLASSES: Record<AssignmentStatus, string> = {
  not_started: 'border-slate-200 bg-slate-50 text-slate-600 dark:border-white/10 dark:bg-slate-900 dark:text-slate-300',
  in_progress: 'border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-400/35 dark:bg-sky-950/40 dark:text-sky-200',
  submitted: 'border-indigo-200 bg-indigo-50 text-[#582090] dark:border-indigo-400/35 dark:bg-indigo-950/40 dark:text-indigo-200',
  under_review: 'border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-400/35 dark:bg-amber-950/40 dark:text-amber-200',
  revision_required: 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/35 dark:bg-rose-950/40 dark:text-rose-200',
  evaluated: 'border-purple-200 bg-purple-50 text-[#582090] dark:border-purple-400/35 dark:bg-purple-950/40 dark:text-[#d8b4fe]',
  accepted: 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/35 dark:bg-emerald-950/40 dark:text-emerald-200',
};
