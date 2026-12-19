import { Goal, Task } from '../types';

export interface GoalProgressResult {
  percent: number; // 0..100 integer
  milestoneDone: number;
  milestoneTotal: number;
  taskDone: number;
  taskTotal: number;
  childGoalCount: number;
  source: 'rollup' | 'milestones' | 'tasks' | 'manual' | 'empty';
}

/**
 * Calculates upward goal progress across the five horizons:
 * daily tasks -> weekly goal -> monthly goal -> yearly goal -> lifetime goal.
 * Safely breaks cycles and clamps percentages to [0, 100].
 */
export function computeGoalProgress(
  goalId: string,
  goals: Goal[],
  tasks: Task[],
  visited: Set<string> = new Set()
): GoalProgressResult {
  const goal = goals.find((g) => g.id === goalId);
  if (!goal || visited.has(goalId)) {
    return {
      percent: 0,
      milestoneDone: 0,
      milestoneTotal: 0,
      taskDone: 0,
      taskTotal: 0,
      childGoalCount: 0,
      source: 'empty',
    };
  }

  const nextVisited = new Set(visited);
  nextVisited.add(goalId);

  const milestoneTotal = goal.milestones.length;
  const milestoneDone = goal.milestones.filter((m) => m.completed).length;

  const linkedTasks = tasks.filter((t) => t.goalId === goalId && !t.skipped);
  const taskTotal = linkedTasks.length;
  const taskDone = linkedTasks.filter((t) => t.completed).length;

  const childGoals = goals.filter(
    (g) => g.parentGoalId === goalId && !g.archived
  );
  const childPercents = childGoals.map(
    (cg) => computeGoalProgress(cg.id, goals, tasks, nextVisited).percent
  );

  // Combine all present signals equally by unit weight so each horizon moves the parent accurately
  const components: number[] = [];

  if (childPercents.length > 0) {
    const avgChild =
      childPercents.reduce((sum, p) => sum + p, 0) / childPercents.length;
    components.push(avgChild);
  }
  if (milestoneTotal > 0) {
    components.push((milestoneDone / milestoneTotal) * 100);
  }
  if (taskTotal > 0) {
    components.push((taskDone / taskTotal) * 100);
  }

  if (components.length > 0) {
    const avg = components.reduce((s, v) => s + v, 0) / components.length;
    const percent = Math.max(0, Math.min(100, Math.round(avg)));
    const source =
      childPercents.length > 0
        ? 'rollup'
        : milestoneTotal > 0
          ? 'milestones'
          : 'tasks';
    return {
      percent,
      milestoneDone,
      milestoneTotal,
      taskDone,
      taskTotal,
      childGoalCount: childGoals.length,
      source,
    };
  }

  if (typeof goal.manualProgress === 'number' && Number.isFinite(goal.manualProgress)) {
    return {
      percent: Math.max(0, Math.min(100, Math.round(goal.manualProgress))),
      milestoneDone: 0,
      milestoneTotal: 0,
      taskDone: 0,
      taskTotal: 0,
      childGoalCount: 0,
      source: 'manual',
    };
  }

  return {
    percent: goal.completedAt ? 100 : 0,
    milestoneDone: 0,
    milestoneTotal: 0,
    taskDone: 0,
    taskTotal: 0,
    childGoalCount: 0,
    source: 'empty',
  };
}

export function getGoalAncestry(goalId: string | undefined, goals: Goal[]): Goal[] {
  const chain: Goal[] = [];
  const seen = new Set<string>();
  let currentId = goalId;
  while (currentId && !seen.has(currentId)) {
    seen.add(currentId);
    const found = goals.find((g) => g.id === currentId);
    if (!found) break;
    chain.push(found);
    currentId = found.parentGoalId;
  }
  return chain;
}

export interface DailyLoadAssessment {
  taskCount: number;
  highPriorityCount: number;
  estimatedMinutes: number;
  limit: number;
  overloaded: boolean;
  recommendedDropCount: number;
}

export function assessDailyLoad(todayTasks: Task[], limit = 6): DailyLoadAssessment {
  const active = todayTasks.filter((t) => !t.completed && !t.skipped);
  const taskCount = active.length;
  const highPriorityCount = active.filter((t) => t.priority === 'high').length;
  const estimatedMinutes = active.reduce(
    (sum, t) => sum + (t.estimateMinutes || (t.priority === 'high' ? 45 : 25)),
    0
  );
  const safeLimit = Math.max(3, limit);
  const overloaded = taskCount > safeLimit || estimatedMinutes > safeLimit * 50;
  const recommendedDropCount = Math.max(0, taskCount - safeLimit);
  return {
    taskCount,
    highPriorityCount,
    estimatedMinutes,
    limit: safeLimit,
    overloaded,
    recommendedDropCount,
  };
}

const BIG_TASK_KEYWORDS: Array<{ match: RegExp; steps: string[]; stepsUr: string[] }> = [
  {
    match: /(presentation|slides|deck|pitch)/i,
    steps: ['Outline key points', 'Draft core slides', 'Review visuals and practice'],
    stepsUr: ['اہم نکات کی فہرست بنائیں', 'بنیادی سلائیڈز تیار کریں', 'مراجعہ اور مشق کریں'],
  },
  {
    match: /(report|proposal|essay|document|article)/i,
    steps: ['List main sections', 'Write rough first draft', 'Edit and finalize'],
    stepsUr: ['مرکزی حصے لکھیں', 'ابتدائی مسودہ تیار کریں', 'ترمیم کر کے حتمی شکل دیں'],
  },
  {
    match: /(clean|organize|declutter|room|house|kitchen)/i,
    steps: ['Clear surfaces first', 'Sort items into keep or donate', 'Finish with a 5-min reset'],
    stepsUr: ['سطحیں صاف کریں', 'اشیاء الگ الگ کریں', 'آخری 5 منٹ میں ترتیب مکمل کریں'],
  },
  {
    match: /(study|exam|course|chapter|learn|research)/i,
    steps: ['Skim headings and summary', 'Take notes on core ideas', 'Practice 3 quick questions'],
    stepsUr: ['عنوانات کا سرسری جائزہ لیں', 'اہم نکات کے نوٹس بنائیں', '3 مشقی سوالات حل کریں'],
  },
  {
    match: /(budget|tax|finance|invoice|money|bills)/i,
    steps: ['Gather statements and receipts', 'List income and expenses', 'Set next step or transfer'],
    stepsUr: ['رسیدیں اور کھاتے جمع کریں', 'آمدنی اور اخراجات لکھیں', 'اگلا قدم طے کریں'],
  },
  {
    match: /(plan|trip|event|project|launch|build)/i,
    steps: ['Write down the desired outcome', 'Pick the first concrete milestone', 'Block 30 min on calendar'],
    stepsUr: ['مطلوبہ نتیجہ واضح کریں', 'پہلا عملی سنگِ میل چنیں', 'کیلنڈر پر 30 منٹ مقرر کریں'],
  },
];

export function suggestSubtasks(
  title: string,
  lang: 'en' | 'ur' = 'en'
): string[] | null {
  const trimmed = title.trim();
  if (trimmed.length < 14) return null;
  for (const rule of BIG_TASK_KEYWORDS) {
    if (rule.match.test(trimmed)) {
      return lang === 'ur' ? rule.stepsUr : rule.steps;
    }
  }
  const wordCount = trimmed.split(/\s+/).length;
  if (wordCount >= 6) {
    return lang === 'ur'
      ? ['پہلے چھوٹے حصے سے آغاز کریں', 'مرکزی کام 20 منٹ میں مکمل کریں', 'جائزہ لے کر بند کریں']
      : ['Start with a 5-minute setup', 'Complete the main 20-minute chunk', 'Review and wrap up'];
  }
  return null;
}

export function shouldSuggestBreakdown(task: Task): boolean {
  if (task.completed || task.subtasks.length > 0) return false;
  if ((task.estimateMinutes ?? 0) >= 60) return true;
  return suggestSubtasks(task.title, 'en') !== null;
}
