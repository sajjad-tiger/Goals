import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  CalendarDays,
  CheckCircle2,
  ClipboardCheck,
  Flame,
  MoreHorizontal,
  Search,
  StickyNote,
  Target,
  Timer,
  WifiOff,
  X,
} from 'lucide-react';
import {
  AppData,
  AppSnapshot,
  DEFAULT_CATEGORIES,
  DailyReview,
  Goal,
  Habit,
  Horizon,
  NavTab,
  PackTemplate,
  QuickNote,
  QuickTemplate,
  Task,
  WeeklyReviewEntry,
} from './types';
import {
  clearSampleDataOnly,
  createSnapshot,
  hasSampleData,
  listSnapshots,
  loadAppData,
  requestPersistentStorage,
  resetAllLocalData,
  saveAppData,
} from './lib/db';
import { createEmptyAppData, createSeedAppData } from './lib/seed';
import { addDays, generateId, getNextRecurrenceDate, toDateKey } from './lib/date';
import { pickMotivationLine, MotivationLine } from './lib/motivation';
import { calculateHabitStreak } from './lib/streaks';
import { getTranslations } from './lib/i18n';
import { useOnlineStatus, usePWAInstall } from './hooks/usePWAInstall';
import { TodayScreen } from './components/TodayScreen';
import { PlanScreen } from './components/PlanScreen';
import { GoalsScreen } from './components/GoalsScreen';
import { HabitsScreen } from './components/HabitsScreen';
import { ReviewScreen } from './components/ReviewScreen';
import { InsightsScreen } from './components/InsightsScreen';
import { MoreScreen } from './components/MoreScreen';
import { TaskFormModal } from './components/TaskFormModal';
import { GoalFormModal } from './components/GoalFormModal';
import { FocusTimerModal } from './components/FocusTimerModal';
import { PinLockScreen } from './components/PinLockScreen';
import { OnboardingModal } from './components/OnboardingModal';
import { QuickAddFab } from './components/QuickAddFab';
import { GlobalSearchModal } from './components/GlobalSearchModal';
import { DeveloperCredit } from './components/DeveloperCredit';
import { CelebrationToast, ToastNotice } from './components/CelebrationToast';

export default function App() {
  const [data, setData] = useState<AppData | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [snapshots, setSnapshots] = useState<AppSnapshot[]>([]);
  const [activeTab, setActiveTab] = useState<NavTab>('today');
  const [isDark, setIsDark] = useState(false);
  const [lockMode, setLockMode] = useState<'none' | 'pin' | 'goodbye'>('none');
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [toast, setToast] = useState<ToastNotice | null>(null);
  const [todayKey, setTodayKey] = useState(() => toDateKey());

  // Modals
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [taskDefaultHorizon, setTaskDefaultHorizon] = useState<Horizon>('daily');

  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const [goalDefaultHorizon, setGoalDefaultHorizon] = useState<Horizon>('weekly');

  const [focusOpen, setFocusOpen] = useState(false);
  const [focusTaskId, setFocusTaskId] = useState<string | undefined>(undefined);

  const [searchOpen, setSearchOpen] = useState(false);
  const [noteModalOpen, setNoteModalOpen] = useState(false);
  const [noteText, setNoteText] = useState('');

  const [motivationLine, setMotivationLine] = useState<MotivationLine>(() =>
    pickMotivationLine({ situation: 'start_day', tone: 'friendly' })
  );

  const isOnline = useOnlineStatus();
  const { isInstallable, isInstalled, install } = usePWAInstall();
  const saveTimerRef = useRef<number | null>(null);

  const showToast = useCallback(
    (
      message: string,
      opts?: { celebrate?: boolean; bigBurst?: boolean; onUndo?: () => void }
    ) => {
      setToast({
        id: generateId('toast'),
        message,
        celebrate: opts?.celebrate,
        bigBurst: opts?.bigBurst,
        onUndo: opts?.onUndo,
      });
    },
    []
  );

  const handleOfflineCreditClick = useCallback(() => {
    showToast("Open this link when you're online");
  }, [showToast]);

  // Helper converting custom quotes into MotivationLine[]
  const customLinesFromData = useCallback((d: AppData | null): MotivationLine[] => {
    if (!d?.customQuotes) return [];
    return d.customQuotes.map((cq) => ({
      id: cq.id,
      situation: cq.situation,
      tone: cq.tone,
      en: cq.text,
      ur: cq.textUr || cq.text,
      author: cq.author,
    }));
  }, []);

  // Initial load from IndexedDB with non-destructive v1 -> v2 migration
  useEffect(() => {
    let active = true;
    loadAppData()
      .then(({ data: loaded, isFirstLaunch }) => {
        if (!active) return;
        setData(loaded);
        setShowOnboarding(isFirstLaunch);
        setMotivationLine(
          pickMotivationLine({
            situation: 'start_day',
            tone: loaded.settings.tone,
            lastId: loaded.settings.lastMotivationId,
            customLines: customLinesFromData(loaded),
            enabledSets: loaded.settings.enabledQuoteSets,
            favoriteIds: loaded.settings.favoriteQuoteIds,
          })
        );
        if (loaded.settings.pinHash && loaded.settings.pinSalt) {
          setLockMode('pin');
        }
        // Check PWA home-screen shortcuts (?shortcut=today|add-task)
        try {
          const params = new URLSearchParams(window.location.search);
          const sc = params.get('shortcut');
          if (sc === 'today') {
            setActiveTab('today');
          } else if (sc === 'add-task') {
            setActiveTab('today');
            setEditingTask(null);
            setTaskDefaultHorizon('daily');
            setTaskModalOpen(true);
          }
        } catch {
          // ignore
        }
        listSnapshots().then((snaps) => {
          if (active) setSnapshots(snaps);
        });
        // Politely request persistent storage so browser won't evict offline data
        requestPersistentStorage().catch(() => {});
      })
      .catch(() => {
        if (active) setLoadError('Could not load local storage on this device.');
      });
    return () => {
      active = false;
    };
  }, [customLinesFromData]);

  // Keep todayKey fresh across midnight
  useEffect(() => {
    const id = window.setInterval(() => {
      const k = toDateKey();
      setTodayKey((prev) => (prev === k ? prev : k));
    }, 60_000);
    return () => window.clearInterval(id);
  }, []);

  // Sync theme, accent, reduce-motion, and RTL language to <html>
  useEffect(() => {
    if (!data) return;
    const { theme, accentColor, language, reduceMotion } = data.settings;
    const media = window.matchMedia('(prefers-color-scheme: dark)');

    const applyTheme = () => {
      const dark = theme === 'dark' || (theme === 'system' && media.matches);
      setIsDark(dark);
      document.documentElement.classList.toggle('dark', dark);
      const themeColorMeta = document.querySelector('meta[name="theme-color"]');
      if (themeColorMeta) {
        themeColorMeta.setAttribute('content', dark ? '#0B1020' : accentColor || '#4F46E5');
      }
    };

    applyTheme();
    document.documentElement.style.setProperty('--brand', accentColor || '#4F46E5');
    document.documentElement.classList.toggle('reduce-motion', Boolean(reduceMotion));
    document.documentElement.dir = language === 'ur' ? 'rtl' : 'ltr';
    document.documentElement.lang = language;
    try {
      localStorage.setItem('goals_theme', theme);
      localStorage.setItem('goals_lang', language);
    } catch {
      // ignore
    }

    if (theme === 'system') {
      media.addEventListener('change', applyTheme);
      return () => media.removeEventListener('change', applyTheme);
    }
  }, [
    data?.settings.theme,
    data?.settings.accentColor,
    data?.settings.language,
    data?.settings.reduceMotion,
  ]);

  // Persist changes to IndexedDB (debounced softly)
  const persist = useCallback((next: AppData) => {
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(() => {
      saveAppData(next).catch((err) => console.warn('Save failed:', err));
    }, 100);
  }, []);

  const updateData = useCallback(
    (updater: (prev: AppData) => AppData) => {
      setData((prev) => {
        if (!prev) return prev;
        const next = updater(prev);
        persist(next);
        return next;
      });
    },
    [persist]
  );

  // Automatic local snapshot once every 24h when user has data
  useEffect(() => {
    if (!data) return;
    if (data.tasks.length === 0 && data.goals.length === 0) return;
    const last = snapshots[0]?.createdAt;
    const hoursSince = last ? (Date.now() - new Date(last).getTime()) / 3_600_000 : 999;
    if (hoursSince >= 24) {
      createSnapshot(data, 'auto')
        .then(() => listSnapshots().then(setSnapshots))
        .catch(() => {});
    }
  }, [Boolean(data), snapshots.length]);

  // Client-side browser notification check (daily check-in, evening review, task reminders)
  useEffect(() => {
    if (!data || !data.settings.reminders.notificationsEnabled) return;
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;

    const check = () => {
      const now = new Date();
      const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      const dk = toDateKey(now);
      const rem = data.settings.reminders;

      if (hhmm === rem.morningCheckInTime && rem.lastMorningFiredDate !== dk) {
        new Notification('Goals — Morning check-in', {
          body: 'Pick one calm priority to start your day.',
        });
        updateData((prev) => ({
          ...prev,
          settings: {
            ...prev.settings,
            reminders: { ...prev.settings.reminders, lastMorningFiredDate: dk },
          },
        }));
      }
      if (hhmm === rem.eveningReviewTime && rem.lastEveningFiredDate !== dk) {
        new Notification('Goals — Evening review', {
          body: 'Take two minutes to reflect on today and prep tomorrow.',
        });
        updateData((prev) => ({
          ...prev,
          settings: {
            ...prev.settings,
            reminders: { ...prev.settings.reminders, lastEveningFiredDate: dk },
          },
        }));
      }
      for (const tk of data.tasks) {
        if (
          !tk.completed &&
          !tk.skipped &&
          tk.reminderEnabled &&
          tk.dueDate === dk &&
          tk.reminderTime === hhmm
        ) {
          new Notification(`Goals reminder: ${tk.title}`, {
            body: tk.notes || 'Scheduled for right now.',
          });
        }
      }
    };

    const id = window.setInterval(check, 60_000);
    return () => window.clearInterval(id);
  }, [data?.settings.reminders, data?.tasks, updateData]);

  const rotateMotivation = useCallback(
    (situation: MotivationLine['situation'], preferFavorites = false) => {
      setMotivationLine((prev) =>
        pickMotivationLine({
          situation,
          tone: data?.settings.tone ?? 'friendly',
          lastId: prev.id,
          customLines: customLinesFromData(data),
          enabledSets: data?.settings.enabledQuoteSets,
          favoriteIds: data?.settings.favoriteQuoteIds,
          preferFavorites,
        })
      );
    },
    [data, customLinesFromData]
  );

  const handleToggleFavoriteQuote = useCallback(
    (quoteId: string) => {
      updateData((prev) => {
        const favs = prev.settings.favoriteQuoteIds ?? [];
        const exists = favs.includes(quoteId);
        return {
          ...prev,
          settings: {
            ...prev.settings,
            favoriteQuoteIds: exists ? favs.filter((id) => id !== quoteId) : [...favs, quoteId],
          },
        };
      });
      showToast('Updated favorite quotes.');
    },
    [updateData, showToast]
  );

  // Onboarding completion handler
  const handleCompleteOnboarding = useCallback(
    (result: {
      language: 'en' | 'ur';
      name: string;
      nickname: string;
      photoDataUrl: string;
      selectedCategoryIds: string[];
      starterHabits: Habit[];
      firstGoal: Goal | null;
      mode: 'fresh' | 'sample';
    }) => {
      const baseSettings = {
        ...(data?.settings ?? createEmptyAppData().settings),
        language: result.language,
        onboardingDone: true,
        firstUsedAt: data?.settings.firstUsedAt ?? new Date().toISOString(),
      };
      const baseCategories = DEFAULT_CATEGORIES.filter((c) =>
        result.selectedCategoryIds.includes(c.id)
      );
      const next: AppData =
        result.mode === 'sample'
          ? {
              ...createSeedAppData(),
              version: 2,
              profile: {
                name: result.name,
                nickname: result.nickname,
                photoDataUrl: result.photoDataUrl,
              },
              settings: baseSettings,
              categories: DEFAULT_CATEGORIES,
            }
          : {
              ...createEmptyAppData(baseSettings),
              version: 2,
              profile: {
                name: result.name,
                nickname: result.nickname,
                photoDataUrl: result.photoDataUrl,
              },
              settings: baseSettings,
              categories: baseCategories.length ? baseCategories : DEFAULT_CATEGORIES,
              habits: result.starterHabits,
              goals: result.firstGoal ? [result.firstGoal] : [],
            };
      if (result.mode === 'sample') {
        const normalizeTitle = (s: string) =>
          s
            .toLowerCase()
            .replace(/\(.*?\)/g, '')
            .replace(/\s+/g, ' ')
            .trim();
        const existingTitles = new Set(next.habits.map((h) => normalizeTitle(h.title)));
        const uniqueStarterHabits = result.starterHabits.filter(
          (h) => !existingTitles.has(normalizeTitle(h.title))
        );
        if (uniqueStarterHabits.length > 0) {
          next.habits = [...uniqueStarterHabits, ...next.habits];
        }
        if (
          result.firstGoal &&
          !next.goals.some(
            (g) => normalizeTitle(g.title) === normalizeTitle(result.firstGoal!.title)
          )
        ) {
          next.goals = [result.firstGoal, ...next.goals];
        }
      }
      setData(next);
      saveAppData(next).catch(() => {});
      setShowOnboarding(false);
      showToast(
        result.mode === 'sample'
          ? 'Welcome! Sample data loaded so you can explore freely.'
          : 'Welcome! Your fresh offline planner is ready.',
        { celebrate: true, bigBurst: true }
      );
    },
    [data?.settings, showToast]
  );

  // Task Handlers
  const handleToggleTask = useCallback(
    (taskId: string) => {
      if (!data) return;
      const target = data.tasks.find((tk) => tk.id === taskId);
      if (!target) return;
      const markingDone = !target.completed;
      const nowIso = new Date().toISOString();

      updateData((prev) => {
        const updated = prev.tasks.map((tk) =>
          tk.id === taskId
            ? {
                ...tk,
                completed: markingDone,
                completedAt: markingDone ? nowIso : undefined,
                updatedAt: nowIso,
              }
            : tk
        );
        if (markingDone && target.recurrence !== 'none') {
          const nextDue = getNextRecurrenceDate(
            target.dueDate || todayKey,
            target.recurrence,
            target.recurrenceInterval
          );
          if (
            nextDue &&
            !updated.some(
              (x) => x.title === target.title && x.dueDate === nextDue && !x.completed
            )
          ) {
            updated.push({
              ...target,
              id: generateId('task'),
              dueDate: nextDue,
              completed: false,
              completedAt: undefined,
              subtasks: target.subtasks.map((s) => ({ ...s, completed: false })),
              createdAt: nowIso,
              updatedAt: nowIso,
            });
          }
        }
        return { ...prev, tasks: updated };
      });

      if (markingDone) {
        const line = pickMotivationLine({
          situation: 'finish_task',
          tone: data.settings.tone,
          lastId: motivationLine.id,
          customLines: customLinesFromData(data),
          enabledSets: data.settings.enabledQuoteSets,
          favoriteIds: data.settings.favoriteQuoteIds,
        });
        setMotivationLine(line);
        showToast(
          data.settings.showMotivation
            ? data.settings.language === 'ur'
              ? line.ur
              : line.en
            : 'Done!',
          { celebrate: true }
        );
      }
    },
    [data, todayKey, motivationLine.id, updateData, showToast, customLinesFromData]
  );

  const handleToggleTopThree = useCallback(
    (taskId: string) => {
      if (!data) return;
      const target = data.tasks.find((t) => t.id === taskId);
      if (!target) return;
      const count = data.tasks.filter(
        (t) => t.dueDate === todayKey && t.isTopThree && !t.skipped
      ).length;
      if (!target.isTopThree && count >= 3) {
        showToast('You already have 3 Top priorities pinned for today.');
        return;
      }
      updateData((prev) => ({
        ...prev,
        tasks: prev.tasks.map((tk) =>
          tk.id === taskId ? { ...tk, isTopThree: !tk.isTopThree } : tk
        ),
      }));
      showToast(target.isTopThree ? 'Unpinned from Top 3.' : 'Pinned to Top 3 for today!');
    },
    [data, todayKey, updateData, showToast]
  );

  const handleSaveTask = useCallback(
    (task: Task) => {
      updateData((prev) => {
        const exists = prev.tasks.some((tk) => tk.id === task.id);
        return {
          ...prev,
          tasks: exists
            ? prev.tasks.map((tk) => (tk.id === task.id ? task : tk))
            : [task, ...prev.tasks],
        };
      });
      showToast('Task saved.');
    },
    [updateData, showToast]
  );

  const handleDuplicateTask = useCallback(
    (task: Task) => {
      const now = new Date().toISOString();
      const copy: Task = {
        ...task,
        id: generateId('task'),
        title: `${task.title} (copy)`,
        completed: false,
        completedAt: undefined,
        subtasks: task.subtasks.map((s) => ({ ...s, id: generateId('st'), completed: false })),
        createdAt: now,
        updatedAt: now,
        isSample: false,
      };
      updateData((prev) => ({ ...prev, tasks: [copy, ...prev.tasks] }));
      showToast('Task duplicated.');
    },
    [updateData, showToast]
  );

  const handleQuickAddTask = useCallback(
    (title: string) => {
      const now = new Date().toISOString();
      const task: Task = {
        id: generateId('task'),
        title,
        horizon: 'daily',
        categoryId: data?.categories[0]?.id ?? 'personal',
        priority: 'medium',
        dueDate: todayKey,
        timeOfDay: 'any',
        estimateMinutes: 25,
        recurrence: 'none',
        tags: [],
        subtasks: [],
        completed: false,
        createdAt: now,
        updatedAt: now,
      };
      updateData((prev) => ({ ...prev, tasks: [task, ...prev.tasks] }));
      showToast('Task added.');
    },
    [data?.categories, todayKey, updateData, showToast]
  );

  const handleDeleteTask = useCallback(
    (taskId: string) => {
      if (!data) return;
      const removed = data.tasks.find((tk) => tk.id === taskId);
      if (!removed) return;
      updateData((prev) => ({
        ...prev,
        tasks: prev.tasks.filter((tk) => tk.id !== taskId),
      }));
      showToast(`Deleted "${removed.title}"`, {
        onUndo: () => updateData((prev) => ({ ...prev, tasks: [removed, ...prev.tasks] })),
      });
    },
    [data, updateData, showToast]
  );

  const handleMoveTaskDate = useCallback(
    (taskId: string, newDate: string) => {
      updateData((prev) => ({
        ...prev,
        tasks: prev.tasks.map((tk) =>
          tk.id === taskId
            ? { ...tk, dueDate: newDate, skipped: false, updatedAt: new Date().toISOString() }
            : tk
        ),
      }));
      showToast(newDate === todayKey ? 'Moved to today.' : `Scheduled for ${newDate}.`);
    },
    [todayKey, updateData, showToast]
  );

  const handleRollAllOverdue = useCallback(() => {
    updateData((prev) => ({
      ...prev,
      tasks: prev.tasks.map((tk) =>
        !tk.completed && !tk.skipped && tk.dueDate && tk.dueDate < todayKey
          ? { ...tk, dueDate: todayKey, updatedAt: new Date().toISOString() }
          : tk
      ),
    }));
    showToast('Moved overdue tasks to today.');
  }, [todayKey, updateData, showToast]);

  const handleDropTask = useCallback(
    (taskId: string) => {
      updateData((prev) => ({
        ...prev,
        tasks: prev.tasks.map((tk) =>
          tk.id === taskId
            ? { ...tk, skipped: true, skippedDate: todayKey, updatedAt: new Date().toISOString() }
            : tk
        ),
      }));
      showToast('Dropped cleanly. Less pressure today.', {
        onUndo: () =>
          updateData((prev) => ({
            ...prev,
            tasks: prev.tasks.map((tk) =>
              tk.id === taskId ? { ...tk, skipped: false } : tk
            ),
          })),
      });
    },
    [todayKey, updateData, showToast]
  );

  const handleBreakDownTask = useCallback(
    (taskId: string, steps: string[]) => {
      updateData((prev) => ({
        ...prev,
        tasks: prev.tasks.map((tk) =>
          tk.id === taskId
            ? {
                ...tk,
                subtasks: steps.map((s) => ({
                  id: generateId('st'),
                  title: s,
                  completed: false,
                })),
                updatedAt: new Date().toISOString(),
              }
            : tk
        ),
      }));
      showToast('Broke task into 3 gentle steps.');
    },
    [updateData, showToast]
  );

  const handleBulkComplete = useCallback(
    (ids: string[]) => {
      const idSet = new Set(ids);
      const now = new Date().toISOString();
      updateData((prev) => ({
        ...prev,
        tasks: prev.tasks.map((tk) =>
          idSet.has(tk.id) ? { ...tk, completed: true, completedAt: now, updatedAt: now } : tk
        ),
      }));
      showToast(`Completed ${ids.length} tasks.`, { celebrate: true });
    },
    [updateData, showToast]
  );

  const handleBulkMove = useCallback(
    (ids: string[], newDate: string) => {
      const idSet = new Set(ids);
      updateData((prev) => ({
        ...prev,
        tasks: prev.tasks.map((tk) =>
          idSet.has(tk.id) ? { ...tk, dueDate: newDate, updatedAt: new Date().toISOString() } : tk
        ),
      }));
      showToast(`Moved ${ids.length} tasks to ${newDate}.`);
    },
    [updateData, showToast]
  );

  const handleBulkCategory = useCallback(
    (ids: string[], categoryId: string) => {
      const idSet = new Set(ids);
      updateData((prev) => ({
        ...prev,
        tasks: prev.tasks.map((tk) =>
          idSet.has(tk.id) ? { ...tk, categoryId, updatedAt: new Date().toISOString() } : tk
        ),
      }));
      showToast(`Updated category for ${ids.length} tasks.`);
    },
    [updateData, showToast]
  );

  const handleBulkDelete = useCallback(
    (ids: string[]) => {
      if (!data) return;
      const idSet = new Set(ids);
      const removed = data.tasks.filter((tk) => idSet.has(tk.id));
      updateData((prev) => ({
        ...prev,
        tasks: prev.tasks.filter((tk) => !idSet.has(tk.id)),
      }));
      showToast(`Deleted ${ids.length} tasks.`, {
        onUndo: () => updateData((prev) => ({ ...prev, tasks: [...removed, ...prev.tasks] })),
      });
    },
    [data, updateData, showToast]
  );

  // Goal Handlers
  const handleSaveGoal = useCallback(
    (goal: Goal) => {
      updateData((prev) => {
        const exists = prev.goals.some((g) => g.id === goal.id);
        return {
          ...prev,
          goals: exists
            ? prev.goals.map((g) => (g.id === goal.id ? goal : g))
            : [goal, ...prev.goals],
        };
      });
      showToast('Goal saved.');
    },
    [updateData, showToast]
  );

  const handleDuplicateGoal = useCallback(
    (goal: Goal) => {
      const now = new Date().toISOString();
      const copy: Goal = {
        ...goal,
        id: generateId('goal'),
        title: `${goal.title} (copy)`,
        archived: false,
        completedAt: undefined,
        milestones: goal.milestones.map((m) => ({
          ...m,
          id: generateId('ms'),
          completed: false,
        })),
        createdAt: now,
        updatedAt: now,
        isSample: false,
      };
      updateData((prev) => ({ ...prev, goals: [copy, ...prev.goals] }));
      showToast('Goal duplicated.');
    },
    [updateData, showToast]
  );

  const handleDeleteGoal = useCallback(
    (goalId: string) => {
      if (!data) return;
      const removed = data.goals.find((g) => g.id === goalId);
      if (!removed) return;
      updateData((prev) => ({
        ...prev,
        goals: prev.goals.filter((g) => g.id !== goalId),
      }));
      showToast(`Deleted "${removed.title}"`, {
        onUndo: () => updateData((prev) => ({ ...prev, goals: [removed, ...prev.goals] })),
      });
    },
    [data, updateData, showToast]
  );

  const handleToggleArchiveGoal = useCallback(
    (goalId: string) => {
      updateData((prev) => ({
        ...prev,
        goals: prev.goals.map((g) =>
          g.id === goalId
            ? { ...g, archived: !g.archived, updatedAt: new Date().toISOString() }
            : g
        ),
      }));
      showToast('Goal archive updated.');
    },
    [updateData, showToast]
  );

  const handleToggleMilestone = useCallback(
    (goalId: string, milestoneId: string) => {
      let finishedGoal = false;
      updateData((prev) => {
        const nextGoals = prev.goals.map((g) => {
          if (g.id !== goalId) return g;
          const nextMs = g.milestones.map((m) =>
            m.id === milestoneId ? { ...m, completed: !m.completed } : m
          );
          const allDone = nextMs.length > 0 && nextMs.every((m) => m.completed);
          if (allDone && !g.completedAt) finishedGoal = true;
          return {
            ...g,
            milestones: nextMs,
            completedAt: allDone ? new Date().toISOString() : undefined,
            updatedAt: new Date().toISOString(),
          };
        });
        return { ...prev, goals: nextGoals };
      });
      showToast(
        finishedGoal ? 'Goal completed! Wonderful patience.' : 'Milestone updated.',
        { celebrate: true, bigBurst: finishedGoal }
      );
    },
    [updateData, showToast]
  );

  // Habit Handlers
  const handleToggleHabit = useCallback(
    (habitId: string, dateKey: string) => {
      const logId = `${habitId}_${dateKey}`;
      let becameDone = false;
      let nextLogs = data?.habitLogs ?? [];
      updateData((prev) => {
        const existing = prev.habitLogs.find((l) => l.id === logId);
        if (existing) {
          becameDone = !existing.completed;
          nextLogs = prev.habitLogs.map((l) =>
            l.id === logId ? { ...l, completed: becameDone } : l
          );
        } else {
          becameDone = true;
          nextLogs = [
            ...prev.habitLogs,
            { id: logId, habitId, date: dateKey, completed: true },
          ];
        }
        return { ...prev, habitLogs: nextLogs };
      });
      if (becameDone && data) {
        const h = data.habits.find((x) => x.id === habitId);
        const streakCount = h
          ? calculateHabitStreak(
              h,
              nextLogs,
              todayKey,
              data.settings.weekStartsOn,
              data.settings.streakFreezeDates
            ).current
          : 0;
        const isMilestone = [7, 14, 21, 30, 60, 100].includes(streakCount);
        const line = pickMotivationLine({
          situation: 'streak',
          tone: data.settings.tone,
          lastId: motivationLine.id,
          customLines: customLinesFromData(data),
          enabledSets: data.settings.enabledQuoteSets,
          favoriteIds: data.settings.favoriteQuoteIds,
        });
        setMotivationLine(line);
        showToast(
          isMilestone
            ? `${streakCount}-day streak milestone! Keep going!`
            : data.settings.language === 'ur'
              ? line.ur
              : line.en,
          { celebrate: true, bigBurst: isMilestone }
        );
      }
    },
    [data, todayKey, motivationLine.id, updateData, showToast, customLinesFromData]
  );

  const handleSaveHabit = useCallback(
    (habit: Habit) => {
      updateData((prev) => {
        const exists = prev.habits.some((h) => h.id === habit.id);
        return {
          ...prev,
          habits: exists
            ? prev.habits.map((h) => (h.id === habit.id ? habit : h))
            : [...prev.habits, habit],
        };
      });
      showToast('Habit saved.');
    },
    [updateData, showToast]
  );

  const handleTogglePauseHabit = useCallback(
    (habitId: string) => {
      updateData((prev) => ({
        ...prev,
        habits: prev.habits.map((h) =>
          h.id === habitId ? { ...h, paused: !h.paused } : h
        ),
      }));
      showToast('Habit pause status updated.');
    },
    [updateData, showToast]
  );

  const handleToggleArchiveHabit = useCallback(
    (habitId: string) => {
      updateData((prev) => ({
        ...prev,
        habits: prev.habits.map((h) =>
          h.id === habitId ? { ...h, archived: !h.archived } : h
        ),
      }));
      showToast('Habit archive status updated.');
    },
    [updateData, showToast]
  );

  const handleDeleteHabit = useCallback(
    (habitId: string) => {
      if (!data) return;
      const removed = data.habits.find((h) => h.id === habitId);
      if (!removed) return;
      updateData((prev) => ({
        ...prev,
        habits: prev.habits.filter((h) => h.id !== habitId),
      }));
      showToast(`Deleted "${removed.title}"`, {
        onUndo: () => updateData((prev) => ({ ...prev, habits: [...prev.habits, removed] })),
      });
    },
    [data, updateData, showToast]
  );

  const handleToggleFreezeDate = useCallback(
    (dateKey: string) => {
      updateData((prev) => {
        const list = prev.settings.streakFreezeDates ?? [];
        const exists = list.includes(dateKey);
        return {
          ...prev,
          settings: {
            ...prev.settings,
            streakFreezeDates: exists
              ? list.filter((d) => d !== dateKey)
              : [...list, dateKey].sort(),
          },
        };
      });
      showToast('Streak freeze day updated.');
    },
    [updateData, showToast]
  );

  const handleApplyTemplate = useCallback(
    (tpl: QuickTemplate) => {
      const lang = data?.settings.language ?? 'en';
      const title = lang === 'ur' ? tpl.titleUr : tpl.title;
      const now = new Date().toISOString();
      if (tpl.type === 'habit') {
        handleSaveHabit({
          id: generateId('habit'),
          title,
          categoryId: tpl.categoryId,
          scheduleType: 'daily',
          weekdays: [0, 1, 2, 3, 4, 5, 6],
          timesPerWeek: 7,
          notes: lang === 'ur' ? tpl.notesUr : tpl.notes,
          archived: false,
          createdAt: now,
        });
      } else {
        handleSaveTask({
          id: generateId('task'),
          title,
          notes: lang === 'ur' ? tpl.notesUr : tpl.notes,
          horizon: 'daily',
          categoryId: tpl.categoryId,
          priority: 'medium',
          dueDate: todayKey,
          timeOfDay: tpl.timeOfDay,
          estimateMinutes: 45,
          recurrence: 'none',
          tags: ['template'],
          subtasks: [],
          completed: false,
          createdAt: now,
          updatedAt: now,
        });
      }
    },
    [data?.settings.language, todayKey, handleSaveHabit, handleSaveTask]
  );

  const handleApplyPackTemplate = useCallback(
    (pack: PackTemplate) => {
      const now = new Date().toISOString();
      const keyToGoalId = new Map<string, string>();
      const newGoals: Goal[] = pack.goals.map((g) => {
        const id = generateId('goal');
        keyToGoalId.set(g.key, id);
        return {
          id,
          title: g.title,
          horizon: g.horizon,
          categoryId: g.categoryId,
          color: pack.color,
          targetDate: addDays(todayKey, g.targetOffsetDays),
          whyItMatters: g.whyItMatters,
          milestones: g.milestones.map((m) => ({
            id: generateId('ms'),
            title: m,
            completed: false,
          })),
          archived: false,
          createdAt: now,
          updatedAt: now,
        };
      });
      const newHabits: Habit[] = pack.habits.map((h) => ({
        id: generateId('habit'),
        title: h.title,
        categoryId: h.categoryId,
        color: pack.color,
        scheduleType: h.scheduleType,
        weekdays: [0, 1, 2, 3, 4, 5, 6],
        timesPerWeek: h.timesPerWeek,
        targetTime: h.targetTime,
        archived: false,
        createdAt: now,
      }));
      const newTasks: Task[] = pack.tasks.map((tk) => ({
        id: generateId('task'),
        title: tk.title,
        horizon: 'daily',
        categoryId: tk.categoryId,
        priority: tk.priority,
        dueDate: addDays(todayKey, tk.offsetDays),
        estimateMinutes: tk.estimateMinutes,
        recurrence: 'none',
        tags: ['pack'],
        subtasks: [],
        goalId: tk.goalKey ? keyToGoalId.get(tk.goalKey) : undefined,
        completed: false,
        createdAt: now,
        updatedAt: now,
      }));
      updateData((prev) => ({
        ...prev,
        goals: [...newGoals, ...prev.goals],
        habits: [...newHabits, ...prev.habits],
        tasks: [...newTasks, ...prev.tasks],
      }));
      showToast(`Added "${pack.name}" pack!`, { celebrate: true, bigBurst: true });
    },
    [todayKey, updateData, showToast]
  );

  const handleDeleteCategoryWithReassign = useCallback(
    (catId: string, reassignToId: string) => {
      updateData((prev) => ({
        ...prev,
        categories: prev.categories.filter((c) => c.id !== catId),
        tasks: prev.tasks.map((t) =>
          t.categoryId === catId ? { ...t, categoryId: reassignToId } : t
        ),
        goals: prev.goals.map((g) =>
          g.categoryId === catId ? { ...g, categoryId: reassignToId } : g
        ),
        habits: prev.habits.map((h) =>
          h.categoryId === catId ? { ...h, categoryId: reassignToId } : h
        ),
      }));
      showToast('Category deleted and items reassigned.');
    },
    [updateData, showToast]
  );

  const handleSaveReview = useCallback(
    (review: DailyReview) => {
      updateData((prev) => {
        const exists = prev.reviews.some((r) => r.date === review.date);
        return {
          ...prev,
          reviews: exists
            ? prev.reviews.map((r) => (r.date === review.date ? review : r))
            : [...prev.reviews, review],
        };
      });
    },
    [updateData]
  );

  const handleSaveWeeklyReview = useCallback(
    (entry: WeeklyReviewEntry) => {
      updateData((prev) => {
        const list = prev.weeklyReviews ?? [];
        const exists = list.some((w) => w.weekStart === entry.weekStart);
        return {
          ...prev,
          weeklyReviews: exists
            ? list.map((w) => (w.weekStart === entry.weekStart ? entry : w))
            : [...list, entry],
        };
      });
    },
    [updateData]
  );

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = noteText.trim();
    if (!trimmed) return;
    const now = new Date().toISOString();
    const note: QuickNote = {
      id: generateId('note'),
      text: trimmed,
      createdAt: now,
      updatedAt: now,
    };
    updateData((prev) => ({ ...prev, quickNotes: [note, ...(prev.quickNotes ?? [])] }));
    setNoteText('');
    setNoteModalOpen(false);
    showToast('Quick note saved.');
  };

  const handleDeleteNote = useCallback(
    (noteId: string) => {
      updateData((prev) => ({
        ...prev,
        quickNotes: (prev.quickNotes ?? []).filter((n) => n.id !== noteId),
      }));
      showToast('Note deleted.');
    },
    [updateData, showToast]
  );

  const handleClearSampleData = useCallback(async () => {
    if (!data) return;
    const cleaned = await clearSampleDataOnly(data);
    setData(cleaned);
    setSnapshots(await listSnapshots());
    showToast('Sample data cleared. Fresh canvas ready!');
  }, [data, showToast]);

  const handleResetAllData = useCallback(async () => {
    if (!data) return;
    const empty = await resetAllLocalData(data);
    setData(empty);
    setSnapshots(await listSnapshots());
    showToast('All local data erased.');
  }, [data, showToast]);

  const samplePresent = useMemo(() => (data ? hasSampleData(data) : false), [data]);

  if (loadError) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-[#F8FAFC] dark:bg-[#0B1020] text-center">
        <div className="max-w-sm space-y-3">
          <h1 className="text-lg font-semibold">Storage unavailable</h1>
          <p className="text-sm text-[#64748B]">{loadError}</p>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] dark:bg-[#0B1020]">
        <div className="w-8 h-8 rounded-full border-2 border-[#E2E8F0] border-t-[#4F46E5] animate-spin" />
      </div>
    );
  }

  if (lockMode === 'pin' && data.settings.pinHash && data.settings.pinSalt) {
    return (
      <PinLockScreen
        mode="pin"
        pinHash={data.settings.pinHash}
        pinSalt={data.settings.pinSalt}
        userName={data.profile.nickname || data.profile.name}
        onUnlock={() => setLockMode('none')}
        onOfflineLinkClick={handleOfflineCreditClick}
      />
    );
  }

  if (lockMode === 'goodbye') {
    return (
      <PinLockScreen
        mode="goodbye"
        userName={data.profile.nickname || data.profile.name}
        onUnlock={() => setLockMode(data.settings.pinHash ? 'pin' : 'none')}
        onOfflineLinkClick={handleOfflineCreditClick}
      />
    );
  }

  const t = getTranslations(data.settings.language);

  const navItems: Array<{ id: NavTab; label: string; icon: React.ReactNode }> = [
    { id: 'today', label: t.nav.today, icon: <CheckCircle2 className="w-5 h-5" /> },
    { id: 'plan', label: t.nav.plan, icon: <CalendarDays className="w-5 h-5" /> },
    { id: 'goals', label: t.nav.goals, icon: <Target className="w-5 h-5" /> },
    { id: 'habits', label: t.nav.habits, icon: <Flame className="w-5 h-5" /> },
    { id: 'review', label: t.nav.review, icon: <ClipboardCheck className="w-5 h-5" /> },
    { id: 'insights', label: t.nav.insights, icon: <BarChart3 className="w-5 h-5" /> },
    { id: 'more', label: t.nav.more, icon: <MoreHorizontal className="w-5 h-5" /> },
  ];

  const mobileNavItems = [navItems[0], navItems[1], navItems[2], navItems[3], navItems[6]];

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B1020] text-[#0F172A] dark:text-[#F1F5F9] flex">
      {/* Desktop Sidebar */}
      <aside className="no-print hidden lg:flex lg:flex-col lg:w-60 lg:fixed lg:inset-y-0 lg:start-0 bg-white dark:bg-[#121A2E] border-e border-[#E2E8F0] dark:border-[#26314F] px-4 py-6">
        <div className="flex items-center justify-between gap-2 px-2 mb-6">
          <div className="flex items-center gap-2.5">
            <img src="./icon.svg" alt="" className="w-8 h-8 rounded-lg shrink-0" />
            <span className="font-display text-xl font-bold tracking-tight">{t.appName}</span>
          </div>
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            aria-label="Global search"
            className="min-w-[36px] min-h-[36px] rounded-xl inline-flex items-center justify-center text-[#64748B] hover:bg-[#F1F5F9] dark:hover:bg-[#1A2440]"
          >
            <Search className="w-4 h-4" />
          </button>
        </div>

        <nav aria-label="Main navigation" className="flex-1 space-y-1">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`w-full min-h-[44px] flex items-center gap-3 px-3 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[var(--brand-soft)] text-[var(--brand)] font-semibold'
                    : 'text-[#64748B] dark:text-[#94A3B8] hover:bg-[#F1F5F9] dark:hover:bg-[#1A2440] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="pt-4 border-t border-[#E2E8F0] dark:border-[#26314F] space-y-2">
          <button
            type="button"
            onClick={() => {
              setFocusTaskId(undefined);
              setFocusOpen(true);
            }}
            className="w-full min-h-[40px] flex items-center gap-2.5 px-3 rounded-xl text-xs font-semibold bg-[#F1F5F9] dark:bg-[#1A2440] hover:opacity-90"
          >
            <Timer className="w-4 h-4 text-[var(--brand)]" />
            <span>{t.today.focusButton}</span>
          </button>
          {isInstallable && !isInstalled && (
            <button
              type="button"
              onClick={install}
              className="w-full min-h-[38px] rounded-xl bg-[var(--brand)] text-white text-xs font-semibold"
            >
              {t.common.installApp}
            </button>
          )}
          <div className="px-2 pt-1 text-[11px] text-[#64748B] dark:text-[#94A3B8] leading-snug">
            <p>Local-only · Free forever</p>
            <DeveloperCredit prefix="By " onOfflineClick={handleOfflineCreditClick} />
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:ps-60 flex flex-col min-w-0">
        {/* Compact Mobile Top Header */}
        <header className="no-print lg:hidden sticky top-0 z-30 h-[52px] flex items-center justify-between px-4 bg-[#F8FAFC]/90 dark:bg-[#0B1020]/90 backdrop-blur-md border-b border-[#E2E8F0] dark:border-[#26314F]">
          <div className="flex items-center gap-2">
            <img src="./icon.svg" alt="" className="w-6 h-6 rounded-md" />
            <span className="font-display text-base font-bold whitespace-nowrap">{t.appName}</span>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search"
              className="min-w-[38px] min-h-[38px] inline-flex items-center justify-center rounded-xl text-[#64748B]"
            >
              <Search className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('review')}
              aria-label={t.nav.review}
              className={`min-w-[38px] min-h-[38px] inline-flex items-center justify-center rounded-xl ${
                activeTab === 'review' ? 'text-[var(--brand)] bg-[var(--brand-soft)]' : 'text-[#64748B]'
              }`}
            >
              <ClipboardCheck className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('insights')}
              aria-label={t.nav.insights}
              className={`min-w-[38px] min-h-[38px] inline-flex items-center justify-center rounded-xl ${
                activeTab === 'insights' ? 'text-[var(--brand)] bg-[var(--brand-soft)]' : 'text-[#64748B]'
              }`}
            >
              <BarChart3 className="w-5 h-5" />
            </button>
          </div>
        </header>

        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-5 pb-28 lg:py-8">
          {!isOnline && (
            <div className="mb-4 flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#FFFBEB] dark:bg-[#F59E0B]/15 border border-[#F59E0B]/30 text-xs font-medium">
              <WifiOff className="w-4 h-4 text-[#D97706] shrink-0" />
              <span>{t.common.offlineNote}</span>
            </div>
          )}

          {activeTab === 'today' && (
            <TodayScreen
              data={data}
              todayKey={todayKey}
              motivationLine={motivationLine}
              hasSample={samplePresent}
              onNextQuote={(preferFav) => rotateMotivation('start_day', preferFav)}
              onToggleFavoriteQuote={handleToggleFavoriteQuote}
              onToggleTask={handleToggleTask}
              onToggleTopThree={handleToggleTopThree}
              onEditTask={(tk) => {
                setEditingTask(tk);
                setTaskDefaultHorizon(tk.horizon);
                setTaskModalOpen(true);
              }}
              onDuplicateTask={handleDuplicateTask}
              onDeleteTask={handleDeleteTask}
              onQuickAddTask={handleQuickAddTask}
              onMoveTaskDate={handleMoveTaskDate}
              onRollAllOverdue={handleRollAllOverdue}
              onDropTask={handleDropTask}
              onBreakDownTask={handleBreakDownTask}
              onToggleHabit={handleToggleHabit}
              onOpenFocus={(id) => {
                setFocusTaskId(id);
                setFocusOpen(true);
              }}
              onOpenNewTaskModal={() => {
                setEditingTask(null);
                setTaskDefaultHorizon('daily');
                setTaskModalOpen(true);
              }}
              onClearSampleData={handleClearSampleData}
              onGoToReview={() => setActiveTab('review')}
            />
          )}

          {activeTab === 'plan' && (
            <PlanScreen
              data={data}
              todayKey={todayKey}
              onToggleTask={handleToggleTask}
              onEditTask={(tk) => {
                setEditingTask(tk);
                setTaskDefaultHorizon(tk.horizon);
                setTaskModalOpen(true);
              }}
              onDuplicateTask={handleDuplicateTask}
              onMoveTaskDate={handleMoveTaskDate}
              onDeleteTask={handleDeleteTask}
              onBulkComplete={handleBulkComplete}
              onBulkMove={handleBulkMove}
              onBulkCategory={handleBulkCategory}
              onBulkDelete={handleBulkDelete}
              onOpenNewTaskModal={(h) => {
                setEditingTask(null);
                setTaskDefaultHorizon(h);
                setTaskModalOpen(true);
              }}
              onOpenNewGoalModal={(h) => {
                setEditingGoal(null);
                setGoalDefaultHorizon(h);
                setGoalModalOpen(true);
              }}
              onEditGoal={(g) => {
                setEditingGoal(g);
                setGoalDefaultHorizon(g.horizon);
                setGoalModalOpen(true);
              }}
            />
          )}

          {activeTab === 'goals' && (
            <GoalsScreen
              data={data}
              onOpenNewGoal={() => {
                setEditingGoal(null);
                setGoalDefaultHorizon('weekly');
                setGoalModalOpen(true);
              }}
              onEditGoal={(g) => {
                setEditingGoal(g);
                setGoalDefaultHorizon(g.horizon);
                setGoalModalOpen(true);
              }}
              onDuplicateGoal={handleDuplicateGoal}
              onDeleteGoal={handleDeleteGoal}
              onToggleArchiveGoal={handleToggleArchiveGoal}
              onToggleMilestone={handleToggleMilestone}
              onToggleTask={handleToggleTask}
              onApplyPackTemplate={handleApplyPackTemplate}
            />
          )}

          {activeTab === 'habits' && (
            <HabitsScreen
              data={data}
              todayKey={todayKey}
              onToggleHabit={handleToggleHabit}
              onSaveHabit={handleSaveHabit}
              onTogglePauseHabit={handleTogglePauseHabit}
              onToggleArchiveHabit={handleToggleArchiveHabit}
              onDeleteHabit={handleDeleteHabit}
              onToggleFreezeDate={handleToggleFreezeDate}
              onApplyTemplate={handleApplyTemplate}
              onApplyPackTemplate={handleApplyPackTemplate}
            />
          )}

          {activeTab === 'review' && (
            <ReviewScreen
              data={data}
              todayKey={todayKey}
              onSaveReview={handleSaveReview}
              onSaveWeeklyReview={handleSaveWeeklyReview}
              onNotify={(m) => showToast(m)}
            />
          )}

          {activeTab === 'insights' && (
            <InsightsScreen data={data} todayKey={todayKey} isDark={isDark} />
          )}

          {activeTab === 'more' && (
            <MoreScreen
              data={data}
              todayKey={todayKey}
              snapshots={snapshots}
              hasSample={samplePresent}
              onNavigate={setActiveTab}
              onUpdateData={updateData}
              onReplaceData={(next, msg) => {
                createSnapshot(data, 'pre-restore').then(() =>
                  listSnapshots().then(setSnapshots)
                );
                setData(next);
                saveAppData(next).catch(() => {});
                showToast(msg);
              }}
              onCreateSnapshot={async () => {
                await createSnapshot(data, 'manual');
                setSnapshots(await listSnapshots());
                showToast('Snapshot saved locally.');
              }}
              onRestoreSnapshot={(snap) => {
                setData(snap.data);
                saveAppData(snap.data).catch(() => {});
                showToast('Snapshot restored.');
              }}
              onClearSampleData={handleClearSampleData}
              onResetAllData={handleResetAllData}
              onReplayOnboarding={() => setShowOnboarding(true)}
              onNotify={(m) => showToast(m)}
              onOfflineLinkClick={handleOfflineCreditClick}
              onLockNow={() => setLockMode('pin')}
              onSignOut={() => setLockMode('goodbye')}
              onDeleteCategoryWithReassign={handleDeleteCategoryWithReassign}
              onDeleteNote={handleDeleteNote}
            />
          )}

          {/* Print-only developer credit footer */}
          <div className="print-credit-footer">
            Developed by Grashie Technologix – https://grashietechnologix.com/
          </div>
        </main>
      </div>

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Mobile navigation"
        className="no-print lg:hidden fixed bottom-0 inset-x-0 z-40 h-16 pb-safe bg-white/95 dark:bg-[#121A2E]/95 backdrop-blur-md border-t border-[#E2E8F0] dark:border-[#26314F] grid grid-cols-5 items-center"
      >
        {mobileNavItems.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
                active ? 'text-[var(--brand)] font-semibold' : 'text-[#64748B] dark:text-[#94A3B8]'
              }`}
            >
              {item.icon}
              <span className="truncate max-w-full px-1">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Floating Quick-Add "+" Button on every screen */}
      <QuickAddFab
        lang={data.settings.language}
        onAddTask={() => {
          setEditingTask(null);
          setTaskDefaultHorizon('daily');
          setTaskModalOpen(true);
        }}
        onAddGoal={() => {
          setEditingGoal(null);
          setGoalDefaultHorizon('weekly');
          setGoalModalOpen(true);
        }}
        onAddHabit={() => setActiveTab('habits')}
        onAddNote={() => setNoteModalOpen(true)}
      />

      {/* Modals */}
      <OnboardingModal
        open={showOnboarding}
        onComplete={handleCompleteOnboarding}
        onOfflineLinkClick={handleOfflineCreditClick}
      />

      <GlobalSearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        data={data}
        onSelectTask={(tk) => {
          setEditingTask(tk);
          setTaskDefaultHorizon(tk.horizon);
          setTaskModalOpen(true);
        }}
        onSelectGoal={(g) => {
          setEditingGoal(g);
          setGoalDefaultHorizon(g.horizon);
          setGoalModalOpen(true);
        }}
        onGoToHabits={() => setActiveTab('habits')}
      />

      {noteModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Add quick note"
        >
          <form
            onSubmit={handleAddNote}
            className="animate-sheet-up w-full max-w-md rounded-2xl bg-white dark:bg-[#121A2E] border border-[#E2E8F0] dark:border-[#26314F] p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold flex items-center gap-2">
                <StickyNote className="w-4 h-4 text-[#F59E0B]" />
                Quick note
              </h2>
              <button
                type="button"
                onClick={() => setNoteModalOpen(false)}
                aria-label="Close note dialog"
                className="p-2 text-[#64748B]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <textarea
              autoFocus
              rows={4}
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder="Write a quick thought, reminder, or idea..."
              className="w-full rounded-xl border border-[#E2E8F0] dark:border-[#26314F] bg-[#F8FAFC] dark:bg-[#1A2440] p-3 text-sm"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setNoteModalOpen(false)}
                className="min-h-[42px] px-4 rounded-xl text-sm text-[#64748B]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-[42px] px-5 rounded-xl bg-[var(--brand)] text-white text-sm font-semibold"
              >
                Save note
              </button>
            </div>
          </form>
        </div>
      )}

      <TaskFormModal
        open={taskModalOpen}
        initialTask={editingTask}
        defaultHorizon={taskDefaultHorizon}
        defaultDueDate={
          taskDefaultHorizon === 'daily'
            ? todayKey
            : taskDefaultHorizon === 'lifetime'
              ? ''
              : addDays(todayKey, 3)
        }
        categories={data.categories}
        goals={data.goals}
        lang={data.settings.language}
        onClose={() => {
          setTaskModalOpen(false);
          setEditingTask(null);
        }}
        onSave={handleSaveTask}
        onDuplicate={handleDuplicateTask}
        onDelete={handleDeleteTask}
      />

      <GoalFormModal
        open={goalModalOpen}
        initialGoal={editingGoal}
        defaultHorizon={goalDefaultHorizon}
        categories={data.categories}
        goals={data.goals}
        lang={data.settings.language}
        onClose={() => {
          setGoalModalOpen(false);
          setEditingGoal(null);
        }}
        onSave={handleSaveGoal}
      />

      <FocusTimerModal
        open={focusOpen}
        onClose={() => setFocusOpen(false)}
        tasks={data.tasks}
        initialTaskId={focusTaskId}
        onCompleteSession={(taskId, taskTitle, minutes) => {
          updateData((prev) => ({
            ...prev,
            focusSessions: [
              ...prev.focusSessions,
              {
                id: generateId('fs'),
                taskId,
                taskTitle,
                minutes,
                completedAt: new Date().toISOString(),
              },
            ],
          }));
          showToast(`Focus session complete (${minutes} min)!`, {
            celebrate: true,
            bigBurst: true,
          });
        }}
      />

      <CelebrationToast
        notice={toast}
        reduceMotion={Boolean(data.settings.reduceMotion)}
        onDismiss={() => setToast(null)}
      />
    </div>
  );
}
