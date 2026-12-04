// Centralized Reactive State Store with localStorage Persistence

import { DEMO_PERSONAS, CURATED_OPPORTUNITIES } from './data.js';

const STORAGE_KEY = 'careeros_v1_state';

export function getLockedCareer(currentState) {
  if (!currentState) return null;
  return (
    (currentState.careerPaths || []).find((p) => p.id === currentState.lockedPathId) ||
    (currentState.careerPaths || []).find((p) => p.id === currentState.selectedPathId) ||
    null
  );
}

export function computeReadinessScore(currentState) {
  if (!currentState) return 0;
  let score = 0;
  if ((currentState.careerPaths || []).length > 0) score += 15;
  if (currentState.simulation?.completed) score += 20;
  if (currentState.lockedPathId) score += 10;

  const weeks = currentState.roadmap?.weeks || [];
  let totalTasks = 0;
  let doneTasks = 0;
  weeks.forEach((w) => {
    (w.tasks || []).forEach((t) => {
      totalTasks += 1;
      if (t.done) doneTasks += 1;
    });
  });

  if (totalTasks > 0) {
    score += Math.round((doneTasks / totalTasks) * 40);
  }

  const sprintTasks = currentState.weekendSprint?.checklist || [];
  if (sprintTasks.length > 0) {
    const sprintDone = sprintTasks.filter((s) => s.done).length;
    score += 5 + Math.round((sprintDone / sprintTasks.length) * 10);
  }

  return Math.min(100, score);
}

/**
 * Single source of truth for persona name, grade/year, career track, and readiness
 * across the bottom-left profile badge, Opportunity Radar header, and Co-Pilot Context panel.
 */
export function getPersonaSummary(currentState) {
  const rawName = (currentState?.profile?.name || '').trim();
  const name = rawName || 'Student Explorer';
  const educationLevel = currentState?.profile?.educationLevel || 'Class 10';
  const locked = getLockedCareer(currentState);
  const workStyle = currentState?.profile?.workStyle || 'Building things';
  const careerTrack = locked
    ? locked.title
    : `${workStyle} Track (Discovery)`;
  const readiness = computeReadinessScore(currentState);

  return {
    name,
    educationLevel,
    careerTrack,
    readiness,
    isLocked: Boolean(currentState?.lockedPathId && locked),
  };
}

/**
 * Always produces 3 concrete, actionable weekly tasks tailored to the active persona
 * and their current Readiness Index (never falls back to an empty placeholder).
 */
export function buildDefaultWeeklyActionPlan(currentState) {
  const summary = getPersonaSummary(currentState);
  const isSchool = summary.educationLevel === 'Class 10' || summary.educationLevel === 'Class 11-12';
  const readiness = summary.readiness;

  // If roadmap is active, build from remaining roadmap tasks + sprint/radar
  const weeks = currentState?.roadmap?.weeks || [];
  if (weeks.length > 0) {
    const pendingTasks = [];
    weeks.forEach((w) => {
      (w.tasks || []).forEach((t) => {
        if (!t.done && pendingTasks.length < 2) {
          pendingTasks.push({
            id: `ap-${t.id}`,
            title: `${t.title} (${t.est || '1h'})`,
            tag: `Week ${w.week}`,
            done: false,
          });
        }
      });
    });
    const topOpp = getMatchedOpportunities(currentState, 1)[0];
    while (pendingTasks.length < 2) {
      pendingTasks.push({
        id: `ap-sprint-${pendingTasks.length}`,
        title: `Complete next 48h Weekend Sprint milestone for ${summary.careerTrack}`,
        tag: 'Sprint',
        done: false,
      });
    }
    pendingTasks.push({
      id: `ap-opp-${topOpp?.id || 'radar'}`,
      title: `Prep pitch strategy for ${topOpp ? topOpp.title.split('—')[0].trim() : 'matched opportunity'}`,
      tag: 'Radar',
      done: false,
    });
    return pendingTasks;
  }

  // Mid-readiness (paths generated, not yet locked)
  if (readiness >= 15 || (currentState?.careerPaths || []).length > 0) {
    const firstPath = currentState.careerPaths[0]?.title || summary.careerTrack;
    const topOpp = getMatchedOpportunities(currentState, 1)[0];
    return [
      {
        id: 'ap-mid-1',
        title: `Run the 3-step Micro-Simulator for ${firstPath}`,
        tag: `${readiness}% Ready`,
        done: Boolean(currentState?.simulation?.completed),
      },
      {
        id: 'ap-mid-2',
        title: `Lock in your preferred path to unlock the 4-week Proof-of-Work plan`,
        tag: 'Roadmap',
        done: false,
      },
      {
        id: 'ap-mid-3',
        title: `Generate Pitch Strategy for ${topOpp ? topOpp.title.split('—')[0].trim() : 'your top matched challenge'}`,
        tag: 'Opportunity',
        done: false,
      },
    ];
  }

  // Initial / Discovery Stage (Readiness 0%)
  if (isSchool) {
    return [
      {
        id: 'ap-init-s1',
        title: `Complete the 5-step Ikigai quiz to compare ${summary.educationLevel} streams`,
        tag: 'Step 1',
        done: false,
      },
      {
        id: 'ap-init-s2',
        title: 'Test-drive 1 Day-in-the-Life career simulation before choosing Class 11 subjects',
        tag: 'Sim',
        done: false,
      },
      {
        id: 'ap-init-s3',
        title: 'Check eligibility for INSPIRE Awards – MANAK & Atal Tinkering Marathon',
        tag: 'School Opp',
        done: false,
      },
    ];
  }

  return [
    {
      id: 'ap-init-c1',
      title: `Finish the 5-step Ikigai quiz tailored to ${summary.educationLevel}`,
      tag: 'Step 1',
      done: false,
    },
    {
      id: 'ap-init-c2',
      title: 'Run a 3-step workplace crisis simulation to benchmark your Analytical & Execution fit',
      tag: 'Sim',
      done: false,
    },
    {
      id: 'ap-init-c3',
      title: 'Explore Smart India Hackathon (SIH) & Buildathon tracks on Opportunity Radar',
      tag: 'Hackathon',
      done: false,
    },
  ];
}

export function createInitialState() {
  const base = {
    activeView: 'onboarding', // 'onboarding' | 'simulator' | 'roadmap' | 'opportunities'
    onboardingStep: 1, // 1..5, or 6 when paths are generated
    profile: {
      name: '',
      educationLevel: 'Class 10',
      flowActivities: [],
      workStyle: 'Building things',
      yearGoal: 'Pick the right Class 11 stream & build my first real project',
      weeklyBandwidth: '8-12 hrs/week',
      extraContext: '',
    },
    careerPaths: [],
    selectedPathId: null,
    simulation: {
      careerId: null,
      careerTitle: '',
      currentStep: 0, // 0 = not started, 1..3 = active step
      completed: false,
      scores: { analytical: 50, creative: 50, execution: 50 },
      activeScenario: null,
      lastFeedback: null,
      history: [],
      verdict: null,
    },
    lockedPathId: null,
    roadmap: null,
    weekendSprint: null,
    weeklyActionPlan: [],
    activePitchStrategy: null, // { opportunity, strategy, loading } rendered in Co-Pilot panel
    copilotMessages: [
      {
        role: 'assistant',
        text: 'Welcome to **CareerOS**. Complete the 5-step Ikigai Discovery or load a **1-Click Demo Persona** (`Aarav` or `Priya`) to watch me track your simulation aptitude, roadmap progress, and weekly opportunities.',
      },
    ],
    activeDemoId: null,
    mobileCopilotOpen: false,
    mobileNavOpen: false,
    settingsOpen: false,
    busy: {
      paths: false,
      sim: false,
      roadmap: false,
      sprint: false,
      copilot: false,
    },
    lastAiSource: 'builtin',
  };

  base.weeklyActionPlan = buildDefaultWeeklyActionPlan(base);
  return base;
}

function loadPersistedState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw);
    const base = createInitialState();
    const merged = {
      ...base,
      ...parsed,
      mobileCopilotOpen: false,
      mobileNavOpen: false,
      settingsOpen: false,
      busy: base.busy,
    };
    if (!Array.isArray(merged.weeklyActionPlan) || merged.weeklyActionPlan.length === 0) {
      merged.weeklyActionPlan = buildDefaultWeeklyActionPlan(merged);
    }
    return merged;
  } catch {
    return createInitialState();
  }
}

let state = loadPersistedState();
const listeners = new Set();

export function getState() {
  return state;
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function persist() {
  try {
    const { mobileCopilotOpen, mobileNavOpen, settingsOpen, busy, ...toSave } = state;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave));
  } catch {
    // ignore quota issues
  }
}

export function setState(updater) {
  const next = typeof updater === 'function' ? updater(state) : { ...state, ...updater };
  state = next;
  persist();
  listeners.forEach((fn) => fn(state));
}

export function resetState() {
  const fresh = createInitialState();
  state = fresh;
  persist();
  listeners.forEach((fn) => fn(state));
}

/**
 * Updates custom profile fields safely so a custom student profile never stays mixed
 * with a previously loaded Demo Persona (e.g., Aarav or Priya).
 */
export function updateCustomProfile(profilePatch, { resetDemoProgress = false } = {}) {
  setState((prev) => {
    const wasDemo = Boolean(prev.activeDemoId);
    const nextProfile = { ...prev.profile, ...profilePatch };
    const levelChanged =
      profilePatch.educationLevel !== undefined &&
      profilePatch.educationLevel !== prev.profile.educationLevel;
    const shouldClearDemoArtifacts = (wasDemo && (resetDemoProgress || levelChanged || profilePatch.name !== undefined));

    const next = {
      ...prev,
      activeDemoId: null,
      profile: nextProfile,
      activePitchStrategy: levelChanged ? null : prev.activePitchStrategy,
    };

    if (shouldClearDemoArtifacts) {
      const fresh = createInitialState();
      next.careerPaths = [];
      next.selectedPathId = null;
      next.lockedPathId = null;
      next.roadmap = null;
      next.weekendSprint = null;
      next.simulation = fresh.simulation;
      next.copilotMessages = [
        {
          role: 'assistant',
          text: `Profile updated for **${(nextProfile.name || 'Student Explorer').trim()}** (${nextProfile.educationLevel}). Finish the 5-step Ikigai quiz to unlock tailored paths and opportunities!`,
        },
      ];
    }

    if (!next.roadmap) {
      next.weeklyActionPlan = buildDefaultWeeklyActionPlan(next);
    }
    return next;
  });
}

export function loadDemoPersona(personaId) {
  const demo = DEMO_PERSONAS[personaId];
  if (!demo) return;
  const fresh = createInitialState();
  state = {
    ...fresh,
    activeView: 'roadmap',
    onboardingStep: 6,
    activeDemoId: demo.id,
    profile: structuredClone(demo.profile),
    careerPaths: structuredClone(demo.careerPaths),
    selectedPathId: demo.selectedPathId,
    simulation: structuredClone(demo.simulation),
    lockedPathId: demo.lockedPathId,
    roadmap: structuredClone(demo.roadmap),
    weekendSprint: structuredClone(demo.weekendSprint),
    weeklyActionPlan: structuredClone(demo.weeklyActionPlan),
    copilotMessages: structuredClone(demo.copilotMessages),
    activePitchStrategy: null,
  };
  persist();
  listeners.forEach((fn) => fn(state));
}

export function getMatchedOpportunities(currentState = state, limit = 8) {
  const level = currentState.profile?.educationLevel || 'Class 10';
  const lockedPath = getLockedCareer(currentState);
  const domain = lockedPath?.domainTag || 'AI';

  // Strictly match opportunities eligible for the student's current grade/year
  const eligible = CURATED_OPPORTUNITIES.filter((opp) => opp.levelTags.includes(level));

  const scored = eligible.map((opp) => {
    let relevance = 0;
    if (opp.domainTags.includes(domain)) relevance += 3;
    if (opp.domainTags.includes('Wildcard')) relevance += 1;
    return { ...opp, relevance };
  });

  scored.sort((a, b) => b.relevance - a.relevance);
  return scored.slice(0, limit);
}
