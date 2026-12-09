import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.resolve(__dirname, '../src/data/communicationCoach');

const LEVELS = [
  { name: 'Beginner', cefr: 'A1-A2' },
  { name: 'Elementary', cefr: 'A2-B1' },
  { name: 'Intermediate', cefr: 'B1-B2' },
  { name: 'Upper Intermediate', cefr: 'B2' },
  { name: 'Advanced', cefr: 'C1-C2' },
];

const EMOTION_VOICE = {
  happy: { pitch: 1.04, rate: 1.02, tone: 'bright-confident' },
  excited: { pitch: 1.06, rate: 1.04, tone: 'energetic-confident' },
  sad: { pitch: 0.94, rate: 0.92, tone: 'gentle-supportive' },
  tired: { pitch: 0.93, rate: 0.9, tone: 'calm-reassuring' },
  confused: { pitch: 1.0, rate: 0.94, tone: 'patient-clear' },
  warm: { pitch: 1.0, rate: 0.98, tone: 'warm-confident' },
  encouraging: { pitch: 1.02, rate: 1.0, tone: 'encouraging-confident' },
  curious: { pitch: 1.02, rate: 0.99, tone: 'engaged-natural' },
  empathetic: { pitch: 0.95, rate: 0.93, tone: 'empathetic-steady' },
  celebratory: { pitch: 1.05, rate: 1.03, tone: 'celebratory-confident' },
  calm: { pitch: 0.96, rate: 0.95, tone: 'steady-clear' },
};

/**
 * Exact LCS word-level diff producing red/green diffOps.
 */
function computeDiffOps(original, corrected) {
  const origTokens = String(original).trim().split(/\s+/).filter(Boolean);
  const corrTokens = String(corrected).trim().split(/\s+/).filter(Boolean);
  const m = origTokens.length;
  const n = corrTokens.length;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (origTokens[i - 1] === corrTokens[j - 1]) dp[i][j] = dp[i - 1][j - 1] + 1;
      else dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
    }
  }
  const ops = [];
  let i = m;
  let j = n;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && origTokens[i - 1] === corrTokens[j - 1]) {
      ops.push({ op: 'keep', text: origTokens[i - 1] });
      i--;
      j--;
    } else if (j > 0 && (i === 0 || dp[i][j - 1] >= dp[i - 1][j])) {
      ops.push({ op: 'insert', text: corrTokens[j - 1] });
      j--;
    } else {
      ops.push({ op: 'delete', text: origTokens[i - 1] });
      i--;
    }
  }
  return ops.reverse();
}

// Authentic Indian daily-life contexts & entities
const NAMES = ['Rohan', 'Ananya', 'Priya', 'Karthik', 'Sneha', 'Vikram', 'Neha', 'Arjun', 'Divya', 'Rahul'];
const DURATIONS = ['15 minutes', '20 minutes', '30 minutes', '45 minutes', 'an hour', 'two hours'];
const DAY_TAGS = [
  'this morning',
  'today',
  'yesterday',
  'this week',
  'earlier today',
  'last evening',
  'right now',
  'after lunch',
  'before dinner',
  'over the weekend',
];
const CITIES = ['Pune', 'Bengaluru', 'Hyderabad', 'Delhi', 'Mumbai', 'Chennai', 'Jaipur', 'Indore', 'Nagpur', 'Kochi'];
const TIMES = ['6:30 AM', '7:00 AM', '8:15 AM', '9:00 AM', '5:30 PM', '8:00 PM'];
const FOODS = ['poha', 'masala dosa', 'idli sambar', 'paratha', 'rajma chawal', 'cutting chai', 'filter coffee', 'biryani'];
const COMPANIES = ['TCS', 'Infosys', 'Wipro', 'Accenture', 'Zoho', 'Flipkart', 'Razorpay', 'a Bengaluru startup'];
const ROLES = ['software developer', 'frontend engineer', 'data analyst', 'backend intern', 'QA engineer', 'product analyst'];
const SUBJECTS = ['DBMS', 'operating systems', 'React', 'Java', 'system design', 'Python', 'aptitude'];
const HOBBIES = ['playing cricket', 'going to the gym', 'watching podcasts', 'sketching', 'badminton', 'listening to music'];
const PLACES = ['college library', 'metro station', 'hostel mess', 'office cafeteria', 'chai tapri', 'bus stop'];

// Mistake patterns grounded in Indian English learner pitfalls
const GRAMMAR_PATTERNS = [
  {
    cat: 'other',
    build: ({ city, role }) => ({
      orig: `Myself Rohan and I am from ${city} looking for ${role} role.`,
      corr: `My name is Rohan, and I am from ${city} looking for a ${role} role.`,
      exp: 'Use "My name is" instead of "Myself" and add "a" before the singular role.',
    }),
  },
  {
    cat: 'preposition',
    build: ({ subject }) => ({
      orig: `Today in class we discussed about ${subject} basics.`,
      corr: `Today in class we discussed ${subject} basics.`,
      exp: '"Discuss" does not take "about" after it.',
    }),
  },
  {
    cat: 'tense',
    build: ({ place, time }) => ({
      orig: `Yesterday I go to the ${place} at ${time} with my friend.`,
      corr: `Yesterday I went to the ${place} at ${time} with my friend.`,
      exp: 'Use past tense "went" for an action that happened yesterday.',
    }),
  },
  {
    cat: 'tense',
    build: ({ food }) => ({
      orig: `I didn't ate ${food} today because I woke up late.`,
      corr: `I didn't eat ${food} today because I woke up late.`,
      exp: 'After "didn\'t", always use the base verb "eat".',
    }),
  },
  {
    cat: 'subject-verb',
    build: ({ hobby }) => ({
      orig: `My brother really enjoy ${hobby} on weekends.`,
      corr: `My brother really enjoys ${hobby} on weekends.`,
      exp: 'Singular subject "My brother" takes "enjoys".',
    }),
  },
  {
    cat: 'article',
    build: ({ company }) => ({
      orig: `I have interview at ${company} tomorrow morning.`,
      corr: `I have an interview at ${company} tomorrow morning.`,
      exp: 'Use "an" before the vowel sound in "interview".',
    }),
  },
  {
    cat: 'word-order',
    build: ({ subject }) => ({
      orig: `I very like practicing ${subject} questions with my friends.`,
      corr: `I really like practicing ${subject} questions with my friends.`,
      exp: 'Use "really like" instead of "very like" before a verb.',
    }),
  },
  {
    cat: 'preposition',
    build: ({ subject }) => ({
      orig: `Can you explain me how ${subject} indexing works?`,
      corr: `Can you explain to me how ${subject} indexing works?`,
      exp: 'Use "explain to me" rather than "explain me".',
    }),
  },
  {
    cat: 'other',
    build: ({ company }) => ({
      orig: `I will revert back to the ${company} HR by evening.`,
      corr: `I will reply to the ${company} HR by evening.`,
      exp: 'Use "reply" or "get back to" instead of "revert back".',
    }),
  },
  {
    cat: 'tense',
    build: ({ time }) => ({
      orig: `Every day I am waking up at ${time} for my morning walk.`,
      corr: `Every day I wake up at ${time} for my morning walk.`,
      exp: 'Use simple present "wake up" for daily habits.',
    }),
  },
  {
    cat: 'other',
    build: ({ city }) => ({
      orig: `I am having two cousins living in ${city}.`,
      corr: `I have two cousins living in ${city}.`,
      exp: 'Use "have" instead of "am having" for possession or family.',
    }),
  },
  {
    cat: 'article',
    build: ({ role }) => ({
      orig: `She is working as a honest ${role} in her team.`,
      corr: `She is working as an honest ${role} in her team.`,
      exp: '"Honest" starts with a silent h, so use "an".',
    }),
  },
];

// Clean (mistake-free) realistic sentences to prevent over-correction
const CLEAN_PATTERNS = [
  ({ time, food }) => `I woke up at ${time} and had ${food} before heading out.`,
  ({ city, company }) => `I am preparing for an upcoming interview at ${company} in ${city}.`,
  ({ hobby }) => `Whenever I get free time on Sunday, I enjoy ${hobby}.`,
  ({ subject, place }) => `I spent two hours at the ${place} revising ${subject}.`,
  ({ role, company }) => `I recently applied for a ${role} position at ${company}.`,
  ({ food, place }) => `My friends and I stopped by the ${place} for some ${food}.`,
];

const FOLLOW_UPS = {
  daily_conversation: [
    'What is the favorite part of your daily routine?',
    'How do you usually unwind after a busy day?',
    'Do you prefer mornings or evenings for getting things done?',
    'Who do you usually spend your breaks with?',
  ],
  grammar_correction: [
    'How did the rest of your day go after that?',
    'What are you planning to focus on next?',
    'Was that easy to manage, or did it take extra time?',
    'Tell me a bit more about how you got into that.',
  ],
  emotional_response: [
    'What happened today that made you feel this way?',
    'Would you like to talk it through or switch to something lighter?',
    'What is one small thing that could make your evening better?',
    'Who did you share this moment with?',
  ],
  contextual_followup: [
    'And how did things turn out in the next step?',
    'Did that match what you were expecting?',
    'What did you learn from that experience?',
    'Are you planning to try that again this week?',
  ],
  roleplay: [
    'Sure, would you like anything else added to that?',
    'Could you confirm your preferred time slot for that?',
    'No problem—how would you like to proceed from here?',
    'Got it! Is there a specific preference you have in mind?',
  ],
  interview_prep: [
    'Can you walk me through one specific challenge you solved in that project?',
    'What made you choose this tech stack or approach?',
    'How do you handle tight deadlines when working in a team?',
    'Why are you excited about joining this kind of team?',
  ],
  workplace_english: [
    'Do we need any input from the rest of the team before tomorrow?',
    'What is your realistic timeline for wrapping up the remaining tasks?',
    'Should we schedule a quick 10-minute sync to align on that?',
    'Have you already shared that update with the stakeholders?',
  ],
  vocabulary_builder: [
    'Can you try using that new phrase in a sentence about your week?',
    'Where in your daily routine could you use that expression?',
    'Would you like one more natural alternative for formal emails?',
    'How does that phrasing sound compared to what you usually say?',
  ],
  pronunciation_shadowing: [
    'Try repeating it once more slowly, stressing the bolded syllable—how did that feel?',
    'Ready for the next shadowing line with a slightly faster natural rhythm?',
    'Notice how the words link smoothly together—want to try another one?',
    'Great focus on clarity! Shall we practice a workplace sentence next?',
  ],
  adaptive_assessment: [
    'In two or three sentences, how would you describe your main goal for this month?',
    'Tell me about a recent movie, book, or match you enjoyed and why.',
    'If you had a free weekend with no work or classes, what would you do?',
    'How would you explain your favorite project to someone outside your field?',
  ],
};

const EMOTION_SAMPLES = [
  {
    emotion: 'happy',
    user: ({ food, place }) => `I had a really great evening with friends at the ${place} eating ${food}!`,
    reply: (followup) => `That sounds like such a refreshing break! Good company and good food always lift the mood. ${followup}`,
  },
  {
    emotion: 'excited',
    user: ({ company, role }) => `I just got shortlisted for the ${role} interview at ${company}!`,
    reply: (followup) => `That is fantastic news—congratulations! All your hard work is paying off. ${followup}`,
  },
  {
    emotion: 'sad',
    user: ({ company }) => `I felt quite low today because I missed the ${company} cutoff by two marks.`,
    reply: (followup) => `I'm really sorry to hear that—missing by a tiny margin stings, and it's okay to feel disappointed. ${followup}`,
  },
  {
    emotion: 'tired',
    user: ({ subject, time }) => `I am super exhausted after studying ${subject} since ${time}.`,
    reply: (followup) => `That is a long stretch of focus, so no wonder you're drained. Take a breather and keep it easy tonight. ${followup}`,
  },
  {
    emotion: 'confused',
    user: ({ subject }) => `I'm honestly confused about how to explain ${subject} simply in English.`,
    reply: (followup) => `Totally fair—technical topics feel tricky until you break them into one short example. Let's simplify it step by step. ${followup}`,
  },
  {
    emotion: 'encouraging',
    user: () => `Sometimes I hesitate to speak English because I worry about making mistakes.`,
    reply: (followup) => `Making small mistakes is actually how fluency grows—every fluent speaker started right where you are. ${followup}`,
  },
  {
    emotion: 'empathetic',
    user: () => `Managing college assignments and placement prep together is stressing me out.`,
    reply: (followup) => `Juggling both at once takes real stamina, so give yourself credit for showing up every day. ${followup}`,
  },
  {
    emotion: 'celebratory',
    user: ({ company }) => `I finally cleared my technical round at ${company} today!`,
    reply: (followup) => `Way to go! Clearing a technical round is a huge milestone—you should be proud of yourself. ${followup}`,
  },
  {
    emotion: 'calm',
    user: ({ hobby }) => `I spent a quiet hour ${hobby} and now my mind feels much clearer.`,
    reply: (followup) => `That sounds wonderfully grounding. A calm routine makes it much easier to think clearly in English too. ${followup}`,
  },
];

const SHADOWING_BANK = [
  {
    script: 'I would really appreciate it if we could review the project timeline tomorrow.',
    focusPhonemes: ['/v/ vs /w/ in "review" and "we"', 'word stress in "ap-PRE-ci-ate"'],
    stressPattern: 'I would REALly apPREciate it if we could reVIEW the PROject TIMEline toMORrow.',
    tip: 'Keep your upper teeth lightly on your bottom lip for /v/ in "review".',
  },
  {
    script: 'Thank you for your time today; I am excited to contribute to this engineering team.',
    focusPhonemes: ['voiceless /θ/ in "thank"', 'clear /t/ ending in "excited"'],
    stressPattern: 'THANK you for your TIME toDAY; I am exCIted to conTRIbute to this engiNEERing TEAM.',
    tip: 'Place your tongue tip gently between your teeth for "thank" rather than saying "tank".',
  },
  {
    script: 'Could you please speak a little more slowly so I can note down every detail?',
    focusPhonemes: ['consonant cluster /sp/ in "speak"', 'long /oʊ/ in "slowly"'],
    stressPattern: 'Could you PLEASE SPEAK a LITtle more SLOWly so I can NOTE down EVery DEtail?',
    tip: 'Avoid adding an extra vowel before "speak" (say "speak", not "is-peak").',
  },
  {
    script: 'I usually catch the morning metro at eight thirty and reach the office before nine.',
    focusPhonemes: ['/v/ vs /w/ clarity', 'linked phrase "at eight thirty"'],
    stressPattern: 'I USually CATCH the MORNing MEtro at EIGHT THIRty and REACH the OFfice beFORE NINE.',
    tip: 'Link "catch the" and "at eight" smoothly without pausing between every word.',
  },
  {
    script: 'In my final-year project, I built a scalable backend service that cut latency in half.',
    focusPhonemes: ['clear /s/ and /z/ endings', 'stress on "SCA-la-ble" and "LA-ten-cy"'],
    stressPattern: 'In my FInal-year PROject, I BUILT a SCA-lable BACKend SERvice that CUT LA-tency in HALF.',
    tip: 'Pronounce the final /t/ in "built" and "cut" crisply without rushing.',
  },
];

const ROLEPLAY_SCENARIOS = [
  {
    scenario: 'Ordering Coffee at a Cafe',
    topic: 'Ordering Coffee',
    user: ({ food }) => `Hi, can I get one ${food} and a medium iced coffee with less sugar?`,
    reply: (followup, ctx) => `Of course! One ${ctx.food} and a medium iced coffee with less sugar coming right up. ${followup}`,
  },
  {
    scenario: 'Hotel Check-In',
    topic: 'Travel & Directions',
    user: () => `Hello, I have a reservation under Arjun Mehta for two nights. Is early check-in possible?`,
    reply: (followup) => `Welcome, Arjun! Let me check your booking—yes, we have a quiet room ready on the fourth floor. ${followup}`,
  },
  {
    scenario: 'Asking Metro Directions',
    topic: 'Travel & Directions',
    user: ({ place }) => `Excuse me, could you tell me which metro line goes toward the ${place}?`,
    reply: (followup) => `Sure! Take the Blue Line from platform two and get off at the third stop—it's a five-minute walk from there. ${followup}`,
  },
  {
    scenario: 'Morning Team Standup',
    topic: 'Tech & Work',
    user: ({ subject }) => `Yesterday I finished the ${subject} module, and today I'm writing unit tests for it.`,
    reply: (followup) => `Nice progress! Having solid unit tests will make the release much smoother. ${followup}`,
  },
];

const VOCAB_UPGRADES = [
  {
    basic: 'very good',
    better: 'impressive',
    user: ({ company }) => `The onboarding session at ${company} was very good and clear.`,
    corr: ({ company }) => `The onboarding session at ${company} was impressive and clear.`,
    exp: 'Replacing "very good" with "impressive" sounds sharper and more natural.',
  },
  {
    basic: 'very tired',
    better: 'completely drained',
    user: ({ time }) => `After working since ${time}, I feel very tired right now.`,
    corr: ({ time }) => `After working since ${time}, I feel completely drained right now.`,
    exp: '"Completely drained" is a natural everyday idiom for deep tiredness.',
  },
  {
    basic: 'tell about',
    better: 'walk through',
    user: ({ subject }) => `I want to tell about my ${subject} project in the interview.`,
    corr: ({ subject }) => `I want to walk through my ${subject} project in the interview.`,
    exp: '"Walk through" is the standard professional phrase for explaining a project.',
  },
];

const INTERVIEW_QA = [
  {
    q: 'Tell me about yourself.',
    user: ({ city, role, subject }) =>
      `I am a computer science graduate from ${city} aiming for a ${role} role, and I enjoy building projects with ${subject}.`,
    reply: (followup) =>
      `That's a crisp, well-structured intro! Keeping it focused on your background and core skills works well for HR and tech rounds. ${followup}`,
  },
  {
    q: 'What is your biggest strength?',
    user: () =>
      `My biggest strength is breaking down complex bugs calmly and collaborating with teammates to ship fixes on time.`,
    reply: (followup) =>
      `Strong answer—pair it with a quick 20-second example from a real project and interviewers will remember it. ${followup}`,
  },
  {
    q: 'Why do you want to join our company?',
    user: ({ company, role }) =>
      `I admire how ${company} builds reliable products at scale, and this ${role} role matches my backend and problem-solving skills.`,
    reply: (followup, ctx) =>
      `Great alignment! Mentioning one specific product or engineering practice of ${ctx.company} will make it even stronger. ${followup}`,
  },
];

function levelStyleReply(levelName, baseReply) {
  if (levelName === 'Beginner') {
    return baseReply.replace(/\bmilestone\b/gi, 'big step').replace(/\bstakeholders\b/gi, 'the team');
  }
  if (levelName === 'Advanced') {
    return baseReply;
  }
  return baseReply;
}

function buildDataset(targetTrain = 10000, targetEval = 500) {
  const totalNeeded = targetTrain + targetEval;
  const records = [];
  const seenKeys = new Set();

  const categories = [
    'daily_conversation',
    'grammar_correction',
    'emotional_response',
    'contextual_followup',
    'roleplay',
    'interview_prep',
    'workplace_english',
    'vocabulary_builder',
    'pronunciation_shadowing',
    'adaptive_assessment',
  ];

  const catTarget = Math.floor(totalNeeded / categories.length);
  const catCounts = Object.fromEntries(categories.map((c) => [c, 0]));
  const catAttempts = Object.fromEntries(categories.map((c) => [c, 0]));
  let idx = 0;
  let attempts = 0;
  const maxAttempts = 250000;

  while (records.length < totalNeeded && attempts < maxAttempts) {
    attempts++;
    const cat = categories[idx % categories.length];
    if (catCounts[cat] >= catTarget) {
      idx++;
      continue;
    }
    const k = catAttempts[cat]++;
    const lvl = LEVELS[k % LEVELS.length];
    const ctx = {
      name: NAMES[Math.floor(k / 5) % NAMES.length],
      city: CITIES[Math.floor(k / 50) % CITIES.length],
      time: TIMES[Math.floor(k / 7) % TIMES.length],
      food: FOODS[Math.floor(k / 11) % FOODS.length],
      company: COMPANIES[Math.floor(k / 13) % COMPANIES.length],
      role: ROLES[Math.floor(k / 17) % ROLES.length],
      subject: SUBJECTS[Math.floor(k / 19) % SUBJECTS.length],
      hobby: HOBBIES[Math.floor(k / 23) % HOBBIES.length],
      place: PLACES[Math.floor(k / 29) % PLACES.length],
      duration: DURATIONS[Math.floor(k / 31) % DURATIONS.length],
    };
    const dayTag = DAY_TAGS[Math.floor(k / 37) % DAY_TAGS.length];
    const followUps = FOLLOW_UPS[cat];
    const followup = followUps[Math.floor(k / 41) % followUps.length];

    let userMessage = '';
    let correctedText = '';
    let hasMistakes = false;
    let explanation = '';
    let mistakeCategories = [];
    let assistantReply = '';
    let emotion = 'warm';
    let topic = 'Daily Conversation';
    let scenario = 'Everyday English';
    let turnIndex = 1;
    let previousTurns = [];
    let shadowing = null;
    let memoryHint = '';

    if (cat === 'grammar_correction') {
      const pat = GRAMMAR_PATTERNS[k % GRAMMAR_PATTERNS.length];
      const built = pat.build(ctx);
      userMessage = `${built.orig.replace(/\.$/, '')} (${ctx.name}, ${dayTag}).`;
      correctedText = `${built.corr.replace(/\.$/, '')} (${ctx.name}, ${dayTag}).`;
      hasMistakes = true;
      explanation = built.exp;
      mistakeCategories = [pat.cat];
      emotion = 'encouraging';
      topic = 'Grammar & Fluency';
      scenario = 'Natural Mistake Correction';
      assistantReply = levelStyleReply(
        lvl.name,
        `Thanks for sharing that! That's a really relatable part of student and work life in ${ctx.city}. ${followup}`
      );
    } else if (cat === 'daily_conversation') {
      const cleanFn = CLEAN_PATTERNS[k % CLEAN_PATTERNS.length];
      userMessage = `${cleanFn(ctx).replace(/\.$/, '')} (${ctx.name}, ${ctx.duration}, ${dayTag}).`;
      correctedText = userMessage;
      hasMistakes = false;
      emotion = 'warm';
      topic = 'Morning Routine';
      scenario = `Daily Life in ${ctx.city}`;
      assistantReply = levelStyleReply(
        lvl.name,
        `Nice! Keeping a steady rhythm around ${ctx.city} with ${ctx.hobby} or ${ctx.food} really helps the day flow smoothly. ${followup}`
      );
      memoryHint = `Lives or practices around ${ctx.city}`;
    } else if (cat === 'emotional_response') {
      const em = EMOTION_SAMPLES[k % EMOTION_SAMPLES.length];
      emotion = em.emotion;
      userMessage = `${em.user(ctx).replace(/[.!]$/, '')} (${ctx.name}, ${ctx.city}, ${dayTag}).`;
      correctedText = userMessage;
      hasMistakes = false;
      topic = 'Daily Conversation';
      scenario = `Emotional Check-in (${emotion})`;
      assistantReply = levelStyleReply(lvl.name, em.reply(followup));
    } else if (cat === 'contextual_followup') {
      const convStep = (k % 3) + 1;
      turnIndex = convStep;
      previousTurns = [
        { role: 'user', content: `I started preparing for ${ctx.company} in ${ctx.city} ${dayTag}.` },
        { role: 'assistant', content: `That's a great goal! Which topic are you focusing on first?` },
      ];
      if (convStep === 3) {
        previousTurns.push(
          { role: 'user', content: `Mostly ${ctx.subject} and mock interviews.` },
          { role: 'assistant', content: `Smart combo. How did your latest practice session go?` }
        );
      }
      userMessage = `In turn ${convStep}, ${ctx.name} practiced ${ctx.subject} for ${ctx.duration} at the ${ctx.place} (${ctx.city}, ${dayTag}).`;
      correctedText = userMessage;
      hasMistakes = false;
      emotion = 'curious';
      topic = 'Job Interview Prep';
      scenario = 'Multi-Turn Study Follow-Up';
      assistantReply = levelStyleReply(
        lvl.name,
        `Practicing ${ctx.subject} for ${ctx.duration} at the ${ctx.place} is solid consistency. ${followup}`
      );
      memoryHint = `Practicing ${ctx.subject} for ${ctx.company}`;
    } else if (cat === 'roleplay') {
      const rp = ROLEPLAY_SCENARIOS[k % ROLEPLAY_SCENARIOS.length];
      topic = rp.topic;
      scenario = rp.scenario;
      turnIndex = (k % 2) + 1;
      if (turnIndex === 2) {
        previousTurns = [{ role: 'assistant', content: `Welcome, ${ctx.name}! How can I help you today?` }];
      }
      const politeTail = ['please', 'thank you', 'if possible', 'for today', 'around noon', 'for two'][k % 6];
      userMessage = `${rp.user(ctx).replace(/[.?]$/, '')} (${ctx.name}, ${ctx.city}, ${dayTag}), ${politeTail}?`;
      correctedText = userMessage;
      hasMistakes = false;
      emotion = 'warm';
      assistantReply = levelStyleReply(lvl.name, rp.reply(followup, ctx));
    } else if (cat === 'interview_prep') {
      const iq = INTERVIEW_QA[k % INTERVIEW_QA.length];
      topic = 'Job Interview Prep';
      scenario = `Interview Practice: ${iq.q}`;
      previousTurns = [{ role: 'assistant', content: iq.q }];
      turnIndex = 2;
      const tail = [
        `I am ${ctx.name} and I also enjoy mentoring juniors.`,
        `I focus on clean code for ${ctx.duration} daily.`,
        `I learn new tools quickly at ${ctx.place}.`,
        `I love team problem-solving in ${ctx.city}.`,
      ][k % 4];
      userMessage = `${iq.user(ctx)} ${tail} (${dayTag})`;
      correctedText = userMessage;
      hasMistakes = false;
      emotion = 'encouraging';
      assistantReply = levelStyleReply(lvl.name, iq.reply(followup, ctx));
      memoryHint = `Targeting ${ctx.role} at ${ctx.company}`;
    } else if (cat === 'workplace_english') {
      topic = 'Tech & Work';
      scenario = 'Workplace Standup & Updates';
      userMessage = `Hi team, ${ctx.name} here—I completed the ${ctx.subject} task ${dayTag} after ${ctx.duration} and I'm syncing with ${ctx.company} QA at ${ctx.time}.`;
      correctedText = userMessage;
      hasMistakes = false;
      emotion = 'calm';
      assistantReply = levelStyleReply(
        lvl.name,
        `Clear and concise standup update! Highlighting both what's done and your ${ctx.time} sync keeps everyone aligned. ${followup}`
      );
    } else if (cat === 'vocabulary_builder') {
      const vu = VOCAB_UPGRADES[k % VOCAB_UPGRADES.length];
      topic = 'Vocabulary Upgrade';
      scenario = `Upgrade "${vu.basic}" -> "${vu.better}"`;
      userMessage = `${vu.user(ctx).replace(/\.$/, '')} in ${ctx.city} (${ctx.name}, ${dayTag}).`;
      correctedText = `${vu.corr(ctx).replace(/\.$/, '')} in ${ctx.city} (${ctx.name}, ${dayTag}).`;
      hasMistakes = true;
      explanation = vu.exp;
      mistakeCategories = ['vocabulary'];
      emotion = 'encouraging';
      assistantReply = levelStyleReply(
        lvl.name,
        `Good sentence! Swapping "${vu.basic}" for "${vu.better}" makes your English sound immediately more natural. ${followup}`
      );
    } else if (cat === 'pronunciation_shadowing') {
      const sh = SHADOWING_BANK[k % SHADOWING_BANK.length];
      topic = 'Pronunciation & Shadowing';
      scenario = 'Shadowing Drill';
      userMessage = `Shadowing practice for ${ctx.name} in ${ctx.city} (${lvl.name}, ${ctx.duration}, ${dayTag}): "${sh.script}"`;
      correctedText = userMessage;
      hasMistakes = false;
      emotion = 'calm';
      shadowing = {
        script: sh.script,
        focusPhonemes: sh.focusPhonemes,
        stressPattern: sh.stressPattern,
        tip: sh.tip,
      };
      assistantReply = levelStyleReply(
        lvl.name,
        `Nice shadowing effort! Focus on ${sh.focusPhonemes[0]}—${sh.tip} ${followup}`
      );
    } else {
      // adaptive_assessment
      topic = 'Adaptive Assessment';
      scenario = `CEFR ${lvl.cefr} Speaking Check`;
      userMessage = `Assessment (${ctx.name}, ${lvl.name}, ${ctx.duration}, ${dayTag}): I live in ${ctx.city}, enjoy ${ctx.hobby}, and want to speak English confidently for ${ctx.role} interviews at ${ctx.company}.`;
      correctedText = userMessage;
      hasMistakes = false;
      emotion = 'curious';
      assistantReply = levelStyleReply(
        lvl.name,
        `You expressed your goal clearly at the ${lvl.name} (${lvl.cefr}) level! Let's build fluency around ${ctx.role} conversations. ${followup}`
      );
      memoryHint = `Goal: ${ctx.role} interview confidence`;
    }

    const dedupKey = `${lvl.name}|${cat}|${userMessage.toLowerCase()}`;
    if (!seenKeys.has(dedupKey)) {
      seenKeys.add(dedupKey);
      catCounts[cat]++;
      const diffOps = computeDiffOps(userMessage, correctedText);
      const voiceMeta = EMOTION_VOICE[emotion] || EMOTION_VOICE.warm;
      records.push({
        id: `sv_cc_${String(records.length + 1).padStart(5, '0')}`,
        conversationId: `conv_${cat}_${Math.floor(records.length / 4) + 1}`,
        turnIndex,
        category: cat,
        scenario,
        difficulty: lvl.name,
        cefr: lvl.cefr,
        topic,
        previousTurns,
        userMessage,
        grammar: {
          hasMistakes,
          originalText: userMessage,
          correctedText,
          explanation,
          mistakeCategories,
          diffOps,
        },
        assistantReply,
        emotion,
        voiceStyle: {
          locale: 'en-IN',
          agent: 'confident-indian',
          pitch: voiceMeta.pitch,
          rate: voiceMeta.rate,
          tone: voiceMeta.tone,
        },
        shadowing,
        memoryHint,
      });
    }
    idx++;
  }

  return {
    train: records.slice(0, targetTrain),
    evalSet: records.slice(targetTrain, targetTrain + targetEval),
  };
}

function validateRecord(r) {
  if (!r.id || !r.userMessage || !r.assistantReply) return false;
  if (!LEVELS.some((l) => l.name === r.difficulty)) return false;
  if (!EMOTION_VOICE[r.emotion]) return false;
  if (!r.grammar || !Array.isArray(r.grammar.diffOps)) return false;
  const reconstructedOrig = r.grammar.diffOps
    .filter((o) => o.op !== 'insert')
    .map((o) => o.text)
    .join(' ');
  const reconstructedCorr = r.grammar.diffOps
    .filter((o) => o.op !== 'delete')
    .map((o) => o.text)
    .join(' ');
  if (reconstructedOrig !== r.grammar.originalText.trim().split(/\s+/).join(' ')) return false;
  if (reconstructedCorr !== r.grammar.correctedText.trim().split(/\s+/).join(' ')) return false;
  return true;
}

function escapeCsv(val) {
  const s = String(val ?? '');
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

function writeDatasets() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const { train, evalSet } = buildDataset(10000, 500);

  const invalidTrain = train.filter((r) => !validateRecord(r));
  const invalidEval = evalSet.filter((r) => !validateRecord(r));
  if (invalidTrain.length > 0 || invalidEval.length > 0) {
    throw new Error(`Schema validation failed: train=${invalidTrain.length}, eval=${invalidEval.length}`);
  }

  // 1. JSON
  fs.writeFileSync(path.join(OUT_DIR, 'dataset_10k.json'), JSON.stringify(train));
  fs.writeFileSync(path.join(OUT_DIR, 'eval_heldout.json'), JSON.stringify(evalSet, null, 2));

  // 2. JSONL (ready for inspection or structured training export)
  fs.writeFileSync(
    path.join(OUT_DIR, 'dataset_10k.jsonl'),
    train.map((r) => JSON.stringify(r)).join('\n') + '\n'
  );

  // 3. CSV
  const csvHeaders = [
    'id',
    'conversationId',
    'turnIndex',
    'category',
    'scenario',
    'difficulty',
    'cefr',
    'topic',
    'userMessage',
    'hasMistakes',
    'correctedText',
    'explanation',
    'mistakeCategories',
    'assistantReply',
    'emotion',
    'voiceLocale',
    'voiceTone',
  ];
  const csvRows = [
    csvHeaders.join(','),
    ...train.map((r) =>
      [
        r.id,
        r.conversationId,
        r.turnIndex,
        r.category,
        r.scenario,
        r.difficulty,
        r.cefr,
        r.topic,
        r.userMessage,
        r.grammar.hasMistakes,
        r.grammar.correctedText,
        r.grammar.explanation,
        r.grammar.mistakeCategories.join('|'),
        r.assistantReply,
        r.emotion,
        r.voiceStyle.locale,
        r.voiceStyle.tone,
      ]
        .map(escapeCsv)
        .join(',')
    ),
  ];
  fs.writeFileSync(path.join(OUT_DIR, 'dataset_10k.csv'), csvRows.join('\n') + '\n');

  const byCategory = {};
  const byDifficulty = {};
  for (const r of train) {
    byCategory[r.category] = (byCategory[r.category] || 0) + 1;
    byDifficulty[r.difficulty] = (byDifficulty[r.difficulty] || 0) + 1;
  }

  console.log(
    JSON.stringify(
      {
        status: 'ok',
        trainCount: train.length,
        evalCount: evalSet.length,
        invalidCount: invalidTrain.length + invalidEval.length,
        byDifficulty,
        byCategory,
        outputDir: OUT_DIR,
      },
      null,
      2
    )
  );
}

writeDatasets();
