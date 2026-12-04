import { fetchGreenhouseJobs } from './greenhouse.adapter.js';
import { fetchLeverJobs } from './lever.adapter.js';
import { fetchAshbyJobs } from './ashby.adapter.js';
import { fetchWorkableJobs } from './workable.adapter.js';
import { fetchSmartRecruitersJobs } from './smartrecruiters.adapter.js';
import { fetchWorkdayJobs } from './workday.adapter.js';
import { getProviderHealthStats } from './atsBase.js';

export const ATS_ADAPTERS = {
  greenhouse: fetchGreenhouseJobs,
  lever: fetchLeverJobs,
  ashby: fetchAshbyJobs,
  workable: fetchWorkableJobs,
  smartrecruiters: fetchSmartRecruitersJobs,
  workday: fetchWorkdayJobs,
};

export const detectAtsFromUrl = (careerUrl = '') => {
  const url = String(careerUrl || '').trim();
  if (!url) return null;

  const gh = url.match(/boards(?:-api)?\.greenhouse\.io\/(?:v1\/boards\/)?([^/?#]+)/i);
  if (gh) return { atsProvider: 'greenhouse', atsIdentifier: gh[1] };

  const lv = url.match(/jobs\.(?:eu\.)?lever\.co\/([^/?#]+)/i);
  if (lv) return { atsProvider: 'lever', atsIdentifier: lv[1] };

  const ash = url.match(/jobs\.ashbyhq\.com\/([^/?#]+)/i);
  if (ash) return { atsProvider: 'ashby', atsIdentifier: ash[1] };

  const wk = url.match(/apply\.workable\.com\/([^/?#]+)/i);
  if (wk) return { atsProvider: 'workable', atsIdentifier: wk[1] };

  const sr = url.match(/jobs\.smartrecruiters\.com\/([^/?#]+)/i);
  if (sr) return { atsProvider: 'smartrecruiters', atsIdentifier: sr[1] };

  const wd = url.match(/https?:\/\/([^.]+)\.(wd\d+)\.myworkdayjobs\.com\/(?:[a-z]{2}-[A-Z]{2}\/)?([^/?#]+)/i);
  if (wd) return { atsProvider: 'workday', atsIdentifier: `${wd[1]}|${wd[2]}|${wd[3]}` };

  return null;
};

export const fetchJobsFromAts = async (company, options = {}) => {
  const provider = String(company?.atsProvider || '').toLowerCase();
  const adapter = ATS_ADAPTERS[provider];
  if (!adapter) {
    throw new Error(`Unsupported ATS provider: ${provider}`);
  }
  return adapter(company, options);
};

export { getProviderHealthStats };
