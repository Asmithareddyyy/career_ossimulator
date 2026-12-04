// Unified Gemini API Client + Intelligent Context-Aware Simulator Fallback

const GEMINI_MODEL = 'gemini-2.5-flash';
const KEY_STORAGE = 'careeros_gemini_api_key';

let serverHasKey = false;

export async function detectGeminiMode() {
  try {
    const res = await fetch('/api/health');
    if (res.ok) {
      const info = await res.json();
      serverHasKey = Boolean(info.serverGeminiConfigured);
    }
  } catch {
    serverHasKey = false;
  }
  return getGeminiStatus();
}

export function getUserApiKey() {
  try {
    return localStorage.getItem(KEY_STORAGE) || '';
  } catch {
    return '';
  }
}

export function setUserApiKey(key) {
  try {
    if (key && key.trim()) {
      localStorage.setItem(KEY_STORAGE, key.trim());
    } else {
      localStorage.removeItem(KEY_STORAGE);
    }
  } catch {
    // ignore storage errors
  }
}

export function getGeminiStatus() {
  if (serverHasKey) {
    return { mode: 'gemini-server', label: 'Gemini Live', live: true };
  }
  if (getUserApiKey()) {
    return { mode: 'gemini-byok', label: 'Gemini Live', live: true };
  }
  return { mode: 'builtin', label: 'CareerOS AI Online', live: true };
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function extractJsonFromText(text) {
  const cleaned = text.trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const fenced = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fenced) {
      return JSON.parse(fenced[1].trim());
    }
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      return JSON.parse(cleaned.slice(firstBrace, lastBrace + 1));
    }
    throw new Error('Could not parse JSON from Gemini response');
  }
}

async function callGeminiJSON({ systemPrompt, userPrompt, fallback, temperature = 0.7, instant = false }) {
  const userKey = getUserApiKey();
  const payload = {
    systemInstruction: { parts: [{ text: systemPrompt }] },
    contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
    generationConfig: {
      temperature,
      responseMimeType: 'application/json',
    },
  };

  if (serverHasKey) {
    try {
      const res = await fetch('/api/gemini', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: GEMINI_MODEL, ...payload }),
      });
      if (res.ok) {
        const json = await res.json();
        const text = json?.candidates?.[0]?.content?.parts?.[0]?.text || '';
        if (text) {
          return { data: extractJsonFromText(text), source: 'gemini' };
        }
      }
    } catch (err) {
      console.warn('Server Gemini proxy failed, falling back:', err);
    }
  }

  if (userKey) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(userKey)}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        const json = await res.json();
        const text = json?.candidates?.[0]?.content?.parts?.[0]?.text || '';
        if (text) {
          return { data: extractJsonFromText(text), source: 'gemini' };
        }
      }
    } catch (err) {
      console.warn('Client Gemini call failed, falling back:', err);
    }
  }

  if (!instant) {
    await sleep(320);
  }
  return { data: fallback(), source: 'builtin' };
}

// ============================================================================
// MODULE 1: Ikigai Discovery -> 3 Career Paths
// ============================================================================
export async function generateCareerPaths(profile) {
  const systemPrompt = `You are CareerOS, an elite Indian career architect for students from Class 10 to Final-Year College.
Analyze the student's Ikigai inputs and return JSON with EXACTLY 3 distinct career paths under "paths":
1) archetype: "The Safe Bet"
2) archetype: "The High-Growth Tech Path"
3) archetype: "The Wildcard Hybrid Role"

Return valid JSON matching:
{
  "paths": [
    {
      "id": "slug-id",
      "archetype": "The Safe Bet" | "The High-Growth Tech Path" | "The Wildcard Hybrid Role",
      "title": "Concise Role Title",
      "tagline": "One crisp line on what they actually do",
      "matchScore": 84,
      "streamOrDegree": "Exact Indian stream/entrance/degree advice tailored to their educationLevel",
      "indiaOutlook": "Realistic Indian salary/internship/growth outlook",
      "whyItFits": "2-sentence personalized explanation tying directly to their flow activities & work style",
      "keySkills": ["Skill 1", "Skill 2", "Skill 3", "Skill 4"],
      "domainTag": "Software" | "AI" | "Product" | "Design" | "Data" | "Bio" | "Systems" | "Wildcard"
    }
  ]
}`;

  const userPrompt = `Student Profile:
- Name: ${profile.name || 'Student'}
- Education Level: ${profile.educationLevel}
- Flow Activities (loses track of time doing): ${(profile.flowActivities || []).join('; ')}
- Preferred Work Style: ${profile.workStyle}
- 1-Year Goal: ${profile.yearGoal}
- Weekly Bandwidth: ${profile.weeklyBandwidth}
- Extra Context: ${profile.extraContext || 'None'}

Make recommendations specific to the Indian education & tech/industry ecosystem (Class 11-12 streams like MPC/BiPC/Commerce+Math, UCEED/JEE/CUET if school, or B.Tech/internships/hackathons if college).`;

  return callGeminiJSON({
    systemPrompt,
    userPrompt,
    fallback: () => buildFallbackPaths(profile),
  });
}

function buildFallbackPaths(profile) {
  const isSchool = profile.educationLevel === 'Class 10' || profile.educationLevel === 'Class 11-12';
  const activities = (profile.flowActivities || []).join(' ').toLowerCase();
  const style = profile.workStyle || 'Building things';
  const hasBio = activities.includes('biology') || activities.includes('health');
  const hasDesign = activities.includes('designing') || style === 'Designing';
  const hasLead = activities.includes('organizing') || activities.includes('pitching') || style === 'Leading people';
  const hasData = activities.includes('analyzing') || activities.includes('math') || style === 'Solving puzzles';

  const safeBet = isSchool
    ? {
        id: 'path-safe-swe',
        archetype: 'The Safe Bet',
        title: hasBio ? 'Biomedical & Health-Tech Engineer' : 'Full-Stack Software Engineer (MPC + CS)',
        tagline: hasBio
          ? 'Combine biology foundations with modern medical devices & clinical software'
          : 'Master core math, CS fundamentals, and reliable product engineering',
        matchScore: 86,
        streamOrDegree: hasBio
          ? 'Class 11–12 PCMB (Physics, Chemistry, Math, Bio) -> B.Tech Biotechnology / Biomedical'
          : 'Class 11–12 MPC + Computer Science -> JEE / BITSAT / EAPCET -> B.Tech CSE',
        indiaOutlook: 'Strong campus placement pipeline across India (₹8–18 LPA entry in product companies).',
        whyItFits: `At ${profile.educationLevel}, keeping strong quantitative fundamentals keeps maximum doors open while channeling your "${style}" instinct into concrete skills.`,
        keySkills: hasBio ? ['Python for Science', 'Biology + Stats', 'Sensor Basics', 'Technical Writing'] : ['Python / JS', 'Math Logic', 'Git & GitHub', 'Web Fundamentals'],
        domainTag: hasBio ? 'Bio' : 'Software',
      }
    : {
        id: 'path-safe-sde',
        archetype: 'The Safe Bet',
        title: 'Full-Stack Product Software Engineer',
        tagline: 'Build resilient APIs, clean React interfaces, and scalable databases',
        matchScore: 87,
        streamOrDegree: `${profile.educationLevel} • Focus on DSA, DBMS, System Design + TypeScript/Python`,
        indiaOutlook: '₹35k–₹1.2L/mo internships and ₹10–22 LPA roles at Indian & global product firms.',
        whyItFits: `With your goal ("${profile.yearGoal}") and "${style}" preference, shipping clean full-stack systems gives you the fastest, lowest-risk path to paid offers.`,
        keySkills: ['TypeScript / React', 'Backend APIs', 'SQL & Caching', 'DSA Patterns'],
        domainTag: 'Software',
      };

  const growthTech = {
    id: 'path-growth-ai',
    archetype: 'The High-Growth Tech Path',
    title: hasLead ? 'AI Product Manager & Growth Strategist' : hasData ? 'Applied AI & Data Systems Engineer' : 'AI Application & Agent Builder',
    tagline: hasLead
      ? 'Define what AI features get built, run user experiments, and ship with engineers'
      : 'Design grounded Gemini workflows, RAG pipelines, and intelligent automations',
    matchScore: 93,
    streamOrDegree: isSchool
      ? 'Class 11–12 MPC or Applied Math -> B.Tech / Integrated Tech + Hackathon Proof-of-Work'
      : `${profile.educationLevel} • Pair core degree with AI evaluation harnesses & live Cloud Run deployments`,
    indiaOutlook: 'Explosive hiring across Bengaluru, Hyderabad & remote startups (2x faster growth than legacy IT).',
    whyItFits: `Your natural pull toward "${(profile.flowActivities || [])[0] || style}" aligns with how modern AI products are built—rapid iteration, structured thinking, and measurable user impact.`,
    keySkills: hasLead ? ['Product Teardowns', 'AI UX Scoping', 'SQL & Funnels', 'Prompt Architecture'] : ['Gemini API & JSON', 'Python / Node', 'Eval Benchmarks', 'Cloud Deployment'],
    domainTag: hasLead ? 'Product' : 'AI',
  };

  let wildcard = {
    id: 'path-wildcard-hybrid',
    archetype: 'The Wildcard Hybrid Role',
    title: 'AI Product Designer & Creative Technologist',
    tagline: 'Blend human-centered UI craft with live interactive AI prototypes',
    matchScore: 95,
    streamOrDegree: isSchool
      ? 'MPC + Portfolio prep for IIT B.Des (UCEED) & IIIT-D CS+Design simultaneously'
      : `${profile.educationLevel} • Build interactive AI tools + visual case studies on GitHub & Behance`,
    indiaOutlook: 'Rare high-leverage hybrid role sought by AI startups & design-led teams (₹14–26 LPA).',
    whyItFits: `Very few people combine "${style}" with technical curiosity. Bridging design taste and real code makes you irreplaceable in the AI era.`,
    keySkills: ['Figma Systems', 'Frontend Code', 'AI Interface UX', 'Rapid Storytelling'],
    domainTag: 'Design',
  };

  if (hasBio && !hasDesign) {
    wildcard = {
      id: 'path-wildcard-bio',
      archetype: 'The Wildcard Hybrid Role',
      title: 'Bio-Informatics & Computational Biology Engineer',
      tagline: 'Decode genomics, protein folding, and healthcare diagnostics using AI',
      matchScore: 94,
      streamOrDegree: isSchool
        ? 'Class 11–12 PCMB -> IISER / IIT Bioengineering / Computational Biology'
        : `${profile.educationLevel} • Python + Biopython + ML on open genomic datasets`,
      indiaOutlook: 'Emerging frontier across Indian biotech startups, pharma R&D, and global research labs.',
      whyItFits: 'Pairing life-sciences curiosity with computation lets you tackle high-impact problems few pure coders or pure biologists can touch.',
      keySkills: ['Python & Pandas', 'Genomic Data', 'ML Modeling', 'Scientific Visualization'],
      domainTag: 'Bio',
    };
  } else if (hasData && !hasDesign) {
    wildcard = {
      id: 'path-wildcard-quant',
      archetype: 'The Wildcard Hybrid Role',
      title: 'Decision Scientist & FinTech Quant Builder',
      tagline: 'Turn messy behavioral and market data into automated pricing & risk engines',
      matchScore: 92,
      streamOrDegree: isSchool
        ? 'Class 11–12 MPC or Commerce + Core Math -> ISI / IIT / Quantitative Economics + CS'
        : `${profile.educationLevel} • Probability, Python/SQL simulations & FinTech API prototypes`,
      indiaOutlook: 'High-compensation tracks at Razorpay, Zerodha, PhonePe, and analytics firms.',
      whyItFits: 'You get lost in puzzles and stats. Decision science turns analytical pattern-hunting directly into high-stakes product decisions.',
      keySkills: ['Probability & Stats', 'Python / SQL', 'Simulation Modeling', 'Business Metrics'],
      domainTag: 'Data',
    };
  }

  return { paths: [safeBet, growthTech, wildcard] };
}

// ============================================================================
// MODULE 2: "Day-in-the-Life" 3-Step Micro-Simulator
// ============================================================================
export async function generateSimulationStep({ profile, career, stepNumber, history }) {
  const systemPrompt = `You are the "Day-in-the-Life" Micro-Simulator inside CareerOS for Indian students.
Generate step ${stepNumber} of a 3-step realistic workplace crisis/task simulation for the career "${career.title}".
Adapt complexity to the student's level (${profile.educationLevel}) while keeping the scenario authentic to the job (e.g., for Product Manager: checkout crash spike before Diwali sale; for AI Engineer: hallucinating RAG bot; for Designer: confusing onboarding flow).
Return JSON ONLY:
{
  "step": ${stepNumber},
  "timeStamp": "e.g. 10:15 AM • Pre-Launch War Room",
  "title": "Short punchy crisis title",
  "scenario": "3-4 crisp sentences placing the student directly in the seat with concrete numbers/constraints.",
  "choices": [
    { "id": "A", "label": "Strategic choice A (realistic, tempting or solid)", "approach": "Analytical" | "Creative" | "Execution" },
    { "id": "B", "label": "Strategic choice B", "approach": "Analytical" | "Creative" | "Execution" },
    { "id": "C", "label": "Strategic choice C", "approach": "Analytical" | "Creative" | "Execution" }
  ]
}`;

  const userPrompt = `Student Level: ${profile.educationLevel}
Career Being Simulated: ${career.title} (${career.archetype})
Previous Steps History: ${JSON.stringify(history)}
Generate Step ${stepNumber} of 3. Do not repeat earlier scenarios.`;

  return callGeminiJSON({
    systemPrompt,
    userPrompt,
    fallback: () => buildFallbackSimStep(profile, career, stepNumber),
  });
}

function buildFallbackSimStep(profile, career, stepNumber) {
  const titleLower = (career.title || '').toLowerCase();
  const isPM = titleLower.includes('product manager') || titleLower.includes('pm') || career.domainTag === 'Product';
  const isDesign = titleLower.includes('design') || career.domainTag === 'Design';
  const isBio = titleLower.includes('bio') || career.domainTag === 'Bio';

  if (isPM) {
    const steps = [
      {
        step: 1,
        timeStamp: '11:40 AM • Big Festive Sale Eve',
        title: 'Checkout Crash Spike (+20%)',
        scenario: 'Your shopping app’s UPI checkout crash rate just spiked 20% six hours before the midnight festive sale. Engineering says a full rollback takes 2 hours, Growth wants to keep the new coupon banner live, and support tickets are flooding in. What do you do first?',
        choices: [
          { id: 'A', label: 'Pull real-time error logs by OS/UPI app to isolate if one payment partner or the new banner triggered the crash.', approach: 'Analytical' },
          { id: 'B', label: 'Immediately disable the new coupon banner via feature flag while keeping a fallback "Pay via Card/Wallet" prompt visible.', approach: 'Execution' },
          { id: 'C', label: 'Draft a transparent in-app "High Traffic — Instant Retry" micro-UX and offer a flat ₹50 auto-credit for failed carts.', approach: 'Creative' },
        ],
      },
      {
        step: 2,
        timeStamp: '03:15 PM • Leadership Sync',
        title: 'Retention vs Vanity Metrics',
        scenario: 'The crisis is stabilized, but data shows 65% of Class 10–12 first-time users drop off on Screen 2 because of a mandatory 8-field profile form. Marketing wants all 8 fields for ad targeting. How do you pitch the trade-off?',
        choices: [
          { id: 'A', label: 'Show a funnel cohort chart proving those 8 fields cost ₹4L/week in lost activations, and propose progressive profiling after first win.', approach: 'Analytical' },
          { id: 'B', label: 'Redesign Screen 2 into a 2-tap interactive "Pick your vibe" card that infers 4 fields automatically.', approach: 'Creative' },
          { id: 'C', label: 'Run a 48-hour 50/50 A/B test stripping 5 fields to settle the debate with live conversion data.', approach: 'Execution' },
        ],
      },
      {
        step: 3,
        timeStamp: '05:50 PM • Sprint Cutline',
        title: 'Shipping Under Tight Deadline',
        scenario: 'Your squad has capacity for only ONE major feature before Monday’s release: (1) AI Search bar requested by power users, or (2) Fixing slow 6-second home loading on budget Android phones in Tier-2 cities. Which gets the green light?',
        choices: [
          { id: 'A', label: 'Fix Tier-2 Android load speed first—60% of our Indian user base bounces before ever seeing the search bar.', approach: 'Execution' },
          { id: 'B', label: 'Ship a lightweight cached skeleton loader in 1 day AND a scoped quick-filter bar instead of full AI search.', approach: 'Creative' },
          { id: 'C', label: 'Score both against RICE (Reach × Impact × Confidence / Effort) in a 10-minute doc so stakeholders align transparently.', approach: 'Analytical' },
        ],
      },
    ];
    return steps[stepNumber - 1] || steps[0];
  }

  if (isDesign) {
    const steps = [
      {
        step: 1,
        timeStamp: '10:30 AM • Usability Lab',
        title: 'Students Freeze on Empty Prompt Box',
        scenario: 'You designed a sleek AI study companion, but during testing, 7 out of 10 students stare at the blank chat input for 15 seconds and close the tab. What is your immediate move?',
        choices: [
          { id: 'A', label: 'Replace the blank chat box with 3 clickable "I’m stuck on..." starter chips and an instant preview output.', approach: 'Creative' },
          { id: 'B', label: 'Analyze session recordings to pinpoint whether hesitation happens at login, prompt typing, or reading the first reply.', approach: 'Analytical' },
          { id: 'C', label: 'Ship a quick 2-hour interactive prototype in HTML/CSS and re-test with 5 classmates before touching Figma.', approach: 'Execution' },
        ],
      },
      {
        step: 2,
        timeStamp: '02:10 PM • Engineering Handoff',
        title: 'AI Latency & Trust Friction',
        scenario: 'Your Gemini backend takes 4.5 seconds to generate a roadmap, and users think the app froze—plus 1 in 10 responses sounds overly confident on edge cases. How do you solve this in the interface?',
        choices: [
          { id: 'A', label: 'Design staged skeleton loaders showing real progress ("Analyzing subjects -> Matching paths") plus an inline "Why this fits" toggle.', approach: 'Creative' },
          { id: 'B', label: 'Audit which prompt step causes the 4.5s bottleneck and split it into two fast progressive calls.', approach: 'Analytical' },
          { id: 'C', label: 'Pair with the dev to code the streaming state & fallback banner directly in Tailwind CSS today.', approach: 'Execution' },
        ],
      },
      {
        step: 3,
        timeStamp: '05:00 PM • Demo Day Crunch',
        title: 'Polish vs Working Proof',
        scenario: 'With 24 hours left before the national design-tech showcase, your teammate wants to animate 10 custom 3D illustrations, while mobile responsiveness is still broken on 375px Android screens. What call do you make?',
        choices: [
          { id: 'A', label: 'Freeze 3D illustrations immediately and fix mobile layout + contrast accessibility across every core screen.', approach: 'Execution' },
          { id: 'B', label: 'Swap heavy 3D assets for crisp CSS gradients & micro-interactions so mobile loads fast and still feels futuristic.', approach: 'Creative' },
          { id: 'C', label: 'Check judge rubric weighting first so time goes strictly to the highest-impact user journey screens.', approach: 'Analytical' },
        ],
      },
    ];
    return steps[stepNumber - 1] || steps[0];
  }

  if (isBio) {
    const steps = [
      {
        step: 1,
        timeStamp: '09:45 AM • Genomics Pipeline',
        title: 'Noisy Sequencing Dataset',
        scenario: 'You’re analyzing 12,000 patient gene-expression rows for an early biomarker prototype, and 18% of values are missing from one regional clinic batch. Your ML accuracy just dropped from 89% to 62%. What do you do first?',
        choices: [
          { id: 'A', label: 'Plot missingness by clinic batch to check for systematic lab bias before imputing any numbers.', approach: 'Analytical' },
          { id: 'B', label: 'Write a clean reproducible validation script flagging bad batches and run baseline comparison with & without them.', approach: 'Execution' },
          { id: 'C', label: 'Design a visual QC dashboard so lab biologists immediately see which sample prep step caused the dropout.', approach: 'Creative' },
        ],
      },
      {
        step: 2,
        timeStamp: '01:30 PM • Wet-Lab vs Code Sync',
        title: 'Interpretable Results for Doctors',
        scenario: 'Your black-box neural network predicts risk accurately, but the lead clinician refuses to trust it unless she sees *which* biological pathways drove the prediction. What do you build?',
        choices: [
          { id: 'A', label: 'Add SHAP feature-importance explanations mapped directly to known pathway names and confidence intervals.', approach: 'Analytical' },
          { id: 'B', label: 'Create an interactive 1-page patient pathway card highlighting the top 3 biomarkers in plain clinical terms.', approach: 'Creative' },
          { id: 'C', label: 'Ship a lightweight Python notebook + clinician feedback form this afternoon to validate top 10 cases.', approach: 'Execution' },
        ],
      },
      {
        step: 3,
        timeStamp: '04:45 PM • Publication & Open Source',
        title: 'Reproducibility Audit',
        scenario: 'Another student team couldn’t reproduce your benchmark numbers because library versions and random seeds weren’t pinned. The competition deadline is tonight. What do you prioritize?',
        choices: [
          { id: 'A', label: 'Pin exact requirements, seed all splits, and add a 1-command sample dataset test script in README.', approach: 'Execution' },
          { id: 'B', label: 'Compare variance across 5 random seeds so your reported metric includes an honest standard deviation.', approach: 'Analytical' },
          { id: 'C', label: 'Record a 90-second visual walkthrough showing raw data -> pathway insight -> real clinical impact.', approach: 'Creative' },
        ],
      },
    ];
    return steps[stepNumber - 1] || steps[0];
  }

  // Default Tech / AI / Software Engineering Simulation
  const steps = [
    {
      step: 1,
      timeStamp: '10:15 AM • Live Production Alert',
      title: 'Latency Spike & Hallucination Reports',
      scenario: `As a ${career.title}, your student-facing app suddenly jumps from 1.2s to 7.8s response time right after a campus launch—and users report occasional fabricated answers. What is your first move?`,
      choices: [
        { id: 'A', label: 'Instrument step-by-step timing logs (DB query vs API payload vs prompt tokens) to pinpoint the exact bottleneck before changing code.', approach: 'Analytical' },
        { id: 'B', label: 'Add an immediate response cache for repeat queries, enforce strict JSON schema output, and cap context size.', approach: 'Execution' },
        { id: 'C', label: 'Turn long raw outputs into progressive bite-sized cards with source citations so users verify facts at a glance.', approach: 'Creative' },
      ],
    },
    {
      step: 2,
      timeStamp: '02:00 PM • Architecture Trade-Off',
      title: 'Scope Creep Before Release',
      scenario: 'Your team lead wants to add 4 extra experimental features before Friday’s demo, while your test suite still lacks edge-case checks for mobile & offline errors. How do you handle the crunch?',
      choices: [
        { id: 'A', label: 'Negotiate cutting 3 low-impact features so the core end-to-end flow has rock-solid error handling and zero broken clicks.', approach: 'Execution' },
        { id: 'B', label: 'Build a 10-case automated evaluation script covering tricky edge inputs so regressions show up in seconds.', approach: 'Analytical' },
        { id: 'C', label: 'Design a graceful "Offline / Demo Mode" fallback engine so the app works reliably even without live credentials.', approach: 'Creative' },
      ],
    },
    {
      step: 3,
      timeStamp: '05:30 PM • Real User Feedback',
      title: 'Solving the Root Cause',
      scenario: 'Analytics show 40% of new users abandon onboarding on step 2—not because of a bug, but because they aren’t sure what to type. What do you ship in the final sprint?',
      choices: [
        { id: 'A', label: 'Ship 1-click realistic sample personas + guided starter chips so anyone can experience the full value in 10 seconds.', approach: 'Creative' },
        { id: 'B', label: 'Track drop-off timestamps per input field and simplify the heaviest step first.', approach: 'Analytical' },
        { id: 'C', label: 'Deploy the fix to staging, test in an incognito window end-to-end, and merge clean documented code.', approach: 'Execution' },
      ],
    },
  ];
  return steps[stepNumber - 1] || steps[0];
}

export async function evaluateSimulationStep({ profile, career, scenarioObj, userResponse, currentScores, stepNumber }) {
  const systemPrompt = `You are evaluating a student's decision in step ${stepNumber}/3 of a "${career.title}" micro-simulation.
Score how their choice reflects natural aptitude across 3 dimensions (deltas between +4 and +15, or +2 to +14):
- analyticalDelta
- creativeDelta
- executionDelta

Also if stepNumber === 3, include a "verdict" object telling them honestly if they would actually enjoy this job day-to-day!
Return JSON ONLY:
{
  "feedback": "2 crisp, encouraging yet honest sentences evaluating their exact reasoning/move.",
  "deltas": { "analytical": 9, "creative": 7, "execution": 11 },
  "verdict": ${
    stepNumber === 3
      ? `{
    "enjoymentScore": 88,
    "headline": "Short punchy verdict headline",
    "summary": "2-3 sentences explaining whether they would genuinely enjoy the day-to-day reality of this role based on their 3 decisions.",
    "strengths": ["Strength 1", "Strength 2", "Strength 3"],
    "watchout": "One honest blind spot or growth edge to watch."
  }`
      : 'null'
  }
}`;

  const userPrompt = `Student: ${profile.educationLevel}, Work Style: ${profile.workStyle}
Career: ${career.title}
Scenario: ${scenarioObj.scenario}
Student's Move: ${userResponse}
Current Scores Before Step: ${JSON.stringify(currentScores)}`;

  return callGeminiJSON({
    systemPrompt,
    userPrompt,
    fallback: () => buildFallbackEval({ career, scenarioObj, userResponse, currentScores, stepNumber }),
  });
}

function buildFallbackEval({ career, scenarioObj, userResponse, currentScores, stepNumber }) {
  const lower = userResponse.toLowerCase();
  const matchedChoice = (scenarioObj.choices || []).find((c) => c.label === userResponse);
  let a = 7;
  let c = 7;
  let e = 7;

  if (matchedChoice?.approach === 'Analytical' || /data|log|metric|root|analy|test|cohort|benchmark|eval|bias/.test(lower)) {
    a += 5;
    e += 2;
  }
  if (matchedChoice?.approach === 'Creative' || /design|ux|user|visual|chip|story|card|redesign|fallback/.test(lower)) {
    c += 5;
    a += 1;
  }
  if (matchedChoice?.approach === 'Execution' || /ship|fix|deploy|cache|script|feature flag|rollback|sprint|prototype/.test(lower)) {
    e += 5;
    a += 2;
  }

  const nextA = Math.min(99, currentScores.analytical + a);
  const nextC = Math.min(99, currentScores.creative + c);
  const nextE = Math.min(99, currentScores.execution + e);

  const feedback = matchedChoice
    ? `Sharp ${matchedChoice.approach.toLowerCase()} move! In real ${career.title} war rooms, prioritizing "${matchedChoice.label.slice(0, 68)}..." avoids wasted cycles and moves the needle fast.`
    : `Great custom thinking! Writing your own strategy ("${userResponse.slice(0, 65)}${userResponse.length > 65 ? '...' : ''}") shows genuine ownership and practical problem decomposition.`;

  let verdict = null;
  if (stepNumber >= 3) {
    const avg = Math.round((nextA + nextC + nextE) / 3);
    const dominant = nextA >= nextC && nextA >= nextE ? 'Analytical Problem-Solver' : nextC >= nextE ? 'Creative Systems Thinker' : 'Bias-to-Action Builder';
    verdict = {
      enjoymentScore: Math.min(97, Math.max(76, avg + 4)),
      headline: `${dominant} Fit — You’d Thrive in ${career.title}`,
      summary: `Across all 3 crisis scenarios, you consistently leaned into ${dominant.toLowerCase()} habits rather than freezing on ambiguity. The day-to-day reality of ${career.title}—balancing messy constraints, user friction, and tight timelines—matches your natural wiring.`,
      strengths: [
        nextA >= 80 ? 'Structured Root-Cause Diagnostics' : 'Pragmatic Trade-off Calls',
        nextC >= 80 ? 'User-First Creative Framing' : 'Clear Stakeholder Communication',
        nextE >= 80 ? 'High-Speed Execution Discipline' : 'Iterative Experimentation',
      ],
      watchout:
        nextE < nextA
          ? 'Watch out for over-analyzing before shipping a small testable prototype.'
          : 'Make sure to pause and validate user/data assumptions before racing into build mode.',
    };
  }

  return {
    feedback,
    deltas: { analytical: a, creative: c, execution: e },
    verdict,
  };
}

// ============================================================================
// MODULE 3: 4-Week Proof-of-Work Roadmap & 48-Hour Weekend Sprint
// ============================================================================
export async function generateRoadmap({ profile, career, simScores }) {
  const systemPrompt = `Create a tailored 4-week Proof-of-Work Career Roadmap for an Indian student locking in "${career.title}".
Adapt every single milestone strictly to their education level (${profile.educationLevel}) and weekly bandwidth (${profile.weeklyBandwidth}).
Return JSON ONLY:
{
  "careerTitle": "${career.title}",
  "adjustedNote": "Short 1-line summary of pacing tailored to ${profile.weeklyBandwidth}",
  "weeks": [
    {
      "week": 1,
      "title": "Week 1 Theme",
      "focus": "1-sentence weekly objective",
      "tasks": [
        { "id": "w1t1", "title": "Specific actionable task", "est": "1.5h", "done": false }
      ]
    }
  ]
}
Include 4 weeks with 3-4 concrete, non-generic tasks per week.`;

  const userPrompt = `Profile: ${JSON.stringify(profile)}
Locked Career: ${JSON.stringify(career)}
Simulation Scores: ${JSON.stringify(simScores)}`;

  return callGeminiJSON({
    systemPrompt,
    userPrompt,
    fallback: () => buildFallbackRoadmap(profile, career),
  });
}

function buildFallbackRoadmap(profile, career) {
  const isSchool = profile.educationLevel === 'Class 10' || profile.educationLevel === 'Class 11-12';
  const role = career.title;
  const hrs = profile.weeklyBandwidth || '8-12 hrs/week';

  return {
    careerTitle: role,
    adjustedNote: `Tailored for ${profile.educationLevel} • Paced at ${hrs}`,
    weeks: [
      {
        week: 1,
        title: isSchool ? 'Stream & Core Tooling Setup' : 'Architecture & Skill-Gap Baseline',
        focus: `Establish foundational mental models for ${role} without tutorial hell`,
        tasks: [
          {
            id: 'w1t1',
            title: isSchool
              ? `Map Class 11–12 subject choices & entrance paths (JEE/UCEED/CUET) for ${role}`
              : `Audit top 5 Indian job/internship descriptions for ${role} and list 3 core skill gaps`,
            est: '1h',
            done: false,
          },
          {
            id: 'w1t2',
            title: `Set up GitHub account, clean dev environment & publish your "Learning in Public" repo`,
            est: '1.5h',
            done: false,
          },
          {
            id: 'w1t3',
            title: `Complete 1 hands-on micro-exercise using ${career.keySkills?.[0] || 'core tools'}`,
            est: '2.5h',
            done: false,
          },
          {
            id: 'w1t4',
            title: `Deconstruct 1 real Indian product (UPI, ONDC, Zepto, or NCERT app) through a ${role} lens`,
            est: '1.5h',
            done: false,
          },
        ],
      },
      {
        week: 2,
        title: 'First Proof-of-Work Build',
        focus: 'Turn passive learning into a small, verifiable interactive artifact',
        tasks: [
          {
            id: 'w2t1',
            title: `Scope a focused mini-problem solvable in 48 hours using ${career.keySkills?.[1] || 'core stack'}`,
            est: '1.5h',
            done: false,
          },
          {
            id: 'w2t2',
            title: 'Build the core functional workflow end-to-end (no endless boilerplate)',
            est: '3.5h',
            done: false,
          },
          {
            id: 'w2t3',
            title: 'Test with 3 classmates/peers and fix the top 2 confusion points',
            est: '1.5h',
            done: false,
          },
        ],
      },
      {
        week: 3,
        title: 'Depth, Evals & Real-World Polish',
        focus: 'Elevate your build from "college toy" to portfolio-grade quality',
        tasks: [
          {
            id: 'w3t1',
            title: `Add edge-case handling, clean dark-mode UI, and ${career.keySkills?.[2] || 'quality checks'}`,
            est: '3h',
            done: false,
          },
          {
            id: 'w3t2',
            title: 'Write a crisp README with architecture notes, screenshots, and metrics',
            est: '1.5h',
            done: false,
          },
          {
            id: 'w3t3',
            title: 'Deploy publicly (GitHub Pages / Cloud Run) so it opens cleanly without login',
            est: '2h',
            done: false,
          },
        ],
      },
      {
        week: 4,
        title: 'Opportunity Radar & Public Launch',
        focus: 'Convert your proof-of-work into hackathons, internships, or scholarships',
        tasks: [
          {
            id: 'w4t1',
            title: 'Record a crisp 60-second demo video explaining the problem, solution, and trade-offs',
            est: '1h',
            done: false,
          },
          {
            id: 'w4t2',
            title: `Submit your build to a matched challenge (Hack2Skill / SIH / INSPIRE / Campus Track)`,
            est: '2h',
            done: false,
          },
          {
            id: 'w4t3',
            title: 'Publish your build story on LinkedIn & outreach to 3 builders/mentors for feedback',
            est: '1.5h',
            done: false,
          },
        ],
      },
    ],
  };
}

export async function generateWeekendSprint({ profile, career, completedTasks }) {
  const systemPrompt = `Design a portfolio-worthy 48-hour "Weekend Sprint" mini-project for an Indian student at "${profile.educationLevel}" pursuing "${career.title}".
It MUST match their exact current skill level (do not suggest impossible PhD infrastructure to a Class 10 student, and do not suggest a basic calculator to a 2nd-year CSE student).
Return JSON ONLY:
{
  "title": "Catchy Project Name",
  "tagline": "One-sentence pitch of what it does",
  "difficulty": "e.g. Beginner-Friendly (Class 10) or Intermediate (2nd Year CSE)",
  "problemStatement": "2-3 sentences describing a real relatable Indian student/user problem it solves.",
  "techStack": ["Tool 1", "Tool 2", "Tool 3", "Tool 4"],
  "checklist": [
    { "id": "ws1", "step": "Hour 0–8: ...", "done": false },
    { "id": "ws2", "step": "Hour 8–20: ...", "done": false },
    { "id": "ws3", "step": "Hour 20–36: ...", "done": false },
    { "id": "ws4", "step": "Hour 36–48: ...", "done": false }
  ]
}`;

  const userPrompt = `Profile: ${JSON.stringify(profile)}
Career: ${career.title}
Already Completed Roadmap Tasks: ${JSON.stringify(completedTasks)}`;

  return callGeminiJSON({
    systemPrompt,
    userPrompt,
    fallback: () => buildFallbackWeekendSprint(profile, career),
  });
}

function buildFallbackWeekendSprint(profile, career) {
  const isSchool = profile.educationLevel === 'Class 10' || profile.educationLevel === 'Class 11-12';
  const tag = career.domainTag || 'AI';

  if (isSchool) {
    return {
      title: 'ExamPulse: Smart Mistake-Log & Concept Visualizer',
      tagline: 'Turn messy mock-test mistakes into an interactive 5-minute daily revision deck',
      difficulty: `Beginner-Friendly (${profile.educationLevel})`,
      problemStatement: `Students in ${profile.educationLevel} lose marks repeating the exact same conceptual slips in Physics/Math. Build a lightweight web tool where you log a wrong question, get a 3-line Gemini root-cause breakdown, and auto-schedule a 48-hour retest card.`,
      techStack: ['HTML + Tailwind CSS', 'Vanilla JavaScript', 'Gemini API (Free Tier)', 'GitHub Pages'],
      checklist: [
        { id: 'ws1', step: 'Hour 0–8: Sketch the 2-card UI (Mistake Input + Visual Breakdown) and save entries in localStorage.', done: false },
        { id: 'ws2', step: 'Hour 8–20: Add a Gemini prompt that classifies mistakes into Concept Gap, Formula Slip, or Calculation Error.', done: false },
        { id: 'ws3', step: 'Hour 20–36: Build a "Today’s 5-Min Rescue Quiz" filter for repeat mistakes.', done: false },
        { id: 'ws4', step: 'Hour 36–48: Deploy free on GitHub Pages, test with 3 classmates, and capture demo screenshots.', done: false },
      ],
    };
  }

  if (tag === 'Product' || tag === 'Design') {
    return {
      title: 'OnboardingX: Interactive Funnel & Friction Teardown Lab',
      tagline: 'Audit any Indian app’s signup flow against UX heuristics and ship an interactive redesign',
      difficulty: `Intermediate (${profile.educationLevel})`,
      problemStatement: 'Consumer apps in India lose up to 50% of Tier-2/3 users during onboarding due to jargon and multi-step forms. Build an interactive teardown tool that critiques 3 screenshots using Gemini Vision/Text and outputs prioritized UX fixes + a live redesigned prototype.',
      techStack: ['React / Modern JS + Tailwind', 'Gemini 2.5 Flash', 'Figma / Interactive HTML', 'Cloud Run'],
      checklist: [
        { id: 'ws1', step: 'Hour 0–8: Pick 1 Indian app (e.g. Zepto, Cred, or DigiLocker) and document 5 drop-off friction points.', done: false },
        { id: 'ws2', step: 'Hour 8–20: Build a structured heuristic scorer (Clarity, Cognitive Load, Trust) with Gemini JSON output.', done: false },
        { id: 'ws3', step: 'Hour 20–36: Code a before/after interactive flow toggle showing your improved onboarding screens.', done: false },
        { id: 'ws4', step: 'Hour 36–48: Deploy live, publish a crisp 1-page case study, and share on LinkedIn.', done: false },
      ],
    };
  }

  return {
    title: 'PrepTrace: AI Interview & Repo Proof Evaluator',
    tagline: 'Analyze any public GitHub README + live code architecture against real internship rubrics',
    difficulty: `Applied Builder (${profile.educationLevel})`,
    problemStatement: `College students at ${profile.educationLevel} often build projects recruiters skip because READMEs lack architecture clarity and measurable benchmarks. Build a 48-hour web app that fetches a GitHub repo, runs a structured Gemini engineering audit, and generates concrete upgrade patches.`,
    techStack: ['Python / FastAPI or Node', 'Gemini 2.5 Flash (JSON Mode)', 'GitHub REST API', 'Google Cloud Run'],
    checklist: [
      { id: 'ws1', step: 'Hour 0–8: Fetch public GitHub repo metadata + README via REST API with clean rate-limit handling.', done: false },
      { id: 'ws2', step: 'Hour 8–20: Implement structured Gemini audit scoring Problem Clarity, Architecture Depth & Edge-Case Proof.', done: false },
      { id: 'ws3', step: 'Hour 20–36: Build dark-mode scorecard UI + one-click "Copy Improved README Section" output.', done: false },
      { id: 'ws4', step: 'Hour 36–48: Containerize with Docker, deploy to Cloud Run, and benchmark against 5 real student repos.', done: false },
    ],
  };
}

// ============================================================================
// MODULE 4: Co-Pilot Agent Chat, Action Plan & Opportunity Pitch Strategy
// ============================================================================
export async function generatePitchStrategy({ profile, career, opportunity }) {
  const systemPrompt = `You are CareerOS Co-Pilot preparing a winning pitch/application strategy for an Indian student applying to "${opportunity.title}" (${opportunity.type}).
Return JSON ONLY:
{
  "fitReason": "1-2 sentences why the student fits this opportunity right now.",
  "hookLine": "A sharp 1-sentence opening pitch/cold DM hook they can copy-paste.",
  "threeStepPlan": [
    "Concrete step 1 before deadline",
    "Concrete step 2 highlighting proof-of-work",
    "Concrete step 3 for submission/standing out"
  ],
  "submissionEdge": "One insider tip to beat 90% of generic applicants."
}`;

  const userPrompt = `Student: ${JSON.stringify(profile)}
Locked Career: ${career ? career.title : 'Exploring'}
Opportunity: ${JSON.stringify(opportunity)}`;

  return callGeminiJSON({
    systemPrompt,
    userPrompt,
    instant: true,
    fallback: () => {
      const studentName = (profile.name || 'Student Explorer').trim();
      const role = career ? career.title : `${profile.workStyle} Track`;
      const isSchool = profile.educationLevel === 'Class 10' || profile.educationLevel === 'Class 11-12';
      return {
        fitReason: `${studentName} (${profile.educationLevel}) brings a ${(profile.workStyle || 'builder').toLowerCase()} approach aligned with ${role}, making ${opportunity.title} a strong fit right now.`,
        hookLine: `"Hi! I'm ${studentName} (${profile.educationLevel}), focusing on ${role}. For ${opportunity.title}, I'm building a working prototype solving a concrete Indian student/user pain point—here is my live demo & 60-second walkthrough."`,
        threeStepPlan: [
          `Scope 1 crisp problem for ${opportunity.title} (${opportunity.deadline}) tied to ${role}—keep it focused so you ship cleanly before deadline.`,
          isSchool
            ? 'Build a clean interactive visual model or live mini-web demo with 3 real classmate test notes instead of slides alone.'
            : 'Ship a public working demo link + clean GitHub README with architecture diagram and 2 measurable benchmarks.',
          `Prepare a 60-second opening pitch highlighting why ${opportunity.eligibility} matters and how your prototype solves the root friction.`,
        ],
        submissionEdge: `90% of ${opportunity.type.toLowerCase()} entries only submit static decks. Submitting a clickable demo link that loads cleanly without login immediately puts ${studentName} in the top 10%.`,
      };
    },
  });
}

export async function chatWithCoPilot({ state, userMessage }) {
  const completedCount = (state.roadmap?.weeks || []).reduce(
    (acc, w) => acc + w.tasks.filter((t) => t.done).length,
    0
  );
  const totalCount = (state.roadmap?.weeks || []).reduce((acc, w) => acc + w.tasks.length, 0);
  const lockedCareer = state.careerPaths.find((p) => p.id === state.lockedPathId) || state.careerPaths[0];

  const systemPrompt = `You are the persistent "Co-Pilot Agent" inside CareerOS.
You remember the student's profile, simulation scores, locked career, and roadmap progress.
If the user asks to adjust their schedule, bandwidth, hours (e.g. "I only have 5 hours this week"), difficulty, or focus, you MUST output a "roadmapPatch" that updates their current roadmap and weekly action plan!
Return JSON ONLY:
{
  "reply": "Concise, motivating, practical 2-4 sentence response directly addressing their state and request.",
  "roadmapPatch": null OR {
    "adjustedNote": "Updated pacing note (e.g. Adjusted to 5 hrs/week light sprint)",
    "week1Tasks": [
      { "id": "adj1", "title": "Compressed high-leverage task", "est": "1.5h", "done": false }
    ],
    "weeklyActionPlan": [
      { "id": "act-adj-1", "title": "Updated bite-sized task 1", "tag": "Adjusted", "done": false },
      { "id": "act-adj-2", "title": "Updated bite-sized task 2", "tag": "Adjusted", "done": false },
      { "id": "act-adj-3", "title": "Updated bite-sized task 3", "tag": "Adjusted", "done": false }
    ]
  }
}`;

  const userPrompt = `Current Memory:
- Student: ${state.profile?.name || 'Student'} (${state.profile?.educationLevel})
- Bandwidth: ${state.profile?.weeklyBandwidth}
- Locked Career: ${lockedCareer?.title || 'Not locked yet'}
- Simulation Scores: ${JSON.stringify(state.simulation?.scores || {})}
- Roadmap Progress: ${completedCount}/${totalCount} tasks done
- Current Week 1 Tasks: ${JSON.stringify(state.roadmap?.weeks?.[0]?.tasks || [])}
- User Message: "${userMessage}"`;

  return callGeminiJSON({
    systemPrompt,
    userPrompt,
    fallback: () => buildFallbackCopilotReply({ state, lockedCareer, completedCount, totalCount, userMessage }),
  });
}

function buildFallbackCopilotReply({ state, lockedCareer, completedCount, totalCount, userMessage }) {
  const msg = userMessage.toLowerCase();
  const hoursMatch = msg.match(/(\d+)\s*(?:hr|hrs|hour|hours)/i);
  const wantsAdjust =
    Boolean(hoursMatch) ||
    /adjust|less time|busy|exam|heavy|lighter|replan|re-plan|only have|change|focus/i.test(msg);

  const careerName = lockedCareer?.title || 'your target path';

  if (wantsAdjust) {
    const hrs = hoursMatch ? Number(hoursMatch[1]) : 5;
    const isTiny = hrs <= 6;
    const perTask = isTiny ? '1.5h' : '2h';
    const note = `Dynamically adjusted by Co-Pilot to ${hrs} hrs/week${msg.includes('exam') ? ' (Exam-Safe Mode)' : ''}`;

    const newWeek1 = [
      {
        id: `adj-${Date.now()}-1`,
        title: `Core focus (${perTask}): Ship 1 tiny working proof for ${careerName}`,
        est: perTask,
        done: false,
      },
      {
        id: `adj-${Date.now()}-2`,
        title: `Quick win (1h): Document 1 problem/solution note in your GitHub README`,
        est: '1h',
        done: false,
      },
      {
        id: `adj-${Date.now()}-3`,
        title: `Momentum check (45m): Shortlist 1 matched deadline on Opportunity Radar`,
        est: '45m',
        done: false,
      },
    ];

    const newPlan = [
      { id: `ap-${Date.now()}-1`, title: `Finish 1 core ${careerName} micro-build (${perTask})`, tag: `${hrs}h Plan`, done: false },
      { id: `ap-${Date.now()}-2`, title: 'Update GitHub README with 3-bullet learnings (1h)', tag: 'Proof', done: false },
      { id: `ap-${Date.now()}-3`, title: 'Review 1 matched hackathon/internship pitch (45m)', tag: 'Radar', done: false },
    ];

    return {
      reply: `Got it—I've re-balanced your roadmap and **This Week's Action Plan** to fit **${hrs} hours/week** without losing momentum on **${careerName}**. I trimmed extra fluff so you ship one concrete proof-of-work artifact and stay exam-safe.`,
      roadmapPatch: {
        adjustedNote: note,
        week1Tasks: newWeek1,
        weeklyActionPlan: newPlan,
      },
    };
  }

  if (/project|sprint|build|github/i.test(msg)) {
    return {
      reply: `You've completed **${completedCount}/${totalCount}** roadmap tasks toward **${careerName}**. Head to **Roadmap & Sprint** and hit **Generate 48h Weekend Sprint**—building one small deployed app beats 10 watched tutorials when applying to Indian internships or Hack2Skill.`,
      roadmapPatch: null,
    };
  }

  if (/internship|hackathon|apply|resume|opportunity/i.test(msg)) {
    return {
      reply: `Based on your **${state.profile?.educationLevel}** level and **${careerName}** path, check the **Opportunity Radar** right below or in the Radar tab. Click **"Generate Pitch Strategy"** on any match to get a custom copy-paste hook tailored to your simulation scores.`,
      roadmapPatch: null,
    };
  }

  return {
    reply: `I'm tracking your **${state.profile?.educationLevel}** journey toward **${careerName}** (${completedCount}/${totalCount} roadmap tasks done). Ask me anytime to compress your weekly hours (e.g. *"I only have 5 hours this week, adjust my plan"*), suggest a hackathon strategy, or critique your next build step.`,
    roadmapPatch: null,
  };
}
