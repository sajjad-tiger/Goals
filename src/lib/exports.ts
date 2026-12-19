import { jsPDF } from 'jspdf';
import * as XLSX from 'xlsx';
import { AppData, DEVELOPER_CREDIT_LINE, DEVELOPER_NAME, DEVELOPER_URL } from '../types';
import { computeGoalProgress } from './progress';
import { buildCsvExport, buildWhatsAppSummary } from './summary';

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function exportCsvFile(data: AppData, todayKey: string) {
  const csv = buildCsvExport(data);
  triggerDownload(
    new Blob([csv], { type: 'text/csv;charset=utf-8' }),
    `goals-export-${todayKey}.csv`
  );
}

export function exportExcelFile(data: AppData, todayKey: string) {
  const catMap = new Map(data.categories.map((c) => [c.id, c.name]));
  const goalMap = new Map(data.goals.map((g) => [g.id, g.title]));

  const wb = XLSX.utils.book_new();

  const tasksSheet = XLSX.utils.json_to_sheet(
    data.tasks.map((t) => ({
      Title: t.title,
      Horizon: t.horizon,
      Category: catMap.get(t.categoryId) ?? t.categoryId,
      Priority: t.priority,
      DueDate: t.dueDate,
      DueTime: t.dueTime ?? '',
      Repeat: t.recurrence,
      Status: t.completed ? 'Completed' : t.skipped ? 'Skipped' : 'Open',
      LinkedGoal: t.goalId ? goalMap.get(t.goalId) ?? '' : '',
      Tags: t.tags.join(', '),
      Notes: t.notes ?? '',
    }))
  );
  XLSX.utils.book_append_sheet(wb, tasksSheet, 'Tasks');

  const goalsSheet = XLSX.utils.json_to_sheet(
    data.goals.map((g) => ({
      Title: g.title,
      Horizon: g.horizon,
      Category: catMap.get(g.categoryId) ?? g.categoryId,
      TargetDate: g.targetDate,
      Progress: `${computeGoalProgress(g.id, data.goals, data.tasks).percent}%`,
      Status: g.archived ? 'Archived' : g.completedAt ? 'Completed' : 'Active',
      WhyItMatters: g.whyItMatters,
    }))
  );
  XLSX.utils.book_append_sheet(wb, goalsSheet, 'Goals');

  const habitsSheet = XLSX.utils.json_to_sheet(
    data.habits.map((h) => ({
      Title: h.title,
      Category: catMap.get(h.categoryId) ?? h.categoryId,
      Schedule: h.scheduleType,
      TimesPerWeek: h.timesPerWeek,
      TargetTime: h.targetTime ?? '',
      Status: h.archived ? 'Archived' : h.paused ? 'Paused' : 'Active',
      TotalLogs: data.habitLogs.filter((l) => l.habitId === h.id && l.completed).length,
    }))
  );
  XLSX.utils.book_append_sheet(wb, habitsSheet, 'Habits');

  const aboutSheet = XLSX.utils.aoa_to_sheet([
    ['App', 'Goals — Offline-First Planner'],
    ['Exported on', todayKey],
    ['Privacy', 'Your data stays locally on this device.'],
    ['Credit', `Developed by ${DEVELOPER_CREDIT_LINE}`],
    ['Website', DEVELOPER_URL],
  ]);
  XLSX.utils.book_append_sheet(wb, aboutSheet, 'About');

  const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  triggerDownload(
    new Blob([out], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    }),
    `goals-export-${todayKey}.xlsx`
  );
}

export function exportPdfReport(data: AppData, todayKey: string) {
  const doc = new jsPDF();
  const catMap = new Map(data.categories.map((c) => [c.id, c.name]));

  const stampFooters = () => {
    const pages = doc.getNumberOfPages();
    for (let i = 1; i <= pages; i++) {
      doc.setPage(i);
      doc.setFontSize(8);
      doc.setTextColor(100, 116, 139);
      doc.text(
        `Developed by ${DEVELOPER_NAME} – ${DEVELOPER_URL}`,
        14,
        290
      );
      doc.text(`Page ${i} of ${pages}`, 196, 290, { align: 'right' });
    }
  };

  doc.setFillColor(79, 70, 229);
  doc.rect(0, 0, 210, 26, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.text('Goals — Offline-First Planner', 14, 15);
  doc.setFontSize(9);
  doc.text(`Exported locally on ${todayKey}`, 14, 21);

  doc.setTextColor(15, 23, 42);
  const summary = buildWhatsAppSummary(data, 'weekly', todayKey, 'en')
    .replace(/\*/g, '')
    .replace(/— Developed by.*/s, '')
    .trim();
  const summaryLines = doc.splitTextToSize(summary, 182);
  doc.setFontSize(10);
  doc.text(summaryLines, 14, 38);

  let y = 38 + summaryLines.length * 5.2 + 8;
  const ensureSpace = (needed = 12) => {
    if (y + needed > 276) {
      doc.addPage();
      y = 20;
    }
  };

  doc.setFontSize(12);
  doc.setTextColor(79, 70, 229);
  doc.text('Active Goals', 14, y);
  y += 7;
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  for (const g of data.goals.filter((x) => !x.archived)) {
    ensureSpace(8);
    const pct = computeGoalProgress(g.id, data.goals, data.tasks).percent;
    doc.text(
      `• [${g.horizon}] ${g.title} — ${pct}% (${catMap.get(g.categoryId) ?? g.categoryId})`,
      16,
      y
    );
    y += 6;
  }

  y += 6;
  ensureSpace(16);
  doc.setFontSize(12);
  doc.setTextColor(79, 70, 229);
  doc.text('Open Tasks', 14, y);
  y += 7;
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  for (const t of data.tasks.filter((x) => !x.completed && !x.skipped).slice(0, 60)) {
    ensureSpace(8);
    doc.text(
      `• [${t.priority}] ${t.title}${t.dueDate ? ` (due ${t.dueDate})` : ''}`,
      16,
      y
    );
    y += 5.5;
  }

  stampFooters();
  doc.save(`goals-report-${todayKey}.pdf`);
}
