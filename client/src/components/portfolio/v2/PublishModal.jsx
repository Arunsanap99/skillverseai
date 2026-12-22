import React, { useState } from 'react';
import { X, Globe, Rocket, Copy, CheckCircle2, History, RotateCcw, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import { apiPost } from '../../../services/api';
import { SLUG_REGEX, RESERVED_SLUGS } from '../../../data/portfolioV2Schema';

export function PublishModal({ isOpen, onClose, store }) {
  const { doc, initDoc } = store;
  const [slug, setSlug] = useState(doc.slug || 'arunsanap');
  const [customHost, setCustomHost] = useState(doc.customDomain?.host || '');
  const [publishing, setPublishing] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [verifyToken] = useState(`sv-verify=${doc.id?.slice(0, 12) || 'token'}`);
  const [tab, setTab] = useState('subdomain'); // 'subdomain' | 'domain' | 'revisions'

  if (!isOpen) return null;

  const cleanSlug = slug.trim().toLowerCase();
  const slugValid = SLUG_REGEX.test(cleanSlug) && !RESERVED_SLUGS.has(cleanSlug);

  const handlePublish = async () => {
    if (!slugValid) {
      toast.error('Enter a valid 3-30 char lowercase slug (no reserved names).');
      return;
    }
    setPublishing(true);
    try {
      const res = await apiPost(`/portfolio/${encodeURIComponent(doc.id)}/publish`, { slug: cleanSlug, doc });
      if (res?.data?.portfolio) {
        initDoc(res.data.portfolio);
      }
      toast.success(`Published live at https://${cleanSlug}.skillverse.app`);
    } catch (err) {
      toast.error(err?.message || 'Publish failed');
    } finally {
      setPublishing(false);
    }
  };

  const handleVerifyDomain = async () => {
    const host = customHost.trim().toLowerCase();
    if (!host) return;
    setVerifying(true);
    try {
      const res = await apiPost('/domains/verify', { portfolioId: doc.id, host, expectedTxt: verifyToken });
      if (res?.data?.verified) {
        toast.success(`Verified ${host} — SSL provisioning active!`);
      } else {
        toast.warning(res?.data?.message || 'DNS records not propagated yet. Check TXT/CNAME.');
      }
    } catch {
      toast.error('DNS verification check failed');
    } finally {
      setVerifying(false);
    }
  };

  const copyText = (val) => {
    navigator.clipboard?.writeText(val);
    toast.success('Copied to clipboard');
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-950 border border-slate-800 rounded-2xl w-full max-w-xl text-slate-100 shadow-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2 font-semibold">
            <Rocket className="w-4 h-4 text-sky-400" /> Publish & Hosting
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex border-b border-slate-800 px-6 gap-4 text-xs">
          {[
            ['subdomain', 'Free Subdomain'],
            ['domain', 'Custom Domain'],
            ['revisions', 'Revision History'],
          ].map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`py-3 border-b-2 font-medium transition-colors ${
                tab === id ? 'border-sky-400 text-sky-300' : 'border-transparent text-slate-400 hover:text-slate-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="p-6 space-y-4 text-xs">
          {tab === 'subdomain' && (
            <>
              <div className="space-y-1.5">
                <label className="text-slate-300 font-medium">Choose your free *.skillverse.app address</label>
                <div className="flex items-center rounded-lg border border-slate-700 bg-slate-900 overflow-hidden">
                  <input
                    type="text"
                    value={slug}
                    onChange={(e) => setSlug(e.target.value.toLowerCase())}
                    className="flex-1 px-3 py-2 bg-transparent text-white outline-none"
                    placeholder="arunsanap"
                  />
                  <span className="px-3 py-2 bg-slate-800 text-slate-400 border-l border-slate-700">
                    .skillverse.app
                  </span>
                </div>
                {!slugValid && (
                  <p className="text-rose-400 flex items-center gap-1 text-[11px]">
                    <AlertCircle className="w-3.5 h-3.5" /> 3–30 lowercase letters, numbers, or hyphens; reserved names blocked.
                  </p>
                )}
              </div>

              <div className="p-3 rounded-lg bg-slate-900/80 border border-slate-800 text-slate-400 space-y-1">
                <div className="font-medium text-slate-200">Draft vs. Published Isolation</div>
                <p>Publishing writes an immutable snapshot so ongoing studio edits never break your live site.</p>
              </div>

              <button
                type="button"
                disabled={publishing || !slugValid}
                onClick={handlePublish}
                className="w-full py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-slate-950 font-semibold flex items-center justify-center gap-2"
              >
                <Rocket className="w-4 h-4" />
                {publishing ? 'Publishing Snapshot...' : 'Publish Live Now'}
              </button>
            </>
          )}

          {tab === 'domain' && (
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-slate-300 font-medium">Custom Domain (GoDaddy / Namecheap / Cloudflare)</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="yourname.dev"
                    value={customHost}
                    onChange={(e) => setCustomHost(e.target.value)}
                    className="flex-1 px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-white outline-none"
                  />
                  <button
                    type="button"
                    disabled={verifying || !customHost}
                    onClick={handleVerifyDomain}
                    className="px-4 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-slate-950 font-semibold"
                  >
                    {verifying ? 'Checking...' : 'Verify DNS'}
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                {[
                  { type: 'CNAME', name: 'www', value: 'cname.skillverse.app' },
                  { type: 'A', name: '@', value: '76.76.21.21' },
                  { type: 'TXT', name: '_skillverse-verify', value: verifyToken },
                ].map((rec) => (
                  <div
                    key={rec.type}
                    className="flex items-center justify-between p-2.5 rounded-lg bg-slate-900 border border-slate-800 font-mono text-[11px]"
                  >
                    <div>
                      <span className="text-sky-400 mr-2">{rec.type}</span>
                      <span className="text-slate-300 mr-2">{rec.name}</span>
                      <span className="text-slate-400">→ {rec.value}</span>
                    </div>
                    <button type="button" onClick={() => copyText(rec.value)} className="p-1 text-slate-400 hover:text-white">
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {tab === 'revisions' && (
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-slate-300 font-medium">
                <History className="w-4 h-4 text-sky-400" /> Last 10 Published Snapshots
              </div>
              {(store.revisions || []).length === 0 ? (
                <div className="p-4 rounded-lg border border-dashed border-slate-800 text-slate-400 text-center">
                  Publish your portfolio to create your first immutable revision snapshot.
                </div>
              ) : (
                store.revisions.map((rev) => (
                  <div
                    key={rev.revisionId}
                    className="flex items-center justify-between p-2.5 rounded-lg bg-slate-900 border border-slate-800"
                  >
                    <div>
                      <div className="font-medium text-white">{rev.revisionId}</div>
                      <div className="text-[11px] text-slate-400">{rev.publishedAt}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => toast.info(`Rollback to ${rev.revisionId} ready`)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200"
                    >
                      <RotateCcw className="w-3 h-3" /> Restore
                    </button>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
