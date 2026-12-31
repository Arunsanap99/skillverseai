/**
 * Authoritative India-first location priority and tech-only job classifier.
 * Uses title + description/responsibilities + location (never titles alone).
 */

const INDIA_LOCATION_RE = new RegExp(
  '\\b(' +
    [
      'india', 'bharat', 'pan\\s*india', 'all\\s*india', 'remote\\s*[-–,]?\\s*india', 'india\\s*remote',
      // Tier 1
      'bengaluru', 'bangalore', 'blr', 'hyderabad', 'hyd', 'pune', 'mumbai', 'navi\\s*mumbai', 'thane',
      'chennai', 'delhi', 'new\\s*delhi', 'ncr', 'delhi\\s*ncr', 'noida', 'greater\\s*noida', 'gurugram', 'gurgaon',
      'kolkata', 'calcutta', 'ahmedabad',
      // Tier 2 & Tier 3
      'jaipur', 'indore', 'chandigarh', 'mohali', 'panchkula', 'kochi', 'cochin', 'ernakulam',
      'thiruvananthapuram', 'trivandrum', 'coimbatore', 'surat', 'vadodara', 'baroda', 'nagpur',
      'lucknow', 'bhopal', 'bhubaneswar', 'visakhapatnam', 'vizag', 'mysuru', 'mysore', 'nashik',
      'patna', 'ranchi', 'raipur', 'dehradun', 'guwahati', 'mangaluru', 'mangalore', 'hubli', 'dharwad',
      'madurai', 'tiruchirappalli', 'trichy', 'vijayawada', 'guntur', 'tirupati', 'warangal', 'kanpur',
      'agra', 'varanasi', 'prayagraj', 'allahabad', 'amritsar', 'ludhiana', 'jalandhar', 'jodhpur',
      'udaipur', 'kota', 'ajmer', 'rajkot', 'gandhinagar', 'aurangabad', 'chhatrapati\\s*sambhajinagar',
      'solapur', 'kolhapur', 'kuzhitura', 'kuzhithurai', 'salem', 'erode', 'vellore', 'tirunelveli',
      'nellore', 'kakinada', 'belagavi', 'belgaum', 'udaipur', 'siliguri', 'durgapur', 'asansol',
      'jamshedpur', 'dhanbad', 'gwalior', 'jabalpur', 'ujjain', 'shimla', 'jammu', 'srinagar',
      'goa', 'panaji', 'karnataka', 'maharashtra', 'tamil\\s*nadu', 'telangana', 'andhra\\s*pradesh',
      'kerala', 'gujarat', 'rajasthan', 'uttar\\s*pradesh', 'madhya\\s*pradesh', 'west\\s*bengal',
      'punjab', 'haryana', 'odisha', 'bihar', 'jharkhand', 'assam', 'uttarakhand', 'chhattisgarh',
    ].join('|') +
    ')\\b',
  'i'
);

const FOREIGN_ONLY_LOCATION_RE = /\b(united\s+states|usa|u\.s\.a?\.|canada|united\s+kingdom|uk\b|london|manchester|germany|berlin|munich|france|paris|netherlands|amsterdam|dublin|ireland|singapore|australia|sydney|melbourne|japan|tokyo|dubai|uae|texas|houston|taylor,?\s*tx|dallas|austin|california|san\s+francisco|seattle|new\s+york|boston|chicago|atlanta|denver|miami|toronto|vancouver|eu\s+only|us\s+only|uk\s+only|emea\s+only|apac\s+excluding\s+india|latam\s+only)\b/i;

const FOREIGN_WORK_AUTH_RE = /\b(u\.?s\.?\s+citizen(?:ship)?|green\s+card|no\s+visa\s+sponsorship|without\s+sponsorship|must\s+(?:be\s+authorized|reside)\s+in\s+(?:the\s+)?(?:us|usa|uk|eu|canada|australia)|security\s+clearance\s+required|active\s+ts\/sci)\b/i;

const GLOBAL_REMOTE_INDIA_RE = /\b(worldwide|global\s+remote|remote\s+[-–]\s*global|anywhere\s+in\s+the\s+world|india\s+(?:is\s+)?(?:eligible|welcome|accepted)|work\s+from\s+anywhere)\b/i;

const TECH_ROLE_RE = /\b(software|developer|engineer(?:ing)?|full[\s-]?stack|front[\s-]?end|back[\s-]?end|react(?:\.js|js)?|mern|mean|next\.?js|vue|angular|node\.?js|java\b|spring\s*boot|python|django|flask|fastapi|\.net|dotnet|c#|golang|rust\b|ruby|php|laravel|typescript|javascript|ai\b|ml\b|machine\s+learning|deep\s+learning|gen(?:erative)?\s*ai|llm|nlp|computer\s+vision|data\s+scien(?:ce|tist)|data\s+analy(?:st|tics)|data\s+engineer|bi\s+developer|analytics\s+engineer|cyber\s*security|info(?:rmation)?\s*security|appsec|devsecops|infosec|security\s+(?:engineer|analyst|architect|developer|specialist|researcher|consultant|intern)|soc\s+analyst|penetration\s+test|cloud\s+engineer|aws|azure|gcp|devops|sre|site\s+reliability|kubernetes|docker|terraform|network(?:ing)?\s+engineer|android|ios\b|kotlin|swift|flutter|react\s+native|mobile\s+(?:app\s+)?developer|qa\b|sdet|quality\s+assurance|automation\s+test|software\s+test|database|dba\b|postgres|mysql|mongodb|sql\s+developer|ui\/ux|ux\/ui|ui\s+designer|ux\s+designer|product\s+designer|product\s+engineer|embedded|firmware|iot\b|vlsi|robotics|sde\b|swe\b|programmer|coder|web\s+develop|technical\s+intern|it\s+intern|tech\s+intern|get\s*-\s*it|graduate\s+engineer\s+trainee|application\s+developer|systems?\s+engineer|platform\s+engineer|solutions?\s+architect|tech\s+lead|blockchain|web3|game\s+developer|unity|unreal)\b/i;

const CLASSIFIEDS_OR_AGGREGATOR_HOST_RE = /(?:^|\.)(?:quikr\.com|olx\.in|workindia\.in|jobhai\.com|click\.in|locanto\.in|sulekha\.com|justdial\.com|indiamart\.com|placementindia\.com)$/i;
const GENERIC_CATEGORY_TITLE_RE = /^(?:software\s+industry|it\s+industry|software|it|tech(?:nology)?|engineering|computer|fresher|all|latest|current|recent)\s+(?:jobs?|careers?|openings?|vacancies|positions)$/i;

const NON_TECH_EXCLUDE_RE = /\b(security\s+(?:guard|officer|supervisor|man|personnel|staff|bouncer)|physical\s+security|watchman|gunman|armed\s+guard|bouncer|housekeeping|caretaker|peon|office\s+boy|cook|chef|waiter|steward|plumber|electrician|carpenter|painter|mechanic|helper|loader|packing\s+staff|sales\s+(?:executive|manager|associate|representative|intern|jobs?)|business\s+development\s+(?:executive|manager|associate|intern)|bda\b|bdm\b|collections?\s+manager|regional\s+collection|area\s+collection|\(recoveries\)|business\s+process\s+consultant|payroll\s+(?:specialist|manager|systems?)|due\s+diligence|tele\s*call(?:er|ing)|cold\s+call|bpo\b|kpo\b|call\s+center|voice\s+process|customer\s+(?:support|care|service)\s+(?:executive|representative|associate)|insurance\s+(?:agent|advisor|sales)|relationship\s+manager|loan\s+officer|human\s+resource|hr\s+(?:intern|executive|manager|generalist|recruiter)|talent\s+acquisition|recruiter|digital\s+marketing|social\s+media\s+marketing|seo\s+executive|content\s+writer|copywriter|graphic\s+designer|video\s+editor|3d\s+animation|animation\s+intern|legal\s+(?:intern|counsel|associate|advisor)|health\s*(?:&|and)?\s*safety|environmental\s+science|nurse|nursing|doctor|pharmacist|medical\s+(?:officer|coding|rep)|delivery\s+(?:boy|executive|partner|staff|driver|associate)|driver|warehouse|logistics\s+executive|data\s+entry|typist|back\s+office|accountant|chartered\s+accountant|tally|audit\s+intern|finance\s+intern|business\s+analyst\s+intern|merchant\s+account\s+management|field\s+executive|store\s+manager|retail\s+sales|receptionist|office\s+admin)\b/i;

/**
 * Classify location for India-first priority.
 * Returns { eligible: boolean, priority: 'india_onsite' | 'india_remote' | 'global_remote_india' | 'excluded_foreign', rank: number, reason: string }
 */
export const classifyIndiaLocation = (job = {}) => {
  // Prefer authoritative employer/ATS location when verified over aggregator metadata
  const loc = String(job.authoritativeLocation || job.location || '').trim();
  const country = String(job.country || '').trim();
  const workMode = String(job.workMode || '').toLowerCase();
  const desc = String(job.description || '').slice(0, 1500);
  const title = String(job.title || '');
  const locHay = `${loc} ${country}`.trim();
  const fullHay = `${title} ${locHay} ${desc}`;

  if (FOREIGN_WORK_AUTH_RE.test(fullHay) && !INDIA_LOCATION_RE.test(locHay)) {
    return { eligible: false, priority: 'excluded_foreign', rank: 99, reason: 'foreign_work_authorization_required' };
  }

  // Reject overseas-only locations even if an aggregator also mentioned India loosely
  if (job.authoritativeLocation && FOREIGN_ONLY_LOCATION_RE.test(job.authoritativeLocation) && !INDIA_LOCATION_RE.test(job.authoritativeLocation)) {
    return { eligible: false, priority: 'excluded_foreign', rank: 99, reason: 'authoritative_overseas_location' };
  }

  if (FOREIGN_ONLY_LOCATION_RE.test(locHay) && !INDIA_LOCATION_RE.test(locHay)) {
    return { eligible: false, priority: 'excluded_foreign', rank: 99, reason: 'overseas_location_only' };
  }

  const isIndiaLoc = INDIA_LOCATION_RE.test(locHay);
  const isRemote = workMode === 'remote' || /\bremote\b/i.test(`${loc} ${title}`);

  if (isIndiaLoc && isRemote) {
    return { eligible: true, priority: 'india_remote', rank: 2, reason: 'remote_india' };
  }
  if (isIndiaLoc) {
    return { eligible: true, priority: 'india_onsite', rank: 1, reason: 'india_location' };
  }

  if (isRemote && GLOBAL_REMOTE_INDIA_RE.test(fullHay)) {
    return { eligible: true, priority: 'global_remote_india', rank: 3, reason: 'global_remote_india_eligible' };
  }

  // Never assume missing or vague location means India
  if (!locHay) {
    return { eligible: false, priority: 'unverified_location', rank: 99, reason: 'missing_location_never_assumed_india' };
  }

  return { eligible: false, priority: 'excluded_foreign', rank: 99, reason: 'non_india_location' };
};

/**
 * Classify whether a job is a technical role using BOTH title and description.
 * Returns { isTech: boolean, reason: string }
 */
export const classifyTechJob = (job = {}) => {
  const title = String(job.title || '').trim();
  const desc = String(job.description || '').slice(0, 2000);
  const skills = Array.isArray(job.skills) ? job.skills.join(' ') : '';
  const urlStr = `${job.directApplyUrl || ''} ${job.originalSourceUrl || ''} ${job.applyUrl || ''}`;
  const hay = `${title} ${skills} ${desc}`;

  // Reject classifieds/aggregator category pages
  for (const rawUrl of [job.directApplyUrl, job.originalSourceUrl, job.applyUrl]) {
    if (!rawUrl || typeof rawUrl !== 'string') continue;
    try {
      const host = new URL(rawUrl).hostname.toLowerCase();
      if (CLASSIFIEDS_OR_AGGREGATOR_HOST_RE.test(host)) {
        return { isTech: false, reason: 'classifieds_aggregator_excluded' };
      }
    } catch {
      // ignore malformed url
    }
  }

  // Reject generic category titles like "Software Industry Jobs"
  if (GENERIC_CATEGORY_TITLE_RE.test(title)) {
    return { isTech: false, reason: 'generic_category_page_excluded' };
  }

  if (NON_TECH_EXCLUDE_RE.test(title) || /\b(security[-_]?guard|watchman|bouncer|housekeeping|business[-_]?development|delivery[-_]?boy)\b/i.test(urlStr)) {
    // Allow explicit tech titles even if a keyword overlaps slightly (e.g. "UI/UX & Graphic Designer")
    if (!/\b(software|developer|engineer|full[\s-]?stack|front[\s-]?end|back[\s-]?end|ui\/ux|ux\/ui|react|python|java|ai\/ml|data\s+scien|devops|cloud|cyber\s*security|info(?:rmation)?\s*security|security\s+(?:engineer|analyst|architect)|appsec|devsecops|qa|sdet|embedded|android|ios|flutter)\b/i.test(title)) {
      return { isTech: false, reason: 'non_tech_title_excluded' };
    }
  }

  if (TECH_ROLE_RE.test(title) || TECH_ROLE_RE.test(skills)) {
    return { isTech: true, reason: 'tech_role_match' };
  }

  if (desc.length > 40 && TECH_ROLE_RE.test(desc)) {
    return { isTech: true, reason: 'tech_description_match' };
  }

  // Generic ambiguous titles like "Internship" / "Fresher" without tech evidence
  if (NON_TECH_EXCLUDE_RE.test(hay)) {
    return { isTech: false, reason: 'non_tech_description_excluded' };
  }

  return { isTech: false, reason: 'no_tech_signal' };
};

/**
 * Combined eligibility evaluation for India-first tech job discovery.
 */
export const evaluateJobEligibility = (job = {}) => {
  const locationResult = classifyIndiaLocation(job);
  const techResult = classifyTechJob(job);
  return {
    indiaEligible: locationResult.eligible,
    indiaPriority: locationResult.priority,
    indiaRank: locationResult.rank,
    locationReason: locationResult.reason,
    isTechJob: techResult.isTech,
    techReason: techResult.reason,
    eligible: locationResult.eligible && techResult.isTech,
    indiaState: locationResult.eligible ? detectIndianState(job.authoritativeLocation || job.location || '') : '',
  };
};

const STATE_UT_PATTERNS = [
  ['Karnataka', /\b(karnataka|bengaluru|bangalore|blr|mysuru|mysore|mangaluru|mangalore|hubli|dharwad|belagavi|belgaum)\b/i],
  ['Maharashtra', /\b(maharashtra|mumbai|navi\s*mumbai|thane|pune|nagpur|nashik|aurangabad|chhatrapati\s*sambhajinagar|solapur|kolhapur)\b/i],
  ['Telangana', /\b(telangana|hyderabad|hyd|warangal|secunderabad)\b/i],
  ['Tamil Nadu', /\b(tamil\s*nadu|chennai|coimbatore|madurai|tiruchirappalli|trichy|salem|erode|vellore|tirunelveli|kuzhithurai|kuzhitura)\b/i],
  ['Haryana', /\b(haryana|gurugram|gurgaon|faridabad|panchkula|ambala)\b/i],
  ['Uttar Pradesh', /\b(uttar\s*pradesh|noida|greater\s*noida|ghaziabad|lucknow|kanpur|agra|varanasi|prayagraj|allahabad|meerut)\b/i],
  ['Delhi (NCT)', /\b(new\s*delhi|delhi\s*ncr|delhi)\b/i],
  ['West Bengal', /\b(west\s*bengal|kolkata|calcutta|siliguri|durgapur|asansol|howrah)\b/i],
  ['Gujarat', /\b(gujarat|ahmedabad|surat|vadodara|baroda|rajkot|gandhinagar)\b/i],
  ['Rajasthan', /\b(rajasthan|jaipur|jodhpur|udaipur|kota|ajmer)\b/i],
  ['Madhya Pradesh', /\b(madhya\s*pradesh|indore|bhopal|gwalior|jabalpur|ujjain)\b/i],
  ['Kerala', /\b(kerala|kochi|cochin|ernakulam|thiruvananthapuram|trivandrum|kozhikode|calicut|thrissur)\b/i],
  ['Punjab', /\b(punjab|mohali|ludhiana|amritsar|jalandhar|patiala)\b/i],
  ['Chandigarh', /\b(chandigarh)\b/i],
  ['Andhra Pradesh', /\b(andhra\s*pradesh|visakhapatnam|vizag|vijayawada|guntur|tirupati|nellore|kakinada)\b/i],
  ['Odisha', /\b(odisha|orissa|bhubaneswar|cuttack|rourkela)\b/i],
  ['Bihar', /\b(bihar|patna|gaya|muzaffarpur)\b/i],
  ['Jharkhand', /\b(jharkhand|ranchi|jamshedpur|dhanbad|bokaro)\b/i],
  ['Chhattisgarh', /\b(chhattisgarh|raipur|bhilai|bilaspur)\b/i],
  ['Assam', /\b(assam|guwahati|silchar|dibrugarh)\b/i],
  ['Uttarakhand', /\b(uttarakhand|dehradun|haridwar|roorkee|haldwani)\b/i],
  ['Goa', /\b(goa|panaji|margao)\b/i],
  ['Himachal Pradesh', /\b(himachal\s*pradesh|shimla|dharamshala|solan|baddi)\b/i],
  ['Jammu & Kashmir', /\b(jammu|srinagar|kashmir)\b/i],
  ['Ladakh', /\b(ladakh|leh)\b/i],
  ['Puducherry', /\b(puducherry|pondicherry)\b/i],
  ['Tripura', /\b(tripura|agartala)\b/i],
  ['Meghalaya', /\b(meghalaya|shillong)\b/i],
  ['Manipur', /\b(manipur|imphal)\b/i],
  ['Nagaland', /\b(nagaland|kohima|dimapur)\b/i],
  ['Mizoram', /\b(mizoram|aizawl)\b/i],
  ['Arunachal Pradesh', /\b(arunachal\s*pradesh|itanagar)\b/i],
  ['Sikkim', /\b(sikkim|gangtok)\b/i],
  ['Andaman & Nicobar Islands', /\b(andaman|nicobar|port\s*blair)\b/i],
  ['Dadra & Nagar Haveli and Daman & Diu', /\b(daman|diu|silvassa)\b/i],
  ['Lakshadweep', /\b(lakshadweep|kavaratti)\b/i],
];

/**
 * Detect Indian state or Union Territory from a job location string.
 */
export const detectIndianState = (location = '') => {
  const loc = String(location || '').trim();
  if (!loc) return 'Unspecified';
  for (const [stateName, re] of STATE_UT_PATTERNS) {
    if (re.test(loc)) return stateName;
  }
  if (/\bremote\b/i.test(loc)) return 'Remote India';
  if (/\bindia\b/i.test(loc)) return 'Pan-India';
  return 'Other / Global Remote';
};
