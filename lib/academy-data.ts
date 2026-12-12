export type CourseId = string;

export interface CourseModule {
  id: string;
  title: string;
  summary: string;
  duration: string;
}

export interface CourseInfo {
  id: CourseId;
  number: string;
  title: string;
  tag: string;
  description: string;
  fullDescription: string;
  image: string;
  iconKey?: string;
  duration: string;
  level: string;
  format: string;
  oneTimePrice: string;
  comingSoon?: boolean;
  trialVideoTitle?: string;
  trialVideoDescription?: string;
  trialVideoSourceType?: "indexeddb" | "url" | null;
  trialVideoRef?: string;
  trialVideoFileName?: string;
  outcomes: string[];
  modules: CourseModule[];
}

export const COURSE_PRESET_IMAGES: Array<{ label: string; url: string }> = [
  { label: "Kompyuter savodxonligi", url: "/images/course-computer-akiro.png" },
  { label: "Office dasturlari", url: "/images/office-option.png" },
  { label: "AI mutaxassisi", url: "/images/ai-option.png" },
  { label: "Ingliz tili", url: "/images/english-option.png" },
  {
    label: "Yöl harakati qoidalari",
    url: "/assets/aistudio/file_00000000854882108481700759afa667_4e218e5b.png",
  },
  {
    label: "Frontend dasturlaş",
    url: "/assets/aistudio/file_0000000006488210b85c02adffad2588_3de17590.png",
  },
  {
    label: "Backend & API",
    url: "/assets/aistudio/file_00000000c2c081f4b0a67f0a4ae248e7_5a9c0c1c.png",
  },
  {
    label: "Kiberxavfsizlik",
    url: "/assets/aistudio/file_000000009ddc820abb63df1cac453773_0ecabec4.png",
  },
];

export interface PaymentRecord {
  id: string;
  ownerUid?: string;
  studentId: string;
  studentName: string;
  studentContact: string;
  courseId: CourseId;
  courseTitle: string;
  amountText: string;
  amountValue: number;
  method: "humo" | "visa" | "click" | "payme" | "paynet" | "uzcard" | "karta" | "naqd" | "admin";
  status: "confirmed" | "pending" | "rejected";
  receiptDataUrl?: string;
  receiptFileName?: string;
  promoCode?: string;
  discountPercent?: number;
  originalAmountText?: string;
  referralCode?: string;
  referrerUid?: string;
  referralBonusSom?: number;
  bundleCourseIds?: CourseId[];
  isGift?: boolean;
  giftRecipientName?: string;
  giftMessage?: string;
  generatedGiftCode?: string;
  note?: string;
  createdAt: string;
}

export interface PromoCodeRecord {
  id: string;
  code: string;
  discountPercent: number;
  courseId: CourseId;
  description: string;
  active: boolean;
  expiresAt?: string;
  singleUse?: boolean;
  usedAt?: string;
  usedOrderId?: string;
  source?: "admin" | "winter_game";
  createdAt: string;
  updatedAt: string;
}

export interface PaymentSettings {
  lifetimeNote: string;
  adminTelegram: string;
  cardNumber: string;
  cardHolder: string;
  uzcardCardNumber: string;
  humoCardNumber: string;
  visaCardNumber: string;
  paymeEnabled: boolean;
  clickEnabled: boolean;
  paynetEnabled: boolean;
  humoEnabled: boolean;
  uzcardEnabled: boolean;
  visaEnabled: boolean;
  cardEnabled: boolean;
}

export interface QuizQuestion {
  id: number;
  prompt: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
}

export type QuizDifficulty = "easy" | "medium" | "hard";

export interface CustomQuizQuestionRecord {
  id: string;
  courseId: CourseId;
  prompt: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
  difficulty: QuizDifficulty;
  active: boolean;
  authorUid: string;
  authorName: string;
  authorRole: "instructor" | "admin";
  createdAt: string;
  updatedAt: string;
}

export interface InteractiveQuizItem {
  id: string;
  courseId: CourseId;
  prompt: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
  difficulty: QuizDifficulty;
  isCustom: boolean;
  authorName?: string;
}

export interface PortalLesson {
  id: string;
  courseId: CourseId;
  moduleNumber: number;
  title: string;
  shortDescription: string;
  status: "preparing" | "ready";
  videoSourceType: "indexeddb" | "url" | null;
  videoRef: string;
  videoFileName?: string;
  updatedAt: string;
  questions: QuizQuestion[];
}

export interface EnrollmentRecord {
  id: string;
  courseId: CourseId;
  courseTitle: string;
  fullName: string;
  email?: string;
  contact: string;
  format: "Onlayn";
  note: string;
  createdAt: string;
}

export interface QuizAttempt {
  id: string;
  lessonId: string;
  courseId: CourseId;
  studentName: string;
  score: number;
  total: number;
  answers: number[];
  completedAt: string;
}

export interface LessonProgressRecord {
  lessonId: string;
  courseId: CourseId;
  ownerUid?: string;
  watchedSeconds: number;
  durationSeconds: number;
  completedVideo: boolean;
  bestQuizScore: number;
  quizCompleted: boolean;
  completedAt?: string;
  updatedAt: string;
}

export interface CourseCertificate {
  id: string;
  ownerUid: string;
  studentName: string;
  courseId: CourseId;
  courseTitle: string;
  averageScore: number;
  completedLessons: number;
  totalLessons: number;
  certificateCode: string;
  issuedAt: string;
}

export interface LessonCommentRecord {
  id: string;
  lessonId: string;
  courseId: CourseId;
  authorUid: string;
  authorName: string;
  authorRole: "student" | "instructor";
  authorAvatarTheme?: AvatarPresetId;
  message: string;
  replyText: string;
  repliedByName?: string;
  repliedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CourseProgressSummary {
  courseId: CourseId;
  totalReadyLessons: number;
  completedLessons: number;
  percent: number;
  averageQuizPercent: number;
  eligibleForCertificate: boolean;
}

export type AvatarPresetId = "ocean" | "cobalt" | "emerald" | "indigo" | "amber";

export const AVATAR_PRESETS: Array<{
  id: AvatarPresetId;
  label: string;
  gradient: string;
}> = [
  { id: "ocean", label: "Osmon köki", gradient: "linear-gradient(135deg, #0ea5e9, #1d4ed8)" },
  { id: "cobalt", label: "Tungi dengiz", gradient: "linear-gradient(135deg, #17344d, #2d739e)" },
  { id: "emerald", label: "Zumrad", gradient: "linear-gradient(135deg, #10b981, #047857)" },
  { id: "indigo", label: "Binafşa", gradient: "linear-gradient(135deg, #6366f1, #4338ca)" },
  { id: "amber", label: "Quyoşli", gradient: "linear-gradient(135deg, #f59e0b, #d97706)" },
];

export function getAvatarGradient(preset?: AvatarPresetId): string {
  return (
    AVATAR_PRESETS.find((p) => p.id === preset)?.gradient ??
    AVATAR_PRESETS[0].gradient
  );
}

export function getUserInitials(name?: string): string {
  const parts = (name ?? "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "LA";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
}

export interface PortalUser {
  id?: string;
  name: string;
  email?: string;
  contact: string;
  role: "student" | "instructor";
  courseId?: CourseId;
  purchasedCourseIds?: CourseId[];
  avatarTheme?: AvatarPresetId;
  avatarUrl?: string;
  goal?: string;
  referralCode?: string;
  referredByCode?: string;
  createdAt?: string;
}

export interface PortalAccount {
  id: string;
  name: string;
  email: string;
  contact: string;
  role: "student";
  courseId?: CourseId;
  purchasedCourseIds?: CourseId[];
  avatarTheme?: AvatarPresetId;
  avatarUrl?: string;
  goal?: string;
  referralCode?: string;
  referredByCode?: string;
  format?: "Onlayn";
  password: string;
  createdAt: string;
}

export interface CourseReviewRecord {
  id: string;
  courseId: CourseId;
  authorUid: string;
  authorName: string;
  authorAvatarTheme?: AvatarPresetId;
  rating: number;
  comment: string;
  verifiedPurchase: boolean;
  createdAt: string;
  updatedAt: string;
}

export type UserNotificationType =
  | "payment"
  | "reply"
  | "lesson"
  | "referral"
  | "system";

export interface UserNotificationRecord {
  id: string;
  ownerUid: string;
  type: UserNotificationType;
  title: string;
  message: string;
  href: string;
  read: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface LessonBookmarkRecord {
  lessonId: string;
  courseId: CourseId;
  ownerUid: string;
  lessonTitle: string;
  createdAt: string;
  updatedAt: string;
}

export interface ReferralRecord {
  code: string;
  ownerUid: string;
  ownerName: string;
  discountPercent: number;
  usageCount: number;
  bonusBalanceSom: number;
  createdAt: string;
  updatedAt: string;
}

export const REFERRAL_DISCOUNT_PERCENT = 3;
export const REFERRAL_BONUS_SOM = 25000;

export type BadgeId =
  | "first_lesson"
  | "quiz_pass"
  | "quiz_perfect"
  | "streak_3"
  | "streak_7"
  | "multi_course"
  | "cert_earned"
  | "xp_1000";

export interface BadgeDefinition {
  id: BadgeId;
  title: string;
  description: string;
  criteriaHint: string;
  iconKey: "play" | "check" | "star" | "flame" | "zap" | "layers" | "award" | "trophy";
  tone: "sky" | "emerald" | "amber" | "indigo";
}

export interface UserGamificationRecord {
  uid: string;
  displayName: string;
  avatarTheme?: AvatarPresetId;
  xp: number;
  level: number;
  streakDays: number;
  longestStreak: number;
  lastActiveDate: string;
  lessonsCompleted: number;
  quizzesPassed: number;
  perfectQuizzes: number;
  certificatesCount: number;
  streakBonusXp: number;
  badges: BadgeId[];
  createdAt: string;
  updatedAt: string;
}

export interface LevelProgressInfo {
  level: number;
  title: string;
  currentLevelXp: number;
  nextLevelXp: number;
  xpInLevel: number;
  xpSpan: number;
  progressPercent: number;
}

export const XP_PER_LESSON = 50;
export const XP_PER_QUIZ_PASS = 80;
export const XP_PERFECT_QUIZ_BONUS = 50;
export const XP_PER_CERTIFICATE = 250;
export const XP_DAILY_STREAK = 20;

export const BADGE_DEFINITIONS: BadgeDefinition[] = [
  {
    id: "first_lesson",
    title: "Ilk Qadam",
    description: "Birinçi videodars yoki testni muvaffaqiyatli yakunladingiz.",
    criteriaHint: "1 ta dars yoki testni tugallaş",
    iconKey: "play",
    tone: "sky",
  },
  {
    id: "quiz_pass",
    title: "Test Ustasi",
    description: "20 talik yakuniy testdan kamida 12 ta töğri javob topdingiz.",
    criteriaHint: "Testdan ≥ 12/20 ball oliş",
    iconKey: "check",
    tone: "emerald",
  },
  {
    id: "quiz_perfect",
    title: "100% Mukammal",
    description: "20 talik testning barça savollariga xatosiz javob berdingiz.",
    criteriaHint: "Testda 20/20 (100%) natija",
    iconKey: "star",
    tone: "amber",
  },
  {
    id: "streak_3",
    title: "3 Kunlik Ritm",
    description: "Ketma-ket 3 kun davomida uzluksiz öquv faolligini saqladingiz.",
    criteriaHint: "3 kun ketma-ket örganiş",
    iconKey: "flame",
    tone: "amber",
  },
  {
    id: "streak_7",
    title: "Haftalik Çempion",
    description: "Ketma-ket 7 kunlik intizomli öqiş seriyasiga erişdingiz.",
    criteriaHint: "7 kun ketma-ket örganiş",
    iconKey: "zap",
    tone: "indigo",
  },
  {
    id: "multi_course",
    title: "Keng Bilimdon",
    description: "Kamida 2 ta turli kurs yönalişida amaliy darslarni yakunladingiz.",
    criteriaHint: "2+ kursda faollik körsatiş",
    iconKey: "layers",
    tone: "sky",
  },
  {
    id: "cert_earned",
    title: "Sertifikat Sohibi",
    description: "Kursni töliq tugallab rasmiy QR-kodli sertifikat qölga kiritdingiz.",
    criteriaHint: "1 ta rasmiy sertifikat oliş",
    iconKey: "award",
    tone: "emerald",
  },
  {
    id: "xp_1000",
    title: "1000+ XP Afsonasi",
    description: "Öquv platformasida 1 000 XP balldan yuqori natija töpladingiz.",
    criteriaHint: "1 000 XP ball töplaş",
    iconKey: "trophy",
    tone: "indigo",
  },
];

export interface BroadcastAnnouncement {
  id: string;
  title: string;
  message: string;
  href: string;
  audience: CourseId | "all";
  active: boolean;
  createdByName: string;
  createdAt: string;
  updatedAt: string;
}

export interface GiftVoucherRecord {
  code: string;
  courseId: CourseId;
  courseIds: CourseId[];
  courseTitle: string;
  recipientName?: string;
  message?: string;
  buyerUid?: string;
  buyerName?: string;
  orderId?: string;
  status: "active" | "redeemed";
  redeemedByUid?: string;
  redeemedByName?: string;
  redeemedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CourseBundleRecord {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  courseIds: CourseId[];
  discountPercent: number;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export type ForumTopicTag = "Tajriba" | "Maslahat" | "Resurs" | "Savol";

export interface CourseForumPostRecord {
  id: string;
  courseId: CourseId;
  authorUid: string;
  authorName: string;
  authorRole: "student" | "instructor";
  authorAvatarTheme?: AvatarPresetId;
  topicTag: ForumTopicTag;
  title: string;
  body: string;
  likesCount: number;
  repliesCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CourseForumReplyRecord {
  id: string;
  postId: string;
  courseId: CourseId;
  authorUid: string;
  authorName: string;
  authorRole: "student" | "instructor";
  authorAvatarTheme?: AvatarPresetId;
  body: string;
  createdAt: string;
  updatedAt: string;
}

export interface CorporateRequestRecord {
  id: string;
  ownerUid: string;
  organizationName: string;
  contactName: string;
  contactPhone: string;
  courseId: CourseId;
  courseTitle: string;
  seatsCount: number;
  discountPercent: number;
  estimatedTotalSom: number;
  note?: string;
  status: "new" | "contacted" | "approved";
  voucherCodes: string[];
  createdAt: string;
  updatedAt: string;
}

export interface VideoPlayerPrefs {
  playbackRate: number;
  autoPlayNext: boolean;
}

export interface AuthPromoSlide {
  id: CourseId;
  kicker: string;
  title: string;
  highlight: string;
  subtitle: string;
  image: string;
}

export const AUTH_PROMO_SLIDES: AuthPromoSlide[] = [
  {
    id: "computer",
    kicker: "01 / KOMPYUTER SAVODXONLIGI",
    title: "Noldan işonçli",
    highlight: "raqamli qadam.",
    subtitle: "Kompyuter, fayllar va xavfsiz internet bilan işlaşni professional montajli videodarslarda örganing.",
    image: "/images/promo-computer.jpg",
  },
  {
    id: "office",
    kicker: "02 / OFFICE DASTURLARI",
    title: "Word, Excel va",
    highlight: "PowerPoint mahorati.",
    subtitle: "Jadvallar, formulalar va taqdimotlarni amaliy misollar va 20 talik testlar orqali özlaştiring.",
    image: "/images/promo-office.jpg",
  },
  {
    id: "ai",
    kicker: "03 / AI MUTAXASSISI",
    title: "Sun’iy intellekt bilan",
    highlight: "3x tezroq işlang.",
    subtitle: "Prompt muhandisligi va zamonaviy AI vositalarini 0 dan amaliyotga tatbiq eting.",
    image: "/images/promo-ai.jpg",
  },
  {
    id: "english",
    kicker: "04 / INGLIZ TILI · TEZ KUNDA",
    title: "Erkin muloqot va",
    highlight: "jonli amaliyot.",
    subtitle: "Bosqiçma-bosqiç darslar, qisqa izohlar va har mavzu söngida 20 ta test.",
    image: "/images/promo-english.jpg",
  },
  {
    id: "traffic",
    kicker: "05 / YÖL HARAKATI QOIDALARI · TEZ KUNDA",
    title: "Bilim va xavfsiz",
    highlight: "yöl madaniyati.",
    subtitle: "Yöl belgilari, çorrahalar va imtihon biletlarini tizimli videodarslar hamda testlarda mustahkamlang.",
    image: "/assets/aistudio/file_00000000854882108481700759afa667_4e218e5b.png",
  },
  {
    id: "frontend",
    kicker: "06 / FRONTEND · TEZ KUNDA",
    title: "Zamonaviy veb",
    highlight: "interfeyslar yarating.",
    subtitle: "HTML, CSS, JavaScript, React va Next.js yordamida tezkor hamda moslaşuvçan saytlar qurişni örganing.",
    image: "/assets/aistudio/file_0000000006488210b85c02adffad2588_3de17590.png",
  },
  {
    id: "backend",
    kicker: "07 / BACKEND · TEZ KUNDA",
    title: "Kuçli serverlar va",
    highlight: "xavfsiz API tizimlar.",
    subtitle: "Python, Node.js, PostgreSQL va bulutli arxitektura bilan mustahkam backend loyihalar barpo eting.",
    image: "/assets/aistudio/file_00000000c2c081f4b0a67f0a4ae248e7_5a9c0c1c.png",
  },
  {
    id: "cybersecurity",
    kicker: "08 / KIBERXAVFSIZLIK · TEZ KUNDA",
    title: "Tizimlar va ma’lumotlar",
    highlight: "işonçli himoyasi.",
    subtitle: "Tarmoq xavfsizligi, zaifliklarni aniqlaş, Linux himoyasi va etik xakerlik asoslarini örganing.",
    image: "/assets/aistudio/file_000000009ddc820abb63df1cac453773_0ecabec4.png",
  },
];

export const COURSES: CourseInfo[] = [
  {
    id: "computer",
    number: "01",
    title: "Kompyuter savodxonligi",
    tag: "KURS",
    description: "Kompyuterdan işonçli va samarali foydalanişni örganing.",
    fullDescription:
      "Noldan boşlab kompyuter tuzilişi, operatsion tizim, fayllar bilan işlaş, internet xavfsizligi va kundalik raqamli vositalardan mustaqil foydalanişni amaliy maşqlar orqali örganing.",
    image: "/images/course-computer-akiro.png",
    duration: "6 hafta · 18 ta dars",
    level: "Boşlanğiç",
    format: "Amaliy + Videodarslar",
    oneTimePrice: "249 000 söm",
    outcomes: [
      "Windows va fayl tizimi bilan erkin işlaş",
      "Tezkor tugmalar va samarali brauzer madaniyati",
      "Kiberxavfsizlik va parollarni töğri boşqariş",
    ],
    modules: [
      {
        id: "comp-1",
        title: "01. Kompyuter arxitekturasi va operatsion tizim",
        summary: "Asosiy qurilmalar, iş stoli sozlamalari va klaviatura tezkor kombinatsiyalari.",
        duration: "35 daqiqa",
      },
      {
        id: "comp-2",
        title: "02. Fayl va papkalarni tizimli boşqariş",
        summary: "Hujjatlarni saqlaş, arxivlaş (ZIP/RAR) va bulutli xotira bilan işlaş.",
        duration: "40 daqiqa",
      },
      {
        id: "comp-3",
        title: "03. Internet, elektron poçta va raqamli xavfsizlik",
        summary: "Xavfsiz qidiruv, elektron poçta odobi va fişingdan himoyalaniş.",
        duration: "45 daqiqa",
      },
      {
        id: "comp-4",
        title: "04. Yakuniy amaliy loyiha va 20 talik test",
        summary: "Kundalik iş vazifalarini tezkor bajarib körsatiş va yakuniy sinov.",
        duration: "50 daqiqa",
      },
    ],
  },
  {
    id: "office",
    number: "02",
    title: "Office dasturlari",
    tag: "KURS",
    description: "Word, Excel va PowerPoint bilan amaliy işlaş könikmalari.",
    fullDescription:
      "Ofis va biznes muhitida eng köp talab qilinadigan Microsoft Word, Excel va PowerPoint dasturlarida professional hujjatlar, jadvallar va taqdimotlar yaratişni örganing.",
    image: "/images/office-option.png",
    duration: "8 hafta · 24 ta dars",
    level: "Boşlanğiç va Örta",
    format: "Loyiha asosida",
    oneTimePrice: "299 000 söm",
    outcomes: [
      "Word dasturida rasmiy hujjatlar va şablonlar tayyorlaş",
      "Excel formulalari, VLOOKUP/XLOOKUP va Pivot jadvallar",
      "PowerPoint orqali ta’sirli vizual taqdimotlar yaratiş",
    ],
    modules: [
      {
        id: "office-1",
        title: "01. Word bilan professional hujjat dizayni",
        summary: "Stillar, mundarija, jadvallar va çapga tayyor rasmiy xatlar.",
        duration: "45 daqiqa",
      },
      {
        id: "office-2",
        title: "02. Excel asoslari va mantiqiy formulalar",
        summary: "SUM, IF, COUNTIF, şartli formatlaş va ma’lumot tahlili.",
        duration: "55 daqiqa",
      },
      {
        id: "office-3",
        title: "03. Excel Pivot jadvallar va diagrammalar",
        summary: "Katta jadvallarni bir neça soniyada hisobotga aylantiriş.",
        duration: "50 daqiqa",
      },
      {
        id: "office-4",
        title: "04. PowerPoint taqdimot san’ati",
        summary: "Kompozitsiya, slayd ierarxiyasi va animatsiyalarni me’yorda qöllaş.",
        duration: "40 daqiqa",
      },
    ],
  },
  {
    id: "ai",
    number: "03",
    title: "AI mutaxassisi",
    tag: "KURS",
    description: "Sun’iy intellekt vositalaridan foydalaniş va yangi imkoniyatlarni kaşf etiş.",
    fullDescription:
      "Zamonaviy sun’iy intellekt modellariga töğri prompt yoziş, matn, kod, tasvir va iş jarayonlarini avtomatlaştiriş böyiça amaliy mutaxassislik tayyorlovi.",
    image: "/images/ai-option.png",
    duration: "8 hafta · 24 ta dars",
    level: "Zamonaviy yönaliş",
    format: "Real keyslar + Testlar",
    oneTimePrice: "349 000 söm",
    outcomes: [
      "Aniq va natijador prompt muhandisligi (Prompt Engineering)",
      "Kontent, tahlil va öqiş jarayonlarida AI yordamçilar",
      "Kundalik işlarni avtomatlaştiriş va AI etikasi",
    ],
    modules: [
      {
        id: "ai-1",
        title: "01. Sun’iy intellekt asoslari va işlaş tamoyili",
        summary: "Katta til modellari qanday fikrlaydi va qayerda eng samarali.",
        duration: "40 daqiqa",
      },
      {
        id: "ai-2",
        title: "02. Prompt muhandisligi: aniq natija oliş",
        summary: "Rol, kontekst, çegaralar va format beriş texnikalari.",
        duration: "50 daqiqa",
      },
      {
        id: "ai-3",
        title: "03. Vizual va ta’limiy AI vositalari",
        summary: "Taqdimot, jadval, tarjima va tadqiqotlarda AI qöllaş.",
        duration: "45 daqiqa",
      },
      {
        id: "ai-4",
        title: "04. Şaxsiy AI iş oqimini quriş",
        summary: "Har kunlik vazifalarni 3 barobar tezlaştiriş amaliyoti.",
        duration: "55 daqiqa",
      },
    ],
  },
  {
    id: "english",
    number: "04",
    title: "Ingliz tili",
    tag: "YANGI KURS",
    comingSoon: true,
    description: "Ingliz tilini bosqiçma-bosqiç örganing va muloqot könikmalaringizni rivojlantiring.",
    fullDescription:
      "Quruq qoidalarsiz, kundalik muloqot, tinglab tuşuniş, asosiy grammatika va IT/akademik luğat boyligini tizimli rivojlantiruvçi zamonaviy ingliz tili dasturi.",
    image: "/images/english-option.png",
    duration: "12 hafta · 36 ta dars",
    level: "A1 → B1+",
    format: "Muloqot + 20 talik test",
    oneTimePrice: "279 000 söm",
    outcomes: [
      "Kundalik vaziyatlarda erkin gapiriş va tinglab tuşuniş",
      "Eng zarur zamonlar va gap tuzilişini amaliy qöllaş",
      "Har bir videodarsdan söng 20 ta savol bilan mustahkamlaş",
    ],
    modules: [
      {
        id: "eng-1",
        title: "01. Talaffuz va kundalik tanişuv iboralari",
        summary: "Töğri artikulyatsiya, salomlaşiş va özingizni taniştiriş.",
        duration: "35 daqiqa",
      },
      {
        id: "eng-2",
        title: "02. Present Simple va kundalik tartib",
        summary: "Kundalik hayot, kasb va qiziqişlar haqida erkin gapiriş.",
        duration: "45 daqiqa",
      },
      {
        id: "eng-3",
        title: "03. Tinglab tuşuniş va dialog amaliyoti",
        summary: "Qisqa audio va video dialoglar orqali quloqni örgatiş.",
        duration: "40 daqiqa",
      },
      {
        id: "eng-4",
        title: "04. Ötgan va kelasi zamonlarda muloqot",
        summary: "Rejalar, tajribalar va kiçik hikoyalarni ingliz tilida aytiş.",
        duration: "50 daqiqa",
      },
    ],
  },
  {
    id: "traffic",
    number: "05",
    title: "Yöl harakati qoidalari",
    tag: "YANGI KURS",
    comingSoon: true,
    description: "Yöl belgilari, ustuvorlik qoidalari va imtihon biletlarini aniq örganing.",
    fullDescription:
      "Haydovçilik guvohnomasi imtihoniga puxta tayyorlaniş va xavfsiz haydaş madaniyatini şakllantiriş uçun barça yöl belgilari, çorrahalardan ötiş hamda real vaziyatlarni amaliy tahlil qiluvçi darslar.",
    image: "/assets/aistudio/file_00000000854882108481700759afa667_4e218e5b.png",
    duration: "6 hafta · 20 ta dars",
    level: "Boşlanğiç",
    format: "Videodars + Imtihon testlari",
    oneTimePrice: "229 000 söm",
    outcomes: [
      "Barça yöl belgilari va çiziqlarini xatosiz ajratiş",
      "Çorrahalardan ötiş va ustuvorlik qoidalarini aniq qöllaş",
      "Rasmiy imtihon savollari asosida tezkor test yeçiş könikmasi",
    ],
    modules: [
      {
        id: "traffic-1",
        title: "01. Yöl belgilari va ogohlantiruvçi işoralar",
        summary: "Ogohlantiruvçi, taqiqlovçi, buyuruvçi va axborot-işora belgilarining töliq tahlili.",
        duration: "40 daqiqa",
      },
      {
        id: "traffic-2",
        title: "02. Svetofor va tartibga soluvçi işoralari",
        summary: "Svetofor seksiyonlari, tartibga soluvçi harakatlari va tezkor qaror qabul qiliş.",
        duration: "45 daqiqa",
      },
      {
        id: "traffic-3",
        title: "03. Çorrahalardan ötiş va quvib ötiş qoidalari",
        summary: "Teng huquqli va teng bölmagan çorrahalarda harakatlaniş tartibi.",
        duration: "50 daqiqa",
      },
      {
        id: "traffic-4",
        title: "04. Xavfsiz tezlik, töxtaş va imtihon simulyatsiyasi",
        summary: "Töxtab turiş qoidalari, birinçi tibbiy yordam va 20 talik imtihon maşqi.",
        duration: "55 daqiqa",
      },
    ],
  },
  {
    id: "frontend",
    number: "06",
    title: "Frontend",
    tag: "YANGI KURS",
    comingSoon: true,
    description: "HTML, CSS, JavaScript, React va Next.js bilan zamonaviy saytlar yarating.",
    fullDescription:
      "Veb-dasturlaşning vizual va interaktiv qismini 0 dan professional darajagaça örganing: semantik HTML, zamonaviy CSS/Tailwind, JavaScript mantiği, React va Next.js ilovalari.",
    image: "/assets/aistudio/file_0000000006488210b85c02adffad2588_3de17590.png",
    duration: "14 hafta · 42 ta dars",
    level: "Boşlanğiç → Pro",
    format: "Real loyihalar + Videodarslar",
    oneTimePrice: "449 000 söm",
    outcomes: [
      "HTML5, CSS3 va Tailwind orqali har qanday qurilmaga mos UI yaratiş",
      "JavaScript ES6+ va asinxron API bilan işonçli işlaş",
      "React hamda Next.js asosida töliq portfolio loyihalarini işga tuşiriş",
    ],
    modules: [
      {
        id: "fe-1",
        title: "01. HTML5, CSS3 va moslaşuvçan (Responsive) maketlar",
        summary: "Flexbox, Grid, UI/UX asoslari va Figma maketdan töğridan-töğri kod yoziş.",
        duration: "50 daqiqa",
      },
      {
        id: "fe-2",
        title: "02. JavaScript asoslari va DOM boşqaruvi",
        summary: "Özgaruvçilar, funksiyalar, massivlar, hodisalar va interaktiv sahifalar.",
        duration: "60 daqiqa",
      },
      {
        id: "fe-3",
        title: "03. React komponentlari va State boşqaruvi",
        summary: "Props, Hooks, qayta foydalaniladigan UI tizimlar va API integratsiyasi.",
        duration: "65 daqiqa",
      },
      {
        id: "fe-4",
        title: "04. Next.js, TypeScript va loyihani deploy qiliş",
        summary: "App Router, TypeScript xavfsizligi va tayyor veb-ilovani internetga çiqariş.",
        duration: "60 daqiqa",
      },
    ],
  },
  {
    id: "backend",
    number: "07",
    title: "Backend",
    tag: "YANGI KURS",
    comingSoon: true,
    description: "Node.js, Python, PostgreSQL va REST API arxitekturasini amaliy örganing.",
    fullDescription:
      "Ilovalarning server tomoni, ma’lumotlar bazasini loyihalaş, xavfsiz autentifikatsiya, REST API yaratiş va real yuklamalarga bardoşli tizimlarni barpo etiş böyiça töliq amaliy kurs.",
    image: "/assets/aistudio/file_00000000c2c081f4b0a67f0a4ae248e7_5a9c0c1c.png",
    duration: "14 hafta · 40 ta dars",
    level: "Boşlanğiç → Pro",
    format: "Server amaliyoti + Videodarslar",
    oneTimePrice: "479 000 söm",
    outcomes: [
      "Node.js va Python yordamida tezkor REST API serverlar yoziş",
      "PostgreSQL va SQL söravlari orqali ma’lumotlarni töğri saqlaş",
      "JWT autentifikatsiya, xavfsizlik va bulutli serverga joylaş",
    ],
    modules: [
      {
        id: "be-1",
        title: "01. Backend asoslari, HTTP va REST API arxitekturasi",
        summary: "Klient-server modeli, sörav metodlari, status kodlar va JSON almaşinuvi.",
        duration: "50 daqiqa",
      },
      {
        id: "be-2",
        title: "02. Node.js va Python bilan server mantiğini yoziş",
        summary: "Routing, middleware, xatoliklarni boşqariş va biznes mantiği.",
        duration: "65 daqiqa",
      },
      {
        id: "be-3",
        title: "03. PostgreSQL ma’lumotlar bazasi va munosabatlar",
        summary: "Jadvallar tuziş, indekslar, JOIN söravlari va ma’lumot yaxlitligi.",
        duration: "60 daqiqa",
      },
      {
        id: "be-4",
        title: "04. Autentifikatsiya, xavfsizlik va bulutli deploy",
        summary: "Parollarni xeşlaş, tokenlar himoyasi va tayyor API ni serverga çiqariş.",
        duration: "60 daqiqa",
      },
    ],
  },
  {
    id: "cybersecurity",
    number: "08",
    title: "Kiberxavfsizlik",
    tag: "YANGI KURS",
    comingSoon: true,
    description: "Tarmoq xavfsizligi, zaifliklarni aniqlaş va tizimlarni himoya qilişni örganing.",
    fullDescription:
      "Kiberxavfsizlik asoslari, Linux va tarmoq arxitekturasi, veb-ilovalardagi zaifliklarni tekşiriş, etik xakerlik hamda ma’lumotlarni himoya qiliş amaliyotini noldan örganuvçi zamonaviy kurs.",
    image: "/assets/aistudio/file_000000009ddc820abb63df1cac453773_0ecabec4.png",
    iconKey: "cybersecurity",
    duration: "12 hafta · 36 ta dars",
    level: "Boşlanğiç → Pro",
    format: "Amaliy lab + Videodarslar",
    oneTimePrice: "499 000 söm",
    outcomes: [
      "Tarmoq protokollari, Linux va xavfsiz tizim sozlamalari bilan işlaş",
      "OWASP Top 10 veb zaifliklarini aniqlaş va ulardan himoya quriş",
      "Kiberhujumlarni tahlil qiliş, şifrlaş va xavfsizlik auditi ötkaziş",
    ],
    modules: [
      {
        id: "cyber-1",
        title: "01. Kiberxavfsizlik asoslari va tarmoq modellari",
        summary: "TCP/IP, DNS, HTTPS va xavfsizlikning asosiy tamoyillari (CIA triad).",
        duration: "45 daqiqa",
      },
      {
        id: "cyber-2",
        title: "02. Linux muhiti va tizim xavfsizligi",
        summary: "Terminal, foydalanuvçi huquqlari, firewall va serverlarni himoyalaş.",
        duration: "55 daqiqa",
      },
      {
        id: "cyber-3",
        title: "03. Veb-zaifliklar va himoya usullari (OWASP)",
        summary: "SQL Injection, XSS, CSRF hujumlarining mexanizmi va ularni bartaraf etiş.",
        duration: "60 daqiqa",
      },
      {
        id: "cyber-4",
        title: "04. Etik xakerlik amaliyoti va xavfsizlik auditi",
        summary: "Zaifliklarni qonuniy tekşiriş, hisobot tayyorlaş va yakuniy sinov.",
        duration: "65 daqiqa",
      },
    ],
  },
];

export const QUIZ_LENGTH = 20;

const STORAGE_KEYS = {
  courses: "level-academy-courses-v1",
  lessons: "level-academy-lessons-v1",
  enrollments: "level-academy-enrollments-v1",
  attempts: "level-academy-quiz-attempts-v1",
  user: "level-academy-portal-user-v1",
  accounts: "level-academy-accounts-v1",
  payments: "level-academy-payments-v1",
  paymentSettings: "level-academy-payment-settings-v1",
  progress: "level-academy-progress-v1",
  certificates: "level-academy-certificates-v1",
  comments: "level-academy-lesson-comments-v1",
  promoCodes: "level-academy-promo-codes-v1",
  reviews: "level-academy-course-reviews-v1",
  notifications: "level-academy-notifications-v1",
  bookmarks: "level-academy-bookmarks-v1",
  referrals: "level-academy-referrals-v1",
  gamification: "level-academy-gamification-v1",
  leaderboard: "level-academy-leaderboard-v1",
  announcements: "level-academy-announcements-v1",
  giftVouchers: "level-academy-gift-vouchers-v1",
  courseBundles: "level-academy-course-bundles-v1",
  forumPosts: "level-academy-forum-posts-v1",
  forumReplies: "level-academy-forum-replies-v1",
  forumUpvotes: "level-academy-forum-upvotes-v1",
  corporateRequests: "level-academy-corporate-requests-v1",
  playerPrefs: "level-academy-player-prefs-v1",
  quizQuestions: "level-academy-custom-quiz-v1",
};

export const PORTAL_COURSES_EVENT = "level-academy-courses-changed";
export const PORTAL_PAYMENTS_EVENT = "level-academy-payments-changed";
export const PORTAL_LESSONS_EVENT = "level-academy-lessons-changed";
export const PORTAL_PROGRESS_EVENT = "level-academy-progress-changed";
export const PORTAL_CERTIFICATES_EVENT = "level-academy-certificates-changed";
export const PORTAL_COMMENTS_EVENT = "level-academy-comments-changed";
export const PORTAL_PROMO_CODES_EVENT = "level-academy-promo-codes-changed";
export const PORTAL_REVIEWS_EVENT = "level-academy-reviews-changed";
export const PORTAL_NOTIFICATIONS_EVENT = "level-academy-notifications-changed";
export const PORTAL_BOOKMARKS_EVENT = "level-academy-bookmarks-changed";
export const PORTAL_REFERRALS_EVENT = "level-academy-referrals-changed";
export const PORTAL_GAMIFICATION_EVENT = "level-academy-gamification-changed";
export const PORTAL_LEADERBOARD_EVENT = "level-academy-leaderboard-changed";
export const PORTAL_ANNOUNCEMENTS_EVENT = "level-academy-announcements-changed";
export const PORTAL_GIFT_VOUCHERS_EVENT = "level-academy-gift-vouchers-changed";
export const PORTAL_BUNDLES_EVENT = "level-academy-bundles-changed";
export const PORTAL_FORUM_EVENT = "level-academy-forum-changed";
export const PORTAL_CORPORATE_EVENT = "level-academy-corporate-changed";
export const PORTAL_QUIZ_BANK_EVENT = "level-academy-quiz-bank-changed";

const TOPIC_BANK: Record<
  CourseId,
  Array<{
    prompt: string;
    options: [string, string, string, string];
    correctIndex: number;
    explanation: string;
  }>
> = {
  computer: [
    {
      prompt: "Kompyuterning vaqtinça tezkor xotirasi qaysi qurilma hisoblanadi?",
      options: ["RAM (Tezkor xotira)", "SSD disk", "Monitor", "Printer"],
      correctIndex: 0,
      explanation: "RAM — dasturlar işlab turgan vaqtda ma’lumotlarni tezkor saqlovçi vaqtinça xotira.",
    },
    {
      prompt: "Matn yoki faylni nusxalaş (Copy) uçun qaysi tezkor tugma işlatiladi?",
      options: ["Ctrl + V", "Ctrl + C", "Ctrl + X", "Ctrl + Z"],
      correctIndex: 1,
      explanation: "Ctrl + C tanlangan elementdan nusxa oladi.",
    },
    {
      prompt: "Oxirgi bajarilgan harakatni bekor qiliş (Undo) tugmalari qaysi?",
      options: ["Ctrl + Z", "Ctrl + S", "Alt + F4", "Ctrl + A"],
      correctIndex: 0,
      explanation: "Ctrl + Z oxirgi harakatni orqaga qaytaradi.",
    },
    {
      prompt: "Fayllarni qisqartirilgan arxiv şaklida saqlaş formati qaysi?",
      options: [".mp3", ".zip", ".jpg", ".txt"],
      correctIndex: 1,
      explanation: ".zip formati bir neçta fayl va papkalarni siqib bir joyga jamlaydi.",
    },
    {
      prompt: "Brauzerda yangi oyna/yorliq (New Tab) oçiş tezkor tugmasi qaysi?",
      options: ["Ctrl + T", "Ctrl + W", "Ctrl + P", "Ctrl + H"],
      correctIndex: 0,
      explanation: "Ctrl + T brauzerda darhol yangi yorliq oçadi.",
    },
  ],
  office: [
    {
      prompt: "Excel dasturida har qanday formula qaysi belgi bilan boşlanadi?",
      options: ["#", "=", "@", "$"],
      correctIndex: 1,
      explanation: "Excelda barça formulalar tenglik (=) belgisi bilan boşlanadi.",
    },
    {
      prompt: "Excelda sonlar yiğindisini hisoblaydigan asosiy funksiya qaysi?",
      options: ["COUNT", "AVERAGE", "SUM", "MAX"],
      correctIndex: 2,
      explanation: "SUM funksiyasi belgilangan kataklardagi sonlarni qöşib beradi.",
    },
    {
      prompt: "Word dasturida hujjatni tezkor saqlaş tugmalari qaysi?",
      options: ["Ctrl + S", "Ctrl + N", "Ctrl + O", "Ctrl + F"],
      correctIndex: 0,
      explanation: "Ctrl + S joriy hujjatdagi özgarişlarni saqlaydi.",
    },
    {
      prompt: "PowerPoint taqdimotini töliq ekranda namoyiş etiş (F5) nimani anglatadi?",
      options: ["Yangi slayd qöşiş", "Slayd-şouni birinçi slayddan boşlaş", "Matnni öçiriş", "Çap etiş"],
      correctIndex: 1,
      explanation: "F5 tugmasi taqdimotni birinçi slayddan töliq ekranda körsatadi.",
    },
    {
      prompt: "Excelda şartga köra qiymat qaytaruvçi mantiqiy funksiya qaysi?",
      options: ["IF", "TRIM", "LEN", "NOW"],
      correctIndex: 0,
      explanation: "IF funksiyasi berilgan şart töğri yoki notöğriligiga qarab natija beradi.",
    },
  ],
  ai: [
    {
      prompt: "Sun’iy intellektdan aniq va sifatli javob oliş uçun yoziladigan sörav nima deyiladi?",
      options: ["Prompt", "Pixel", "Cookie", "Router"],
      correctIndex: 0,
      explanation: "Prompt — AI modeliga beriladigan matnli körsatma yoki vazifa.",
    },
    {
      prompt: "Yaxşi tuzilgan prompt tarkibida qaysi elementlar bölişi tavsiya etiladi?",
      options: [
        "Rol, kontekst, vazifa va kutilgan format",
        "Faqat bitta söz",
        "Parol va bank kartasi raqami",
        "Tasodifiy belgilar",
      ],
      correctIndex: 0,
      explanation: "Rol, kontekst va aniq format berilganda AI eng sifatli natijani beradi.",
    },
    {
      prompt: "AI modeli faktlarni töqib çiqariş holati qanday ataladi?",
      options: ["Kompilyatsiya", "Gallyutsinatsiya", "Arxivlaş", "Klonlaş"],
      correctIndex: 1,
      explanation: "Gallyutsinatsiya — AI işonarli körinadigan, lekin haqiqatga töğri kelmaydigan ma’lumot berişi.",
    },
    {
      prompt: "AI yordamida olingan muhim ma’lumotlarni nima qiliş zarur?",
      options: [
        "Tekşirmasdan tarqatiş",
        "Asl manbalar asosida fakt-tekşiruvdan ötkaziş",
        "Faqat rasmga aylantiriş",
        "Heç qaçon öqimaşlik",
      ],
      correctIndex: 1,
      explanation: "Har qanday muhim fakt va raqamlar inson tomonidan tekşirilişi şart.",
    },
    {
      prompt: "Promptda misollar körsatiş texnikasi (Few-shot) nimaga yordam beradi?",
      options: [
        "Modelga kutilgan uslub va strukturani aniq tuşuntirişga",
        "Kompyuterni öçirişga",
        "Internet tezligini pasaytirişga",
        "Faylni öçirişga",
      ],
      correctIndex: 0,
      explanation: "Bir neçta namuna beriş model javobini siz istagan qolipga soladi.",
    },
  ],
  english: [
    {
      prompt: "Ingliz tilida 'Har kuni örganaman' gapining töğri tarjimasi qaysi?",
      options: [
        "I learn every day.",
        "I learning every day.",
        "I am learned every day.",
        "I learns every day.",
      ],
      correctIndex: 0,
      explanation: "Present Simple zamonida 'I' olmoşi bilan fe’l özi işlatiladi: I learn.",
    },
    {
      prompt: "'Uçinçi şaxs birlik' (he / she / it) bilan Present Simple fe’liga nima qöşiladi?",
      options: ["-ing", "-s / -es", "-ed", "-er"],
      correctIndex: 1,
      explanation: "He/she/it bilan Present Simple zamonida fe’lga -s yoki -es qöşiladi.",
    },
    {
      prompt: "'Kelajakni kaşf etiş' iborasiga eng yaqin inglizça variant qaysi?",
      options: [
        "Discover the future",
        "Forget the past",
        "Close the window",
        "Read yesterday",
      ],
      correctIndex: 0,
      explanation: "'Discover' — kaşf etiş, 'future' — kelajak degani.",
    },
    {
      prompt: "Quyidagilardan qaysi biri rasmiy salomlaşişga misol böladi?",
      options: ["Good morning!", "See you later!", "Never mind!", "Hurry up!"],
      correctIndex: 0,
      explanation: "'Good morning!' — tonggi madaniy salomlaşiş.",
    },
    {
      prompt: "Ingliz tilida 'Mening ismim...' qanday aytiladi?",
      options: ["My name is...", "Me name are...", "I name am...", "Mine name be..."],
      correctIndex: 0,
      explanation: "Töğri grammatik şakl: 'My name is ...'.",
    },
  ],
  traffic: [
    {
      prompt: "Svetoforning qaysi çiroği harakatlanişga ruxsat beradi?",
      options: ["Qizil çiroq", "Sariq çiroq", "Yaşil çiroq", "Öçib-yongan qizil"],
      correctIndex: 2,
      explanation: "Yaşil çiroq harakatni davom ettirişga ruxsat beradi.",
    },
    {
      prompt: "Aholi punktlarida yengil avtomobillar uçun umumiy eng yuqori tezlik qança?",
      options: ["60 km/soat", "90 km/soat", "110 km/soat", "120 km/soat"],
      correctIndex: 0,
      explanation: "Aholi punktlarida ruxsat etilgan maksimal tezlik odatda 60 km/soatni taşkil qiladi.",
    },
    {
      prompt: "Uçburçak şaklidagi qizil hoşiyali belgilar asosan qaysi guruhga kiradi?",
      options: [
        "Ogohlantiruvçi belgilar",
        "Buyuruvçi belgilar",
        "Servis belgilari",
        "Qöşimça axborot belgilari",
      ],
      correctIndex: 0,
      explanation: "Uçburçak şaklidagi belgilar haydovçini oldindagi xavf haqida ogohlantiradi.",
    },
    {
      prompt: "Piyodalar ötiş joyida piyoda harakatlana boşlaganda haydovçi nima qilişi şart?",
      options: [
        "Tezlikni oşirib ötib ketişi",
        "Töxtab piyodaga yöl berişi",
        "Faqat signal çalişi",
        "Qarama-qarşi yölga çiqişi",
      ],
      correctIndex: 1,
      explanation: "Tartibga solinmagan piyodalar ötiş joyida piyodaga yöl beriş majburiy.",
    },
    {
      prompt: "Avtomobilni boşqariş vaqtida xavfsizlik kamarini taqiş kimlar uçun majburiy?",
      options: [
        "Faqat haydovçi uçun",
        "Haydovçi va xavfsizlik kamari bilan jihozlangan ötirğiçdagi yölovçilar uçun",
        "Faqat keçasida",
        "Faqat trassada",
      ],
      correctIndex: 1,
      explanation: "Qoidalarga köra haydovçi va barça kamar bilan jihozlangan örindiqdagilar kamar taqişi şart.",
    },
  ],
  frontend: [
    {
      prompt: "Veb-sahifaning tuzilişi va mazmunini belgilaydigan asosiy til qaysi?",
      options: ["HTML", "PostgreSQL", "Docker", "Bash"],
      correctIndex: 0,
      explanation: "HTML sahifaning semantik tuzilişi (sarlavha, matn, tugma, rasm)ni belgilaydi.",
    },
    {
      prompt: "Elementlarni yonma-yon yoki moslaşuvçan ustunlarda joylaştiriş uçun qaysi CSS xossasi işlatiladi?",
      options: ["display: flex / grid", "font-weight: bold", "opacity: 0", "cursor: pointer"],
      correctIndex: 0,
      explanation: "Flexbox va CSS Grid zamonaviy sahifa maketlarini qurişda asosiy vosita hisoblanadi.",
    },
    {
      prompt: "React kutubxonasida komponentga taşqaridan beriladigan ma’lumotlar nima deb ataladi?",
      options: ["Props", "Cookies", "Tables", "Routes"],
      correctIndex: 0,
      explanation: "Props (properties) ota komponentdan bola komponentga ma’lumot uzatiş uçun işlatiladi.",
    },
    {
      prompt: "JavaScriptda qiymati keyinçalik özgarmaydigan özgaruvçi qaysi kalit söz bilan e’lon qilinadi?",
      options: ["var", "const", "loop", "export"],
      correctIndex: 1,
      explanation: "const orqali e’lon qilingan özgaruvçiga qayta qiymat tayinlab bölmaydi.",
    },
    {
      prompt: "Veb-sahifaning telefon va kompyuter ekranlariga moslaşuvçan bölişi qanday ataladi?",
      options: ["Responsive design", "Server caching", "Binary encoding", "Static IP"],
      correctIndex: 0,
      explanation: "Responsive dizayn barça ekran ölçamlarida interfeysning qulay körinişini ta’minlaydi.",
    },
  ],
  backend: [
    {
      prompt: "REST API da serverdan ma’lumot oliş uçun odatda qaysi HTTP metodi işlatiladi?",
      options: ["GET", "DELETE", "DROP", "PRINT"],
      correctIndex: 0,
      explanation: "GET metodi serverdan ma’lumotlarni öqib oliş uçun qöllaniladi.",
    },
    {
      prompt: "Relatsion ma’lumotlar bazalaridan qaysi biri jadval va SQL söravlari asosida işlaydi?",
      options: ["PostgreSQL", "Figma", "CSS3", "Photoshop"],
      correctIndex: 0,
      explanation: "PostgreSQL — işonçli va kuçli relatsion (SQL) ma’lumotlar bazasi.",
    },
    {
      prompt: "Server sörovni muvaffaqiyatli bajarganini bildiruvçi HTTP status kodi qaysi?",
      options: ["200 OK", "404 Not Found", "500 Internal Server Error", "401 Unauthorized"],
      correctIndex: 0,
      explanation: "200 OK sörov muvaffaqiyatli yakunlanganini bildiradi.",
    },
    {
      prompt: "Foydalanuvçi parollarini ma’lumotlar bazasida qanday saqlaş xavfsiz hisoblanadi?",
      options: [
        "Oçiq matn (plain text) şaklida",
        "Kriptografik xeş (bcrypt / argon2) şaklida",
        "URL manzilida",
        "Brauzer sarlavhasida",
      ],
      correctIndex: 1,
      explanation: "Parollar doimo bir tomonlama kriptografik xeş (salted hash) şaklida saqlanişi kerak.",
    },
    {
      prompt: "API da foydalanuvçining ruxsatini tekşiriş jarayoni qanday ataladi?",
      options: [
        "Autentifikatsiya va avtorizatsiya",
        "Miniatyura yaratiş",
        "Grafik animatsiya",
        "Şrift tanlaş",
      ],
      correctIndex: 0,
      explanation: "Autentifikatsiya şaxsni tasdiqlaydi, avtorizatsiya esa ruxsat darajasini tekşiradi.",
    },
  ],
  cybersecurity: [
    {
      prompt: "Axborot xavfsizligining asosiy uçta ustuni (CIA triad) qaysilar?",
      options: [
        "Maxfiylik, yaxlitlik va mavjudlik (Confidentiality, Integrity, Availability)",
        "Dizayn, rang va şrift",
        "Tezlik, xotira va ekran",
        "Video, audio va matn",
      ],
      correctIndex: 0,
      explanation: "CIA triad ma’lumotlarning maxfiyligi, özgarmas yaxlitligi va doimiy mavjudligini ta’minlaydi.",
    },
    {
      prompt: "Veb-sayt va brauzer örtasidagi trafikni şifrlaydigan xavfsiz protokol qaysi?",
      options: ["HTTPS", "HTTP", "Telnet", "FTP"],
      correctIndex: 0,
      explanation: "HTTPS TLS/SSL şifrlaş orqali ma’lumotlarni tinglaş va özgartişdan himoyalaydi.",
    },
    {
      prompt: "Hisobni buzilib ketişdan himoya qilişning eng samarali qöşimça qatlami nima?",
      options: [
        "Ikki bosqiçli tasdiqlaş (2FA)",
        "Parolni '123456' qöyiş",
        "Parolni hammaga körişga qöyiş",
        "Ekran yorqinligini oşiriş",
      ],
      correctIndex: 0,
      explanation: "2FA paroldan taşqari bir martalik kod yoki qurilma tasdiğini ham talab qiladi.",
    },
    {
      prompt: "Foydalanuvçini soxta sayt yoki xabar orqali aldaydigan kiberhujum turi qaysi?",
      options: ["Fişing (Phishing)", "Defragmentatsiya", "Kompilyatsiya", "Keşlaş"],
      correctIndex: 0,
      explanation: "Fişing soxta havola yoki xatlar orqali login va karta ma’lumotlarini öğirlaşga qaratiladi.",
    },
    {
      prompt: "Ma’lumotlar bazasiga zararli SQL buyruqlarini kiritiş orqali qilinadigan hujum nima deyiladi?",
      options: ["SQL Injection", "CSS Grid", "Responsive layout", "DNS Cache"],
      correctIndex: 0,
      explanation: "SQL Injection parametriza qilinmagan söravlar orqali bazaga ruxsatsiz kiriş usulidir.",
    },
  ],
};

const GENERAL_TOPIC_BANK: Array<{
  prompt: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
}> = [
  {
    prompt: "Yangi bilimni eng samarali özlaştiriş usuli qaysi?",
    options: [
      "Videodarsni körib, darhol amaliy maşq bajariş",
      "Faqat sarlavhani öqib qöyiş",
      "Heç qaçon takrorlamaslik",
      "Ma’lumotlarni yozmaslik",
    ],
    correctIndex: 0,
    explanation: "Nazariya va amaliyotni birgalikda olib boriş bilimni uzoq vaqt saqlaydi.",
  },
  {
    prompt: "Dars yakunidagi 20 talik testning asosiy maqsadi nima?",
    options: [
      "Ötilgan mavzuni mustahkamlaş va xatolarni aniqlaş",
      "Vaqtni behuda sarflaş",
      "Videoni öçiriş",
      "Hisobni bloklaş",
    ],
    correctIndex: 0,
    explanation: "Testlar qaysi mavzu yaxşi özlaştirilgani va nimani qayta köriş kerakligini körsatadi.",
  },
  {
    prompt: "Murakkab mavzuni örganişda qanday yondaşuv eng töğri?",
    options: [
      "Mavzuni kiçik bosqiçlarga bölib örganiş",
      "Hammasini bir daqiqada yodlaşga uriniş",
      "Amaliyotni taşlab ketiş",
      "Savol bermaslik",
    ],
    correctIndex: 0,
    explanation: "Bosqiçma-bosqiç örganiş murakkab materiallarni tuşunişni osonlaştiradi.",
  },
  {
    prompt: "Amaliy loyiha bajariş öquvçiga qanday foyda beradi?",
    options: [
      "Real tajriba va portfolio şakllantiradi",
      "Faqat nazariy sözlarni köpaytiradi",
      "Vaqt ötkaziş uçun xizmat qiladi",
      "Bilimni kamaytiradi",
    ],
    correctIndex: 0,
    explanation: "Amaliy loyihalar olgan bilimlarni haqiqiy natijaga aylantiradi.",
  },
  {
    prompt: "Muntazam takrorlaş (Spaced repetition) nimaga yordam beradi?",
    options: [
      "Bilimlarni uzoq muddatli xotirada mustahkamlaşga",
      "Darslarni unutişga",
      "Tez çarçaşga",
      "Xato qilişga",
    ],
    correctIndex: 0,
    explanation: "Vaqti-vaqti bilan takrorlaş örganilgan materialni unutmaslikni ta’minlaydi.",
  },
];

export function generateStarterQuestions(
  courseId: CourseId,
  lessonTitle: string,
): QuizQuestion[] {
  const bank = TOPIC_BANK[courseId] ?? GENERAL_TOPIC_BANK;
  const activeCourses = loadCourses();
  const cleanTitle =
    lessonTitle.trim() ||
    activeCourses.find((c) => c.id === courseId)?.title ||
    "Dars";

  return Array.from({ length: QUIZ_LENGTH }, (_, idx) => {
    const base = bank[idx % bank.length];
    if (idx < bank.length) {
      return {
        id: idx + 1,
        prompt: base.prompt,
        options: [...base.options] as [string, string, string, string],
        correctIndex: base.correctIndex,
        explanation: base.explanation,
      };
    }

    const cycle = Math.floor(idx / bank.length);
    return {
      id: idx + 1,
      prompt: `[${cleanTitle}] ${idx + 1}-savol: ${base.prompt}`,
      options: [...base.options] as [string, string, string, string],
      correctIndex: base.correctIndex,
      explanation: `${base.explanation} (Takroriy mustahkamlaş — ${cycle + 1}-bosqiç)`,
    };
  });
}

export function mergeBuiltInCourses(list: CourseInfo[]): CourseInfo[] {
  const existingIds = new Set(list.map((c) => c.id));
  const missingBuiltIns = COURSES.filter((c) => !existingIds.has(c.id));
  if (missingBuiltIns.length === 0) return list;
  return [...list, ...missingBuiltIns].map((course, idx) => ({
    ...course,
    number: String(idx + 1).padStart(2, "0"),
  }));
}

export function loadCourses(): CourseInfo[] {
  if (typeof window === "undefined") return COURSES;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.courses);
    if (!raw) return COURSES;
    const parsed = JSON.parse(raw) as CourseInfo[];
    if (!Array.isArray(parsed) || parsed.length === 0) return COURSES;
    return mergeBuiltInCourses(parsed);
  } catch {
    return COURSES;
  }
}

export function saveCourses(courses: CourseInfo[]): CourseInfo[] {
  const normalized = courses.map((course, idx) => ({
    ...course,
    number: String(idx + 1).padStart(2, "0"),
  }));
  if (typeof window === "undefined") return normalized;

  window.localStorage.setItem(STORAGE_KEYS.courses, JSON.stringify(normalized));

  // Ensure every course has at least its declared module lessons in localStorage
  const currentLessons = loadPortalLessons();
  const nextLessons = [...currentLessons];
  let lessonsChanged = false;

  normalized.forEach((course) => {
    const hasAny = nextLessons.some((l) => l.courseId === course.id);
    if (!hasAny) {
      const mods =
        course.modules.length > 0
          ? course.modules
          : [
              {
                id: `${course.id}-1`,
                title: "01. Kiriş va asosiy tuşunçalar",
                summary: `${course.title} kursi böyiça birinçi amaliy videodars va 20 talik test.`,
                duration: "40 daqiqa",
              },
            ];
      mods.forEach((mod, index) => {
        nextLessons.push({
          id: `${course.id}-lesson-${index + 1}`,
          courseId: course.id,
          moduleNumber: index + 1,
          title: mod.title,
          shortDescription: mod.summary,
          status: "preparing",
          videoSourceType: null,
          videoRef: "",
          updatedAt: "",
          questions: [],
        });
      });
      lessonsChanged = true;
    }
  });

  if (lessonsChanged) {
    savePortalLessons(nextLessons);
  }

  window.dispatchEvent(new Event(PORTAL_COURSES_EVENT));
  return normalized;
}

export function resetDefaultCourses(): CourseInfo[] {
  return saveCourses(COURSES);
}

export function updateCourseTrialVideo(
  courseId: CourseId,
  patch: {
    trialVideoTitle?: string;
    trialVideoDescription?: string;
    trialVideoSourceType: "indexeddb" | "url" | null;
    trialVideoRef: string;
    trialVideoFileName?: string;
  },
): CourseInfo[] {
  const current = loadCourses();
  const next = current.map((course) =>
    course.id === courseId
      ? {
          ...course,
          trialVideoTitle: patch.trialVideoTitle?.trim() || undefined,
          trialVideoDescription: patch.trialVideoDescription?.trim() || undefined,
          trialVideoSourceType: patch.trialVideoSourceType,
          trialVideoRef: patch.trialVideoRef,
          trialVideoFileName: patch.trialVideoFileName,
        }
      : course,
  );
  return saveCourses(next);
}

export function createCourseSlug(title: string, existing: CourseInfo[]): string {
  const base =
    title
      .trim()
      .toLowerCase()
      .replace(/[öo‘']/g, "o")
      .replace(/[ç]/g, "c")
      .replace(/[ş]/g, "s")
      .replace(/[ğ]/g, "g")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || `kurs-${Date.now()}`;
  let candidate = base;
  let counter = 2;
  while (existing.some((c) => c.id === candidate)) {
    candidate = `${base}-${counter}`;
    counter += 1;
  }
  return candidate;
}

export function parsePriceValue(priceText: string): number {
  const digits = priceText.replace(/[^\d]/g, "");
  const num = Number(digits);
  return Number.isFinite(num) ? num : 0;
}

export function formatSom(amount: number): string {
  const safe = Math.max(0, Math.round(amount));
  return `${safe.toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ")} söm`;
}

export function createInitialLessons(sourceCourses: CourseInfo[] = COURSES): PortalLesson[] {
  const initial: PortalLesson[] = [];
  sourceCourses.forEach((course) => {
    course.modules.forEach((mod, index) => {
      initial.push({
        id: `${course.id}-lesson-${index + 1}`,
        courseId: course.id,
        moduleNumber: index + 1,
        title: mod.title,
        shortDescription: mod.summary,
        status: "preparing",
        videoSourceType: null,
        videoRef: "",
        updatedAt: "",
        questions: [],
      });
    });
  });
  return initial;
}

export function loadPortalLessons(): PortalLesson[] {
  if (typeof window === "undefined") return createInitialLessons();
  try {
    const activeCourses = loadCourses();
    const raw = window.localStorage.getItem(STORAGE_KEYS.lessons);
    if (!raw) return createInitialLessons(activeCourses);
    const parsed = JSON.parse(raw) as PortalLesson[];
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return createInitialLessons(activeCourses);
    }
    const initial = createInitialLessons(activeCourses);
    const existingIds = new Set(parsed.map((item) => item.id));
    const missing = initial.filter((item) => !existingIds.has(item.id));
    return missing.length > 0 ? [...parsed, ...missing] : parsed;
  } catch {
    return createInitialLessons();
  }
}

export function savePortalLessons(lessons: PortalLesson[]): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEYS.lessons, JSON.stringify(lessons));
  window.dispatchEvent(new Event(PORTAL_LESSONS_EVENT));
}

export function loadEnrollments(): EnrollmentRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.enrollments);
    return raw ? (JSON.parse(raw) as EnrollmentRecord[]) : [];
  } catch {
    return [];
  }
}

export function saveEnrollments(records: EnrollmentRecord[]): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEYS.enrollments, JSON.stringify(records));
}

export function deleteEnrollmentRecord(id: string): EnrollmentRecord[] {
  const next = loadEnrollments().filter((r) => r.id !== id);
  saveEnrollments(next);
  return next;
}

export function loadQuizAttempts(): QuizAttempt[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.attempts);
    return raw ? (JSON.parse(raw) as QuizAttempt[]) : [];
  } catch {
    return [];
  }
}

export function saveQuizAttempts(attempts: QuizAttempt[]): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEYS.attempts, JSON.stringify(attempts));
}

export function loadPortalUser(): PortalUser | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.user);
    return raw ? (JSON.parse(raw) as PortalUser) : null;
  } catch {
    return null;
  }
}

export const PORTAL_USER_EVENT = "level-portal-user-changed";

export function savePortalUser(user: PortalUser | null): void {
  if (typeof window === "undefined") return;
  if (!user) {
    window.localStorage.removeItem(STORAGE_KEYS.user);
  } else {
    window.localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(user));
  }
  window.dispatchEvent(new Event(PORTAL_USER_EVENT));
}

function normalizeContact(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, "");
}

export function isValidEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

export function loadPortalAccounts(): PortalAccount[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.accounts);
    return raw ? (JSON.parse(raw) as PortalAccount[]) : [];
  } catch {
    return [];
  }
}

function savePortalAccounts(accounts: PortalAccount[]): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEYS.accounts, JSON.stringify(accounts));
}

export function registerPortalAccount(input: {
  name: string;
  email: string;
  contact: string;
  password: string;
  courseId: CourseId;
  referredByCode?: string;
}): { ok: true; account: PortalAccount } | { ok: false; error: string } {
  const cleanName = input.name.trim();
  const cleanEmail = input.email.trim().toLowerCase();
  const cleanContact = input.contact.trim();
  const normalizedContact = normalizeContact(cleanContact);

  const existing = loadPortalAccounts();
  if (
    existing.some(
      (acc) =>
        (cleanEmail && acc.email?.toLowerCase() === cleanEmail) ||
        normalizeContact(acc.contact) === normalizedContact,
    )
  ) {
    return {
      ok: false,
      error:
        "Uşbu email, telefon raqam yoki Telegram allaqaçon röyxatdan ötgan. Kiriş sahifasidan kiring.",
    };
  }

  const accId = `acc-${Date.now()}`;
  const personalRefCode = buildPersonalReferralCode(cleanName, accId);
  const cleanReferredBy = input.referredByCode
    ? normalizeReferralCode(input.referredByCode)
    : "";
  const validReferredBy =
    cleanReferredBy.length >= 4 && cleanReferredBy !== personalRefCode
      ? cleanReferredBy
      : undefined;

  const account: PortalAccount = {
    id: accId,
    name: cleanName,
    email: cleanEmail,
    contact: cleanContact,
    role: "student",
    courseId: input.courseId,
    purchasedCourseIds: [],
    avatarTheme: "ocean",
    format: "Onlayn",
    referralCode: personalRefCode,
    referredByCode: validReferredBy,
    password: input.password,
    createdAt: new Date().toISOString(),
  };

  savePortalAccounts([account, ...existing]);
  const portalUser: PortalUser = {
    id: account.id,
    name: account.name,
    email: account.email,
    contact: account.contact,
    role: "student",
    courseId: account.courseId,
    purchasedCourseIds: account.purchasedCourseIds,
    avatarTheme: account.avatarTheme,
    goal: account.goal,
    referralCode: account.referralCode,
    referredByCode: account.referredByCode,
    createdAt: account.createdAt,
  };
  savePortalUser(portalUser);
  ensureLocalReferralForUser(portalUser);
  addLocalNotification({
    ownerUid: account.id,
    type: "system",
    title: "LEVEL Academy hisobingiz tayyor!",
    message: validReferredBy
      ? `Xuş kelibsiz, ${cleanName}! Referal kod (${validReferredBy}) biriktirildi — birinçi kurs xaridingizda 3% bir martalik chegirma oling.`
      : `Xuş kelibsiz, ${cleanName}! Bepul darslarni köriş va kurslarga yoziliş uçun kabinetingizdan foydalaning.`,
    href: "/profile",
  });

  const activeCourses = loadCourses();
  const course = activeCourses.find((c) => c.id === input.courseId) ?? activeCourses[0];
  const enrollments = loadEnrollments();
  const record: EnrollmentRecord = {
    id: `enr-${Date.now()}`,
    courseId: course.id,
    courseTitle: course.title,
    fullName: cleanName,
    email: cleanEmail,
    contact: cleanContact,
    format: "Onlayn",
    note: validReferredBy
      ? `Röyxatdan ötiş sahifasi orqali yozildi (Referal: ${validReferredBy})`
      : "Röyxatdan ötiş sahifasi orqali yozildi",
    createdAt: new Date().toISOString(),
  };
  saveEnrollments([record, ...enrollments]);

  return { ok: true, account };
}

export function authenticatePortalAccount(input: {
  identifier: string;
  password: string;
}): { ok: true; account: PortalAccount } | { ok: false; error: string } {
  const normalized = normalizeContact(input.identifier);
  const accounts = loadPortalAccounts();
  const match = accounts.find(
    (acc) =>
      normalizeContact(acc.contact) === normalized ||
      (acc.email && acc.email.toLowerCase() === normalized),
  );

  if (!match) {
    return {
      ok: false,
      error: "Bunday hisob topilmadi. Avval röyxatdan öting.",
    };
  }

  if (match.password !== input.password) {
    return {
      ok: false,
      error: "Parol notöğri kiritildi. Qaytadan tekşirib köring.",
    };
  }

  savePortalUser({
    id: match.id,
    name: match.name,
    email: match.email,
    contact: match.contact,
    role: "student",
    courseId: match.courseId,
    purchasedCourseIds: match.purchasedCourseIds ?? [],
    avatarTheme: match.avatarTheme ?? "ocean",
    avatarUrl: match.avatarUrl,
    goal: match.goal,
    createdAt: match.createdAt,
  });

  return { ok: true, account: match };
}

export function updatePortalAccountProfile(input: {
  name: string;
  email: string;
  contact: string;
  courseId?: CourseId;
  avatarTheme?: AvatarPresetId;
  avatarUrl?: string;
  goal?: string;
}): { ok: true; user: PortalUser } | { ok: false; error: string } {
  const current = loadPortalUser();
  if (!current) {
    return { ok: false, error: "Avval tizimga kiring." };
  }

  const cleanName = input.name.trim();
  const cleanEmail = input.email.trim().toLowerCase();
  const cleanContact = input.contact.trim();
  const resolvedAvatarUrl =
    input.avatarUrl !== undefined
      ? input.avatarUrl || undefined
      : current.avatarUrl;

  if (cleanName.length < 2) {
    return { ok: false, error: "Ism va familiya kamida 2 ta belgidan iborat bölişi kerak." };
  }

  if (current.role === "instructor") {
    const updatedUser: PortalUser = {
      ...current,
      name: cleanName,
      email: cleanEmail || current.email,
      contact: cleanContact || current.contact,
      avatarTheme: input.avatarTheme ?? current.avatarTheme ?? "cobalt",
      avatarUrl: resolvedAvatarUrl,
      goal: input.goal?.trim() ?? current.goal,
    };
    savePortalUser(updatedUser);
    return { ok: true, user: updatedUser };
  }

  if (!isValidEmail(cleanEmail)) {
    return { ok: false, error: "Töğri email manzilini kiriting." };
  }
  if (cleanContact.length < 4) {
    return { ok: false, error: "Telefon raqam yoki Telegram username kiriting." };
  }

  const accounts = loadPortalAccounts();
  const normContact = normalizeContact(cleanContact);
  const currentIdx = accounts.findIndex(
    (acc) =>
      (current.id && acc.id === current.id) ||
      (current.email && acc.email.toLowerCase() === current.email.toLowerCase()) ||
      normalizeContact(acc.contact) === normalizeContact(current.contact),
  );

  const duplicate = accounts.find(
    (acc, idx) =>
      idx !== currentIdx &&
      ((cleanEmail && acc.email.toLowerCase() === cleanEmail) ||
        normalizeContact(acc.contact) === normContact),
  );
  if (duplicate) {
    return {
      ok: false,
      error: "Bu email yoki telefon raqam boşqa öquvçiga biriktirilgan.",
    };
  }

  if (currentIdx !== -1) {
    const prevAcc = accounts[currentIdx];
    const updatedAcc: PortalAccount = {
      ...prevAcc,
      name: cleanName,
      email: cleanEmail,
      contact: cleanContact,
      courseId: input.courseId ?? prevAcc.courseId,
      avatarTheme: input.avatarTheme ?? prevAcc.avatarTheme ?? "ocean",
      avatarUrl:
        input.avatarUrl !== undefined
          ? input.avatarUrl || undefined
          : prevAcc.avatarUrl,
      goal: input.goal?.trim() ?? prevAcc.goal,
    };
    const nextAccounts = [...accounts];
    nextAccounts[currentIdx] = updatedAcc;
    savePortalAccounts(nextAccounts);
  }

  const updatedUser: PortalUser = {
    ...current,
    name: cleanName,
    email: cleanEmail,
    contact: cleanContact,
    courseId: input.courseId ?? current.courseId,
    avatarTheme: input.avatarTheme ?? current.avatarTheme ?? "ocean",
    avatarUrl: resolvedAvatarUrl,
    goal: input.goal?.trim() ?? current.goal,
  };
  savePortalUser(updatedUser);

  return { ok: true, user: updatedUser };
}

export function updatePortalStudentPassword(input: {
  currentPassword: string;
  newPassword: string;
}): { ok: true } | { ok: false; error: string } {
  const current = loadPortalUser();
  if (!current || current.role !== "student") {
    return { ok: false, error: "Parolni özgartiriş faqat öquvçi hisobi uçun mavjud." };
  }
  if (input.newPassword.length < 6) {
    return { ok: false, error: "Yangi parol kamida 6 ta belgidan iborat bölişi kerak." };
  }

  const accounts = loadPortalAccounts();
  const idx = accounts.findIndex(
    (acc) =>
      (current.id && acc.id === current.id) ||
      (current.email && acc.email.toLowerCase() === current.email.toLowerCase()) ||
      normalizeContact(acc.contact) === normalizeContact(current.contact),
  );

  if (idx === -1) {
    return { ok: false, error: "Öquvçi hisobi topilmadi." };
  }
  if (accounts[idx].password !== input.currentPassword) {
    return { ok: false, error: "Joriy parol notöğri kiritildi." };
  }

  const nextAccounts = [...accounts];
  nextAccounts[idx] = { ...nextAccounts[idx], password: input.newPassword };
  savePortalAccounts(nextAccounts);
  return { ok: true };
}

export const COURSE_BUNDLES: Record<string, CourseId[]> = {
  computer: ["office"],
};

export function expandCourseIdsWithBundles(
  purchasedCourseIds?: CourseId[] | null,
): CourseId[] {
  const result = new Set<CourseId>(purchasedCourseIds ?? []);
  for (const cid of Array.from(result)) {
    const bonuses = COURSE_BUNDLES[cid];
    if (bonuses) {
      bonuses.forEach((bonusId) => result.add(bonusId));
    }
  }
  return Array.from(result);
}

export function hasLifetimeCourseAccess(
  userOrAccount:
    | { role?: string; purchasedCourseIds?: CourseId[] | null }
    | null
    | undefined,
  courseId: CourseId,
): boolean {
  if (!userOrAccount) return false;
  if (userOrAccount.role === "instructor") return true;
  return expandCourseIdsWithBundles(userOrAccount.purchasedCourseIds).includes(
    courseId,
  );
}

export function setStudentLifetimeCourseAccess(
  accountId: string,
  courseId: CourseId,
  enabled: boolean,
): PortalAccount[] {
  const accounts = loadPortalAccounts();
  const nextAccounts = accounts.map((acc) => {
    if (acc.id !== accountId) return acc;
    const prevSet = new Set<CourseId>(acc.purchasedCourseIds ?? []);
    if (enabled) {
      prevSet.add(courseId);
      const bonuses = COURSE_BUNDLES[courseId] ?? [];
      bonuses.forEach((bonusId) => prevSet.add(bonusId));
    } else {
      prevSet.delete(courseId);
    }
    return {
      ...acc,
      purchasedCourseIds: Array.from(prevSet),
    };
  });
  savePortalAccounts(nextAccounts);

  const currentUser = loadPortalUser();
  const updatedAcc = nextAccounts.find((a) => a.id === accountId);
  if (
    currentUser &&
    updatedAcc &&
    (currentUser.id === updatedAcc.id ||
      (currentUser.email &&
        currentUser.email.toLowerCase() === updatedAcc.email.toLowerCase()))
  ) {
    savePortalUser({
      ...currentUser,
      purchasedCourseIds: updatedAcc.purchasedCourseIds ?? [],
    });
  }

  return nextAccounts;
}

export function grantMultipleCoursesToAccountOrUser(
  accountOrUserId: string,
  courseIds: CourseId[],
  matchingContactOrEmail?: string,
): PortalAccount[] {
  const expandedToAdd = expandCourseIdsWithBundles(courseIds);
  const accounts = loadPortalAccounts();
  let updatedAccount: PortalAccount | undefined;
  const nextAccounts = accounts.map((acc) => {
    const matches =
      acc.id === accountOrUserId ||
      (matchingContactOrEmail &&
        (normalizeContact(acc.contact) === normalizeContact(matchingContactOrEmail) ||
          acc.email.toLowerCase() === matchingContactOrEmail.toLowerCase()));
    if (!matches) return acc;
    const merged = Array.from(
      new Set<CourseId>([...(acc.purchasedCourseIds ?? []), ...expandedToAdd]),
    );
    updatedAccount = { ...acc, purchasedCourseIds: merged };
    return updatedAccount;
  });
  savePortalAccounts(nextAccounts);

  const currentUser = loadPortalUser();
  if (
    currentUser &&
    (currentUser.id === accountOrUserId ||
      (updatedAccount &&
        (currentUser.id === updatedAccount.id ||
          (currentUser.email &&
            currentUser.email.toLowerCase() === updatedAccount.email.toLowerCase()))))
  ) {
    const mergedUserCourses = Array.from(
      new Set<CourseId>([...(currentUser.purchasedCourseIds ?? []), ...expandedToAdd]),
    );
    savePortalUser({
      ...currentUser,
      purchasedCourseIds: mergedUserCourses,
    });
  }

  return nextAccounts;
}

export function deletePortalAccount(accountId: string): PortalAccount[] {
  const next = loadPortalAccounts().filter((acc) => acc.id !== accountId);
  savePortalAccounts(next);
  const currentUser = loadPortalUser();
  if (currentUser && currentUser.id === accountId) {
    savePortalUser(null);
  }
  return next;
}

export const DEFAULT_PAYMENT_SETTINGS: PaymentSettings = {
  lifetimeNote:
    "Har bir kurs uçun faqat 1 marta tölov qilinadi — şundan söng barça darslar umrbod oçiq qoladi.",
  adminTelegram: "@zoxidbe",
  cardNumber: "9860 •••• •••• ••••",
  cardHolder: "LEVEL ACADEMY",
  uzcardCardNumber: "8600 •••• •••• ••••",
  humoCardNumber: "9860 •••• •••• ••••",
  visaCardNumber: "4008 •••• •••• ••••",
  paymeEnabled: false,
  clickEnabled: false,
  paynetEnabled: false,
  humoEnabled: true,
  uzcardEnabled: false,
  visaEnabled: true,
  cardEnabled: true,
};

export function loadPaymentSettings(): PaymentSettings {
  if (typeof window === "undefined") return DEFAULT_PAYMENT_SETTINGS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.paymentSettings);
    if (!raw) return DEFAULT_PAYMENT_SETTINGS;
    return {
      ...DEFAULT_PAYMENT_SETTINGS,
      ...(JSON.parse(raw) as Partial<PaymentSettings>),
    };
  } catch {
    return DEFAULT_PAYMENT_SETTINGS;
  }
}

export function savePaymentSettings(settings: PaymentSettings): PaymentSettings {
  if (typeof window !== "undefined") {
    window.localStorage.setItem(
      STORAGE_KEYS.paymentSettings,
      JSON.stringify(settings),
    );
    window.dispatchEvent(new Event(PORTAL_PAYMENTS_EVENT));
  }
  return settings;
}

export function loadPaymentRecords(): PaymentRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.payments);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as PaymentRecord[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function savePaymentRecords(records: PaymentRecord[]): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEYS.payments, JSON.stringify(records));
  window.dispatchEvent(new Event(PORTAL_PAYMENTS_EVENT));
}

export function addPaymentRecord(
  input: Omit<PaymentRecord, "id" | "createdAt">,
): PaymentRecord[] {
  const nextRecord: PaymentRecord = {
    ...input,
    id: `pay-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    createdAt: new Date().toISOString(),
  };
  const next = [nextRecord, ...loadPaymentRecords()];
  savePaymentRecords(next);
  return next;
}

export function confirmPaymentRecord(id: string): {
  payments: PaymentRecord[];
  accounts: PortalAccount[];
  confirmedPayment: PaymentRecord | null;
  generatedGiftVoucher: GiftVoucherRecord | null;
} {
  const current = loadPaymentRecords();
  const target = current.find((p) => p.id === id) ?? null;
  const wasAlreadyConfirmed = target?.status === "confirmed";

  let generatedGiftVoucher: GiftVoucherRecord | null = null;
  let resolvedGiftCode = target?.generatedGiftCode;

  if (target?.isGift && !resolvedGiftCode) {
    const giftCourses =
      target.bundleCourseIds && target.bundleCourseIds.length > 0
        ? target.bundleCourseIds
        : [target.courseId];
    generatedGiftVoucher = createLocalGiftVoucher({
      courseId: target.courseId,
      courseIds: giftCourses,
      courseTitle: target.courseTitle,
      recipientName: target.giftRecipientName,
      message: target.giftMessage,
      buyerUid: target.ownerUid || target.studentId,
      buyerName: target.studentName,
      orderId: target.id,
    });
    resolvedGiftCode = generatedGiftVoucher.code;
  }

  const nextPayments = current.map((p) =>
    p.id === id
      ? {
          ...p,
          status: "confirmed" as const,
          generatedGiftCode: resolvedGiftCode ?? p.generatedGiftCode,
        }
      : p,
  );
  savePaymentRecords(nextPayments);

  let nextAccounts = loadPortalAccounts();
  if (target) {
    const coursesToGrant =
      target.bundleCourseIds && target.bundleCourseIds.length > 0
        ? target.bundleCourseIds
        : [target.courseId];

    if (!target.isGift) {
      nextAccounts = grantMultipleCoursesToAccountOrUser(
        target.studentId,
        coursesToGrant,
        target.studentContact,
      );
      if (target.ownerUid && target.ownerUid !== target.studentId) {
        nextAccounts = grantMultipleCoursesToAccountOrUser(
          target.ownerUid,
          coursesToGrant,
          target.studentContact,
        );
      }
    }

    if (!wasAlreadyConfirmed) {
      const targetOwner = target.ownerUid || target.studentId;
      if (target.isGift && resolvedGiftCode) {
        addLocalNotification({
          id: `notif-gift-ok-${target.id}`,
          ownerUid: targetOwner,
          type: "payment",
          title: "Sovğa vauçeri tayyor!",
          message: `“${target.courseTitle}” uçun sovğa kodingiz: ${resolvedGiftCode}. Qabul qiluvçiga yuborişingiz mumkin.`,
          href: "/profile?tab=courses",
        });
      } else {
        addLocalNotification({
          id: `notif-pay-ok-${target.id}`,
          ownerUid: targetOwner,
          type: "payment",
          title: "Tölov tasdiqlandi!",
          message: `“${target.courseTitle}” kursi uçun tölovingiz tasdiqlandi.${
            target.courseId === "computer"
              ? " Bonus sifatida Office dasturlari kursi ham bepul oçildi!"
              : ""
          }`,
          href:
            target.courseId.startsWith("bundle:") || (target.bundleCourseIds?.length ?? 0) > 1
              ? `/courses/${coursesToGrant[0]}`
              : `/courses/${target.courseId}`,
        });
      }

      if (target.referralCode) {
        const credited = creditLocalReferralBonus(target.referralCode);
        if (credited) {
          addLocalNotification({
            id: `notif-ref-${target.id}`,
            ownerUid: credited.ownerUid,
            type: "referral",
            title: "Referal bonusi qöşildi!",
            message: `${target.studentName} sizning ${credited.code} kodingiz orqali kurs xarid qildi (+${formatSom(REFERRAL_BONUS_SOM)} bonus).`,
            href: "/profile",
          });
        }
      }
    }
  }

  const refreshedTarget = nextPayments.find((p) => p.id === id) ?? target;
  return {
    payments: nextPayments,
    accounts: nextAccounts,
    confirmedPayment: refreshedTarget,
    generatedGiftVoucher,
  };
}

export function rejectPaymentRecord(
  id: string,
  reason = "Rad etildi",
): {
  payments: PaymentRecord[];
  accounts: PortalAccount[];
  rejectedPayment: PaymentRecord | null;
} {
  const current = loadPaymentRecords();
  const target = current.find((p) => p.id === id) ?? null;
  const wasAlreadyRejected = target?.status === "rejected";
  const nextPayments = current.map((p) =>
    p.id === id
      ? {
          ...p,
          status: "rejected" as const,
          note: reason || p.note,
        }
      : p,
  );
  savePaymentRecords(nextPayments);

  let nextAccounts = loadPortalAccounts();
  if (target && target.status === "confirmed") {
    const matchingAcc = nextAccounts.find(
      (acc) =>
        acc.id === target.studentId ||
        (target.studentContact &&
          (normalizeContact(acc.contact) === normalizeContact(target.studentContact) ||
            acc.email.toLowerCase() === target.studentContact.toLowerCase())),
    );
    if (matchingAcc) {
      nextAccounts = setStudentLifetimeCourseAccess(
        matchingAcc.id,
        target.courseId,
        false,
      );
    }
  }

  if (target && !wasAlreadyRejected) {
    addLocalNotification({
      id: `notif-pay-rej-${target.id}`,
      ownerUid: target.ownerUid || target.studentId,
      type: "payment",
      title: "Tölov sörovi rad etildi",
      message: `“${target.courseTitle}” buyurtmasi rad etildi (${reason || "Tekşiruvdan ötmadi"}).`,
      href: `/courses/${target.courseId}`,
    });
  }

  return {
    payments: nextPayments,
    accounts: nextAccounts,
    rejectedPayment: target,
  };
}

export function deletePaymentRecord(id: string): PaymentRecord[] {
  const next = loadPaymentRecords().filter((p) => p.id !== id);
  savePaymentRecords(next);
  return next;
}

export function loadLessonProgressMap(): Record<string, LessonProgressRecord> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.progress);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, LessonProgressRecord>;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export function saveLessonProgressMap(
  map: Record<string, LessonProgressRecord>,
): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEYS.progress, JSON.stringify(map));
  window.dispatchEvent(new Event(PORTAL_PROGRESS_EVENT));
}

export function upsertLocalLessonProgress(
  patch: Partial<LessonProgressRecord> & {
    lessonId: string;
    courseId: CourseId;
  },
): LessonProgressRecord {
  const currentMap = loadLessonProgressMap();
  const prev = currentMap[patch.lessonId];
  const watchedSeconds = Math.max(
    0,
    patch.watchedSeconds ?? prev?.watchedSeconds ?? 0,
  );
  const durationSeconds = Math.max(
    0,
    patch.durationSeconds ?? prev?.durationSeconds ?? 0,
  );
  const bestQuizScore = Math.max(
    prev?.bestQuizScore ?? 0,
    patch.bestQuizScore ?? 0,
  );
  const completedVideo = Boolean(
    prev?.completedVideo ||
      patch.completedVideo ||
      (durationSeconds > 5 && watchedSeconds / durationSeconds >= 0.85),
  );
  const quizCompleted = Boolean(
    prev?.quizCompleted || patch.quizCompleted || bestQuizScore >= 12,
  );
  const nextRecord: LessonProgressRecord = {
    lessonId: patch.lessonId,
    courseId: patch.courseId,
    ownerUid: patch.ownerUid ?? prev?.ownerUid,
    watchedSeconds,
    durationSeconds,
    completedVideo,
    bestQuizScore,
    quizCompleted,
    completedAt:
      prev?.completedAt ||
      (completedVideo || quizCompleted ? new Date().toISOString() : undefined),
    updatedAt: new Date().toISOString(),
  };

  saveLessonProgressMap({
    ...currentMap,
    [patch.lessonId]: nextRecord,
  });
  return nextRecord;
}

export function isLessonCompleted(
  progress: LessonProgressRecord | undefined,
  attempts: QuizAttempt[],
  lessonId: string,
): boolean {
  if (progress?.completedVideo || progress?.quizCompleted) return true;
  return attempts.some(
    (att) => att.lessonId === lessonId && att.score >= 12,
  );
}

export function computeCourseProgress(
  courseId: CourseId,
  lessons: PortalLesson[],
  progressMap: Record<string, LessonProgressRecord>,
  attempts: QuizAttempt[],
): CourseProgressSummary {
  const readyLessons = lessons.filter(
    (l) => l.courseId === courseId && l.status === "ready",
  );
  const totalReadyLessons = readyLessons.length;
  if (totalReadyLessons === 0) {
    return {
      courseId,
      totalReadyLessons: 0,
      completedLessons: 0,
      percent: 0,
      averageQuizPercent: 0,
      eligibleForCertificate: false,
    };
  }

  let completedLessons = 0;
  let scorePercentSum = 0;
  let scoredCount = 0;

  readyLessons.forEach((lesson) => {
    const progress = progressMap[lesson.id];
    const lessonAttempts = attempts.filter((a) => a.lessonId === lesson.id);
    const bestFromAttempts = lessonAttempts.reduce(
      (max, a) => Math.max(max, Math.round((a.score / Math.max(1, a.total)) * 100)),
      0,
    );
    const bestFromProgress =
      progress && progress.bestQuizScore > 0
        ? Math.round((progress.bestQuizScore / QUIZ_LENGTH) * 100)
        : 0;
    const bestPct = Math.max(bestFromAttempts, bestFromProgress);

    if (bestPct > 0) {
      scorePercentSum += bestPct;
      scoredCount += 1;
    }

    if (isLessonCompleted(progress, attempts, lesson.id)) {
      completedLessons += 1;
    }
  });

  const percent = Math.round((completedLessons / totalReadyLessons) * 100);
  const averageQuizPercent =
    scoredCount > 0 ? Math.round(scorePercentSum / scoredCount) : 100;

  return {
    courseId,
    totalReadyLessons,
    completedLessons,
    percent,
    averageQuizPercent,
    eligibleForCertificate:
      totalReadyLessons > 0 && completedLessons >= totalReadyLessons,
  };
}

export function loadCertificates(): CourseCertificate[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.certificates);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as CourseCertificate[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCertificates(certs: CourseCertificate[]): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEYS.certificates, JSON.stringify(certs));
  window.dispatchEvent(new Event(PORTAL_CERTIFICATES_EVENT));
}

export function upsertLocalCertificate(
  cert: CourseCertificate,
): CourseCertificate[] {
  const existing = loadCertificates();
  const filtered = existing.filter(
    (c) => !(c.courseId === cert.courseId && c.ownerUid === cert.ownerUid),
  );
  const next = [cert, ...filtered];
  saveCertificates(next);
  return next;
}

export function loadLocalLessonComments(
  lessonId?: string,
): LessonCommentRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.comments);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as LessonCommentRecord[];
    if (!Array.isArray(parsed)) return [];
    return lessonId ? parsed.filter((c) => c.lessonId === lessonId) : parsed;
  } catch {
    return [];
  }
}

export function saveLocalLessonComments(comments: LessonCommentRecord[]): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEYS.comments, JSON.stringify(comments));
  window.dispatchEvent(new Event(PORTAL_COMMENTS_EVENT));
}

export function normalizePromoCode(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, "")
    .slice(0, 24);
}

export function loadPromoCodes(): PromoCodeRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.promoCodes);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as PromoCodeRecord[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function savePromoCodes(promos: PromoCodeRecord[]): PromoCodeRecord[] {
  if (typeof window !== "undefined") {
    window.localStorage.setItem(STORAGE_KEYS.promoCodes, JSON.stringify(promos));
    window.dispatchEvent(new Event(PORTAL_PROMO_CODES_EVENT));
  }
  return promos;
}

export function upsertLocalPromoCode(input: {
  id?: string;
  code: string;
  discountPercent: number;
  courseId: CourseId;
  description: string;
  active: boolean;
  expiresAt?: string;
  singleUse?: boolean;
  usedAt?: string;
  usedOrderId?: string;
  source?: "admin" | "winter_game";
}): PromoCodeRecord {
  const cleanCode = normalizePromoCode(input.code);
  const safeId = cleanCode || normalizePromoCode(input.id || `PROMO-${Date.now()}`);
  const now = new Date().toISOString();
  const existingList = loadPromoCodes();
  const existing = existingList.find(
    (p) => p.id === (input.id || safeId) || p.code === cleanCode,
  );
  const record: PromoCodeRecord = {
    id: existing?.id ?? safeId,
    code: cleanCode,
    discountPercent: Math.max(3, Math.min(95, Math.round(input.discountPercent))),
    courseId: input.courseId || "all",
    description: input.description.trim().slice(0, 200),
    active: Boolean(input.active),
    expiresAt: input.expiresAt?.trim() ? input.expiresAt.trim().slice(0, 20) : undefined,
    singleUse: input.singleUse ?? existing?.singleUse,
    usedAt: input.usedAt ?? existing?.usedAt,
    usedOrderId: input.usedOrderId ?? existing?.usedOrderId,
    source: input.source ?? existing?.source,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
  const next = existing
    ? existingList.map((p) => (p.id === existing.id ? record : p))
    : [record, ...existingList];
  savePromoCodes(next);
  return record;
}

export function markLocalPromoCodeUsed(
  rawCode: string,
  orderId?: string,
): PromoCodeRecord | null {
  const cleanCode = normalizePromoCode(rawCode);
  if (!cleanCode) return null;
  const list = loadPromoCodes();
  const target = list.find((p) => normalizePromoCode(p.code) === cleanCode);
  if (!target || !target.singleUse) return null;
  const now = new Date().toISOString();
  const updated: PromoCodeRecord = {
    ...target,
    active: false,
    usedAt: now,
    usedOrderId: orderId,
    updatedAt: now,
  };
  savePromoCodes(list.map((p) => (p.id === target.id ? updated : p)));
  return updated;
}

export function deleteLocalPromoCode(promoId: string): PromoCodeRecord[] {
  const next = loadPromoCodes().filter((p) => p.id !== promoId);
  return savePromoCodes(next);
}

export function evaluatePromoCode(
  rawCode: string,
  courseId: CourseId,
  basePriceText: string,
  candidateList?: PromoCodeRecord[],
):
  | {
      ok: true;
      promo: PromoCodeRecord;
      originalPriceText: string;
      finalPriceValue: number;
      finalPriceText: string;
      savingsText: string;
    }
  | { ok: false; error: string } {
  const cleanCode = normalizePromoCode(rawCode);
  if (cleanCode.length < 2) {
    return { ok: false, error: "Promokod kamida 2 ta belgidan iborat bölişi kerak." };
  }

  const list = candidateList ?? loadPromoCodes();
  const found = list.find((p) => normalizePromoCode(p.code) === cleanCode);
  if (!found) {
    return { ok: false, error: `“${cleanCode}” promokodi topilmadi.` };
  }
  if (found.usedAt) {
    return { ok: false, error: `“${cleanCode}” promokodi allaqaçon işlatilgan.` };
  }
  if (!found.active) {
    return { ok: false, error: `“${cleanCode}” promokodi hozirça faol emas.` };
  }
  if (found.expiresAt) {
    const today = new Date().toISOString().slice(0, 10);
    if (found.expiresAt < today) {
      return {
        ok: false,
        error: `“${cleanCode}” promokodining amal qiliş muddati (${found.expiresAt}) tugagan.`,
      };
    }
  }
  if (found.courseId !== "all" && found.courseId !== courseId) {
    return {
      ok: false,
      error: `“${cleanCode}” promokodi uşbu kurs uçun amal qilmaydi.`,
    };
  }

  const baseVal = parsePriceValue(basePriceText);
  const savingsVal = Math.round((baseVal * found.discountPercent) / 100);
  const finalVal = Math.max(0, baseVal - savingsVal);

  return {
    ok: true,
    promo: found,
    originalPriceText: basePriceText,
    finalPriceValue: finalVal,
    finalPriceText: formatSom(finalVal),
    savingsText: formatSom(savingsVal),
  };
}

// ==========================================
// #2 COURSE REVIEWS & STAR RATINGS
// ==========================================

export function loadCourseReviews(courseId?: CourseId): CourseReviewRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.reviews);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as CourseReviewRecord[];
    if (!Array.isArray(parsed)) return [];
    const sorted = [...parsed].sort((a, b) =>
      b.updatedAt.localeCompare(a.updatedAt),
    );
    return courseId ? sorted.filter((r) => r.courseId === courseId) : sorted;
  } catch {
    return [];
  }
}

export function saveCourseReviews(reviews: CourseReviewRecord[]): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEYS.reviews, JSON.stringify(reviews));
  window.dispatchEvent(new Event(PORTAL_REVIEWS_EVENT));
}

export function upsertLocalCourseReview(
  review: CourseReviewRecord,
): CourseReviewRecord[] {
  const existing = loadCourseReviews().filter((r) => r.id !== review.id);
  const next = [review, ...existing];
  saveCourseReviews(next);
  return next;
}

export function deleteLocalCourseReview(reviewId: string): CourseReviewRecord[] {
  const next = loadCourseReviews().filter((r) => r.id !== reviewId);
  saveCourseReviews(next);
  return next;
}

export function computeCourseRatingStats(
  courseId: CourseId,
  allReviews: CourseReviewRecord[],
): {
  average: number;
  count: number;
  breakdown: Record<1 | 2 | 3 | 4 | 5, number>;
} {
  const list = allReviews.filter((r) => r.courseId === courseId);
  const breakdown: Record<1 | 2 | 3 | 4 | 5, number> = {
    1: 0,
    2: 0,
    3: 0,
    4: 0,
    5: 0,
  };
  if (list.length === 0) {
    return { average: 0, count: 0, breakdown };
  }
  let total = 0;
  list.forEach((r) => {
    const star = Math.max(1, Math.min(5, Math.round(r.rating))) as
      | 1
      | 2
      | 3
      | 4
      | 5;
    breakdown[star] += 1;
    total += star;
  });
  return {
    average: Math.round((total / list.length) * 10) / 10,
    count: list.length,
    breakdown,
  };
}

// ==========================================
// #3 IN-APP NOTIFICATIONS
// ==========================================

export function loadLocalNotifications(
  ownerUid?: string,
): UserNotificationRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.notifications);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as UserNotificationRecord[];
    if (!Array.isArray(parsed)) return [];
    const sorted = [...parsed].sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt),
    );
    if (!ownerUid) return sorted;
    return sorted.filter(
      (n) => !n.ownerUid || n.ownerUid === ownerUid || n.ownerUid === "all",
    );
  } catch {
    return [];
  }
}

export function saveLocalNotifications(items: UserNotificationRecord[]): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(
    STORAGE_KEYS.notifications,
    JSON.stringify(items.slice(0, 80)),
  );
  window.dispatchEvent(new Event(PORTAL_NOTIFICATIONS_EVENT));
}

export function addLocalNotification(input: {
  id?: string;
  ownerUid?: string;
  type: UserNotificationType;
  title: string;
  message: string;
  href?: string;
}): UserNotificationRecord {
  const now = new Date().toISOString();
  const currentUser = loadPortalUser();
  const id =
    input.id ||
    `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const existing = loadLocalNotifications();
  if (existing.some((n) => n.id === id)) {
    return existing.find((n) => n.id === id)!;
  }

  const record: UserNotificationRecord = {
    id,
    ownerUid: input.ownerUid || currentUser?.id || "all",
    type: input.type,
    title: input.title.trim().slice(0, 120),
    message: input.message.trim().slice(0, 400),
    href: (input.href ?? "/").slice(0, 180),
    read: false,
    createdAt: now,
    updatedAt: now,
  };
  saveLocalNotifications([record, ...existing]);
  return record;
}

export function markLocalNotificationRead(
  notifId: string,
  read = true,
): UserNotificationRecord[] {
  const now = new Date().toISOString();
  const next = loadLocalNotifications().map((n) =>
    n.id === notifId ? { ...n, read, updatedAt: now } : n,
  );
  saveLocalNotifications(next);
  return next;
}

export function markAllLocalNotificationsRead(
  ownerUid?: string,
): UserNotificationRecord[] {
  const now = new Date().toISOString();
  const next = loadLocalNotifications().map((n) => {
    const matchesOwner =
      !ownerUid || !n.ownerUid || n.ownerUid === ownerUid || n.ownerUid === "all";
    return matchesOwner && !n.read ? { ...n, read: true, updatedAt: now } : n;
  });
  saveLocalNotifications(next);
  return next;
}

export function clearLocalNotifications(
  ownerUid?: string,
): UserNotificationRecord[] {
  const next = ownerUid
    ? loadLocalNotifications().filter(
        (n) => n.ownerUid !== ownerUid && n.ownerUid !== "all",
      )
    : [];
  saveLocalNotifications(next);
  return next;
}

// ==========================================
// #6 LESSON BOOKMARKS
// ==========================================

export function loadLocalBookmarks(ownerUid?: string): LessonBookmarkRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.bookmarks);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as LessonBookmarkRecord[];
    if (!Array.isArray(parsed)) return [];
    const sorted = [...parsed].sort((a, b) =>
      b.updatedAt.localeCompare(a.updatedAt),
    );
    return ownerUid
      ? sorted.filter(
          (b) => !b.ownerUid || b.ownerUid === ownerUid || b.ownerUid === "local",
        )
      : sorted;
  } catch {
    return [];
  }
}

export function saveLocalBookmarks(items: LessonBookmarkRecord[]): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEYS.bookmarks, JSON.stringify(items));
  window.dispatchEvent(new Event(PORTAL_BOOKMARKS_EVENT));
}

export function toggleLocalLessonBookmark(input: {
  lessonId: string;
  courseId: CourseId;
  lessonTitle: string;
  ownerUid?: string;
}): { bookmarked: boolean; bookmarks: LessonBookmarkRecord[] } {
  const current = loadLocalBookmarks();
  const exists = current.some((b) => b.lessonId === input.lessonId);
  if (exists) {
    const next = current.filter((b) => b.lessonId !== input.lessonId);
    saveLocalBookmarks(next);
    return { bookmarked: false, bookmarks: next };
  }
  const now = new Date().toISOString();
  const record: LessonBookmarkRecord = {
    lessonId: input.lessonId,
    courseId: input.courseId,
    ownerUid: input.ownerUid || loadPortalUser()?.id || "local",
    lessonTitle: input.lessonTitle.trim().slice(0, 140),
    createdAt: now,
    updatedAt: now,
  };
  const next = [record, ...current];
  saveLocalBookmarks(next);
  return { bookmarked: true, bookmarks: next };
}

// ==========================================
// #5 REFERRAL SYSTEM & BONUS REWARDS
// ==========================================

export function normalizeReferralCode(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, "")
    .slice(0, 24);
}

export function buildPersonalReferralCode(name: string, seedId: string): string {
  const cleanName = name
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 4);
  const cleanSeed = seedId
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(-4);
  const prefix = cleanName.length >= 2 ? cleanName : "USER";
  const suffix = cleanSeed.length >= 2 ? cleanSeed : "1001";
  return normalizeReferralCode(`LVL-${prefix}-${suffix}`);
}

export function loadLocalReferrals(): ReferralRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.referrals);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as ReferralRecord[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLocalReferrals(items: ReferralRecord[]): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEYS.referrals, JSON.stringify(items));
  window.dispatchEvent(new Event(PORTAL_REFERRALS_EVENT));
}

export function upsertLocalReferralRecord(record: ReferralRecord): ReferralRecord[] {
  const existing = loadLocalReferrals().filter((r) => r.code !== record.code);
  const next = [record, ...existing];
  saveLocalReferrals(next);
  return next;
}

export function ensureLocalReferralForUser(user: PortalUser): ReferralRecord {
  const uid = user.id || user.email || user.contact || "local-user";
  const list = loadLocalReferrals();
  const byOwner = list.find((r) => r.ownerUid === uid);
  const code = normalizeReferralCode(
    user.referralCode || byOwner?.code || buildPersonalReferralCode(user.name, uid),
  );
  const now = new Date().toISOString();

  if (byOwner && byOwner.code === code) {
    return byOwner;
  }

  const created: ReferralRecord = {
    code,
    ownerUid: uid,
    ownerName: user.name.trim().slice(0, 100) || "Öquvçi",
    discountPercent: REFERRAL_DISCOUNT_PERCENT,
    usageCount: byOwner?.usageCount ?? 0,
    bonusBalanceSom: byOwner?.bonusBalanceSom ?? 0,
    createdAt: byOwner?.createdAt ?? now,
    updatedAt: now,
  };
  upsertLocalReferralRecord(created);
  return created;
}

export function findLocalReferralByCode(rawCode: string): ReferralRecord | null {
  const clean = normalizeReferralCode(rawCode);
  if (clean.length < 4) return null;
  const fromList = loadLocalReferrals().find(
    (r) => normalizeReferralCode(r.code) === clean,
  );
  if (fromList) return fromList;

  const matchingAcc = loadPortalAccounts().find(
    (acc) => acc.referralCode && normalizeReferralCode(acc.referralCode) === clean,
  );
  if (matchingAcc) {
    const now = new Date().toISOString();
    return {
      code: clean,
      ownerUid: matchingAcc.id,
      ownerName: matchingAcc.name,
      discountPercent: REFERRAL_DISCOUNT_PERCENT,
      usageCount: 0,
      bonusBalanceSom: 0,
      createdAt: matchingAcc.createdAt || now,
      updatedAt: now,
    };
  }
  return null;
}

export function evaluateReferralDiscount(
  rawCode: string,
  basePriceText: string,
  candidateRecord: ReferralRecord | null,
  currentUser?: PortalUser | null,
):
  | {
      ok: true;
      referral: ReferralRecord;
      originalPriceText: string;
      finalPriceValue: number;
      finalPriceText: string;
      savingsText: string;
    }
  | { ok: false; error: string } {
  const clean = normalizeReferralCode(rawCode);
  if (clean.length < 4) {
    return {
      ok: false,
      error: "Referal kodi kamida 4 ta belgidan iborat bölişi kerak.",
    };
  }
  if (!candidateRecord) {
    return {
      ok: false,
      error: `“${clean}” referal kodi topilmadi.`,
    };
  }
  if (currentUser && (currentUser.purchasedCourseIds?.length ?? 0) > 0) {
    return {
      ok: false,
      error: "3% referal chegirmasi faqat birinchi kurs xaridida, bir marta qo‘llanadi.",
    };
  }
  if (
    currentUser &&
    ((currentUser.id && candidateRecord.ownerUid === currentUser.id) ||
      (currentUser.referralCode &&
        normalizeReferralCode(currentUser.referralCode) === clean))
  ) {
    return {
      ok: false,
      error: "Öz şaxsiy referal kodingizdan öz xaridingizda foydalana olmaysiz.",
    };
  }

  const pct = REFERRAL_DISCOUNT_PERCENT;
  const baseVal = parsePriceValue(basePriceText);
  const savingsVal = Math.round((baseVal * pct) / 100);
  const finalVal = Math.max(0, baseVal - savingsVal);

  return {
    ok: true,
    referral: { ...candidateRecord, discountPercent: pct },
    originalPriceText: basePriceText,
    finalPriceValue: finalVal,
    finalPriceText: formatSom(finalVal),
    savingsText: formatSom(savingsVal),
  };
}

export function creditLocalReferralBonus(
  rawCode: string,
): ReferralRecord | null {
  const found = findLocalReferralByCode(rawCode);
  if (!found) return null;
  const updated: ReferralRecord = {
    ...found,
    usageCount: found.usageCount + 1,
    bonusBalanceSom: found.bonusBalanceSom + REFERRAL_BONUS_SOM,
    updatedAt: new Date().toISOString(),
  };
  upsertLocalReferralRecord(updated);
  return updated;
}

// ==========================================
// #3 GAMIFICATION: XP, LEVELS, STREAKS & BADGES
// ==========================================

export function getLocalDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getYesterdayDateKey(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return getLocalDateKey(d);
}

export function getLevelThresholdXp(level: number): number {
  if (level <= 1) return 0;
  const n = level - 1;
  return 200 * n + 25 * n * (n - 1);
}

export function getLevelTitle(level: number): string {
  if (level >= 10) return "LEVEL Afsonasi";
  if (level >= 7) return "Ustoz Darajasi";
  if (level >= 5) return "Bilim Ustasi";
  if (level >= 3) return "Faol Amaliyotçi";
  if (level >= 2) return "Intiluvçan Öquvçi";
  return "Boşlanğiç Öquvçi";
}

export function computeLevelFromXp(rawXp: number): LevelProgressInfo {
  const xp = Math.max(0, Math.round(rawXp));
  let level = 1;
  while (level < 200 && xp >= getLevelThresholdXp(level + 1)) {
    level += 1;
  }
  const currentLevelXp = getLevelThresholdXp(level);
  const nextLevelXp = getLevelThresholdXp(level + 1);
  const xpSpan = Math.max(100, nextLevelXp - currentLevelXp);
  const xpInLevel = Math.max(0, xp - currentLevelXp);
  const progressPercent = Math.min(
    100,
    Math.max(0, Math.round((xpInLevel / xpSpan) * 100)),
  );
  return {
    level,
    title: getLevelTitle(level),
    currentLevelXp,
    nextLevelXp,
    xpInLevel,
    xpSpan,
    progressPercent,
  };
}

export function loadLocalGamification(
  uid?: string,
): UserGamificationRecord | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.gamification);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as
      | Record<string, UserGamificationRecord>
      | UserGamificationRecord;
    if (!parsed || typeof parsed !== "object") return null;
    if ("xp" in parsed && "uid" in parsed) {
      const single = parsed as UserGamificationRecord;
      return !uid || single.uid === uid ? single : null;
    }
    const map = parsed as Record<string, UserGamificationRecord>;
    if (uid && map[uid]) return map[uid];
    const firstKey = Object.keys(map)[0];
    return !uid && firstKey ? map[firstKey] : null;
  } catch {
    return null;
  }
}

export function saveLocalGamification(record: UserGamificationRecord): void {
  if (typeof window === "undefined") return;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.gamification);
    let map: Record<string, UserGamificationRecord> = {};
    if (raw) {
      const parsed = JSON.parse(raw) as
        | Record<string, UserGamificationRecord>
        | UserGamificationRecord;
      if (parsed && typeof parsed === "object") {
        if ("xp" in parsed && "uid" in parsed) {
          const single = parsed as UserGamificationRecord;
          map[single.uid] = single;
        } else {
          map = parsed as Record<string, UserGamificationRecord>;
        }
      }
    }
    map[record.uid] = record;
    window.localStorage.setItem(STORAGE_KEYS.gamification, JSON.stringify(map));
  } catch {
    window.localStorage.setItem(
      STORAGE_KEYS.gamification,
      JSON.stringify({ [record.uid]: record }),
    );
  }
  window.dispatchEvent(new Event(PORTAL_GAMIFICATION_EVENT));
}

export function loadLocalLeaderboard(): UserGamificationRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.leaderboard);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as UserGamificationRecord[];
    if (!Array.isArray(parsed)) return [];
    return [...parsed].sort((a, b) => b.xp - a.xp);
  } catch {
    return [];
  }
}

export function saveLocalLeaderboard(items: UserGamificationRecord[]): void {
  if (typeof window === "undefined") return;
  const sorted = [...items].sort((a, b) => b.xp - a.xp).slice(0, 30);
  window.localStorage.setItem(STORAGE_KEYS.leaderboard, JSON.stringify(sorted));
  window.dispatchEvent(new Event(PORTAL_LEADERBOARD_EVENT));
}

export function upsertLocalLeaderboardEntry(
  entry: UserGamificationRecord,
): UserGamificationRecord[] {
  const existing = loadLocalLeaderboard().filter((e) => e.uid !== entry.uid);
  const next = [entry, ...existing].sort((a, b) => b.xp - a.xp).slice(0, 30);
  saveLocalLeaderboard(next);
  return next;
}

export function recalculateLocalGamification(
  user: PortalUser,
  options?: { recordActivityToday?: boolean },
): {
  record: UserGamificationRecord;
  newlyUnlockedBadges: BadgeDefinition[];
  xpDelta: number;
  streakIncremented: boolean;
} {
  const uid =
    (user.id || user.email || user.contact || "local-student")
      .trim()
      .replace(/[^a-zA-Z0-9_\-]/g, "-")
      .slice(0, 120) || "local-student";
  const prev = loadLocalGamification(uid);
  const nowIso = new Date().toISOString();
  const today = getLocalDateKey();
  const yesterday = getYesterdayDateKey();

  const progressMap = loadLessonProgressMap();
  const attempts = loadQuizAttempts();
  const certs = loadCertificates().filter(
    (c) => !c.ownerUid || c.ownerUid === uid || c.ownerUid === user.id,
  );

  // Aggregate uniquely per lessonId so repeat clicks never double-count XP
  const lessonIds = new Set<string>([
    ...Object.keys(progressMap),
    ...attempts.map((a) => a.lessonId),
  ]);
  const activeCourses = new Set<CourseId>();
  let lessonsCompleted = 0;
  let quizzesPassed = 0;
  let perfectQuizzes = 0;

  lessonIds.forEach((lid) => {
    const prog = progressMap[lid];
    const lessonAttempts = attempts.filter((a) => a.lessonId === lid);
    const bestAttemptScore = lessonAttempts.reduce(
      (max, a) => Math.max(max, a.score),
      0,
    );
    const bestScore = Math.max(prog?.bestQuizScore ?? 0, bestAttemptScore);
    const completedVideo = Boolean(prog?.completedVideo);
    const passedQuiz = Boolean(prog?.quizCompleted || bestScore >= 12);
    const perfectQuiz = bestScore >= QUIZ_LENGTH;

    if (completedVideo) lessonsCompleted += 1;
    if (passedQuiz) quizzesPassed += 1;
    if (perfectQuiz) perfectQuizzes += 1;

    const cid = prog?.courseId || lessonAttempts[0]?.courseId;
    if (cid && (completedVideo || passedQuiz)) {
      activeCourses.add(cid);
    }
  });

  certs.forEach((c) => {
    if (c.courseId) activeCourses.add(c.courseId);
  });

  const certificatesCount = certs.length;

  let streakDays = prev?.streakDays ?? 0;
  let longestStreak = prev?.longestStreak ?? 0;
  let lastActiveDate = prev?.lastActiveDate ?? "";
  let streakBonusXp = prev?.streakBonusXp ?? 0;
  let streakIncremented = false;

  if (options?.recordActivityToday) {
    if (lastActiveDate === today) {
      streakDays = Math.max(1, streakDays);
    } else if (lastActiveDate === yesterday) {
      streakDays = Math.max(1, streakDays + 1);
      lastActiveDate = today;
      streakBonusXp += XP_DAILY_STREAK;
      streakIncremented = true;
    } else {
      streakDays = 1;
      lastActiveDate = today;
      streakBonusXp += XP_DAILY_STREAK;
      streakIncremented = true;
    }
  } else if (
    lastActiveDate &&
    lastActiveDate !== today &&
    lastActiveDate !== yesterday
  ) {
    streakDays = 0;
  }

  longestStreak = Math.max(longestStreak, streakDays);

  const computedXp = Math.max(
    prev?.xp ?? 0,
    lessonsCompleted * XP_PER_LESSON +
      quizzesPassed * XP_PER_QUIZ_PASS +
      perfectQuizzes * XP_PERFECT_QUIZ_BONUS +
      certificatesCount * XP_PER_CERTIFICATE +
      Math.max(0, streakBonusXp),
  );

  const levelInfo = computeLevelFromXp(computedXp);
  const prevBadgeSet = new Set<BadgeId>(prev?.badges ?? []);
  const nextBadgeSet = new Set<BadgeId>(prevBadgeSet);

  if (lessonsCompleted >= 1 || quizzesPassed >= 1) nextBadgeSet.add("first_lesson");
  if (quizzesPassed >= 1) nextBadgeSet.add("quiz_pass");
  if (perfectQuizzes >= 1) nextBadgeSet.add("quiz_perfect");
  if (longestStreak >= 3) nextBadgeSet.add("streak_3");
  if (longestStreak >= 7) nextBadgeSet.add("streak_7");
  if (activeCourses.size >= 2) nextBadgeSet.add("multi_course");
  if (certificatesCount >= 1) nextBadgeSet.add("cert_earned");
  if (computedXp >= 1000) nextBadgeSet.add("xp_1000");

  const badges = Array.from(nextBadgeSet).slice(0, 20);
  const newlyUnlockedBadges = BADGE_DEFINITIONS.filter(
    (def) => nextBadgeSet.has(def.id) && !prevBadgeSet.has(def.id),
  );

  const record: UserGamificationRecord = {
    uid,
    displayName: user.name.trim().slice(0, 100) || "Öquvçi",
    avatarTheme: user.avatarTheme ?? (user.role === "instructor" ? "cobalt" : "ocean"),
    xp: Math.min(1000000, computedXp),
    level: levelInfo.level,
    streakDays: Math.min(3650, streakDays),
    longestStreak: Math.min(3650, longestStreak),
    lastActiveDate: lastActiveDate.slice(0, 20),
    lessonsCompleted: Math.min(500, lessonsCompleted),
    quizzesPassed: Math.min(500, quizzesPassed),
    perfectQuizzes: Math.min(500, perfectQuizzes),
    certificatesCount: Math.min(100, certificatesCount),
    streakBonusXp: Math.min(500000, streakBonusXp),
    badges,
    createdAt: prev?.createdAt || nowIso,
    updatedAt: nowIso,
  };

  saveLocalGamification(record);
  if (record.xp > 0) {
    upsertLocalLeaderboardEntry(record);
  }

  return {
    record,
    newlyUnlockedBadges,
    xpDelta: Math.max(0, record.xp - (prev?.xp ?? 0)),
    streakIncremented,
  };
}

// ==========================================
// #6 CSV EXPORT & BROADCAST ANNOUNCEMENTS
// ==========================================

function escapeCsvCell(raw: string | number | boolean | null | undefined): string {
  let str = raw === null || raw === undefined ? "" : String(raw);
  // Neutralize CSV formula injection in Excel
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  const escaped = str.replace(/"/g, '""');
  return `"${escaped}"`;
}

export function downloadCsvFile(
  filename: string,
  headers: string[],
  rows: Array<Array<string | number | boolean | null | undefined>>,
): void {
  if (typeof window === "undefined") return;
  const headerLine = headers.map((h) => escapeCsvCell(h)).join(",");
  const bodyLines = rows.map((row) =>
    row.map((cell) => escapeCsvCell(cell)).join(","),
  );
  const csvContent = `\uFEFF${[headerLine, ...bodyLines].join("\r\n")}`;
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename.endsWith(".csv") ? filename : `${filename}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function loadLocalAnnouncements(): BroadcastAnnouncement[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.announcements);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as BroadcastAnnouncement[];
    if (!Array.isArray(parsed)) return [];
    return [...parsed].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch {
    return [];
  }
}

export function saveLocalAnnouncements(items: BroadcastAnnouncement[]): BroadcastAnnouncement[] {
  if (typeof window !== "undefined") {
    window.localStorage.setItem(STORAGE_KEYS.announcements, JSON.stringify(items.slice(0, 60)));
    window.dispatchEvent(new Event(PORTAL_ANNOUNCEMENTS_EVENT));
  }
  return items;
}

export function upsertLocalAnnouncement(input: {
  id?: string;
  title: string;
  message: string;
  href?: string;
  audience: CourseId | "all";
  active?: boolean;
  createdByName: string;
}): BroadcastAnnouncement {
  const now = new Date().toISOString();
  const list = loadLocalAnnouncements();
  const id =
    input.id ||
    `ann-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const existing = list.find((a) => a.id === id);
  const record: BroadcastAnnouncement = {
    id,
    title: input.title.trim().slice(0, 120),
    message: input.message.trim().slice(0, 400),
    href: (input.href?.trim() || "/").slice(0, 180),
    audience: input.audience || "all",
    active: input.active ?? true,
    createdByName: input.createdByName.trim().slice(0, 80) || "Admin",
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
  const next = existing
    ? list.map((a) => (a.id === id ? record : a))
    : [record, ...list];
  saveLocalAnnouncements(next);
  return record;
}

export function deleteLocalAnnouncement(id: string): BroadcastAnnouncement[] {
  return saveLocalAnnouncements(loadLocalAnnouncements().filter((a) => a.id !== id));
}

export function applyAnnouncementsToLocalNotifications(
  announcements: BroadcastAnnouncement[],
  user?: PortalUser | null,
): void {
  if (typeof window === "undefined") return;
  const active = announcements.filter((a) => a.active);
  if (active.length === 0) return;

  const existing = loadLocalNotifications();
  const existingIds = new Set(existing.map((n) => n.id));
  const additions: UserNotificationRecord[] = [];
  const ownerScope = user?.id || "all";

  active.forEach((ann) => {
    const matchesAudience =
      ann.audience === "all" ||
      !user ||
      user.role === "instructor" ||
      user.courseId === ann.audience ||
      expandCourseIdsWithBundles(user.purchasedCourseIds).includes(ann.audience);
    if (!matchesAudience) return;

    const notifId = `notif-ann-${ann.id}`;
    if (existingIds.has(notifId)) return;

    additions.push({
      id: notifId,
      ownerUid: ownerScope,
      type: "system",
      title: `E’lon: ${ann.title}`.slice(0, 120),
      message: ann.message.slice(0, 400),
      href: ann.href || "/",
      read: false,
      createdAt: ann.createdAt || new Date().toISOString(),
      updatedAt: ann.updatedAt || new Date().toISOString(),
    });
  });

  if (additions.length > 0) {
    saveLocalNotifications([...additions, ...existing]);
  }
}

// ==========================================
// #7 VIDEO PLAYER PREFERENCES
// ==========================================

export const DEFAULT_VIDEO_PLAYER_PREFS: VideoPlayerPrefs = {
  playbackRate: 1,
  autoPlayNext: true,
};

export function loadVideoPlayerPrefs(): VideoPlayerPrefs {
  if (typeof window === "undefined") return DEFAULT_VIDEO_PLAYER_PREFS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.playerPrefs);
    if (!raw) return DEFAULT_VIDEO_PLAYER_PREFS;
    const parsed = JSON.parse(raw) as Partial<VideoPlayerPrefs>;
    const rate = Number(parsed.playbackRate);
    return {
      playbackRate: [0.75, 1, 1.25, 1.5, 2].includes(rate) ? rate : 1,
      autoPlayNext:
        typeof parsed.autoPlayNext === "boolean" ? parsed.autoPlayNext : true,
    };
  } catch {
    return DEFAULT_VIDEO_PLAYER_PREFS;
  }
}

export function saveVideoPlayerPrefs(prefs: VideoPlayerPrefs): VideoPlayerPrefs {
  if (typeof window !== "undefined") {
    window.localStorage.setItem(STORAGE_KEYS.playerPrefs, JSON.stringify(prefs));
  }
  return prefs;
}

// ==========================================
// #9 GIFT VOUCHERS
// ==========================================

export function normalizeGiftVoucherCode(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, "")
    .slice(0, 32);
}

export function generateGiftVoucherCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const pick = (len: number) =>
    Array.from({ length: len }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
  return `GIFT-${pick(4)}-${pick(4)}`;
}

export function loadLocalGiftVouchers(): GiftVoucherRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.giftVouchers);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as GiftVoucherRecord[];
    if (!Array.isArray(parsed)) return [];
    return [...parsed].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch {
    return [];
  }
}

export function saveLocalGiftVouchers(items: GiftVoucherRecord[]): GiftVoucherRecord[] {
  if (typeof window !== "undefined") {
    window.localStorage.setItem(STORAGE_KEYS.giftVouchers, JSON.stringify(items));
    window.dispatchEvent(new Event(PORTAL_GIFT_VOUCHERS_EVENT));
  }
  return items;
}

export function upsertLocalGiftVoucher(voucher: GiftVoucherRecord): GiftVoucherRecord[] {
  const existing = loadLocalGiftVouchers().filter((v) => v.code !== voucher.code);
  return saveLocalGiftVouchers([voucher, ...existing]);
}

export function createLocalGiftVoucher(input: {
  code?: string;
  courseId: CourseId;
  courseIds?: CourseId[];
  courseTitle: string;
  recipientName?: string;
  message?: string;
  buyerUid?: string;
  buyerName?: string;
  orderId?: string;
}): GiftVoucherRecord {
  const existing = loadLocalGiftVouchers();
  let code = input.code ? normalizeGiftVoucherCode(input.code) : generateGiftVoucherCode();
  while (existing.some((v) => v.code === code)) {
    code = generateGiftVoucherCode();
  }
  const now = new Date().toISOString();
  const baseCourses =
    input.courseIds && input.courseIds.length > 0 ? input.courseIds : [input.courseId];
  const expanded = expandCourseIdsWithBundles(baseCourses);

  const voucher: GiftVoucherRecord = {
    code,
    courseId: input.courseId,
    courseIds: expanded.length > 0 ? expanded : [input.courseId],
    courseTitle: input.courseTitle.trim().slice(0, 120),
    recipientName: input.recipientName?.trim().slice(0, 100) || undefined,
    message: input.message?.trim().slice(0, 240) || undefined,
    buyerUid: input.buyerUid,
    buyerName: input.buyerName?.trim().slice(0, 100),
    orderId: input.orderId,
    status: "active",
    createdAt: now,
    updatedAt: now,
  };
  upsertLocalGiftVoucher(voucher);
  return voucher;
}

export function redeemLocalGiftVoucher(
  rawCode: string,
  user: PortalUser,
):
  | { ok: true; voucher: GiftVoucherRecord; unlockedCourseIds: CourseId[] }
  | { ok: false; error: string } {
  const cleanCode = normalizeGiftVoucherCode(rawCode);
  if (cleanCode.length < 6) {
    return {
      ok: false,
      error: "Sovğa kodi kamida 6 ta belgidan iborat bölişi kerak (masalan: GIFT-XXXX-XXXX).",
    };
  }
  const list = loadLocalGiftVouchers();
  const found = list.find((v) => normalizeGiftVoucherCode(v.code) === cleanCode);
  if (!found) {
    return {
      ok: false,
      error: `“${cleanCode}” sovğa kodi topilmadi. Kodni tekşirib qayta kiriting.`,
    };
  }
  if (found.status === "redeemed") {
    return {
      ok: false,
      error: `“${cleanCode}” kodi allaqaçon ${found.redeemedByName || "boşqa foydalanuvçi"} tomonidan faollaştirilgan.`,
    };
  }

  const now = new Date().toISOString();
  const updated: GiftVoucherRecord = {
    ...found,
    status: "redeemed",
    redeemedByUid: user.id || user.email || user.contact || "local-student",
    redeemedByName: user.name,
    redeemedAt: now,
    updatedAt: now,
  };
  upsertLocalGiftVoucher(updated);

  const unlocked = expandCourseIdsWithBundles(found.courseIds);
  grantMultipleCoursesToAccountOrUser(
    user.id || "",
    unlocked,
    user.contact || user.email,
  );

  addLocalNotification({
    id: `notif-gift-redeem-${cleanCode}`,
    ownerUid: user.id || "all",
    type: "payment",
    title: "Sovğa kursi oçildi!",
    message: `“${found.courseTitle}” sovğa kodi (${cleanCode}) muvaffaqiyatli faollaştirildi.${found.message ? ` Xat: “${found.message}”` : ""}`,
    href: unlocked[0] ? `/courses/${unlocked[0]}` : "/profile?tab=courses",
  });

  return { ok: true, voucher: updated, unlockedCourseIds: unlocked };
}

// ==========================================
// #10 DISCOUNTED COURSE BUNDLES
// ==========================================

export const DEFAULT_COURSE_BUNDLES: CourseBundleRecord[] = [
  {
    id: "bundle-office-ai-pro",
    title: "Ofis + AI Super Paketi",
    subtitle: "Kompyuter savodxonligi, Office dasturlari va AI mutaxassisi kurslari birga — kundalik iş va karyera uçun töliq töplam.",
    badge: "ENG OMMABOP · -25%",
    courseIds: ["computer", "office", "ai"],
    discountPercent: 25,
    active: true,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
  {
    id: "bundle-fullstack-dev",
    title: "Full-Stack Dasturçi Paketi",
    subtitle: "Frontend (React / Next.js) va Backend (Node.js / Python / PostgreSQL) yagona amaliy dasturda.",
    badge: "KARYERA PAKETI · -22%",
    courseIds: ["frontend", "backend"],
    discountPercent: 22,
    active: true,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
];

export function loadCourseBundles(): CourseBundleRecord[] {
  if (typeof window === "undefined") return DEFAULT_COURSE_BUNDLES;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.courseBundles);
    if (!raw) return DEFAULT_COURSE_BUNDLES;
    const parsed = JSON.parse(raw) as CourseBundleRecord[];
    return Array.isArray(parsed) && parsed.length > 0
      ? parsed
      : DEFAULT_COURSE_BUNDLES;
  } catch {
    return DEFAULT_COURSE_BUNDLES;
  }
}

export function saveCourseBundles(items: CourseBundleRecord[]): CourseBundleRecord[] {
  if (typeof window !== "undefined") {
    window.localStorage.setItem(STORAGE_KEYS.courseBundles, JSON.stringify(items));
    window.dispatchEvent(new Event(PORTAL_BUNDLES_EVENT));
  }
  return items;
}

export function upsertLocalCourseBundle(input: {
  id?: string;
  title: string;
  subtitle: string;
  badge: string;
  courseIds: CourseId[];
  discountPercent: number;
  active: boolean;
}): CourseBundleRecord {
  const now = new Date().toISOString();
  const list = loadCourseBundles();
  const cleanId =
    input.id ||
    `bundle-${input.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "")
      .slice(0, 32) || Date.now()}`;
  const existing = list.find((b) => b.id === cleanId);
  const record: CourseBundleRecord = {
    id: cleanId,
    title: input.title.trim().slice(0, 120),
    subtitle: input.subtitle.trim().slice(0, 240),
    badge: input.badge.trim().slice(0, 40) || `-${Math.round(input.discountPercent)}%`,
    courseIds: Array.from(new Set(input.courseIds)).slice(0, 12),
    discountPercent: Math.max(5, Math.min(80, Math.round(input.discountPercent))),
    active: Boolean(input.active),
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  };
  const next = existing
    ? list.map((b) => (b.id === cleanId ? record : b))
    : [record, ...list];
  saveCourseBundles(next);
  return record;
}

export function deleteLocalCourseBundle(bundleId: string): CourseBundleRecord[] {
  return saveCourseBundles(loadCourseBundles().filter((b) => b.id !== bundleId));
}

export function computeBundlePricing(
  bundle: CourseBundleRecord,
  allCourses: CourseInfo[],
): {
  includedCourses: CourseInfo[];
  originalValue: number;
  discountValue: number;
  finalValue: number;
  originalText: string;
  finalText: string;
  savingsText: string;
} {
  const includedCourses = bundle.courseIds
    .map((cid) => allCourses.find((c) => c.id === cid))
    .filter((c): c is CourseInfo => Boolean(c));
  const originalValue = includedCourses.reduce(
    (sum, c) => sum + parsePriceValue(c.oneTimePrice),
    0,
  );
  const discountValue = Math.round((originalValue * bundle.discountPercent) / 100);
  const finalValue = Math.max(0, originalValue - discountValue);
  return {
    includedCourses,
    originalValue,
    discountValue,
    finalValue,
    originalText: formatSom(originalValue),
    finalText: formatSom(finalValue),
    savingsText: formatSom(discountValue),
  };
}

// ==========================================
// #12 COURSE FORUM POSTS & REPLIES
// ==========================================

export function loadLocalForumPosts(courseId?: CourseId): CourseForumPostRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.forumPosts);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as CourseForumPostRecord[];
    if (!Array.isArray(parsed)) return [];
    const sorted = [...parsed].sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt),
    );
    return courseId ? sorted.filter((p) => p.courseId === courseId) : sorted;
  } catch {
    return [];
  }
}

export function saveLocalForumPosts(posts: CourseForumPostRecord[]): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEYS.forumPosts, JSON.stringify(posts));
  window.dispatchEvent(new Event(PORTAL_FORUM_EVENT));
}

export function upsertLocalForumPost(post: CourseForumPostRecord): CourseForumPostRecord[] {
  const existing = loadLocalForumPosts().filter((p) => p.id !== post.id);
  const next = [post, ...existing];
  saveLocalForumPosts(next);
  return next;
}

export function deleteLocalForumPost(postId: string): CourseForumPostRecord[] {
  const next = loadLocalForumPosts().filter((p) => p.id !== postId);
  saveLocalForumPosts(next);
  const nextReplies = loadLocalForumReplies().filter((r) => r.postId !== postId);
  saveLocalForumReplies(nextReplies);
  return next;
}

export function loadLocalForumReplies(postId?: string): CourseForumReplyRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.forumReplies);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as CourseForumReplyRecord[];
    if (!Array.isArray(parsed)) return [];
    const sorted = [...parsed].sort((a, b) =>
      a.createdAt.localeCompare(b.createdAt),
    );
    return postId ? sorted.filter((r) => r.postId === postId) : sorted;
  } catch {
    return [];
  }
}

export function saveLocalForumReplies(replies: CourseForumReplyRecord[]): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEYS.forumReplies, JSON.stringify(replies));
  window.dispatchEvent(new Event(PORTAL_FORUM_EVENT));
}

export function upsertLocalForumReply(reply: CourseForumReplyRecord): CourseForumReplyRecord[] {
  const existing = loadLocalForumReplies().filter((r) => r.id !== reply.id);
  const next = [...existing, reply];
  saveLocalForumReplies(next);
  return next;
}

export function deleteLocalForumReply(replyId: string): CourseForumReplyRecord[] {
  const next = loadLocalForumReplies().filter((r) => r.id !== replyId);
  saveLocalForumReplies(next);
  return next;
}

export function loadLocalForumUpvotes(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.forumUpvotes);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as string[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function toggleLocalForumUpvote(postId: string): {
  upvoted: boolean;
  upvotes: string[];
} {
  const current = loadLocalForumUpvotes();
  const has = current.includes(postId);
  const next = has ? current.filter((id) => id !== postId) : [...current, postId];
  if (typeof window !== "undefined") {
    window.localStorage.setItem(STORAGE_KEYS.forumUpvotes, JSON.stringify(next));
  }
  const posts = loadLocalForumPosts().map((p) =>
    p.id === postId
      ? { ...p, likesCount: Math.max(0, p.likesCount + (has ? -1 : 1)) }
      : p,
  );
  saveLocalForumPosts(posts);
  return { upvoted: !has, upvotes: next };
}

// ==========================================
// #17 CORPORATE / TEAM BULK PURCHASES
// ==========================================

export function getCorporateDiscountPercent(seats: number): number {
  const s = Math.max(1, Math.floor(seats));
  if (s >= 25) return 35;
  if (s >= 10) return 25;
  if (s >= 5) return 15;
  return 0;
}

export function loadLocalCorporateRequests(): CorporateRequestRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.corporateRequests);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as CorporateRequestRecord[];
    if (!Array.isArray(parsed)) return [];
    return [...parsed].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  } catch {
    return [];
  }
}

export function saveLocalCorporateRequests(
  items: CorporateRequestRecord[],
): CorporateRequestRecord[] {
  if (typeof window !== "undefined") {
    window.localStorage.setItem(
      STORAGE_KEYS.corporateRequests,
      JSON.stringify(items),
    );
    window.dispatchEvent(new Event(PORTAL_CORPORATE_EVENT));
  }
  return items;
}

export function upsertLocalCorporateRequest(
  record: CorporateRequestRecord,
): CorporateRequestRecord[] {
  const existing = loadLocalCorporateRequests().filter((r) => r.id !== record.id);
  return saveLocalCorporateRequests([record, ...existing]);
}

export function deleteLocalCorporateRequest(reqId: string): CorporateRequestRecord[] {
  return saveLocalCorporateRequests(
    loadLocalCorporateRequests().filter((r) => r.id !== reqId),
  );
}

// ==========================================
// #18 INTERACTIVE QUIZ BANK & XP REWARDS
// ==========================================

function inferBuiltInDifficulty(idx: number): QuizDifficulty {
  if (idx <= 1) return "easy";
  if (idx <= 3) return "medium";
  return "hard";
}

export function getBuiltInInteractiveQuizPool(
  courseId?: CourseId | "all",
): InteractiveQuizItem[] {
  const items: InteractiveQuizItem[] = [];
  const entries = Object.entries(TOPIC_BANK) as Array<
    [CourseId, Array<{ prompt: string; options: [string, string, string, string]; correctIndex: number; explanation: string }>]
  >;

  entries.forEach(([cid, questions]) => {
    if (courseId && courseId !== "all" && cid !== courseId) return;
    questions.forEach((q, idx) => {
      items.push({
        id: `builtin-${cid}-${idx + 1}`,
        courseId: cid,
        prompt: q.prompt,
        options: [...q.options] as [string, string, string, string],
        correctIndex: q.correctIndex,
        explanation: q.explanation,
        difficulty: inferBuiltInDifficulty(idx),
        isCustom: false,
      });
    });
  });

  if (!courseId || courseId === "all" || courseId === "general") {
    GENERAL_TOPIC_BANK.forEach((q, idx) => {
      items.push({
        id: `builtin-general-${idx + 1}`,
        courseId: "general",
        prompt: q.prompt,
        options: [...q.options] as [string, string, string, string],
        correctIndex: q.correctIndex,
        explanation: q.explanation,
        difficulty: inferBuiltInDifficulty(idx),
        isCustom: false,
      });
    });
  }

  return items;
}

export function loadLocalQuizQuestions(): CustomQuizQuestionRecord[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.quizQuestions);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as CustomQuizQuestionRecord[];
    if (!Array.isArray(parsed)) return [];
    return [...parsed].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  } catch {
    return [];
  }
}

export function saveLocalQuizQuestions(
  items: CustomQuizQuestionRecord[],
): CustomQuizQuestionRecord[] {
  const sorted = [...items].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  if (typeof window !== "undefined") {
    window.localStorage.setItem(STORAGE_KEYS.quizQuestions, JSON.stringify(sorted));
    window.dispatchEvent(new Event(PORTAL_QUIZ_BANK_EVENT));
  }
  return sorted;
}

export function upsertLocalQuizQuestion(
  record: CustomQuizQuestionRecord,
): CustomQuizQuestionRecord[] {
  const existing = loadLocalQuizQuestions().filter((q) => q.id !== record.id);
  return saveLocalQuizQuestions([record, ...existing]);
}

export function deleteLocalQuizQuestion(
  questionId: string,
): CustomQuizQuestionRecord[] {
  return saveLocalQuizQuestions(
    loadLocalQuizQuestions().filter((q) => q.id !== questionId),
  );
}

export function awardInteractiveQuizXp(
  user: PortalUser,
  correctCount: number,
  totalCount: number,
): {
  xpEarned: number;
  record: UserGamificationRecord;
  newlyUnlockedBadges: BadgeDefinition[];
} {
  const baseResult = recalculateLocalGamification(user, {
    recordActivityToday: true,
  });
  const perfectBonus = totalCount >= 5 && correctCount === totalCount ? 20 : 0;
  const quizXpEarned = Math.max(0, Math.round(correctCount * 6 + perfectBonus));
  const nextXp = Math.min(1000000, baseResult.record.xp + quizXpEarned);
  const nextLevel = computeLevelFromXp(nextXp).level;
  const nextBadges = new Set<BadgeId>(baseResult.record.badges);
  const prevBadges = new Set<BadgeId>(baseResult.record.badges);

  if (nextXp >= 1000) {
    nextBadges.add("xp_1000");
  }

  const updatedRecord: UserGamificationRecord = {
    ...baseResult.record,
    xp: nextXp,
    level: nextLevel,
    badges: Array.from(nextBadges).slice(0, 20),
    updatedAt: new Date().toISOString(),
  };

  saveLocalGamification(updatedRecord);
  if (updatedRecord.xp > 0) {
    upsertLocalLeaderboardEntry(updatedRecord);
  }

  const extraBadges = BADGE_DEFINITIONS.filter(
    (def) => nextBadges.has(def.id) && !prevBadges.has(def.id),
  );

  return {
    xpEarned: quizXpEarned + baseResult.xpDelta,
    record: updatedRecord,
    newlyUnlockedBadges: [...baseResult.newlyUnlockedBadges, ...extraBadges],
  };
}





