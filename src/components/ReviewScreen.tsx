import React, { useMemo, useState } from 'react';
import { Check, Copy, FileSpreadsheet, FileText, Printer, Star } from 'lucide-react';
import { AppData, DailyReview, SkipReason, WeeklyReviewEntry } from '../types';
import {
  buildWhatsAppSummary,
  computeScorecard,
  getReviewForDate,
  getSkipReasonLabel,
} from '../lib/summary';
import { formatReadableDate, formatShortDate, startOfWeekKey } from '../lib/date';
import { exportExcelFile, exportPdfReport } from '../lib/exports';
import { getTranslations } from '../lib/i18n';
import { EmptyState } from './EmptyState';

const SKIP_REASONS: SkipReason[] = ['tired', 'no_time', 'forgot', 'not_important', 'other'];

interface ReviewScreenProps {
  data: AppData;
  todayKey: string;
  onSaveReview: (review: DailyReview) => void;
  onSaveWeeklyReview: (entry: WeeklyReviewEntry) => void;
  onNotify: (msg: string) => void;
}

export const ReviewScreen: React.FC<ReviewScreenProps> = ({
  data,
  todayKey,
  onSaveReview,
  onSaveWeeklyReview,
  onNotify,
}) => {
  const lang = data.settings.language;
  const t = getTranslations(lang);
  const [tab, setTab] = useState<'daily' | 'weekly' | 'monthly'>('daily');

  const todayReview = useMemo(
    () => getReviewForDate(data.reviews, todayKey),
    [data.reviews, todayKey]
  );

  const weekStart = startOfWeekKey(todayKey, data.settings.weekStartsOn);
  const currentWeeklyEntry = useMemo<WeeklyReviewEntry>(
    () =>
      (data.weeklyReviews ?? []).find((w) => w.weekStart === weekStart) ?? {
        weekStart,
        wentWell: '',
        toImprove: '',
        topThreePriorities: ['', '', ''],
        updatedAt: new Date().toISOString(),
      },
    [data.weeklyReviews, weekStart]
  );

  const completedToday = useMemo(
    () =>
      data.tasks.filter(
        (tk) =>
          tk.completed &&
          ((tk.completedAt && tk.completedAt.slice(0, 10) === todayKey) ||
            tk.dueDate === todayKey)
      ),
    [data.tasks, todayKey]
  );

  const notDoneToday = useMemo(
    () =>
      data.tasks.filter(
        (tk) =>
          (tk.dueDate === todayKey && !tk.completed) ||
          (tk.skipped && tk.skippedDate === todayKey)
      ),
    [data.tasks, todayKey]
  );

  const scorecard = useMemo(() => {
    if (tab === 'weekly') return computeScorecard(data, 7, todayKey, lang);
    if (tab === 'monthly') return computeScorecard(data, 30, todayKey, lang);
    return null;
  }, [data, tab, todayKey, lang]);

  const handleCopy = async (scope: 'daily' | 'weekly' | 'monthly') => {
    const text = buildWhatsAppSummary(data, scope, todayKey, lang);
    try {
      await navigator.clipboard.writeText(text);
      onNotify(t.review.copied);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      onNotify(t.review.copied);
    }
  };

  const updateSkipReason = (taskId: string, reason: SkipReason) => {
    onSaveReview({
      ...todayReview,
      skippedReasons: {
        ...todayReview.skippedReasons,
        [taskId]: reason,
      },
      updatedAt: new Date().toISOString(),
    });
  };

  const updateWeekly = (patch: Partial<WeeklyReviewEntry>) => {
    onSaveWeeklyReview({
      ...currentWeeklyEntry,
      ...patch,
      updatedAt: new Date().toISOString(),
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
            {t.nav.review}
          </h1>
          <p className="mt-0.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
            {formatReadableDate(todayKey, lang)}
          </p>
        </div>
        <div className="no-print flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              exportPdfReport(data, todayKey);
              onNotify('PDF report downloaded.');
            }}
            className="min-h-[40px] px-3 rounded-xl border border-[#E2E8F0] dark:border-[#26314F] bg-white dark:bg-[#121A2E] text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <FileText className="w-3.5 h-3.5 text-[#EF4444]" />
            PDF
          </button>
          <button
            type="button"
            onClick={() => {
              exportExcelFile(data, todayKey);
              onNotify('Excel (.xlsx) downloaded.');
            }}
            className="min-h-[40px] px-3 rounded-xl border border-[#E2E8F0] dark:border-[#26314F] bg-white dark:bg-[#121A2E] text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-[#10B981]" />
            Excel
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="min-h-[40px] px-3 rounded-xl border border-[#E2E8F0] dark:border-[#26314F] bg-white dark:bg-[#121A2E] text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Printer className="w-3.5 h-3.5" />
            Print
          </button>
          <button
            type="button"
            onClick={() => handleCopy(tab)}
            className="min-h-[40px] px-4 rounded-xl text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap"
            style={{
              background: 'linear-gradient(135deg, var(--brand) 0%, var(--brand-2) 100%)',
            }}
          >
            <Copy className="w-4 h-4" aria-hidden="true" />
            {t.review.copySummary}
          </button>
        </div>
      </div>

      {/* Period tabs */}
      <div
        role="tablist"
        className="flex items-center gap-1 p-1 rounded-2xl bg-[#F1F5F9] dark:bg-[#1A2440]"
      >
        {(['daily', 'weekly', 'monthly'] as const).map((k) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={tab === k}
            onClick={() => setTab(k)}
            className={`flex-1 min-h-[44px] px-3 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap ${
              tab === k
                ? 'bg-white dark:bg-[#121A2E] text-[#0F172A] dark:text-[#F1F5F9] shadow-sm'
                : 'text-[#64748B] dark:text-[#94A3B8]'
            }`}
          >
            {k === 'daily'
              ? t.review.dailyTab
              : k === 'weekly'
                ? t.review.weeklyTab
                : t.review.monthlyTab}
          </button>
        ))}
      </div>

      {/* DAILY REVIEW */}
      {tab === 'daily' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-5">
            <section className="rounded-2xl bg-white dark:bg-[#121A2E] border border-[#E2E8F0] dark:border-[#26314F] p-5">
              <h2 className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-3">
                {t.review.didToday}{' '}
                <span className="font-num text-[#10B981]">({completedToday.length})</span>
              </h2>
              {completedToday.length === 0 ? (
                <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">
                  No tasks marked completed yet today. Even one tiny finish counts.
                </p>
              ) : (
                <ul className="space-y-2">
                  {completedToday.map((tk) => (
                    <li key={tk.id} className="flex items-center gap-2.5 text-sm">
                      <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#10B981] text-white">
                        <Check className="w-3 h-3 stroke-[3]" />
                      </span>
                      <span>{tk.title}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="rounded-2xl bg-white dark:bg-[#121A2E] border border-[#E2E8F0] dark:border-[#26314F] p-5">
              <h2 className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-3">
                {t.review.didntDo}{' '}
                <span className="font-num text-[#64748B] dark:text-[#94A3B8]">
                  ({notDoneToday.length})
                </span>
              </h2>
              {notDoneToday.length === 0 ? (
                <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">
                  Nothing left open today. Well paced!
                </p>
              ) : (
                <ul className="divide-y divide-[#E2E8F0] dark:divide-[#26314F]">
                  {notDoneToday.map((tk) => {
                    const selectedReason =
                      todayReview.skippedReasons?.[tk.id] ?? tk.skippedReason;
                    return (
                      <li key={tk.id} className="py-3 first:pt-0 last:pb-0 space-y-2">
                        <p className="text-sm font-medium">{tk.title}</p>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-xs text-[#64748B] me-1">{t.review.skipReason}</span>
                          {SKIP_REASONS.map((reason) => (
                            <button
                              key={reason}
                              type="button"
                              onClick={() => updateSkipReason(tk.id, reason)}
                              className={`min-h-[34px] px-2.5 rounded-lg text-xs font-medium border transition-colors ${
                                selectedReason === reason
                                  ? 'bg-[var(--brand-soft)] border-[var(--brand)] text-[var(--brand)]'
                                  : 'border-[#E2E8F0] dark:border-[#26314F] text-[#64748B]'
                              }`}
                            >
                              {getSkipReasonLabel(reason, lang)}
                            </button>
                          ))}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </div>

          <div className="lg:col-span-5 space-y-5">
            <section className="rounded-2xl bg-white dark:bg-[#121A2E] border border-[#E2E8F0] dark:border-[#26314F] p-5 space-y-4">
              <div>
                <h2 className="text-sm font-semibold mb-2.5">{t.review.dayRating}</h2>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      aria-label={`Rate day ${n} out of 5`}
                      aria-pressed={todayReview.rating === n}
                      onClick={() =>
                        onSaveReview({
                          ...todayReview,
                          rating: n,
                          updatedAt: new Date().toISOString(),
                        })
                      }
                      className={`min-w-[44px] min-h-[44px] rounded-xl border inline-flex items-center justify-center transition-colors ${
                        n <= todayReview.rating
                          ? 'bg-[#FFFBEB] dark:bg-[#F59E0B]/20 border-[#F59E0B] text-[#F59E0B]'
                          : 'border-[#E2E8F0] dark:border-[#26314F] text-[#94A3B8]'
                      }`}
                    >
                      <Star
                        className="w-5 h-5"
                        fill={n <= todayReview.rating ? 'currentColor' : 'none'}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="daily-reflection" className="block text-sm font-semibold mb-2">
                  {t.review.reflection}
                </label>
                <textarea
                  id="daily-reflection"
                  rows={5}
                  value={todayReview.reflection}
                  onChange={(e) =>
                    onSaveReview({
                      ...todayReview,
                      reflection: e.target.value,
                      updatedAt: new Date().toISOString(),
                    })
                  }
                  placeholder={t.review.reflectionPlaceholder}
                  className="w-full rounded-xl border border-[#E2E8F0] dark:border-[#26314F] bg-[#F8FAFC] dark:bg-[#1A2440] p-3.5 text-sm"
                />
              </div>
            </section>
          </div>
        </div>
      )}

      {/* WEEKLY & MONTHLY SCORECARDS */}
      {(tab === 'weekly' || tab === 'monthly') && scorecard && (
        <div className="space-y-6">
          {scorecard.tasksTotal === 0 && scorecard.activeStreakLeaders.length === 0 ? (
            <EmptyState
              kind="review"
              title="Nothing to score yet"
              body="Log a few tasks or habits and your calm weekly and monthly scorecards will fill in automatically."
            />
          ) : (
            <>
              <div className="rounded-2xl bg-[var(--brand-soft)] border border-[#E2E8F0] dark:border-[#26314F] p-5">
                <p className="text-xs font-medium text-[#64748B] font-num">
                  {scorecard.periodLabel} · {scorecard.startDate} → {scorecard.endDate}
                </p>
                <p className="mt-2 text-base font-medium leading-relaxed">
                  {scorecard.plainSummary}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="rounded-2xl bg-white dark:bg-[#121A2E] border border-[#E2E8F0] dark:border-[#26314F] p-5">
                  <p className="text-xs text-[#64748B]">{t.review.completionRate}</p>
                  <p className="mt-1 font-num text-3xl font-bold">{scorecard.completionRate}%</p>
                  <p className="mt-1 text-xs font-num text-[#64748B]">
                    {scorecard.tasksCompleted}/{scorecard.tasksTotal} tasks
                  </p>
                </div>
                <div className="rounded-2xl bg-white dark:bg-[#121A2E] border border-[#E2E8F0] dark:border-[#26314F] p-5">
                  <p className="text-xs text-[#64748B]">{t.review.bestDay}</p>
                  <p className="mt-1 text-2xl font-bold">
                    {scorecard.bestDay ? formatShortDate(scorecard.bestDay.date, lang) : '—'}
                  </p>
                  <p className="mt-1 text-xs font-num text-[#64748B]">
                    {scorecard.bestDay ? `${scorecard.bestDay.completed} wins` : 'No data'}
                  </p>
                </div>
                <div className="rounded-2xl bg-white dark:bg-[#121A2E] border border-[#E2E8F0] dark:border-[#26314F] p-5">
                  <p className="text-xs text-[#64748B]">{t.review.skipReasonsTitle}</p>
                  <p className="mt-1 text-lg font-bold">
                    {scorecard.topSkipReasons[0]
                      ? getSkipReasonLabel(scorecard.topSkipReasons[0].reason, lang)
                      : '—'}
                  </p>
                  <p className="mt-1 text-xs font-num text-[#64748B]">
                    {scorecard.topSkipReasons[0]
                      ? `${scorecard.topSkipReasons[0].count}×`
                      : 'None recorded'}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="rounded-2xl bg-white dark:bg-[#121A2E] border border-[#E2E8F0] dark:border-[#26314F] p-5 space-y-3">
                  <h3 className="text-sm font-semibold">{t.review.streakLeaders}</h3>
                  {scorecard.activeStreakLeaders.length === 0 ? (
                    <p className="text-xs text-[#64748B]">No active streaks yet.</p>
                  ) : (
                    scorecard.activeStreakLeaders.map((s) => (
                      <div key={s.habitTitle} className="flex items-center justify-between text-sm">
                        <span className="truncate pe-3">{s.habitTitle}</span>
                        <span className="font-num font-semibold text-[#10B981] shrink-0">
                          {s.current} {s.unit}
                        </span>
                      </div>
                    ))
                  )}
                </div>

                <div className="rounded-2xl bg-white dark:bg-[#121A2E] border border-[#E2E8F0] dark:border-[#26314F] p-5 space-y-3">
                  <h3 className="text-sm font-semibold">{t.review.goalProgress}</h3>
                  {scorecard.goalMovers.length === 0 ? (
                    <p className="text-xs text-[#64748B]">Add a goal to track progress here.</p>
                  ) : (
                    scorecard.goalMovers.map((g) => (
                      <div key={g.title}>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="truncate pe-3">{g.title}</span>
                          <span className="font-num font-semibold">{g.percent}%</span>
                        </div>
                        <div className="h-2 rounded-full bg-[#F1F5F9] dark:bg-[#1A2440] overflow-hidden">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${g.percent}%`,
                              background: 'linear-gradient(90deg, var(--brand) 0%, var(--brand-2) 100%)',
                            }}
                          />
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </>
          )}

          {/* Sunday / Weekly Reflection Form */}
          {tab === 'weekly' && (
            <section className="rounded-2xl bg-white dark:bg-[#121A2E] border border-[#E2E8F0] dark:border-[#26314F] p-5 space-y-4">
              <div>
                <h2 className="text-base font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  Weekly reflection & reset (week of {weekStart})
                </h2>
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                  Saved automatically on this device.
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="wr-well" className="block text-xs font-semibold text-[#10B981] mb-1">
                    What went well this week?
                  </label>
                  <textarea
                    id="wr-well"
                    rows={3}
                    value={currentWeeklyEntry.wentWell}
                    onChange={(e) => updateWeekly({ wentWell: e.target.value })}
                    placeholder="Celebrate wins, steady habits, or small moments..."
                    className="w-full rounded-xl border border-[#E2E8F0] dark:border-[#26314F] bg-[#F8FAFC] dark:bg-[#1A2440] p-3 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="wr-improve" className="block text-xs font-semibold text-[#F59E0B] mb-1">
                    What can I improve next week?
                  </label>
                  <textarea
                    id="wr-improve"
                    rows={3}
                    value={currentWeeklyEntry.toImprove}
                    onChange={(e) => updateWeekly({ toImprove: e.target.value })}
                    placeholder="One gentle adjustment — less noise, earlier sleep, clearer focus..."
                    className="w-full rounded-xl border border-[#E2E8F0] dark:border-[#26314F] bg-[#F8FAFC] dark:bg-[#1A2440] p-3 text-sm"
                  />
                </div>
              </div>
              <div>
                <span className="block text-xs font-semibold text-[#4F46E5] dark:text-[#A5B4FC] mb-2">
                  Next week’s top 3 priorities
                </span>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                  {[0, 1, 2].map((idx) => (
                    <input
                      key={idx}
                      type="text"
                      value={currentWeeklyEntry.topThreePriorities[idx] ?? ''}
                      onChange={(e) => {
                        const next = [...currentWeeklyEntry.topThreePriorities];
                        next[idx] = e.target.value;
                        updateWeekly({ topThreePriorities: next });
                      }}
                      placeholder={`Priority ${idx + 1}`}
                      className="min-h-[42px] rounded-xl border border-[#E2E8F0] dark:border-[#26314F] bg-[#F8FAFC] dark:bg-[#1A2440] px-3 text-sm"
                    />
                  ))}
                </div>
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
};
