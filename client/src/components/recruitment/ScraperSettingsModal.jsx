import React, { useEffect, useState } from 'react';
import { Check, KeyRound, RefreshCw, X } from 'lucide-react';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { recruitmentService } from '../../services/recruitmentService';
import { toast } from 'sonner';

export function ScraperSettingsModal({ isOpen, onClose }) {
  const [status, setStatus] = useState({
    scraperSource: 'none',
    hasScraperAccount: false,
    maskedScraperEmail: '',
    groqSource: 'none',
    hasGroqKey: false,
    maskedGroqKey: '',
  });
  const [scraperEmail, setScraperEmail] = useState('');
  const [scraperPassword, setScraperPassword] = useState('');
  const [groqApiKey, setGroqApiKey] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    recruitmentService.getScraperSettings().then((res) => {
      if (res) setStatus(res);
    });
  }, [isOpen]);

  if (!isOpen) return null;

  const hasInput = Boolean(scraperEmail.trim() || scraperPassword.trim() || groqApiKey.trim());

  const handleSave = async (e) => {
    e.preventDefault();
    if (!hasInput) {
      onClose();
      return;
    }
    setSaving(true);
    try {
      const updated = await recruitmentService.updateScraperSettings({
        scraperEmail: scraperEmail.trim() || undefined,
        scraperPassword: scraperPassword.trim() || undefined,
        groqApiKey: groqApiKey.trim() || undefined,
      });
      if (updated) setStatus(updated);
      setScraperEmail('');
      setScraperPassword('');
      setGroqApiKey('');
      toast.success('Scraper & AI settings saved securely');
      onClose();
    } catch (err) {
      toast.error(err?.message || 'Failed to save scraper settings');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Job & Scraper Settings"
    >
      <form
        onSubmit={handleSave}
        className="w-full max-w-lg rounded-2xl border border-slate-200 dark:border-[#2A3754] bg-white dark:bg-[#0F172A] text-slate-900 dark:text-[#F4F6FC] shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-[#1E293B] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <KeyRound className="w-4 h-4 text-amber-500" />
            <h2 className="text-base font-bold">Job &amp; Scraper Settings</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings modal"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-[#1E293B] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Scraper Credentials */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs sm:text-sm font-semibold flex items-center gap-2">
                <RefreshCw className="w-3.5 h-3.5 text-blue-500" />
                <span>Scraper Account Credentials</span>
              </h3>
              <span className="px-2 py-0.5 rounded bg-blue-500/15 text-blue-500 text-[11px] font-medium">
                {status.scraperSource === 'db' ? 'Saved Override' : status.scraperSource === 'env' ? 'Server .env' : 'Not Set'}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Used by the scraper to browse verified job boards and extract direct apply links. Overrides server <code className="px-1 py-0.5 rounded bg-slate-100 dark:bg-[#1E293B]">.env</code> when set.
            </p>
            <div className="px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-[#161F33] border border-slate-200 dark:border-[#24324D] flex items-center justify-between text-xs">
              <span className="text-slate-500 dark:text-slate-400">Active Scraper Account:</span>
              <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                {status.hasScraperAccount ? status.maskedScraperEmail : 'Not configured'}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs text-slate-500 dark:text-slate-400">Account Email</label>
                <Input
                  type="email"
                  value={scraperEmail}
                  onChange={(e) => setScraperEmail(e.target.value)}
                  placeholder="scraper@example.com"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-slate-500 dark:text-slate-400">Account Password</label>
                <Input
                  type="password"
                  value={scraperPassword}
                  onChange={(e) => setScraperPassword(e.target.value)}
                  placeholder="••••••••"
                />
              </div>
            </div>
          </div>

          <hr className="border-slate-200 dark:border-[#1E293B]" />

          {/* Groq AI API Key */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs sm:text-sm font-semibold flex items-center gap-2">
                <KeyRound className="w-3.5 h-3.5 text-amber-500" />
                <span>Groq AI API Key</span>
              </h3>
              <span className="px-2 py-0.5 rounded bg-blue-500/15 text-blue-500 text-[11px] font-medium">
                {status.groqSource === 'db' ? 'Saved Override' : status.groqSource === 'env' ? 'Server .env' : 'Not Set'}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Powers the AI Bulk Parser with fast LLaMA models. If set, this key overrides the server <code className="px-1 py-0.5 rounded bg-slate-100 dark:bg-[#1E293B]">.env</code>.
            </p>
            <div className="px-3.5 py-2.5 rounded-xl bg-slate-100 dark:bg-[#161F33] border border-slate-200 dark:border-[#24324D] flex items-center justify-between text-xs">
              <span className="text-slate-500 dark:text-slate-400">Active Groq Key:</span>
              <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                {status.hasGroqKey ? status.maskedGroqKey : 'Not configured'}
              </span>
            </div>
            <div className="space-y-1">
              <Input
                type="password"
                value={groqApiKey}
                onChange={(e) => setGroqApiKey(e.target.value)}
                placeholder="gsk_..."
                className="font-mono"
              />
              <p className="text-[11px] text-slate-500">
                Get your free key from{' '}
                <a
                  href="https://console.groq.com/keys"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-500 hover:underline"
                >
                  console.groq.com/keys
                </a>
              </p>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-slate-200 dark:border-[#1E293B] bg-slate-50 dark:bg-[#0B1222] flex items-center justify-end gap-2.5">
          <Button type="button" variant="ghost" size="sm" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button
            type="submit"
            size="sm"
            disabled={saving || !hasInput}
            className="bg-blue-600 hover:bg-blue-700 text-white gap-1.5"
          >
            <Check className="w-3.5 h-3.5" />
            {saving ? 'Saving...' : 'Save Settings'}
          </Button>
        </div>
      </form>
    </div>
  );
}
