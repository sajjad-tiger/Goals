import React, { useState } from 'react';
import { Lock, LogOut } from 'lucide-react';
import { verifyPin } from '../lib/crypto';
import { DeveloperCredit } from './DeveloperCredit';

export const PinLockScreen: React.FC<{
  mode: 'pin' | 'goodbye';
  pinHash?: string;
  pinSalt?: string;
  userName?: string;
  onUnlock: () => void;
  onOfflineLinkClick: () => void;
}> = ({ mode, pinHash, pinSalt, userName, onUnlock, onOfflineLinkClick }) => {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === 'goodbye' || !pinHash || !pinSalt) {
      onUnlock();
      return;
    }
    setError('');
    const ok = await verifyPin(pin, pinHash, pinSalt);
    if (ok) {
      setPin('');
      onUnlock();
    } else {
      setError('Incorrect PIN. Please try again.');
      setPin('');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-between bg-[#F8FAFC] dark:bg-[#0B1020] p-6">
      <div />
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-xs rounded-2xl bg-white dark:bg-[#121A2E] border border-[#E2E8F0] dark:border-[#26314F] p-6 text-center shadow-lg"
      >
        <div
          className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl text-white"
          style={{
            background: 'linear-gradient(135deg, var(--brand) 0%, var(--brand-2) 100%)',
          }}
        >
          {mode === 'goodbye' ? (
            <LogOut className="w-5 h-5" aria-hidden="true" />
          ) : (
            <Lock className="w-5 h-5" aria-hidden="true" />
          )}
        </div>
        <h1 className="text-lg font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
          {mode === 'goodbye'
            ? `See you soon${userName ? `, ${userName}` : ''}`
            : 'Enter your PIN'}
        </h1>
        <p className="mt-1.5 text-xs text-[#64748B] dark:text-[#94A3B8] leading-relaxed">
          {mode === 'goodbye'
            ? 'Your data stays safely stored locally on this device. Nothing was deleted.'
            : 'Your goals stay locked locally on this device.'}
        </p>

        {mode === 'pin' && (
          <>
            <label htmlFor="unlock-pin-input" className="sr-only">
              PIN code
            </label>
            <input
              id="unlock-pin-input"
              type="password"
              inputMode="numeric"
              autoFocus
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 8))}
              placeholder="••••"
              className="mt-5 w-full min-h-[48px] rounded-xl border border-[#E2E8F0] dark:border-[#26314F] bg-[#F8FAFC] dark:bg-[#1A2440] text-center font-num text-xl tracking-[0.4em]"
            />
            {error && (
              <p className="mt-2 text-xs font-medium text-[#EF4444]">{error}</p>
            )}
          </>
        )}

        <button
          type="submit"
          className="mt-5 w-full min-h-[48px] rounded-xl text-white text-sm font-semibold"
          style={{
            background: 'linear-gradient(135deg, var(--brand) 0%, var(--brand-2) 100%)',
          }}
        >
          {mode === 'goodbye' ? 'Open Goals again' : 'Unlock'}
        </button>
      </form>
      <footer className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
        <DeveloperCredit onOfflineClick={onOfflineLinkClick} />
      </footer>
    </div>
  );
};
