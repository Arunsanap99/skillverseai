import { fetchGreenhouseJobs } from './greenhouse.adapter.js';
import { fetchLeverJobs } from './lever.adapter.js';
import { fetchAshbyJobs } from './ashby.adapter.js';
import { fetchWorkableJobs } from './workable.adapter.js';
import { fetchSmartRecruitersJobs } from './smartrecruiters.adapter.js';
import { fetchWorkdayJobs } from './workday.adapter.js';
import {
  fetchBambooHrJobs,
  fetchBreezyJobs,
  fetchDoverJobs,
  fetchJazzHrJobs,
  fetchPersonioJobs,
  fetchPinpointJobs,
  fetchRecruiteeJobs,
  fetchRipplingJobs,
  fetchTeamtailorJobs,
} from './extendedAts.adapter.js';
import { getProviderHealthStats } from './atsBase.js';

export const ATS_ADAPTERS = {
  greenhouse: fetchGreenhouseJobs,
  lever: fetchLeverJobs,
  ashby: fetchAshbyJobs,
  workable: fetchWorkableJobs,
  smartrecruiters: fetchSmartRecruitersJobs,
  workday: fetchWorkdayJobs,
  recruitee: fetchRecruiteeJobs,
  personio: fetchPersonioJobs,
  breezy: fetchBreezyJobs,
  pinpoint: fetchPinpointJobs,
  jazzhr: fetchJazzHrJobs,
  bamboohr: fetchBambooHrJobs,
  dover: fetchDoverJobs,
  rippling: fetchRipplingJobs,
  teamtailor: fetchTeamtailorJobs,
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

  const rc = url.match(/https?:\/\/([^.]+)\.recruitee\.com/i);
  if (rc) return { atsProvider: 'recruitee', atsIdentifier: rc[1] };

  const ps = url.match(/https?:\/\/([^.]+)\.jobs\.personio\.(?:de|com)/i);
  if (ps) return { atsProvider: 'personio', atsIdentifier: ps[1] };

  const bz = url.match(/https?:\/\/([^.]+)\.breezy\.hr/i);
  if (bz) return { atsProvider: 'breezy', atsIdentifier: bz[1] };

  const pp = url.match(/https?:\/\/([^.]+)\.pinpointhq\.com/i);
  if (pp) return { atsProvider: 'pinpoint', atsIdentifier: pp[1] };

  const jz = url.match(/https?:\/\/([^.]+)\.applytojob\.com/i);
  if (jz) return { atsProvider: 'jazzhr', atsIdentifier: jz[1] };

  const bb = url.match(/https?:\/\/([^.]+)\.bamboohr\.com\/(?:careers|jobs)/i);
  if (bb) return { atsProvider: 'bamboohr', atsIdentifier: bb[1] };

  const dv = url.match(/app\.dover\.com\/(?:apply|jobs)\/([^/?#]+)/i);
  if (dv) return { atsProvider: 'dover', atsIdentifier: dv[1] };

  const rp = url.match(/ats\.rippling\.com\/([^/?#]+)/i);
  if (rp) return { atsProvider: 'rippling', atsIdentifier: rp[1] };

  const tt = url.match(/https?:\/\/([^.]+)\.teamtailor\.com/i);
  if (tt) return { atsProvider: 'teamtailor', atsIdentifier: tt[1] };

  const orc = url.match(/https?:\/\/([^.]+)\.fa\.[^/]+\.oraclecloud\.com\/hcmUI\/CandidateExperience/i);
  if (orc) return { atsProvider: 'oracle_cloud', atsIdentifier: orc[1] };

  const sf = url.match(/https?:\/\/([^.]+)\.successfactors\.(?:com|eu)/i);
  if (sf) return { atsProvider: 'successfactors', atsIdentifier: sf[1] };

  const ic = url.match(/https?:\/\/([^.]+)\.icims\.com/i);
  if (ic) return { atsProvider: 'icims', atsIdentifier: ic[1] };

  const jv = url.match(/jobs\.jobvite\.com\/([^/?#]+)/i);
  if (jv) return { atsProvider: 'jobvite', atsIdentifier: jv[1] };

  const zr = url.match(/https?:\/\/([^.]+)\.zohorecruit\.(?:com|in)/i);
  if (zr) return { atsProvider: 'zohorecruit', atsIdentifier: zr[1] };

  const cm = url.match(/comeet\.com\/jobs\/([^/?#]+)/i);
  if (cm) return { atsProvider: 'comeet', atsIdentifier: cm[1] };

  const mn = url.match(/apply\.manatal\.com\/([^/?#]+)/i);
  if (mn) return { atsProvider: 'manatal', atsIdentifier: mn[1] };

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
