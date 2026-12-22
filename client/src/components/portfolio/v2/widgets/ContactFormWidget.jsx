import React, { useState } from 'react';
import { Send, CheckCircle2 } from 'lucide-react';
import { apiPost } from '../../../../services/api';

export function ContactFormWidget({ portfolioId, enabled = true, palette, borderRadius = '12px', isPreview = false }) {
  const [form, setForm] = useState({ name: '', email: '', message: '', companyTrap: '' });
  const [status, setStatus] = useState('idle'); // idle | sending | sent | error

  if (!enabled) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isPreview) {
      setStatus('sent');
      setTimeout(() => setStatus('idle'), 2500);
      return;
    }
    setStatus('sending');
    try {
      await apiPost(`/public/contact/${encodeURIComponent(portfolioId)}`, {
        name: form.name,
        email: form.email,
        message: form.message,
        honeypot: form.companyTrap,
      });
      setStatus('sent');
      setForm({ name: '', email: '', message: '', companyTrap: '' });
    } catch {
      setStatus('error');
    }
  };

  if (status === 'sent') {
    return (
      <div
        className="p-5 border flex items-center gap-2 text-sm"
        style={{ backgroundColor: palette?.surface, borderColor: palette?.primary, borderRadius }}
      >
        <CheckCircle2 className="w-5 h-5" style={{ color: palette?.primary }} />
        <span>Message sent! {isPreview ? '(Preview simulation)' : 'Thanks for reaching out.'}</span>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="p-5 space-y-3 border"
      style={{
        backgroundColor: palette?.surface,
        borderColor: `${palette?.muted || '#64748B'}33`,
        borderRadius,
      }}
    >
      <input
        type="text"
        tabIndex={-1}
        autoComplete="off"
        value={form.companyTrap}
        onChange={(e) => setForm((f) => ({ ...f, companyTrap: e.target.value }))}
        className="hidden"
        aria-hidden="true"
      />
      <input
        type="text"
        required
        placeholder="Your Name"
        value={form.name}
        onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
        className="w-full px-3 py-2 text-xs rounded-md bg-transparent border outline-none"
        style={{ borderColor: `${palette?.muted || '#64748B'}44`, color: palette?.text }}
      />
      <input
        type="email"
        required
        placeholder="your@email.com"
        value={form.email}
        onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
        className="w-full px-3 py-2 text-xs rounded-md bg-transparent border outline-none"
        style={{ borderColor: `${palette?.muted || '#64748B'}44`, color: palette?.text }}
      />
      <textarea
        required
        rows={3}
        placeholder="Your message..."
        value={form.message}
        onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))}
        className="w-full px-3 py-2 text-xs rounded-md bg-transparent border outline-none resize-none"
        style={{ borderColor: `${palette?.muted || '#64748B'}44`, color: palette?.text }}
      />
      {status === 'error' && <p className="text-xs text-rose-400">Could not send message. Please try again.</p>}
      <button
        type="submit"
        disabled={status === 'sending'}
        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold transition-opacity hover:opacity-90"
        style={{ backgroundColor: palette?.primary, color: palette?.bg, borderRadius: '8px' }}
      >
        <Send className="w-3.5 h-3.5" />
        {status === 'sending' ? 'Sending...' : 'Send Message'}
      </button>
    </form>
  );
}
