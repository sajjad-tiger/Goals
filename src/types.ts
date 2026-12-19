export const APP_VERSION = '2.0.0';
export const DEVELOPER_NAME = 'Grashie Technologix';
export const DEVELOPER_URL = 'https://grashietechnologix.com/';
export const DEVELOPER_CREDIT_LINE = `${DEVELOPER_NAME} – ${DEVELOPER_URL}`;

export type Horizon = 'daily' | 'weekly' | 'monthly' | 'yearly' | 'lifetime';

export type Priority = 'low' | 'medium' | 'high';

export type RecurrenceType = 'none' | 'daily' | 'weekly' | 'monthly' | 'yearly' | 'custom';

export type TimeOfDay = 'any' | 'morning' | 'afternoon' | 'evening';

export type SkipReason = 'tired' | 'no_time' | 'forgot' | 'not_important' | 'other';

export type Language = 'en' | 'ur';

export type ThemeMode = 'system' | 'light' | 'dark';

export type MessageTone = 'friendly' | 'motivating' | 'minimal';

export type HabitScheduleType = 'daily' | 'weekdays' | 'weekly_count';

export type MotivationSituation =
  | 'start_day'
  | 'finish_task'
  | 'streak'
  | 'missed_day'
  | 'finish_goal'
  | 'weekly_review';

export type QuoteSetId = 'built_in' | 'public_domain' | 'custom';

export type NavTab =
  | 'today'
  | 'plan'
  | 'goals'
  | 'habits'
  | 'review'
  | 'insights'
  | 'more';

export interface Subtask {
  id: string;
  title: string;
  completed: boolean;
}

export interface Task {
  id: string;
  title: string;
  notes?: string;
  horizon: Horizon;
  categoryId: string;
  priority: Priority;
  dueDate: string; // YYYY-MM-DD (empty string allowed for lifetime/unscheduled)
  dueTime?: string; // HH:mm
  timeOfDay?: TimeOfDay;
  estimateMinutes?: number;
  reminderEnabled?: boolean;
  reminderTime?: string; // HH:mm
  isTopThree?: boolean;
  recurrence: RecurrenceType;
  recurrenceInterval?: number; // for 'custom' (every N days)
  tags: string[];
  subtasks: Subtask[];
  goalId?: string;
  completed: boolean;
  completedAt?: string;
  skipped?: boolean;
  skippedReason?: SkipReason;
  skippedDate?: string;
  createdAt: string;
  updatedAt: string;
  isSample?: boolean;
}

export interface Milestone {
  id: string;
  title: string;
  completed: boolean;
}

export interface Goal {
  id: string;
  title: string;
  horizon: Horizon;
  categoryId: string;
  color?: string; // optional override beyond category color
  targetDate: string; // YYYY-MM-DD
  whyItMatters: string;
  milestones: Milestone[];
  parentGoalId?: string;
  manualProgress?: number;
  archived: boolean;
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
  isSample?: boolean;
}

export interface Habit {
  id: string;
  title: string;
  categoryId: string;
  icon?: string;
  color?: string;
  scheduleType: HabitScheduleType;
  weekdays: number[]; // 0=Sun..6=Sat
  timesPerWeek: number;
  targetTime?: string; // HH:mm
  reminderEnabled?: boolean;
  notes?: string;
  goalId?: string;
  paused?: boolean;
  archived: boolean;
  createdAt: string;
  isSample?: boolean;
}

export interface HabitLog {
  id: string; // `${habitId}_${date}`
  habitId: string;
  date: string; // YYYY-MM-DD
  completed: boolean;
  skippedReason?: SkipReason;
}

export interface DailyReview {
  date: string; // YYYY-MM-DD
  rating: number;
  reflection: string;
  skippedReasons: Record<string, SkipReason>;
  updatedAt: string;
  isSample?: boolean;
}

export interface WeeklyReviewEntry {
  weekStart: string; // YYYY-MM-DD (Sunday/start of week)
  wentWell: string;
  toImprove: string;
  topThreePriorities: string[];
  updatedAt: string;
}

export interface QuickNote {
  id: string;
  text: string;
  categoryId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CustomQuote {
  id: string;
  text: string;
  textUr?: string;
  author?: string;
  situation: MotivationSituation;
  tone: MessageTone;
  createdAt: string;
}

export interface Category {
  id: string;
  name: string;
  nameUr?: string;
  color: string;
  icon: string;
  isDefault?: boolean;
}

export interface UserProfile {
  name: string;
  nickname: string;
  photoDataUrl: string;
}

export interface ReminderSettings {
  notificationsEnabled: boolean;
  morningCheckInTime: string;
  eveningReviewTime: string;
  lastMorningFiredDate?: string;
  lastEveningFiredDate?: string;
}

export interface AppSettings {
  language: Language;
  theme: ThemeMode;
  accentColor: string;
  tone: MessageTone;
  showMotivation: boolean;
  showDailyQuoteWidget?: boolean;
  enabledQuoteSets?: QuoteSetId[];
  favoriteQuoteIds?: string[];
  reduceMotion?: boolean;
  celebrateSound: boolean;
  dailyTaskLimit: number;
  pinHash?: string;
  pinSalt?: string;
  lastBackupAt?: string;
  firstUsedAt?: string;
  onboardingDone?: boolean;
  lastMotivationId?: string;
  streakFreezeDates?: string[]; // YYYY-MM-DD global freeze/vacation/sick days
  reminders: ReminderSettings;
  sampleDataCleared?: boolean;
  weekStartsOn: 0 | 1;
}

export interface FocusSession {
  id: string;
  taskId?: string;
  taskTitle: string;
  minutes: number;
  completedAt: string;
}

export interface AppSnapshot {
  id: string;
  createdAt: string;
  reason: 'auto' | 'manual' | 'pre-restore';
  summary: string;
  data: AppData;
}

export interface AppData {
  version: number;
  profile: UserProfile;
  settings: AppSettings;
  categories: Category[];
  goals: Goal[];
  tasks: Task[];
  habits: Habit[];
  habitLogs: HabitLog[];
  reviews: DailyReview[];
  weeklyReviews?: WeeklyReviewEntry[];
  quickNotes?: QuickNote[];
  customQuotes?: CustomQuote[];
  focusSessions: FocusSession[];
}

export const PRIORITY_COLORS: Record<Priority, string> = {
  high: '#EF4444',
  medium: '#F59E0B',
  low: '#22C55E',
};

export const COLORBLIND_PALETTE = [
  '#10B981', // Health emerald
  '#4F46E5', // Work indigo
  '#8B5CF6', // Faith violet
  '#EC4899', // Family pink
  '#F59E0B', // Money amber
  '#0EA5E9', // Learning sky
  '#F97316', // Personal orange
  '#14B8A6', // Teal
  '#EF4444', // Coral red
  '#64748B', // Slate
] as const;

export const HORIZON_ORDER: Horizon[] = [
  'daily',
  'weekly',
  'monthly',
  'yearly',
  'lifetime',
];

export const NEXT_HORIZON: Record<Horizon, Horizon | null> = {
  daily: 'weekly',
  weekly: 'monthly',
  monthly: 'yearly',
  yearly: 'lifetime',
  lifetime: null,
};

export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'health', name: 'Health', nameUr: 'صحت', color: '#10B981', icon: 'heart', isDefault: true },
  { id: 'work', name: 'Work', nameUr: 'کام', color: '#4F46E5', icon: 'briefcase', isDefault: true },
  { id: 'faith', name: 'Faith', nameUr: 'ایمان', color: '#8B5CF6', icon: 'moon', isDefault: true },
  { id: 'family', name: 'Family', nameUr: 'خاندان', color: '#EC4899', icon: 'users', isDefault: true },
  { id: 'money', name: 'Money', nameUr: 'مالیات', color: '#F59E0B', icon: 'wallet', isDefault: true },
  { id: 'learning', name: 'Learning', nameUr: 'تعلیم', color: '#0EA5E9', icon: 'book', isDefault: true },
  { id: 'personal', name: 'Personal', nameUr: 'ذاتی', color: '#F97316', icon: 'compass', isDefault: true },
];

export interface QuickTemplate {
  id: string;
  title: string;
  titleUr: string;
  categoryId: string;
  type: 'habit' | 'task';
  notes: string;
  notesUr: string;
  timeOfDay: TimeOfDay;
}

export const STARTER_TEMPLATES: QuickTemplate[] = [
  {
    id: 'tpl-prayer',
    title: 'Daily five prayers',
    titleUr: 'روزانہ پانچ نمازیں',
    categoryId: 'faith',
    type: 'habit',
    notes: 'Pause calmly and mark each day complete.',
    notesUr: 'سکون سے توقف کریں اور ہر دن مکمل کریں۔',
    timeOfDay: 'morning',
  },
  {
    id: 'tpl-quran',
    title: 'Read Quran (15 min)',
    titleUr: 'تلاوتِ قرآن (15 منٹ)',
    categoryId: 'faith',
    type: 'habit',
    notes: 'A steady page or two every morning builds lasting depth.',
    notesUr: 'ہر صبح چند آیات کا تسلسل دل کو سکون دیتا ہے۔',
    timeOfDay: 'morning',
  },
  {
    id: 'tpl-exercise',
    title: 'Exercise or brisk walk (30 min)',
    titleUr: 'ورزش یا تیز چہل قدمی (30 منٹ)',
    categoryId: 'health',
    type: 'habit',
    notes: 'Movement first, intensity second.',
    notesUr: 'پہلے تسلسل، پھر شدت۔',
    timeOfDay: 'morning',
  },
  {
    id: 'tpl-study',
    title: 'Focused study session (45 min)',
    titleUr: 'توجہ کے ساتھ مطالعہ (45 منٹ)',
    categoryId: 'learning',
    type: 'task',
    notes: 'Phone away, one clear chapter or skill.',
    notesUr: 'فون دور رکھیں، ایک واضح موضوع مکمل کریں۔',
    timeOfDay: 'afternoon',
  },
];

export interface PackTemplate {
  id: string;
  name: string;
  nameUr: string;
  description: string;
  descriptionUr: string;
  color: string;
  icon: string;
  goals: Array<{
    key: string;
    title: string;
    horizon: Horizon;
    categoryId: string;
    whyItMatters: string;
    targetOffsetDays: number;
    milestones: string[];
  }>;
  habits: Array<{
    title: string;
    categoryId: string;
    targetTime?: string;
    scheduleType: HabitScheduleType;
    timesPerWeek: number;
  }>;
  tasks: Array<{
    title: string;
    categoryId: string;
    priority: Priority;
    goalKey?: string;
    offsetDays: number;
    estimateMinutes: number;
  }>;
}

export const PACK_TEMPLATES: PackTemplate[] = [
  {
    id: 'pack-morning',
    name: 'Morning routine',
    nameUr: 'صبح کی روٹین',
    description: 'Build a calm, screen-free first hour with hydration, movement, and top priority.',
    descriptionUr: 'پانی، ہلکی حرکت اور اہم ترجیح کے ساتھ پُرسکون صبح۔',
    color: '#F59E0B',
    icon: 'sparkles',
    goals: [
      {
        key: 'morning-g1',
        title: 'Consistent calm morning routine',
        horizon: 'monthly',
        categoryId: 'personal',
        whyItMatters: 'Starting intentionally sets the tone for the whole day.',
        targetOffsetDays: 30,
        milestones: ['Complete 7 mornings in a row', 'Keep phone away for first 30 min', 'Reach 21 calm mornings'],
      },
    ],
    habits: [
      { title: 'Drink water & stretch (10 min)', categoryId: 'health', targetTime: '06:30', scheduleType: 'daily', timesPerWeek: 7 },
      { title: 'Write top 3 priorities before messages', categoryId: 'personal', targetTime: '07:00', scheduleType: 'daily', timesPerWeek: 7 },
    ],
    tasks: [
      { title: 'Prepare tomorrow morning workspace tonight', categoryId: 'personal', priority: 'medium', goalKey: 'morning-g1', offsetDays: 0, estimateMinutes: 10 },
      { title: 'Set calm morning alarm and night wind-down', categoryId: 'health', priority: 'low', goalKey: 'morning-g1', offsetDays: 0, estimateMinutes: 10 },
    ],
  },
  {
    id: 'pack-ramadan',
    name: 'Ramadan plan',
    nameUr: 'رمضان منصوبہ',
    description: 'Daily prayers, Quran reading, charity, and gentle reflection goals.',
    descriptionUr: 'پانچ نمازیں، تلاوتِ قرآن، صدقہ اور دعاؤں کا پُرسکون نظام۔',
    color: '#8B5CF6',
    icon: 'moon',
    goals: [
      {
        key: 'ramadan-g1',
        title: 'Complete a full Quran reading this month',
        horizon: 'monthly',
        categoryId: 'faith',
        whyItMatters: 'A steady rhythm builds lasting spiritual clarity.',
        targetOffsetDays: 30,
        milestones: ['Complete Juz 1–10', 'Complete Juz 11–20', 'Complete Juz 21–30'],
      },
    ],
    habits: [
      { title: 'Five daily prayers on time', categoryId: 'faith', targetTime: '05:00', scheduleType: 'daily', timesPerWeek: 7 },
      { title: 'Read 1 Juz or 20 pages of Quran', categoryId: 'faith', targetTime: '06:00', scheduleType: 'daily', timesPerWeek: 7 },
      { title: 'Daily small charity or kind act', categoryId: 'family', targetTime: '18:00', scheduleType: 'daily', timesPerWeek: 7 },
    ],
    tasks: [
      { title: 'List family and charity goals for the month', categoryId: 'faith', priority: 'high', goalKey: 'ramadan-g1', offsetDays: 0, estimateMinutes: 20 },
      { title: 'Plan balanced Suhoor and Iftar meals', categoryId: 'health', priority: 'medium', goalKey: 'ramadan-g1', offsetDays: 1, estimateMinutes: 25 },
    ],
  },
  {
    id: 'pack-exam',
    name: 'Exam preparation',
    nameUr: 'امتحان کی تیاری',
    description: 'Focused study blocks, spaced revision, and calm mock-test milestones.',
    descriptionUr: 'توجہ کے ساتھ مطالعہ، دہرائی اور مشقی امتحانات۔',
    color: '#0EA5E9',
    icon: 'book',
    goals: [
      {
        key: 'exam-g1',
        title: 'Finish syllabus revision with confidence',
        horizon: 'monthly',
        categoryId: 'learning',
        whyItMatters: 'Steady revision removes last-night stress.',
        targetOffsetDays: 28,
        milestones: ['Map all syllabus topics', 'Complete first full pass', 'Solve 3 practice papers'],
      },
    ],
    habits: [
      { title: 'Deep study session (50 min)', categoryId: 'learning', targetTime: '09:00', scheduleType: 'daily', timesPerWeek: 7 },
      { title: 'Evening active recall flashcards (15 min)', categoryId: 'learning', targetTime: '19:30', scheduleType: 'daily', timesPerWeek: 7 },
    ],
    tasks: [
      { title: 'List weak chapters and rank by priority', categoryId: 'learning', priority: 'high', goalKey: 'exam-g1', offsetDays: 0, estimateMinutes: 25 },
      { title: 'Schedule first timed mock test', categoryId: 'learning', priority: 'medium', goalKey: 'exam-g1', offsetDays: 5, estimateMinutes: 60 },
    ],
  },
  {
    id: 'pack-fitness',
    name: 'Fitness 30 days',
    nameUr: '30 دن کی فٹنس',
    description: 'Sustainable daily movement, hydration, and sleep rhythm for 30 days.',
    descriptionUr: '30 دن کے لیے متوازن ورزش، پانی اور نیند کی روٹین۔',
    color: '#10B981',
    icon: 'heart',
    goals: [
      {
        key: 'fit-g1',
        title: 'Stay active for 24 of the next 30 days',
        horizon: 'monthly',
        categoryId: 'health',
        whyItMatters: 'Consistency builds strength without burnout.',
        targetOffsetDays: 30,
        milestones: ['Week 1: 5 active days', 'Week 2: 11 active days', 'Week 4: 24 active days'],
      },
    ],
    habits: [
      { title: 'Walk or workout (30 min)', categoryId: 'health', targetTime: '07:30', scheduleType: 'weekly_count', timesPerWeek: 5 },
      { title: 'Drink 8 glasses of water', categoryId: 'health', scheduleType: 'daily', timesPerWeek: 7 },
    ],
    tasks: [
      { title: 'Plan simple workouts for week 1', categoryId: 'health', priority: 'high', goalKey: 'fit-g1', offsetDays: 0, estimateMinutes: 15 },
      { title: 'Prepare walking shoes and water bottle', categoryId: 'health', priority: 'low', goalKey: 'fit-g1', offsetDays: 0, estimateMinutes: 10 },
    ],
  },
];
