/**
 * SkillVerse AI — Custom Domain Manager (Phase 4)
 *
 * Connect a custom domain to a published portfolio: register, view required
 * DNS/MX records, and verify ownership via Node dns.promises on the server.
 */

import React, { useState, useEffect } from 'react';
import { usePortfolioStore } from '../../stores/usePortfolioStore';
import { portfolioApi } from '../../services/portfolioApi';
import { Card } from '../ui/Card';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';
import { Label } from '../ui/Label';
import { AlertCircle, CheckCircle, Globe, RotateCcw, ExternalLink, Copy, Mail } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '../../utils/cn';

export const CustomDomainManager = ({ portfolioId }) => {
  const { customDomain, setCustomDomain } = usePortfolioStore();
  const [domainInput, setDomainInput] = useState(customDomain || '');
  const [domains, setDomains] = useState([]);
  const [loading, setLoading] = useState(false);
  const [verifying, setVerifying] = useState(false);

  useEffect(() => {
    loadDomains();
  }, [portfolioId]);

  const loadDomains = async () => {
    if (!portfolioId) return;
    try {
      const { data } = await portfolioApi.listDomains();
      setDomains(data.domains || []);
    } catch {
      // listDomains may not be wired yet; degrade gracefully
    }
  };

  const handleRegister = async () => {
    const domain = domainInput.trim().toLowerCase();
    if (!domain) {
      toast.error('Enter a domain (e.g. arunsanap.dev).');
      return;
    }
    if (!/^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)+$/.test(domain)) {
      toast.error('Enter a valid domain name.');
      return;
    }
    setLoading(true);
    try {
      const { data } = await portfolioApi.registerDomain({ domain, portfolioId });
      setCustomDomain(data.domain);
      setDomainInput(data.domain);
      setDomains((prev) => [data, ...prev]);
      toast.success(`Domain ${data.domain} registered. Add the DNS records below, then verify.`);
    } catch (err) {
      toast.error(err.message || 'Failed to register domain.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (domain) => {
    setVerifying(true);
    try {
      const { data } = await portfolioApi.verifyDomain(domain);
      setDomains((prev) => prev.map((d) => (d.domain === domain ? { ...d, verified: data.verified, status: data.status } : d)));
      if (data.verified) {
        setCustomDomain(domain);
        toast.success(`Domain ${domain} is now active.`);
      } else {
        toast.info('DNS records not yet detected. Add the records and try again.');
      }
    } catch (err) {
      toast.error(err.message || 'Verification failed.');
    } finally {
      setVerifying(false);
    }
  };

  const statusBadge = (verified) => (
    <span
      className={cn(
        'inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium',
        verified
          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300'
          : 'bg-rose-50 text-rose-700 dark:bg-rose-900/30 dark:text-rose-300'
      )}
    >
      {verified ? <CheckCircle className="h-3 w-3" /> : <AlertCircle className="h-3 w-3" />}
      {verified ? 'Active' : 'Pending verification'}
    </span>
  );

  return (
    <div className="space-y-5">
      <div>
        <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">Custom Domain</h3>
        <p className="text-[11px] text-slate-500 dark:text-slate-400">
          Connect your own domain (e.g. arunsanap.dev) to this portfolio.
        </p>
      </div>

      {/* Register domain */}
      <Card className="p-4">
        <div className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-end gap-3">
            <div className="flex-1 min-w-[200px]">
              <Label>Domain name</Label>
              <Input
                value={domainInput}
                onChange={(e) => setDomainInput(e.target.value)}
                placeholder="arunsanap.dev"
                className="text-sm"
              />
            </div>
            <Button
              onClick={handleRegister}
              disabled={loading || !domainInput.trim()}
              className="text-sm"
            >
              {loading ? <RotateCcw className="h-4 w-4 animate-spin mr-1.5" /> : <Globe className="h-4 w-4 mr-1.5" />}
              Connect Domain
            </Button>
          </div>
          <p className="text-[10px] text-slate-500 dark:text-slate-400">
            You&apos;ll need to add the DNS records shown below to your domain registrar.
          </p>
        </div>
      </Card>

      {/* Registered domains */}
      {domains.length > 0 ? (
        <div className="space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300">Registered Domains</h3>
          <div className="space-y-2">
            {domains.map((d) => (
              <Card key={d.domain} className="p-3 border-slate-200 dark:border-slate-700">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-sm font-medium text-slate-900 dark:text-slate-100">
                      <ExternalLink className="h-4 w-4 text-slate-400 shrink-0" />
                      <span>{d.domain}</span>
                    </div>
                    <div className="flex items-center gap-2 mt-1">
                      {statusBadge(d.verified)}
                      <span className="text-[10px] text-slate-500">{d.status}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      onClick={() => handleVerify(d.domain)}
                      disabled={verifying}
                      className="text-[10px] px-2.5 py-1.5"
                    >
                      {verifying ? <RotateCcw className="h-3 w-3 animate-spin mr-1" /> : <CheckCircle className="h-3 w-3 mr-1" />}
                      Verify
                    </Button>
                    {d.verified && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          navigator.clipboard.writeText(`${window.location.origin}/p/${d.domain}`);
                          toast.success('Public URL copied.');
                        }}
                        className="text-[10px] px-2.5 py-1.5"
                      >
                        <Copy className="h-3 w-3 mr-1" /> Copy URL
                      </Button>
                    )}
                  </div>
                </div>
                {/* DNS records */}
                <div className="mt-3 border-t border-slate-100 dark:border-slate-800/50 pt-3">
                  <p className="text-[10px] font-semibold text-slate-500 uppercase mb-2">Add these DNS records</p>
                  <table className="w-full text-[10px] border-collapse">
                    <thead>
                      <tr className="text-left">
                        <th className="pb-1 text-slate-500">Type</th>
                        <th className="pb-1 text-slate-500">Name</th>
                        <th className="pb-1 text-slate-500">Value</th>
                        <th className="pb-1 text-slate-500">Priority/TTL</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(d.dnsRecords || []).map((rec, i) => (
                        <tr key={i} className="border-b border-slate-100 dark:border-slate-800/50">
                          <td className="py-1 font-mono text-slate-700 dark:text-slate-300">{rec.type}</td>
                          <td className="py-1 text-slate-600 dark:text-slate-400">{rec.name}</td>
                          <td className="py-1 font-mono text-slate-900 dark:text-slate-100">{rec.value}</td>
                          <td className="py-1 text-slate-600 dark:text-slate-400">
                            {rec.priority !== undefined ? `MX ${rec.priority}` : ''} {rec.ttl ? rec.ttl + 's' : ''}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <p className="mt-2 text-[10px] text-slate-500 dark:text-slate-400">
                    TXT record verifies ownership. MX records are optional (Google Workspace, Zoho, or custom email).
                  </p>
                </div>
              </Card>
            ))}
          </div>
        </div>
      ) : (
        <div className="text-center py-6">
          <p className="text-sm text-slate-500 dark:text-slate-400">No custom domains registered yet.</p>
        </div>
      </div>
    </div>
  );
};
