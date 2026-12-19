import React, { useEffect, useState, useRef } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  BarChart3,
  BookOpen,
  ClipboardCheck,
  Copy,
  Database,
  Download,
  Edit3,
  FileSpreadsheet,
  FileText,
  Globe,
  HardDriveDownload,
  Info,
  Lock,
  LogOut,
  Plus,
  Printer,
  Quote,
  Share2,
  ShieldCheck,
  Smartphone,
  Star,
  StickyNote,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  APP_VERSION,
  AppData,
  AppSnapshot,
  Category,
  COLORBLIND_PALETTE,
  CustomQuote,
  Language,
  MessageTone,
  MotivationSituation,
  NavTab,
  QuoteSetId,
  ThemeMode,
} from '../types';
import {
  decryptBackupJson,
  EncryptedBackupEnvelope,
  encryptBackupJson,
  hashPin,
} from '../lib/crypto';
import { buildWhatsAppSummary } from '../lib/summary';
import {
  checkPersistentStorage,
  isValidAppData,
  requestPersistentStorage,
} from '../lib/db';
import { exportCsvFile, exportExcelFile, exportPdfReport } from '../lib/exports';
import { MOTIVATION_LIBRARY } from '../lib/motivation';
import { detectInAppBrowser, isBackupReminderDue } from '../lib/colorUtils';
import { generateId } from '../lib/date';
import { getTranslations } from '../lib/i18n';
import { CATEGORY_ICON_KEYS, CategoryIcon } from './CategoryIcon';
import { DeveloperCredit } from './DeveloperCredit';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface MoreScreenProps {
  data: AppData;
  todayKey: string;
  snapshots: AppSnapshot[];
  hasSample: boolean;
  onNavigate: (tab: NavTab) => void;
  onUpdateData: (updater: (prev: AppData) => AppData) => void;
  onReplaceData: (next: AppData, message: string) => void;
  onCreateSnapshot: () => Promise<void>;
  onRestoreSnapshot: (snap: AppSnapshot) => void;
  onClearSampleData: () => void;
  onResetAllData: () => void;
  onReplayOnboarding: () => void;
  onNotify: (msg: string) => void;
  onOfflineLinkClick: () => void;
  onLockNow: () => void;
  onSignOut: () => void;
  onDeleteCategoryWithReassign: (catId: string, reassignToId: string) => void;
  onDeleteNote: (noteId: string) => void;
}

function downloadBlob(content: string, filename: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export const MoreScreen: React.FC<MoreScreenProps> = ({
  data,
  todayKey,
  snapshots,
  hasSample,
  onNavigate,
  onUpdateData,
  onReplaceData,
  onCreateSnapshot,
  onRestoreSnapshot,
  onClearSampleData,
  onResetAllData,
  onReplayOnboarding,
  onNotify,
  onOfflineLinkClick,
  onLockNow,
  onSignOut,
  onDeleteCategoryWithReassign,
  onDeleteNote,
}) => {
  const lang = data.settings.language;
  const t = getTranslations(lang);
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);

  // Category CRUD state
  const [newCatName, setNewCatName] = useState('');
  const [newCatColor, setNewCatColor] = useState<string>(COLORBLIND_PALETTE[0]);
  const [newCatIcon, setNewCatIcon] = useState<string>('star');
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [editCatName, setEditCatName] = useState('');
  const [editCatColor, setEditCatColor] = useState('#4F46E5');
  const [editCatIcon, setEditCatIcon] = useState('star');
  const [deletingCatId, setDeletingCatId] = useState<string | null>(null);
  const [reassignTargetId, setReassignTargetId] = useState('');

  // Custom quotes CRUD state
  const [quoteText, setQuoteText] = useState('');
  const [quoteAuthor, setQuoteAuthor] = useState('');
  const [quoteSituation, setQuoteSituation] = useState<MotivationSituation>('start_day');
  const [editingQuoteId, setEditingQuoteId] = useState<string | null>(null);

  // Security / backup / guides state
  const [backupPassphrase, setBackupPassphrase] = useState('');
  const [pinInput, setPinInput] = useState('');
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [showDeployGuide, setShowDeployGuide] = useState(false);
  const [storageStatus, setStorageStatus] = useState<{ supported: boolean; persisted: boolean } | null>(null);

  const isInAppBrowser =
    typeof navigator !== 'undefined' && detectInAppBrowser(navigator.userAgent);

  useEffect(() => {
    checkPersistentStorage().then(setStorageStatus);
  }, []);

  // Backup reminder ONLY appears with real non-sample data AND >=14 days elapsed
  const backupDue = isBackupReminderDue(data, todayKey);
  const enabledSets = data.settings.enabledQuoteSets ?? ['built_in', 'public_domain', 'custom'];
  const favIds = data.settings.favoriteQuoteIds ?? [];
  const customQuotes = data.customQuotes ?? [];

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
        const dataUrl = canvas.toDataURL('image/jpeg', 0.8);
        onUpdateData((prev) => ({
          ...prev,
          profile: { ...prev.profile, photoDataUrl: dataUrl },
        }));
        onNotify('Profile photo saved locally.');
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  // Category CRUD handlers
  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newCatName.trim();
    if (!trimmed) {
      onNotify('Enter a category name.');
      return;
    }
    const cat: Category = {
      id: generateId('cat'),
      name: trimmed,
      color: newCatColor,
      icon: newCatIcon,
    };
    onUpdateData((prev) => ({ ...prev, categories: [...prev.categories, cat] }));
    setNewCatName('');
    onNotify(`Added category "${trimmed}".`);
  };

  const startEditCategory = (cat: Category) => {
    setEditingCatId(cat.id);
    setEditCatName(cat.name);
    setEditCatColor(cat.color);
    setEditCatIcon(cat.icon);
  };

  const saveEditCategory = () => {
    if (!editingCatId || !editCatName.trim()) return;
    onUpdateData((prev) => ({
      ...prev,
      categories: prev.categories.map((c) =>
        c.id === editingCatId
          ? { ...c, name: editCatName.trim(), color: editCatColor, icon: editCatIcon }
          : c
      ),
    }));
    setEditingCatId(null);
    onNotify('Category updated.');
  };

  const moveCategory = (idx: number, dir: -1 | 1) => {
    onUpdateData((prev) => {
      const next = [...prev.categories];
      const swap = idx + dir;
      if (swap < 0 || swap >= next.length) return prev;
      [next[idx], next[swap]] = [next[swap], next[idx]];
      return { ...prev, categories: next };
    });
  };

  const openDeleteCategory = (catId: string) => {
    const others = data.categories.filter((c) => c.id !== catId);
    if (others.length === 0) {
      onNotify('At least one category must remain.');
      return;
    }
    setDeletingCatId(catId);
    setReassignTargetId(others[0].id);
  };

  // Custom quotes CRUD
  const handleSaveQuote = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = quoteText.trim();
    if (!trimmed) {
      onNotify('Enter a motivational line first.');
      return;
    }
    if (editingQuoteId) {
      onUpdateData((prev) => ({
        ...prev,
        customQuotes: (prev.customQuotes ?? []).map((q) =>
          q.id === editingQuoteId
            ? { ...q, text: trimmed, author: quoteAuthor.trim() || undefined, situation: quoteSituation }
            : q
        ),
      }));
      onNotify('Quote updated.');
      setEditingQuoteId(null);
    } else {
      const newQ: CustomQuote = {
        id: generateId('cq'),
        text: trimmed,
        author: quoteAuthor.trim() || undefined,
        situation: quoteSituation,
        tone: data.settings.tone,
        createdAt: new Date().toISOString(),
      };
      onUpdateData((prev) => ({
        ...prev,
        customQuotes: [newQ, ...(prev.customQuotes ?? [])],
      }));
      onNotify('Added your motivational line.');
    }
    setQuoteText('');
    setQuoteAuthor('');
  };

  const toggleQuoteSet = (id: QuoteSetId) => {
    const next = enabledSets.includes(id)
      ? enabledSets.filter((s) => s !== id)
      : [...enabledSets, id];
    if (next.length === 0) {
      onNotify('Keep at least one quote set enabled.');
      return;
    }
    onUpdateData((prev) => ({
      ...prev,
      settings: { ...prev.settings, enabledQuoteSets: next },
    }));
  };

  const toggleFavoriteQuote = (id: string) => {
    const next = favIds.includes(id) ? favIds.filter((x) => x !== id) : [...favIds, id];
    onUpdateData((prev) => ({
      ...prev,
      settings: { ...prev.settings, favoriteQuoteIds: next },
    }));
  };

  const handleRequestPersist = async () => {
    const res = await requestPersistentStorage();
    setStorageStatus(res);
    onNotify(
      res.persisted
        ? 'Persistent storage is active!'
        : 'Browser did not grant persistent storage yet.'
    );
  };

  const handleRequestNotifications = async (enabled: boolean) => {
    if (!enabled) {
      onUpdateData((prev) => ({
        ...prev,
        settings: {
          ...prev.settings,
          reminders: { ...prev.settings.reminders, notificationsEnabled: false },
        },
      }));
      return;
    }
    if (typeof Notification === 'undefined') {
      onNotify('Browser notifications are not supported on this device.');
      return;
    }
    const perm = await Notification.requestPermission();
    if (perm === 'granted') {
      onUpdateData((prev) => ({
        ...prev,
        settings: {
          ...prev.settings,
          reminders: { ...prev.settings.reminders, notificationsEnabled: true },
        },
      }));
      onNotify('Reminders enabled.');
    } else {
      onNotify('Notification permission was not granted.');
    }
  };

  const handleExportJson = () => {
    downloadBlob(JSON.stringify(data, null, 2), `goals-backup-${todayKey}.json`, 'application/json');
    onUpdateData((prev) => ({
      ...prev,
      settings: { ...prev.settings, lastBackupAt: new Date().toISOString() },
    }));
    onNotify('JSON backup downloaded.');
  };

  const handleExportEncrypted = async () => {
    if (backupPassphrase.length < 4) {
      onNotify('Enter a passphrase (4+ chars) to encrypt your backup.');
      return;
    }
    try {
      const env = await encryptBackupJson(JSON.stringify(data), backupPassphrase);
      downloadBlob(
        JSON.stringify(env, null, 2),
        `goals-encrypted-${todayKey}.json`,
        'application/json'
      );
      setBackupPassphrase('');
      onUpdateData((prev) => ({
        ...prev,
        settings: { ...prev.settings, lastBackupAt: new Date().toISOString() },
      }));
      onNotify('Encrypted backup downloaded.');
    } catch {
      onNotify('Could not encrypt backup on this browser.');
    }
  };

  const handleRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const raw = await file.text();
      const parsed = JSON.parse(raw) as unknown;
      if (
        parsed &&
        typeof parsed === 'object' &&
        (parsed as EncryptedBackupEnvelope).format === 'goals-encrypted-backup'
      ) {
        if (!backupPassphrase) {
          onNotify('Enter the backup passphrase above before selecting the encrypted file.');
          return;
        }
        const plain = await decryptBackupJson(parsed as EncryptedBackupEnvelope, backupPassphrase);
        const restored = JSON.parse(plain) as unknown;
        if (!isValidAppData(restored)) throw new Error('Invalid');
        onReplaceData(restored, 'Encrypted backup restored.');
        setBackupPassphrase('');
      } else if (isValidAppData(parsed)) {
        onReplaceData(parsed, 'Backup restored successfully.');
      } else {
        onNotify('That file does not look like a valid Goals backup.');
      }
    } catch {
      onNotify('Could not read backup (check passphrase if encrypted).');
    } finally {
      e.target.value = '';
    }
  };

  const handleCopySummary = async () => {
    const text = buildWhatsAppSummary(data, 'daily', todayKey, lang);
    try {
      await navigator.clipboard.writeText(text);
      onNotify('WhatsApp-friendly summary copied!');
    } catch {
      onNotify('Could not access clipboard.');
    }
  };

  const handleShare = async () => {
    const text = buildWhatsAppSummary(data, 'daily', todayKey, lang);
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Goals Summary', text });
      } catch {
        // cancelled
      }
    } else {
      await handleCopySummary();
    }
  };

  const handleSetPin = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = pinInput.replace(/\D/g, '');
    if (cleaned.length < 4) {
      onNotify('PIN must be 4 to 8 digits.');
      return;
    }
    const { hash, salt } = await hashPin(cleaned);
    onUpdateData((prev) => ({
      ...prev,
      settings: { ...prev.settings, pinHash: hash, pinSalt: salt },
    }));
    setPinInput('');
    onNotify('PIN lock enabled on this device.');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#0F172A] dark:text-[#F1F5F9]">
          {t.nav.more}
        </h1>
        <p className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8]">
          {t.common.localOnlyNotice}
        </p>
      </div>

      {/* Quick Mobile Shortcuts */}
      <div className="grid grid-cols-2 gap-3 lg:hidden">
        <button
          type="button"
          onClick={() => onNavigate('review')}
          className="min-h-[64px] flex items-center gap-3 p-4 rounded-2xl bg-white dark:bg-[#121A2E] border border-[#E2E8F0] dark:border-[#26314F] text-start"
        >
          <ClipboardCheck className="w-5 h-5 text-[var(--brand)] shrink-0" />
          <span className="text-sm font-semibold">{t.nav.review}</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('insights')}
          className="min-h-[64px] flex items-center gap-3 p-4 rounded-2xl bg-white dark:bg-[#121A2E] border border-[#E2E8F0] dark:border-[#26314F] text-start"
        >
          <BarChart3 className="w-5 h-5 text-[var(--brand)] shrink-0" />
          <span className="text-sm font-semibold">{t.nav.insights}</span>
        </button>
      </div>

      {/* 14-day Backup Reminder (gated properly) */}
      {backupDue && (
        <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-[#FFFBEB] dark:bg-[#F59E0B]/10 border border-[#F59E0B]/30">
          <div className="flex items-start gap-2.5">
            <ShieldCheck className="w-5 h-5 text-[#D97706] shrink-0 mt-0.5" />
            <p className="text-xs sm:text-sm">{t.more.backupReminder}</p>
          </div>
          <button
            type="button"
            onClick={handleExportJson}
            className="min-h-[38px] px-3.5 rounded-xl bg-[#D97706] text-white text-xs font-semibold whitespace-nowrap"
          >
            Save JSON backup
          </button>
        </div>
      )}

      {/* In-app browser notice */}
      {isInAppBrowser && (
        <div className="flex items-start gap-2.5 p-4 rounded-2xl bg-[#FEF2F2] dark:bg-[#EF4444]/10 border border-[#EF4444]/30 text-xs sm:text-sm">
          <AlertTriangle className="w-5 h-5 text-[#EF4444] shrink-0 mt-0.5" />
          <p>
            You appear to be opening Goals inside an in-app browser. For full offline storage and home-screen installation, open this link in <strong>Chrome</strong> (Android) or <strong>Safari</strong> (iPhone).
          </p>
        </div>
      )}

      {/* Install PWA Card */}
      {!isInstalled && (
        <section className="rounded-2xl bg-white dark:bg-[#121A2E] border border-[#E2E8F0] dark:border-[#26314F] p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Smartphone className="w-5 h-5 text-[var(--brand)] shrink-0" />
            <div>
              <h2 className="text-sm font-semibold">{t.common.installApp}</h2>
              <p className="text-xs text-[#64748B]">Works offline from your Android or iPhone home screen.</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {isInstallable && (
              <button
                type="button"
                onClick={install}
                className="min-h-[42px] px-4 rounded-xl bg-[var(--brand)] text-white text-xs font-semibold"
              >
                {t.common.installApp}
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowIOSGuide((v) => !v)}
              className="min-h-[42px] px-3.5 rounded-xl border border-[#E2E8F0] dark:border-[#26314F] text-xs font-medium"
            >
              {isIOS ? 'Install instructions' : 'Android & iPhone guide'}
            </button>
          </div>
          {showIOSGuide && (
            <div className="w-full pt-3 border-t border-[#E2E8F0] dark:border-[#26314F] text-xs text-[#475569] dark:text-[#CBD5E1] grid sm:grid-cols-2 gap-3">
              <div>
                <p className="font-semibold mb-1">Android (Chrome)</p>
                <p>1. Tap the three-dot menu (⋮) in Chrome.</p>
                <p>2. Tap <strong>Install app</strong> or <strong>Add to Home screen</strong>.</p>
              </div>
              <div>
                <p className="font-semibold mb-1">iPhone / iPad (Safari)</p>
                <p>1. Tap the <strong>Share</strong> icon in Safari.</p>
                <p>2. Scroll down and tap <strong>Add to Home Screen</strong>.</p>
              </div>
            </div>
          )}
        </section>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Profile */}
        <section className="rounded-2xl bg-white dark:bg-[#121A2E] border border-[#E2E8F0] dark:border-[#26314F] p-5 space-y-4">
          <h2 className="text-sm font-semibold">{t.more.profile}</h2>
          <div className="flex items-center gap-4">
            <div className="h-14 w-14 rounded-2xl bg-[var(--brand-soft)] text-[var(--brand)] overflow-hidden flex items-center justify-center font-bold text-lg shrink-0">
              {data.profile.photoDataUrl ? (
                <img src={data.profile.photoDataUrl} alt="Profile" className="w-full h-full object-cover" />
              ) : (
                (data.profile.nickname || data.profile.name || 'G').charAt(0).toUpperCase()
              )}
            </div>
            <div className="flex items-center gap-2">
              <input ref={photoInputRef} type="file" accept="image/*" onChange={handlePhotoUpload} className="sr-only" />
              <button
                type="button"
                onClick={() => photoInputRef.current?.click()}
                className="min-h-[40px] px-3.5 rounded-xl border border-[#E2E8F0] dark:border-[#26314F] text-xs font-medium"
              >
                Choose photo
              </button>
              {data.profile.photoDataUrl && (
                <button
                  type="button"
                  onClick={() =>
                    onUpdateData((prev) => ({
                      ...prev,
                      profile: { ...prev.profile, photoDataUrl: '' },
                    }))
                  }
                  className="min-h-[40px] px-3 rounded-xl text-xs text-[#EF4444]"
                >
                  Remove
                </button>
              )}
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="prof-name" className="block text-xs text-[#64748B] mb-1">
                Name (optional)
              </label>
              <input
                id="prof-name"
                type="text"
                value={data.profile.name}
                onChange={(e) =>
                  onUpdateData((prev) => ({ ...prev, profile: { ...prev.profile, name: e.target.value } }))
                }
                placeholder="Your name"
                className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-[#26314F] bg-[#F8FAFC] dark:bg-[#1A2440] px-3 text-sm"
              />
            </div>
            <div>
              <label htmlFor="prof-nick" className="block text-xs text-[#64748B] mb-1">
                Nickname (greetings)
              </label>
              <input
                id="prof-nick"
                type="text"
                value={data.profile.nickname}
                onChange={(e) =>
                  onUpdateData((prev) => ({ ...prev, profile: { ...prev.profile, nickname: e.target.value } }))
                }
                placeholder="Optional"
                className="w-full min-h-[44px] rounded-xl border border-[#E2E8F0] dark:border-[#26314F] bg-[#F8FAFC] dark:bg-[#1A2440] px-3 text-sm"
              />
            </div>
          </div>
        </section>

        {/* Language, Theme, Accent & Reduce Motion */}
        <section className="rounded-2xl bg-white dark:bg-[#121A2E] border border-[#E2E8F0] dark:border-[#26314F] p-5 space-y-4">
          <h2 className="text-sm font-semibold flex items-center gap-2">
            <Globe className="w-4 h-4 text-[var(--brand)]" />
            {t.more.language} & {t.more.theme}
          </h2>
          <div className="grid grid-cols-2 gap-2">
            {([
              { id: 'en', label: 'English (LTR)' },
              { id: 'ur', label: 'اردو (RTL)' },
            ] as Array<{ id: Language; label: string }>).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() =>
                  onUpdateData((prev) => ({
                    ...prev,
                    settings: { ...prev.settings, language: opt.id },
                  }))
                }
                className={`min-h-[42px] rounded-xl border text-sm font-semibold ${
                  data.settings.language === opt.id
                    ? 'bg-[var(--brand-soft)] border-[var(--brand)] text-[var(--brand)]'
                    : 'border-[#E2E8F0] dark:border-[#26314F]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-3 gap-2">
            {(['system', 'light', 'dark'] as ThemeMode[]).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() =>
                  onUpdateData((prev) => ({ ...prev, settings: { ...prev.settings, theme: mode } }))
                }
                className={`min-h-[40px] rounded-xl border text-xs font-semibold capitalize ${
                  data.settings.theme === mode
                    ? 'bg-[var(--brand)] border-[var(--brand)] text-white'
                    : 'border-[#E2E8F0] dark:border-[#26314F]'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            {COLORBLIND_PALETTE.map((hex) => (
              <button
                key={hex}
                type="button"
                aria-label={`Select accent color ${hex}`}
                onClick={() =>
                  onUpdateData((prev) => ({
                    ...prev,
                    settings: { ...prev.settings, accentColor: hex },
                  }))
                }
                className={`w-7 h-7 rounded-full border-2 transition-transform ${
                  data.settings.accentColor === hex ? 'border-[#0F172A] dark:border-white scale-110' : 'border-transparent'
                }`}
                style={{ backgroundColor: hex }}
              />
            ))}
          </div>
          <label className="flex items-center justify-between text-sm cursor-pointer">
            <span>Reduce motion (skip confetti & animations)</span>
            <input
              type="checkbox"
              checked={Boolean(data.settings.reduceMotion)}
              onChange={(e) =>
                onUpdateData((prev) => ({
                  ...prev,
                  settings: { ...prev.settings, reduceMotion: e.target.checked },
                }))
              }
              className="w-5 h-5 accent-[var(--brand)]"
            />
          </label>
        </section>

        {/* Motivation & Reminders */}
        <section className="rounded-2xl bg-white dark:bg-[#121A2E] border border-[#E2E8F0] dark:border-[#26314F] p-5 space-y-4">
          <h2 className="text-sm font-semibold">{t.more.motivation}</h2>
          <label className="flex items-center justify-between text-sm cursor-pointer">
            <span>Show motivational lines</span>
            <input
              type="checkbox"
              checked={data.settings.showMotivation}
              onChange={(e) =>
                onUpdateData((prev) => ({
                  ...prev,
                  settings: { ...prev.settings, showMotivation: e.target.checked },
                }))
              }
              className="w-5 h-5 accent-[var(--brand)]"
            />
          </label>
          <label className="flex items-center justify-between text-sm cursor-pointer">
            <span>Show daily quote widget on Today</span>
            <input
              type="checkbox"
              checked={data.settings.showDailyQuoteWidget ?? true}
              onChange={(e) =>
                onUpdateData((prev) => ({
                  ...prev,
                  settings: { ...prev.settings, showDailyQuoteWidget: e.target.checked },
                }))
              }
              className="w-5 h-5 accent-[var(--brand)]"
            />
          </label>
          <div className="grid grid-cols-3 gap-2">
            {(['friendly', 'motivating', 'minimal'] as MessageTone[]).map((tone) => (
              <button
                key={tone}
                type="button"
                onClick={() =>
                  onUpdateData((prev) => ({ ...prev, settings: { ...prev.settings, tone } }))
                }
                className={`min-h-[38px] rounded-xl border text-xs font-semibold capitalize ${
                  data.settings.tone === tone
                    ? 'bg-[var(--brand-soft)] border-[var(--brand)] text-[var(--brand)]'
                    : 'border-[#E2E8F0] dark:border-[#26314F]'
                }`}
              >
                {tone}
              </button>
            ))}
          </div>
          <div>
            <label htmlFor="daily-limit" className="block text-xs text-[#64748B] mb-1">
              Recommended daily task limit ({data.settings.dailyTaskLimit})
            </label>
            <input
              id="daily-limit"
              type="range"
              min={3}
              max={12}
              value={data.settings.dailyTaskLimit}
              onChange={(e) =>
                onUpdateData((prev) => ({
                  ...prev,
                  settings: { ...prev.settings, dailyTaskLimit: Number(e.target.value) },
                }))
              }
              className="w-full accent-[var(--brand)]"
            />
          </div>
        </section>

        {/* Reminders */}
        <section className="rounded-2xl bg-white dark:bg-[#121A2E] border border-[#E2E8F0] dark:border-[#26314F] p-5 space-y-4">
          <h2 className="text-sm font-semibold">{t.more.reminders}</h2>
          <label className="flex items-center justify-between text-sm cursor-pointer">
            <span>Browser notifications</span>
            <input
              type="checkbox"
              checked={data.settings.reminders.notificationsEnabled}
              onChange={(e) => handleRequestNotifications(e.target.checked)}
              className="w-5 h-5 accent-[var(--brand)]"
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="rem-morning" className="block text-xs text-[#64748B] mb-1">
                Morning check-in
              </label>
              <input
                id="rem-morning"
                type="time"
                value={data.settings.reminders.morningCheckInTime}
                onChange={(e) =>
                  onUpdateData((prev) => ({
                    ...prev,
                    settings: {
                      ...prev.settings,
                      reminders: { ...prev.settings.reminders, morningCheckInTime: e.target.value },
                    },
                  }))
                }
                className="w-full min-h-[42px] rounded-xl border border-[#E2E8F0] dark:border-[#26314F] bg-[#F8FAFC] dark:bg-[#1A2440] px-3 text-sm font-num"
              />
            </div>
            <div>
              <label htmlFor="rem-evening" className="block text-xs text-[#64748B] mb-1">
                Evening review
              </label>
              <input
                id="rem-evening"
                type="time"
                value={data.settings.reminders.eveningReviewTime}
                onChange={(e) =>
                  onUpdateData((prev) => ({
                    ...prev,
                    settings: {
                      ...prev.settings,
                      reminders: { ...prev.settings.reminders, eveningReviewTime: e.target.value },
                    },
                  }))
                }
                className="w-full min-h-[42px] rounded-xl border border-[#E2E8F0] dark:border-[#26314F] bg-[#F8FAFC] dark:bg-[#1A2440] px-3 text-sm font-num"
              />
            </div>
          </div>
          <p className="text-[11px] text-[#64748B]">
            No server is used — notifications fire while Goals is open in your browser.
          </p>
        </section>

        {/* Full Categories Manager (add, rename, color/icon, reorder, delete with reassignment) */}
        <section className="lg:col-span-2 rounded-2xl bg-white dark:bg-[#121A2E] border border-[#E2E8F0] dark:border-[#26314F] p-5 space-y-4">
          <h2 className="text-sm font-semibold">{t.more.categories}</h2>
          <div className="space-y-2">
            {data.categories.map((cat, idx) => (
              <div
                key={cat.id}
                className="flex flex-wrap items-center gap-2 p-2.5 rounded-xl bg-[#F8FAFC] dark:bg-[#1A2440] border border-[#E2E8F0] dark:border-[#26314F]"
              >
                {editingCatId === cat.id ? (
                  <div className="flex flex-wrap items-center gap-2 flex-1">
                    <input
                      type="text"
                      value={editCatName}
                      onChange={(e) => setEditCatName(e.target.value)}
                      className="min-h-[36px] rounded-lg border border-[#E2E8F0] dark:border-[#26314F] bg-white dark:bg-[#121A2E] px-2.5 text-xs flex-1 min-w-[120px]"
                    />
                    <select
                      value={editCatIcon}
                      onChange={(e) => setEditCatIcon(e.target.value)}
                      className="min-h-[36px] rounded-lg border border-[#E2E8F0] dark:border-[#26314F] bg-white dark:bg-[#121A2E] px-2 text-xs"
                    >
                      {CATEGORY_ICON_KEYS.map((k) => (
                        <option key={k} value={k}>
                          {k}
                        </option>
                      ))}
                    </select>
                    <input
                      type="color"
                      aria-label="Category color picker"
                      value={editCatColor}
                      onChange={(e) => setEditCatColor(e.target.value)}
                      className="w-9 h-9 rounded-lg border-0 cursor-pointer"
                    />
                    <button
                      type="button"
                      onClick={saveEditCategory}
                      className="min-h-[36px] px-3 rounded-lg bg-[var(--brand)] text-white text-xs font-semibold"
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingCatId(null)}
                      className="text-xs text-[#64748B] px-2"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <>
                    <span
                      className="w-8 h-8 rounded-xl flex items-center justify-center text-white shrink-0"
                      style={{ backgroundColor: cat.color }}
                    >
                      <CategoryIcon name={cat.icon} className="w-4 h-4" />
                    </span>
                    <span className="text-sm font-semibold flex-1 min-w-[100px]">
                      {lang === 'ur' && cat.nameUr ? cat.nameUr : cat.name}
                    </span>
                    <button
                      type="button"
                      disabled={idx === 0}
                      aria-label={`Move ${cat.name} up`}
                      onClick={() => moveCategory(idx, -1)}
                      className="p-2 text-[#64748B] disabled:opacity-30"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === data.categories.length - 1}
                      aria-label={`Move ${cat.name} down`}
                      onClick={() => moveCategory(idx, 1)}
                      className="p-2 text-[#64748B] disabled:opacity-30"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Edit category ${cat.name}`}
                      onClick={() => startEditCategory(cat)}
                      className="p-2 text-[#64748B] hover:text-[var(--brand)]"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    {data.categories.length > 1 && (
                      <button
                        type="button"
                        aria-label={`Delete category ${cat.name}`}
                        onClick={() => openDeleteCategory(cat.id)}
                        className="p-2 text-[#64748B] hover:text-[#EF4444]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </>
                )}
              </div>
            ))}
          </div>

          {deletingCatId && (
            <div className="p-3.5 rounded-xl bg-[#FEF2F2] dark:bg-[#EF4444]/10 border border-[#EF4444]/30 flex flex-wrap items-center gap-2.5 text-xs">
              <span className="font-semibold">Move items using this category to:</span>
              <select
                value={reassignTargetId}
                onChange={(e) => setReassignTargetId(e.target.value)}
                className="min-h-[36px] rounded-lg border border-[#E2E8F0] dark:border-[#26314F] bg-white dark:bg-[#121A2E] px-2"
              >
                {data.categories
                  .filter((c) => c.id !== deletingCatId)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
              </select>
              <button
                type="button"
                onClick={() => {
                  onDeleteCategoryWithReassign(deletingCatId, reassignTargetId);
                  setDeletingCatId(null);
                }}
                className="min-h-[36px] px-3 rounded-lg bg-[#EF4444] text-white font-semibold"
              >
                Delete & reassign
              </button>
              <button
                type="button"
                onClick={() => setDeletingCatId(null)}
                className="text-[#64748B] px-2"
              >
                Cancel
              </button>
            </div>
          )}

          <form onSubmit={handleAddCategory} className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-[#E2E8F0] dark:border-[#26314F]">
            <input
              type="text"
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
              placeholder="New category name"
              className="flex-1 min-w-[160px] min-h-[42px] rounded-xl border border-[#E2E8F0] dark:border-[#26314F] bg-[#F8FAFC] dark:bg-[#1A2440] px-3 text-sm"
            />
            <select
              aria-label="Category icon"
              value={newCatIcon}
              onChange={(e) => setNewCatIcon(e.target.value)}
              className="min-h-[42px] rounded-xl border border-[#E2E8F0] dark:border-[#26314F] bg-[#F8FAFC] dark:bg-[#1A2440] px-2.5 text-xs"
            >
              {CATEGORY_ICON_KEYS.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
            <input
              type="color"
              aria-label="Pick custom category color"
              value={newCatColor}
              onChange={(e) => setNewCatColor(e.target.value)}
              className="w-10 h-10 rounded-xl cursor-pointer border-0"
            />
            <button
              type="submit"
              className="min-h-[42px] px-4 rounded-xl bg-[var(--brand)] text-white text-xs font-semibold inline-flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              {t.common.add}
            </button>
          </form>
        </section>

        {/* Quotes & Motivational Lines Manager */}
        <section className="lg:col-span-2 rounded-2xl bg-white dark:bg-[#121A2E] border border-[#E2E8F0] dark:border-[#26314F] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold flex items-center gap-2">
              <Quote className="w-4 h-4 text-[#8B5CF6]" />
              Quotes & motivational lines ({customQuotes.length} custom · {favIds.length} favorites)
            </h2>
            <div className="flex flex-wrap gap-2 text-xs">
              {([
                { id: 'built_in', label: 'Built-in (108)' },
                { id: 'public_domain', label: 'Classics (6)' },
                { id: 'custom', label: 'My lines' },
              ] as Array<{ id: QuoteSetId; label: string }>).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => toggleQuoteSet(s.id)}
                  className={`min-h-[32px] px-2.5 rounded-lg border font-medium ${
                    enabledSets.includes(s.id)
                      ? 'bg-[var(--brand-soft)] border-[var(--brand)] text-[var(--brand)]'
                      : 'border-[#E2E8F0] dark:border-[#26314F] text-[#64748B]'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleSaveQuote} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            <input
              type="text"
              value={quoteText}
              onChange={(e) => setQuoteText(e.target.value)}
              placeholder="Write your own encouraging line..."
              className="sm:col-span-6 min-h-[42px] rounded-xl border border-[#E2E8F0] dark:border-[#26314F] bg-[#F8FAFC] dark:bg-[#1A2440] px-3 text-sm"
            />
            <input
              type="text"
              value={quoteAuthor}
              onChange={(e) => setQuoteAuthor(e.target.value)}
              placeholder="Author (optional)"
              className="sm:col-span-2 min-h-[42px] rounded-xl border border-[#E2E8F0] dark:border-[#26314F] bg-[#F8FAFC] dark:bg-[#1A2440] px-3 text-sm"
            />
            <select
              aria-label="Quote situation"
              value={quoteSituation}
              onChange={(e) => setQuoteSituation(e.target.value as MotivationSituation)}
              className="sm:col-span-2 min-h-[42px] rounded-xl border border-[#E2E8F0] dark:border-[#26314F] bg-[#F8FAFC] dark:bg-[#1A2440] px-2 text-xs"
            >
              <option value="start_day">Start day</option>
              <option value="finish_task">Finish task</option>
              <option value="streak">Streak</option>
              <option value="missed_day">Missed day</option>
              <option value="finish_goal">Finish goal</option>
              <option value="weekly_review">Weekly review</option>
            </select>
            <button
              type="submit"
              className="sm:col-span-2 min-h-[42px] px-4 rounded-xl bg-[var(--brand)] text-white text-xs font-semibold"
            >
              {editingQuoteId ? 'Update' : 'Add line'}
            </button>
          </form>

          {customQuotes.length > 0 && (
            <ul className="space-y-1.5 max-h-48 overflow-y-auto">
              {customQuotes.map((cq) => {
                const isFav = favIds.includes(cq.id);
                return (
                  <li
                    key={cq.id}
                    className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#F8FAFC] dark:bg-[#1A2440] text-xs"
                  >
                    <button
                      type="button"
                      onClick={() => toggleFavoriteQuote(cq.id)}
                      aria-label="Toggle favorite quote"
                      className={isFav ? 'text-[#F59E0B]' : 'text-[#94A3B8]'}
                    >
                      <Star className="w-4 h-4" fill={isFav ? 'currentColor' : 'none'} />
                    </button>
                    <span className="flex-1 truncate">
                      “{cq.text}”{cq.author ? ` — ${cq.author}` : ''}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingQuoteId(cq.id);
                        setQuoteText(cq.text);
                        setQuoteAuthor(cq.author ?? '');
                        setQuoteSituation(cq.situation);
                      }}
                      className="p-1 text-[#64748B] hover:text-[var(--brand)]"
                      aria-label="Edit custom quote"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateData((prev) => ({
                          ...prev,
                          customQuotes: (prev.customQuotes ?? []).filter((x) => x.id !== cq.id),
                        }))
                      }
                      className="p-1 text-[#64748B] hover:text-[#EF4444]"
                      aria-label="Delete custom quote"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          {favIds.length > 0 && (
            <div className="pt-2 border-t border-[#E2E8F0] dark:border-[#26314F]">
              <p className="text-[11px] font-semibold text-[#64748B] mb-1.5">Saved favorites</p>
              <div className="flex flex-wrap gap-1.5">
                {favIds.map((fid) => {
                  const found =
                    MOTIVATION_LIBRARY.find((m) => m.id === fid)?.en ??
                    customQuotes.find((c) => c.id === fid)?.text;
                  if (!found) return null;
                  return (
                    <span
                      key={fid}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FFFBEB] dark:bg-[#F59E0B]/15 text-[11px] text-[#92400E] dark:text-[#FCD34D]"
                    >
                      <Star className="w-3 h-3" fill="currentColor" />
                      <span className="max-w-[200px] truncate">{found}</span>
                    </span>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* Quick Notes */}
        {(data.quickNotes ?? []).length > 0 && (
          <section className="lg:col-span-2 rounded-2xl bg-white dark:bg-[#121A2E] border border-[#E2E8F0] dark:border-[#26314F] p-5 space-y-3">
            <h2 className="text-sm font-semibold flex items-center gap-2">
              <StickyNote className="w-4 h-4 text-[#F59E0B]" />
              Quick notes ({(data.quickNotes ?? []).length})
            </h2>
            <ul className="space-y-2">
              {(data.quickNotes ?? []).map((n) => (
                <li
                  key={n.id}
                  className="flex items-start justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-[#FFFBEB] dark:bg-[#F59E0B]/10 text-xs"
                >
                  <span className="whitespace-pre-wrap flex-1">{n.text}</span>
                  <button
                    type="button"
                    onClick={() => onDeleteNote(n.id)}
                    aria-label="Delete note"
                    className="text-[#64748B] hover:text-[#EF4444]"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Export & Share */}
        <section className="rounded-2xl bg-white dark:bg-[#121A2E] border border-[#E2E8F0] dark:border-[#26314F] p-5 space-y-3">
          <h2 className="text-sm font-semibold">{t.more.export}</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            <button
              type="button"
              onClick={handleCopySummary}
              className="min-h-[42px] px-3 rounded-xl border border-[#E2E8F0] dark:border-[#26314F] text-xs font-semibold inline-flex items-center justify-center gap-1.5"
            >
              <Copy className="w-3.5 h-3.5 text-[var(--brand)]" />
              Summary
            </button>
            <button
              type="button"
              onClick={handleShare}
              className="min-h-[42px] px-3 rounded-xl border border-[#E2E8F0] dark:border-[#26314F] text-xs font-semibold inline-flex items-center justify-center gap-1.5"
            >
              <Share2 className="w-3.5 h-3.5 text-[var(--brand)]" />
              Share
            </button>
            <button
              type="button"
              onClick={() => {
                exportCsvFile(data, todayKey);
                onNotify('CSV exported (import-safe).');
              }}
              className="min-h-[42px] px-3 rounded-xl border border-[#E2E8F0] dark:border-[#26314F] text-xs font-semibold inline-flex items-center justify-center gap-1.5"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-[#10B981]" />
              CSV
            </button>
            <button
              type="button"
              onClick={() => {
                exportExcelFile(data, todayKey);
                onNotify('Excel (.xlsx) downloaded.');
              }}
              className="min-h-[42px] px-3 rounded-xl border border-[#E2E8F0] dark:border-[#26314F] text-xs font-semibold inline-flex items-center justify-center gap-1.5"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-[#0EA5E9]" />
              Excel .xlsx
            </button>
            <button
              type="button"
              onClick={() => {
                exportPdfReport(data, todayKey);
                onNotify('PDF report downloaded.');
              }}
              className="min-h-[42px] px-3 rounded-xl border border-[#E2E8F0] dark:border-[#26314F] text-xs font-semibold inline-flex items-center justify-center gap-1.5"
            >
              <FileText className="w-3.5 h-3.5 text-[#EF4444]" />
              PDF
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="min-h-[42px] px-3 rounded-xl border border-[#E2E8F0] dark:border-[#26314F] text-xs font-semibold inline-flex items-center justify-center gap-1.5"
            >
              <Printer className="w-3.5 h-3.5" />
              Print
            </button>
          </div>
        </section>

        {/* Lock & Sign out */}
        <section className="rounded-2xl bg-white dark:bg-[#121A2E] border border-[#E2E8F0] dark:border-[#26314F] p-5 space-y-3">
          <h2 className="text-sm font-semibold flex items-center gap-2">
            <Lock className="w-4 h-4 text-[var(--brand)]" />
            {t.more.lock} & Session
          </h2>
          {data.settings.pinHash ? (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onLockNow}
                className="min-h-[42px] px-4 rounded-xl bg-[var(--brand)] text-white text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <Lock className="w-3.5 h-3.5" />
                Lock app
              </button>
              <button
                type="button"
                onClick={() =>
                  onUpdateData((prev) => ({
                    ...prev,
                    settings: { ...prev.settings, pinHash: undefined, pinSalt: undefined },
                  }))
                }
                className="min-h-[42px] px-4 rounded-xl border border-[#E2E8F0] dark:border-[#26314F] text-xs font-medium text-[#EF4444]"
              >
                Remove PIN
              </button>
            </div>
          ) : (
            <form onSubmit={handleSetPin} className="flex gap-2">
              <input
                type="password"
                inputMode="numeric"
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value.replace(/\D/g, '').slice(0, 8))}
                placeholder="Set 4–8 digit PIN"
                className="flex-1 min-h-[42px] rounded-xl border border-[#E2E8F0] dark:border-[#26314F] bg-[#F8FAFC] dark:bg-[#1A2440] px-3 text-sm font-num"
              />
              <button
                type="submit"
                className="min-h-[42px] px-4 rounded-xl bg-[var(--brand)] text-white text-xs font-semibold"
              >
                Enable PIN
              </button>
            </form>
          )}
          <div className="pt-2 border-t border-[#E2E8F0] dark:border-[#26314F] flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px] text-[#64748B]">Sign out shows a goodbye screen without deleting local data.</p>
            <button
              type="button"
              onClick={onSignOut}
              className="min-h-[38px] px-3.5 rounded-xl border border-[#E2E8F0] dark:border-[#26314F] text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign out
            </button>
          </div>
        </section>

        {/* Backup & Restore */}
        <section className="lg:col-span-2 rounded-2xl bg-white dark:bg-[#121A2E] border border-[#E2E8F0] dark:border-[#26314F] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold">{t.more.backup}</h2>
            <span className="text-xs text-[#64748B]">
              Last backup:{' '}
              {data.settings.lastBackupAt
                ? new Date(data.settings.lastBackupAt).toLocaleDateString()
                : 'Never'}
            </span>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={handleExportJson}
              className="min-h-[42px] px-4 rounded-xl border border-[#E2E8F0] dark:border-[#26314F] text-xs font-semibold inline-flex items-center gap-2"
            >
              <Download className="w-4 h-4" />
              Download JSON
            </button>
            <input ref={fileInputRef} type="file" accept="application/json,.json" onChange={handleRestoreFile} className="sr-only" />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="min-h-[42px] px-4 rounded-xl border border-[#E2E8F0] dark:border-[#26314F] text-xs font-semibold inline-flex items-center gap-2"
            >
              <Upload className="w-4 h-4" />
              Restore JSON
            </button>
            <button
              type="button"
              onClick={onCreateSnapshot}
              className="min-h-[42px] px-4 rounded-xl border border-[#E2E8F0] dark:border-[#26314F] text-xs font-semibold inline-flex items-center gap-2"
            >
              <HardDriveDownload className="w-4 h-4" />
              Save local snapshot
            </button>
          </div>

          <div className="flex flex-wrap gap-2 pt-2 border-t border-[#E2E8F0] dark:border-[#26314F]">
            <input
              type="password"
              value={backupPassphrase}
              onChange={(e) => setBackupPassphrase(e.target.value)}
              placeholder="Passphrase for encrypted backup (AES-256)"
              className="flex-1 min-w-[220px] min-h-[42px] rounded-xl border border-[#E2E8F0] dark:border-[#26314F] bg-[#F8FAFC] dark:bg-[#1A2440] px-3 text-sm"
            />
            <button
              type="button"
              onClick={handleExportEncrypted}
              className="min-h-[42px] px-4 rounded-xl bg-[var(--brand)] text-white text-xs font-semibold"
            >
              Download encrypted
            </button>
          </div>

          {snapshots.length > 0 && (
            <div className="pt-2 border-t border-[#E2E8F0] dark:border-[#26314F] space-y-2">
              <p className="text-xs font-semibold text-[#64748B]">Local snapshots ({snapshots.length})</p>
              <ul className="space-y-1.5 max-h-40 overflow-y-auto">
                {snapshots.map((snap) => (
                  <li key={snap.id} className="flex items-center justify-between gap-2 text-xs px-3 py-2 rounded-xl bg-[#F8FAFC] dark:bg-[#1A2440]">
                    <span className="truncate">
                      <span className="font-num">{new Date(snap.createdAt).toLocaleString()}</span> · {snap.summary}
                    </span>
                    <button
                      type="button"
                      onClick={() => onRestoreSnapshot(snap)}
                      className="text-[var(--brand)] font-semibold shrink-0 px-2 py-1"
                    >
                      Restore
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2.5 pt-3 border-t border-[#E2E8F0] dark:border-[#26314F]">
            <button
              type="button"
              onClick={onReplayOnboarding}
              className="min-h-[40px] px-3.5 rounded-xl border border-[#E2E8F0] dark:border-[#26314F] text-xs font-semibold"
            >
              Replay welcome setup
            </button>
            {hasSample && (
              <button
                type="button"
                onClick={onClearSampleData}
                className="min-h-[40px] px-3.5 rounded-xl bg-[var(--brand-soft)] text-[var(--brand)] text-xs font-semibold"
              >
                {t.today.clearSampleBtn}
              </button>
            )}
            {!showResetConfirm ? (
              <button
                type="button"
                onClick={() => setShowResetConfirm(true)}
                className="min-h-[40px] px-3.5 rounded-xl border border-[#EF4444]/40 text-[#EF4444] text-xs font-semibold"
              >
                Erase all local data
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onResetAllData();
                    setShowResetConfirm(false);
                  }}
                  className="min-h-[40px] px-3.5 rounded-xl bg-[#EF4444] text-white text-xs font-semibold"
                >
                  Confirm erase
                </button>
                <button type="button" onClick={() => setShowResetConfirm(false)} className="text-xs text-[#64748B] px-2">
                  Cancel
                </button>
              </div>
            )}
          </div>
        </section>

        {/* About & Persistent Storage Status */}
        <section className="lg:col-span-2 rounded-2xl bg-white dark:bg-[#121A2E] border border-[#E2E8F0] dark:border-[#26314F] p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold flex items-center gap-2">
              <Info className="w-4 h-4 text-[var(--brand)]" />
              About {t.appName}
            </h2>
            <span className="font-num text-xs px-2.5 py-1 rounded-full bg-[var(--brand-soft)] text-[var(--brand)] font-semibold">
              v{APP_VERSION}
            </span>
          </div>
          <p className="text-sm text-[#475569] dark:text-[#CBD5E1]">
            Your data stays strictly on this device in local IndexedDB storage. Free forever — no accounts, no cloud, no ads, no subscriptions.
          </p>
          <p className="text-sm font-medium text-[#0F172A] dark:text-[#F1F5F9]">
            <DeveloperCredit onOfflineClick={onOfflineLinkClick} />
          </p>
          <div className="pt-2 border-t border-[#E2E8F0] dark:border-[#26314F] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-[#64748B]">
              <Database className="w-4 h-4 text-[#10B981]" />
              <span>
                Persistent storage:{' '}
                <strong>
                  {storageStatus === null
                    ? 'Checking...'
                    : !storageStatus.supported
                      ? 'Not supported in this browser'
                      : storageStatus.persisted
                        ? 'Active (protected from eviction)'
                        : 'Not granted yet'}
                </strong>
              </span>
            </div>
            {storageStatus?.supported && !storageStatus.persisted && (
              <button
                type="button"
                onClick={handleRequestPersist}
                className="min-h-[36px] px-3 rounded-xl bg-[#10B981] text-white text-xs font-semibold"
              >
                Enable persistent storage
              </button>
            )}
          </div>
        </section>

        {/* GitHub Pages Deployment Guide */}
        <section className="lg:col-span-2 rounded-2xl bg-white dark:bg-[#121A2E] border border-[#E2E8F0] dark:border-[#26314F] p-5">
          <button
            type="button"
            onClick={() => setShowDeployGuide((v) => !v)}
            className="w-full flex items-center justify-between text-sm font-semibold"
          >
            <span className="inline-flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[var(--brand)]" />
              {t.more.githubGuide}
            </span>
            <span className="text-xs text-[var(--brand)]">{showDeployGuide ? 'Hide' : 'Show'}</span>
          </button>
          {showDeployGuide && (
            <div className="mt-4 pt-4 border-t border-[#E2E8F0] dark:border-[#26314F] text-xs text-[#475569] dark:text-[#CBD5E1] space-y-2 leading-relaxed">
              <p>
                Built with relative paths (<code className="font-num">base: &apos;./&apos;</code>) so it works on any GitHub Pages sub-folder.
              </p>
              <ol className="list-decimal ps-5 space-y-1">
                <li>Push this project to GitHub.</li>
                <li>Run <code className="font-num">npm run build</code> — output goes to <code className="font-num">dist/</code>.</li>
                <li>Deploy <code className="font-num">dist/</code> via GitHub Pages (Actions).</li>
                <li>Open on Android Chrome or iPhone Safari and install to home screen.</li>
              </ol>
              <p className="pt-1">
                <DeveloperCredit onOfflineClick={onOfflineLinkClick} />
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
