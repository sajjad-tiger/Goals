import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Flame,
  Globe,
  Sparkles,
  Target,
  Upload,
} from 'lucide-react';
import {
  Category,
  DEFAULT_CATEGORIES,
  Goal,
  Habit,
  Language,
  STARTER_TEMPLATES,
} from '../types';
import { addDays, generateId, toDateKey } from '../lib/date';
import { hexToRgba } from '../lib/colorUtils';
import { CategoryIcon } from './CategoryIcon';
import { DeveloperCredit } from './DeveloperCredit';

interface OnboardingResult {
  language: Language;
  name: string;
  nickname: string;
  photoDataUrl: string;
  selectedCategoryIds: string[];
  starterHabits: Habit[];
  firstGoal: Goal | null;
  mode: 'fresh' | 'sample';
}

interface OnboardingModalProps {
  open: boolean;
  onComplete: (result: OnboardingResult) => void;
  onOfflineLinkClick: () => void;
}

export const OnboardingModal: React.FC<OnboardingModalProps> = ({
  open,
  onComplete,
  onOfflineLinkClick,
}) => {
  const [step, setStep] = useState<number>(0);
  const [language, setLanguage] = useState<Language>('en');
  const [name, setName] = useState('');
  const [nickname, setNickname] = useState('');
  const [photoDataUrl, setPhotoDataUrl] = useState('');
  const [selectedCats, setSelectedCats] = useState<string[]>(
    DEFAULT_CATEGORIES.map((c) => c.id)
  );
  const [selectedTemplateIds, setSelectedTemplateIds] = useState<string[]>([
    'tpl-prayer',
    'tpl-exercise',
  ]);
  const [customHabitTitle, setCustomHabitTitle] = useState('');
  const [firstGoalTitle, setFirstGoalTitle] = useState('');
  const [firstGoalCategory, setFirstGoalCategory] = useState<string>('personal');
  const [firstGoalWhy, setFirstGoalWhy] = useState('');
  const [error, setError] = useState('');
  const photoRef = useRef<HTMLInputElement>(null);

  if (!open) return null;

  const isUr = language === 'ur';

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const max = 160;
        const ratio = Math.min(max / img.width, max / img.height, 1);
        canvas.width = Math.round(img.width * ratio);
        canvas.height = Math.round(img.height * ratio);
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);
        setPhotoDataUrl(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const toggleCat = (id: string) => {
    setSelectedCats((prev) =>
      prev.includes(id)
        ? prev.length > 1
          ? prev.filter((x) => x !== id)
          : prev
        : [...prev, id]
    );
  };

  const toggleTemplate = (id: string) => {
    setSelectedTemplateIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const buildAndFinish = (mode: 'fresh' | 'sample', includeSelections = true) => {
    const now = new Date().toISOString();
    const chosenCats =
      mode === 'sample'
        ? DEFAULT_CATEGORIES.map((c) => c.id)
        : selectedCats.length > 0
          ? selectedCats
          : ['personal'];

    const habits: Habit[] =
      includeSelections && mode === 'fresh'
        ? STARTER_TEMPLATES.filter((t) => selectedTemplateIds.includes(t.id)).map((tpl) => ({
            id: generateId('habit'),
            title: isUr ? tpl.titleUr : tpl.title,
            categoryId: chosenCats.includes(tpl.categoryId) ? tpl.categoryId : chosenCats[0],
            scheduleType: 'daily',
            weekdays: [0, 1, 2, 3, 4, 5, 6],
            timesPerWeek: 7,
            notes: isUr ? tpl.notesUr : tpl.notes,
            archived: false,
            createdAt: now,
          }))
        : [];

    if (includeSelections && customHabitTitle.trim()) {
      habits.push({
        id: generateId('habit'),
        title: customHabitTitle.trim(),
        categoryId: chosenCats[0],
        scheduleType: 'daily',
        weekdays: [0, 1, 2, 3, 4, 5, 6],
        timesPerWeek: 7,
        archived: false,
        createdAt: now,
      });
    }

    const firstGoal: Goal | null =
      includeSelections && firstGoalTitle.trim()
        ? {
            id: generateId('goal'),
            title: firstGoalTitle.trim(),
            horizon: 'monthly',
            categoryId: chosenCats.includes(firstGoalCategory)
              ? firstGoalCategory
              : chosenCats[0],
            targetDate: addDays(toDateKey(), 30),
            whyItMatters: firstGoalWhy.trim(),
            milestones: [],
            archived: false,
            createdAt: now,
            updatedAt: now,
          }
        : null;

    onComplete({
      language,
      name: name.trim(),
      nickname: nickname.trim(),
      photoDataUrl,
      selectedCategoryIds: chosenCats,
      starterHabits: habits,
      firstGoal,
      mode,
    });
  };

  const totalSteps = 5;
  const canNext = () => {
    setError('');
    if (step === 1 && selectedCats.length === 0) {
      setError(isUr ? 'کم از کم ایک زمرہ منتخب کریں۔' : 'Choose at least one category.');
      return false;
    }
    return true;
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-[#F8FAFC] dark:bg-[#0B1020] overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Welcome to Goals"
      dir={isUr ? 'rtl' : 'ltr'}
    >
      {/* Subtle colorful top header */}
      <div className="greeting-evening px-6 pt-8 pb-12 text-white">
        <div className="max-w-xl mx-auto">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <img src="./icon.svg" alt="" className="w-9 h-9 rounded-xl shadow-md" />
              <span className="font-display text-xl font-bold tracking-tight">
                {isUr ? 'اہداف' : 'Goals'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => buildAndFinish('sample', false)}
              className="text-xs font-semibold text-white/90 hover:text-white underline underline-offset-4 min-h-[36px] px-2"
            >
              {isUr ? 'ابھی چھوڑیں' : 'Skip for now'}
            </button>
          </div>
          <h1 className="mt-5 text-2xl sm:text-3xl font-bold tracking-tight">
            {isUr
              ? 'اپنے پُرسکون منصوبہ ساز میں خوش آمدید'
              : 'Welcome to your calm, private planner'}
          </h1>
          <p className="mt-1.5 text-sm text-white/85">
            {isUr
              ? 'مفت، آف لائن اور مکمل طور پر آپ کے آلے پر محفوظ۔ کوئی اکاؤنٹ یا اشتہارات نہیں۔'
              : '100% free, offline-first, and stored locally on this device. No login, no ads, no cloud.'}
          </p>

          {/* Step progress dots */}
          <div className="mt-5 flex items-center gap-2" aria-label={`Step ${step + 1} of ${totalSteps}`}>
            {Array.from({ length: totalSteps }).map((_, i) => (
              <span
                key={i}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  i === step ? 'w-8 bg-white' : i < step ? 'w-4 bg-white/75' : 'w-4 bg-white/30'
                }`}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Main Step Card */}
      <div className="flex-1 px-4 sm:px-6 -mt-6 pb-8">
        <div className="max-w-xl mx-auto rounded-3xl bg-white dark:bg-[#121A2E] border border-[#E2E8F0] dark:border-[#26314F] shadow-xl p-5 sm:p-7 space-y-5">
          {step === 0 && (
            <div className="space-y-5">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                <Globe className="w-4 h-4 text-[#4F46E5]" />
                <span>{isUr ? 'زبان اور تعارف' : 'Language & profile (optional)'}</span>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                {([
                  { id: 'en', label: 'English (LTR)' },
                  { id: 'ur', label: 'اردو (RTL)' },
                ] as const).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setLanguage(opt.id)}
                    className={`min-h-[46px] rounded-xl border-2 text-sm font-semibold transition-colors ${
                      language === opt.id
                        ? 'border-[#4F46E5] bg-[#EEF2FF] dark:bg-[#4F46E5]/20 text-[#4F46E5] dark:text-[#C7D2FE]'
                        : 'border-[#E2E8F0] dark:border-[#26314F] text-[#0F172A] dark:text-[#F1F5F9]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-2xl bg-[#EEF2FF] dark:bg-[#1A2440] text-[#4F46E5] flex items-center justify-center font-bold text-xl overflow-hidden shrink-0">
                  {photoDataUrl ? (
                    <img src={photoDataUrl} alt="Profile preview" className="w-full h-full object-cover" />
                  ) : (
                    (nickname || name || 'G').charAt(0).toUpperCase()
                  )}
                </div>
                <div className="space-y-1">
                  <input
                    ref={photoRef}
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="sr-only"
                  />
                  <button
                    type="button"
                    onClick={() => photoRef.current?.click()}
                    className="min-h-[40px] px-3.5 rounded-xl border border-[#E2E8F0] dark:border-[#26314F] text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    {isUr ? 'تصویر منتخب کریں' : 'Optional photo'}
                  </button>
                  <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                    {isUr ? 'صرف آپ کے فون پر محفوظ رہے گی۔' : 'Saved strictly on your device.'}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="ob-name" className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1">
                    {isUr ? 'نام' : 'Your name'}
                  </label>
                  <input
                    id="ob-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder={isUr ? 'مثال: عائشہ' : 'e.g., Aisha'}
                    className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-[#26314F] bg-[#F8FAFC] dark:bg-[#1A2440] px-3 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="ob-nick" className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1">
                    {isUr ? 'پیارا نام (سلام کے لیے)' : 'Nickname (for greetings)'}
                  </label>
                  <input
                    id="ob-nick"
                    type="text"
                    value={nickname}
                    onChange={(e) => setNickname(e.target.value)}
                    placeholder={isUr ? 'اختیاری' : 'Optional'}
                    className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-[#26314F] bg-[#F8FAFC] dark:bg-[#1A2440] px-3 text-sm"
                  />
                </div>
              </div>
            </div>
          )}

          {step === 1 && (
            <div className="space-y-4">
              <div>
                <h2 className="text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  {isUr ? 'اپنے زمرے منتخب کریں' : 'Choose your categories'}
                </h2>
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8] mt-1">
                  {isUr
                    ? 'بعد میں ترتیبات سے مزید رنگین زمرے شامل کر سکتے ہیں۔'
                    : 'Each area gets its own color and icon everywhere. You can edit or add custom ones later.'}
                </p>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {DEFAULT_CATEGORIES.map((cat: Category) => {
                  const selected = selectedCats.includes(cat.id);
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => toggleCat(cat.id)}
                      aria-pressed={selected}
                      className="min-h-[56px] flex items-center gap-2.5 p-3 rounded-2xl border-2 text-start transition-all"
                      style={{
                        borderColor: selected ? cat.color : 'var(--border)',
                        backgroundColor: selected ? hexToRgba(cat.color, 0.12) : undefined,
                      }}
                    >
                      <span
                        className="w-8 h-8 rounded-xl flex items-center justify-center text-white shrink-0"
                        style={{ backgroundColor: cat.color }}
                      >
                        <CategoryIcon name={cat.icon} className="w-4 h-4" />
                      </span>
                      <span className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9] truncate flex-1">
                        {isUr && cat.nameUr ? cat.nameUr : cat.name}
                      </span>
                      {selected && <Check className="w-4 h-4 shrink-0" style={{ color: cat.color }} />}
                    </button>
                  );
                })}
              </div>
              {error && <p className="text-xs font-medium text-[#EF4444]">{error}</p>}
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <Flame className="w-5 h-5 text-[#F59E0B]" />
                <h2 className="text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  {isUr ? 'آغاز کے لیے عادتیں منتخب کریں' : 'Pick starter habits'}
                </h2>
              </div>
              <div className="space-y-2.5">
                {STARTER_TEMPLATES.map((tpl) => {
                  const cat = DEFAULT_CATEGORIES.find((c) => c.id === tpl.categoryId);
                  const active = selectedTemplateIds.includes(tpl.id);
                  const col = cat?.color ?? '#4F46E5';
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => toggleTemplate(tpl.id)}
                      aria-pressed={active}
                      className="w-full min-h-[56px] flex items-center gap-3 p-3.5 rounded-2xl border-2 text-start transition-all"
                      style={{
                        borderColor: active ? col : 'var(--border)',
                        backgroundColor: active ? hexToRgba(col, 0.1) : undefined,
                      }}
                    >
                      <span
                        className="w-9 h-9 rounded-xl flex items-center justify-center text-white shrink-0"
                        style={{ backgroundColor: col }}
                      >
                        <CategoryIcon name={cat?.icon ?? 'star'} className="w-4 h-4" />
                      </span>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                          {isUr ? tpl.titleUr : tpl.title}
                        </p>
                        <p className="text-xs text-[#64748B] dark:text-[#94A3B8] truncate">
                          {isUr ? tpl.notesUr : tpl.notes}
                        </p>
                      </div>
                      <span
                        className={`w-6 h-6 rounded-full flex items-center justify-center border-2 shrink-0 ${
                          active ? 'border-transparent text-white' : 'border-[#CBD5E1] dark:border-[#475569]'
                        }`}
                        style={{ backgroundColor: active ? col : undefined }}
                      >
                        {active && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                      </span>
                    </button>
                  );
                })}
              </div>
              <div>
                <label htmlFor="ob-custom-habit" className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1">
                  {isUr ? 'یا اپنی ایک عادت لکھیں' : 'Or add a custom starter habit'}
                </label>
                <input
                  id="ob-custom-habit"
                  type="text"
                  value={customHabitTitle}
                  onChange={(e) => setCustomHabitTitle(e.target.value)}
                  placeholder={isUr ? 'مثال: 10 صفحے کتاب پڑھنا' : 'e.g., Read 10 pages before sleep'}
                  className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-[#26314F] bg-[#F8FAFC] dark:bg-[#1A2440] px-3 text-sm"
                />
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <Target className="w-5 h-5 text-[#8B5CF6]" />
                <h2 className="text-lg font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                  {isUr ? 'اپنا پہلا ہدف لکھیں (اختیاری)' : 'Add your first goal (optional)'}
                </h2>
              </div>
              <div>
                <label htmlFor="ob-goal-title" className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1">
                  {isUr ? 'اس ماہ کا ایک اہم ہدف' : 'One meaningful goal for this month'}
                </label>
                <input
                  id="ob-goal-title"
                  type="text"
                  value={firstGoalTitle}
                  onChange={(e) => setFirstGoalTitle(e.target.value)}
                  placeholder={isUr ? 'مثال: روزانہ 30 منٹ چہل قدمی' : 'e.g., Walk 30 minutes 20 times this month'}
                  className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-[#26314F] bg-[#F8FAFC] dark:bg-[#1A2440] px-3 text-sm"
                />
              </div>
              <div>
                <label htmlFor="ob-goal-cat" className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1">
                  {isUr ? 'زمرہ' : 'Category'}
                </label>
                <select
                  id="ob-goal-cat"
                  value={firstGoalCategory}
                  onChange={(e) => setFirstGoalCategory(e.target.value)}
                  className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-[#26314F] bg-[#F8FAFC] dark:bg-[#1A2440] px-3 text-sm"
                >
                  {DEFAULT_CATEGORIES.filter((c) => selectedCats.includes(c.id)).map((c) => (
                    <option key={c.id} value={c.id}>
                      {isUr && c.nameUr ? c.nameUr : c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="ob-goal-why" className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8] mb-1">
                  {isUr ? 'یہ کیوں اہم ہے؟' : 'Why it matters'}
                </label>
                <textarea
                  id="ob-goal-why"
                  rows={2}
                  value={firstGoalWhy}
                  onChange={(e) => setFirstGoalWhy(e.target.value)}
                  placeholder={isUr ? 'ایک سادہ جملہ...' : 'One honest sentence to remind yourself...'}
                  className="w-full rounded-xl border border-[#E2E8F0] dark:border-[#26314F] bg-[#F8FAFC] dark:bg-[#1A2440] px-3 py-2 text-sm"
                />
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4 text-center py-2">
              <div
                className="mx-auto w-14 h-14 rounded-2xl text-white flex items-center justify-center shadow-lg"
                style={{ background: 'linear-gradient(135deg, #4F46E5 0%, #8B5CF6 100%)' }}
              >
                <Sparkles className="w-7 h-7" />
              </div>
              <h2 className="text-xl font-bold text-[#0F172A] dark:text-[#F1F5F9]">
                {isUr ? 'آپ تیار ہیں!' : 'You are all set!'}
              </h2>
              <p className="text-sm text-[#64748B] dark:text-[#94A3B8] max-w-md mx-auto">
                {isUr
                  ? 'خالی صفحے سے آغاز کریں یا نمونہ ڈیٹا کے ساتھ تمام سہولیات دیکھیں۔'
                  : 'Start with a clean fresh planner or explore with pre-loaded sample goals and habits (removable anytime in one tap).'}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => buildAndFinish('fresh')}
                  className="min-h-[52px] px-5 rounded-2xl text-white text-sm font-semibold shadow-md"
                  style={{ background: 'linear-gradient(135deg, #4F46E5 0%, #8B5CF6 100%)' }}
                >
                  {isUr ? 'نئے سرے سے شروع کریں' : 'Start fresh'}
                </button>
                <button
                  type="button"
                  onClick={() => buildAndFinish('sample')}
                  className="min-h-[52px] px-5 rounded-2xl border-2 border-[#E2E8F0] dark:border-[#26314F] text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9] hover:border-[#4F46E5]"
                >
                  {isUr ? 'نمونہ ڈیٹا کے ساتھ دیکھیں' : 'Explore with sample data'}
                </button>
              </div>
            </div>
          )}

          {/* Navigation Controls */}
          <div className="pt-3 border-t border-[#E2E8F0] dark:border-[#26314F] flex items-center justify-between gap-2">
            <button
              type="button"
              disabled={step === 0}
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              className="min-h-[44px] px-3.5 rounded-xl text-sm font-medium text-[#64748B] disabled:opacity-30 inline-flex items-center gap-1.5"
            >
              <ArrowLeft className="w-4 h-4" />
              {isUr ? 'پیچھے' : 'Back'}
            </button>
            {step < totalSteps - 1 && (
              <button
                type="button"
                onClick={() => {
                  if (canNext()) setStep((s) => Math.min(totalSteps - 1, s + 1));
                }}
                className="min-h-[44px] px-5 rounded-xl text-white text-sm font-semibold inline-flex items-center gap-1.5"
                style={{ background: 'linear-gradient(135deg, #4F46E5 0%, #8B5CF6 100%)' }}
              >
                {isUr ? 'آگے' : 'Next'}
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Developer Credit Footer */}
        <footer className="mt-6 text-center text-xs text-[#64748B] dark:text-[#94A3B8]">
          <DeveloperCredit onOfflineClick={onOfflineLinkClick} />
        </footer>
      </div>
    </div>
  );
};
