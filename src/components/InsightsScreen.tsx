import React, { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AppData } from '../types';
import { buildChartSeries } from '../lib/summary';
import { getTranslations } from '../lib/i18n';
import { EmptyState } from './EmptyState';

interface InsightsScreenProps {
  data: AppData;
  todayKey: string;
  isDark: boolean;
}

export const InsightsScreen: React.FC<InsightsScreenProps> = ({
  data,
  todayKey,
  isDark,
}) => {
  const t = getTranslations(data.settings.language);
  const series = useMemo(
    () =>
      buildChartSeries(
        data.tasks,
        data.habits,
        data.habitLogs,
        data.categories,
        todayKey,
        14
      ),
    [data.tasks, data.habits, data.habitLogs, data.categories, todayKey]
  );

  const axisColor = isDark ? '#94A3B8' : '#64748B';
  const gridColor = isDark ? '#26314F' : '#E2E8F0';
  const tooltipBg = isDark ? '#1A2440' : '#FFFFFF';
  const tooltipBorder = isDark ? '#26314F' : '#E2E8F0';
  const tooltipText = isDark ? '#F1F5F9' : '#0F172A';
  const brand = data.settings.accentColor || (isDark ? '#818CF8' : '#4F46E5');

  const hasAnyData =
    data.tasks.length > 0 || data.habitLogs.length > 0;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
        {t.nav.insights}
      </h1>

      {!hasAnyData ? (
        <EmptyState
          kind="insights"
          title={t.insights.emptyTitle}
          body={t.insights.emptyBody}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Daily completion rate (14 days) */}
          <section className="lg:col-span-2 rounded-2xl bg-white dark:bg-[#121A2E] border border-[#E2E8F0] dark:border-[#26314F] p-5">
            <h2 className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-4">
              {t.insights.byDay}
            </h2>
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={series.dailySeries} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis dataKey="label" tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} unit="%" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: tooltipBg,
                      borderColor: tooltipBorder,
                      borderRadius: 12,
                      color: tooltipText,
                      fontSize: 12,
                    }}
                    formatter={(val) => [`${val ?? 0}%`, 'Rate']}
                  />
                  <Line
                    type="monotone"
                    dataKey="rate"
                    stroke={brand}
                    strokeWidth={2.5}
                    dot={{ r: 3.5, fill: brand }}
                    activeDot={{ r: 5 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Weekly rate */}
          <section className="rounded-2xl bg-white dark:bg-[#121A2E] border border-[#E2E8F0] dark:border-[#26314F] p-5">
            <h2 className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-4">
              {t.insights.byWeek}
            </h2>
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={series.weeklySeries} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis dataKey="label" tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} unit="%" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: tooltipBg,
                      borderColor: tooltipBorder,
                      borderRadius: 12,
                      color: tooltipText,
                      fontSize: 12,
                    }}
                    formatter={(val) => [`${val ?? 0}%`, 'Rate']}
                  />
                  <Bar dataKey="rate" fill={brand} radius={[8, 8, 0, 0]} maxBarSize={38} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Monthly rate */}
          <section className="rounded-2xl bg-white dark:bg-[#121A2E] border border-[#E2E8F0] dark:border-[#26314F] p-5">
            <h2 className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-4">
              {t.insights.byMonth}
            </h2>
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={series.monthlySeries} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis dataKey="label" tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} unit="%" />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: tooltipBg,
                      borderColor: tooltipBorder,
                      borderRadius: 12,
                      color: tooltipText,
                      fontSize: 12,
                    }}
                    formatter={(val) => [`${val ?? 0}%`, 'Rate']}
                  />
                  <Bar dataKey="rate" fill={isDark ? '#4ADE80' : '#16A34A'} radius={[8, 8, 0, 0]} maxBarSize={42} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Category breakdown */}
          <section className="rounded-2xl bg-white dark:bg-[#121A2E] border border-[#E2E8F0] dark:border-[#26314F] p-5">
            <h2 className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-4">
              {t.insights.byCategory}
            </h2>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={series.categorySeries} layout="vertical" margin={{ top: 0, right: 16, left: 16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} horizontal={false} />
                  <XAxis type="number" domain={[0, 100]} tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} unit="%" />
                  <YAxis type="category" dataKey="name" width={72} tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: tooltipBg,
                      borderColor: tooltipBorder,
                      borderRadius: 12,
                      color: tooltipText,
                      fontSize: 12,
                    }}
                    formatter={(val) => [`${val ?? 0}%`, 'Done']}
                  />
                  <Bar dataKey="rate" radius={[0, 8, 8, 0]} maxBarSize={22}>
                    {series.categorySeries.map((entry, idx) => (
                      <Cell key={idx} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Habit consistency */}
          <section className="rounded-2xl bg-white dark:bg-[#121A2E] border border-[#E2E8F0] dark:border-[#26314F] p-5">
            <h2 className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9] mb-4">
              {t.insights.habitConsistency}
            </h2>
            {series.habitSeries.length === 0 ? (
              <p className="text-xs text-[#64748B]">Add a habit to see 30-day consistency.</p>
            ) : (
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={series.habitSeries} layout="vertical" margin={{ top: 0, right: 16, left: 16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridColor} horizontal={false} />
                    <XAxis type="number" domain={[0, 100]} tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} unit="%" />
                    <YAxis type="category" dataKey="name" width={96} tick={{ fill: axisColor, fontSize: 11 }} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: tooltipBg,
                        borderColor: tooltipBorder,
                        borderRadius: 12,
                        color: tooltipText,
                        fontSize: 12,
                      }}
                      formatter={(val) => [`${val ?? 0}%`, '30d Rate']}
                    />
                    <Bar dataKey="rate" fill={isDark ? '#FBBF24' : '#F59E0B'} radius={[0, 8, 8, 0]} maxBarSize={22} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
};
