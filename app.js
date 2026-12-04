// CareerOS: Future-Self Simulator — Main OS Shell & Event Controller

import {
  getState,
  setState,
  subscribe,
  resetState,
  loadDemoPersona,
  updateCustomProfile,
  getPersonaSummary,
  buildDefaultWeeklyActionPlan,
  getLockedCareer,
} from './store.js';
import {
  detectGeminiMode,
  getGeminiStatus,
  setUserApiKey,
  generateCareerPaths,
  generateSimulationStep,
  evaluateSimulationStep,
  generateRoadmap,
  generateWeekendSprint,
  generatePitchStrategy,
  chatWithCoPilot,
} from './gemini.js';
import { CURATED_OPPORTUNITIES } from './data.js';
import { icon, escapeHtml } from './icons.js';
import { renderOnboardingView } from './components/LandingOnboarding.js';
import { renderSimulatorView } from './components/SimulatorView.js';
import { renderRoadmapView } from './components/RoadmapSprintView.js';
import { renderOpportunitiesView } from './components/OpportunitiesView.js';
import { renderCoPilotContent } from './components/CoPilotSidebar.js';
import { renderSettingsModal } from './components/Modals.js';

const root = document.getElementById('app');

function render() {
  const state = getState();
  const summary = getPersonaSummary(state);
  const aiStatus = getGeminiStatus();

  const navItems = [
    { id: 'onboarding', label: 'Ikigai Discovery', code: '01', iconName: 'compass', ready: state.careerPaths.length > 0 },
    { id: 'simulator', label: 'Micro-Simulator', code: '02', iconName: 'cpu', ready: state.simulation?.completed },
    { id: 'roadmap', label: 'Roadmap & Sprint', code: '03', iconName: 'map', ready: Boolean(state.roadmap) },
    { id: 'opportunities', label: 'Opportunity Radar', code: '04', iconName: 'radar', ready: true },
  ];

  let mainContent = '';
  if (state.activeView === 'onboarding') mainContent = renderOnboardingView(state);
  else if (state.activeView === 'simulator') mainContent = renderSimulatorView(state);
  else if (state.activeView === 'roadmap') mainContent = renderRoadmapView(state);
  else mainContent = renderOpportunitiesView(state);

  root.innerHTML = `
    <div class="h-screen flex flex-col bg-[#090b10] text-slate-100 overflow-hidden">
      <!-- Top OS Bar -->
      <header class="h-14 border-b border-white/10 bg-[#0c0f17]/95 backdrop-blur px-3 md:px-5 flex items-center justify-between gap-3 flex-shrink-0 z-30">
        <div class="flex items-center gap-3">
          <button
            data-action="toggle-mobile-nav"
            class="lg:hidden p-2 rounded-lg text-slate-300 hover:bg-white/5"
            aria-label="Open menu"
          >
            ${icon('menu', 'w-5 h-5')}
          </button>

          <button data-action="nav" data-view="onboarding" class="flex items-center gap-2.5 text-left">
            <div class="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 via-violet-500 to-emerald-400 p-[1px]">
              <div class="w-full h-full rounded-[11px] bg-[#0c0f17] flex items-center justify-center text-indigo-300">
                ${icon('terminal', 'w-4 h-4')}
              </div>
            </div>
            <div>
              <div class="flex items-center gap-2">
                <span class="text-sm font-bold tracking-tight text-white">CareerOS</span>
                <span class="hidden sm:inline-block px-1.5 py-0.5 rounded bg-white/5 border border-white/10 text-[10px] font-mono text-slate-400">
                  Future-Self Sim
                </span>
              </div>
            </div>
          </button>
        </div>

        <!-- Center/Right Quick Controls -->
        <div class="flex items-center gap-2">
          <!-- Quick Demo Persona Pills -->
          <div class="hidden md:flex items-center gap-1.5 px-2 py-1 rounded-xl bg-slate-900/90 border border-white/10">
            <span class="text-[10px] font-mono text-slate-400 px-1">DEMO:</span>
            <button
              data-action="load-demo"
              data-demo="aarav"
              class="px-2.5 py-1 rounded-lg text-[11px] font-medium transition ${
                state.activeDemoId === 'aarav'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-300 hover:bg-white/5'
              }"
            >
              Aarav (Class 10)
            </button>
            <button
              data-action="load-demo"
              data-demo="priya"
              class="px-2.5 py-1 rounded-lg text-[11px] font-medium transition ${
                state.activeDemoId === 'priya'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-300 hover:bg-white/5'
              }"
            >
              Priya (2nd Yr CSE)
            </button>
          </div>

          <!-- AI Engine Status Pill -->
          <button
            data-action="open-settings"
            class="px-2.5 py-1.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 border border-white/10 text-[11px] font-mono flex items-center gap-2 transition"
            title="AI Engine Status"
          >
            <span class="w-2 h-2 rounded-full bg-emerald-400 status-dot-live"></span>
            <span class="hidden sm:inline text-slate-200">${escapeHtml(aiStatus.label)}</span>
          </button>

          <!-- Mobile/Tablet Co-Pilot Drawer Button -->
          <button
            data-action="open-mobile-copilot"
            class="xl:hidden px-3 py-1.5 rounded-xl bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/35 text-xs font-semibold text-indigo-200 flex items-center gap-1.5"
          >
            ${icon('bot', 'w-4 h-4')}
            <span>Co-Pilot</span>
          </button>
        </div>
      </header>

      <!-- Main 3-Column OS Body -->
      <div class="flex-1 flex min-h-0 overflow-hidden relative">
        <!-- Left OS Rail (Desktop) -->
        <aside class="hidden lg:flex w-64 border-r border-white/10 bg-[#0d1017] flex-col justify-between p-4 flex-shrink-0">
          ${renderLeftNavBody(state, navItems, summary)}
        </aside>

        <!-- Mobile Left Nav Drawer -->
        ${
          state.mobileNavOpen
            ? `
          <div class="fixed inset-0 z-40 lg:hidden bg-black/70 backdrop-blur-sm flex" data-action="close-mobile-nav-backdrop">
            <aside class="w-72 bg-[#0d1017] border-r border-white/10 p-4 flex flex-col justify-between h-full" onclick="event.stopPropagation()">
              ${renderLeftNavBody(state, navItems, summary, true)}
            </aside>
          </div>
        `
            : ''
        }

        <!-- Center Workspace Canvas -->
        <main class="flex-1 overflow-y-auto os-grid-bg p-4 md:p-6 lg:p-8">
          ${mainContent}
        </main>

        <!-- Right Persistent Co-Pilot Agent Sidebar (Desktop XL+) -->
        <aside class="hidden xl:flex w-96 border-l border-white/10 flex-col flex-shrink-0 min-h-0">
          ${renderCoPilotContent(state)}
        </aside>

        <!-- Slide-Out Co-Pilot Drawer (< XL) -->
        ${
          state.mobileCopilotOpen
            ? `
          <div class="fixed inset-0 z-40 xl:hidden bg-black/70 backdrop-blur-sm flex justify-end" data-action="close-mobile-copilot-backdrop">
            <aside class="w-full max-w-sm h-full border-l border-white/10 flex flex-col" onclick="event.stopPropagation()">
              ${renderCoPilotContent(state)}
            </aside>
          </div>
        `
            : ''
        }
      </div>
    </div>

    ${renderSettingsModal(state.settingsOpen)}
  `;

  // Keep Pitch Strategy visible at top of Co-Pilot when active, otherwise scroll chat to bottom
  const pitchCard = document.getElementById('copilot-pitch-card');
  const copilotScroll = document.getElementById('copilot-scroll-container');
  if (copilotScroll) {
    if (pitchCard && state.scrollCoPilotToPitch) {
      copilotScroll.scrollTop = 0;
    } else if (!pitchCard) {
      copilotScroll.scrollTop = copilotScroll.scrollHeight;
    }
  }
}

function renderLeftNavBody(state, navItems, summary, isMobile = false) {
  return `
    <div class="space-y-5">
      ${
        isMobile
          ? `
        <div class="flex items-center justify-between pb-2 border-b border-white/10">
          <span class="text-sm font-bold text-white">CareerOS Navigation</span>
          <button data-action="close-mobile-nav" class="p-1 text-slate-400 hover:text-white">${icon('close', 'w-4 h-4')}</button>
        </div>
      `
          : ''
      }

      <!-- Modules Navigation -->
      <nav class="space-y-1.5">
        <div class="px-2 text-[10px] font-mono uppercase tracking-wider text-slate-500">OS Modules</div>
        ${navItems
          .map((item) => {
            const active = state.activeView === item.id;
            return `
              <button
                data-action="nav"
                data-view="${item.id}"
                class="w-full px-3 py-2.5 rounded-xl text-left flex items-center justify-between gap-2 transition ${
                  active
                    ? 'bg-indigo-600/20 border border-indigo-500/40 text-white'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-white/5 border border-transparent'
                }"
              >
                <div class="flex items-center gap-2.5 min-w-0">
                  <span class="${active ? 'text-indigo-400' : 'text-slate-500'}">${icon(item.iconName, 'w-4 h-4')}</span>
                  <span class="text-xs font-medium truncate">${escapeHtml(item.label)}</span>
                </div>
                <span class="text-[10px] font-mono ${item.ready ? 'text-emerald-400' : 'text-slate-600'}">
                  ${item.code}
                </span>
              </button>
            `;
          })
          .join('')}
      </nav>

      <!-- Live Career Readiness Card -->
      <div class="p-3.5 rounded-2xl bg-slate-900/80 border border-white/10 space-y-3">
        <div class="flex items-center justify-between">
          <span class="text-[10px] font-mono uppercase tracking-wider text-slate-400">Readiness Index</span>
          <span class="text-xs font-mono font-bold text-emerald-400">${summary.readiness}%</span>
        </div>
        <div class="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
          <div class="h-full bg-gradient-to-r from-indigo-500 to-emerald-400 rounded-full transition-all duration-500" style="width: ${summary.readiness}%"></div>
        </div>
        <div class="text-[11px] text-slate-300 leading-snug">
          <span class="text-slate-500">${summary.isLocked ? 'Locked Path:' : 'Active Track:'}</span>
          <strong class="text-white">${escapeHtml(summary.careerTrack)}</strong>
        </div>
      </div>

      ${
        isMobile
          ? `
        <div class="space-y-2 pt-2 border-t border-white/10">
          <div class="text-[10px] font-mono uppercase text-slate-500">1-Click Demo Personas</div>
          <button data-action="load-demo" data-demo="aarav" class="w-full px-3 py-2 rounded-xl bg-slate-900 border border-white/10 text-xs text-left text-slate-200">
            Load Aarav (Class 10)
          </button>
          <button data-action="load-demo" data-demo="priya" class="w-full px-3 py-2 rounded-xl bg-slate-900 border border-white/10 text-xs text-left text-slate-200">
            Load Priya (2nd Yr CSE)
          </button>
        </div>
      `
          : ''
      }
    </div>

    <!-- Bottom Profile & Reset -->
    <div class="pt-4 border-t border-white/10 space-y-2.5">
      <div class="flex items-center gap-2.5 px-1">
        <div class="w-8 h-8 rounded-lg bg-slate-800 border border-white/10 flex items-center justify-center text-slate-300 flex-shrink-0">
          ${icon('user', 'w-4 h-4')}
        </div>
        <div class="min-w-0">
          <div data-sync="profile-name" class="text-xs font-semibold text-white truncate">${escapeHtml(summary.name)}</div>
          <div class="text-[10px] text-slate-400 truncate">${escapeHtml(summary.educationLevel)} • ${escapeHtml(summary.careerTrack)}</div>
        </div>
      </div>
      <button
        data-action="reset-os"
        class="w-full py-2 px-3 rounded-xl text-[11px] font-medium border border-white/10 hover:bg-rose-500/10 hover:border-rose-500/30 text-slate-400 hover:text-rose-300 transition flex items-center justify-center gap-1.5"
      >
        ${icon('refresh', 'w-3 h-3')}
        <span>Reset Session</span>
      </button>
    </div>
  `;
}

// ============================================================================
// Sync Text Inputs Before Wizard Step Navigation
// ============================================================================
function syncWizardInputsToState() {
  const nameInput = document.getElementById('input-student-name');
  const goalInput = document.getElementById('input-custom-goal');
  const extraInput = document.getElementById('input-extra-context');

  if (!nameInput && !goalInput && !extraInput) return;

  const prev = getState().profile;
  const patch = {};
  let changed = false;

  if (nameInput && nameInput.value !== prev.name) {
    patch.name = nameInput.value;
    changed = true;
  }
  if (goalInput && goalInput.value !== prev.yearGoal) {
    patch.yearGoal = goalInput.value;
    changed = true;
  }
  if (extraInput && extraInput.value !== prev.extraContext) {
    patch.extraContext = extraInput.value;
    changed = true;
  }

  if (changed) {
    updateCustomProfile(patch);
  }
}

// ============================================================================
// Async AI Flow Orchestrators
// ============================================================================
async function handleAnalyzeIkigai() {
  syncWizardInputsToState();
  const current = getState();
  const profile = {
    ...current.profile,
    flowActivities:
      current.profile.flowActivities.length > 0
        ? current.profile.flowActivities
        : ['Building apps, bots, or tinkering with code'],
  };

  setState((prev) => ({ ...prev, profile, busy: { ...prev.busy, paths: true } }));

  const { data, source } = await generateCareerPaths(profile);
  const paths = data?.paths || [];

  setState((prev) => {
    const updated = {
      ...prev,
      careerPaths: paths,
      onboardingStep: 6,
      lastAiSource: source,
      busy: { ...prev.busy, paths: false },
      copilotMessages: [
        ...prev.copilotMessages,
        {
          role: 'assistant',
          text: `I synthesized **3 distinct career paths** for your **${profile.educationLevel}** profile! Click **"Test-Drive in Micro-Simulator"** on any card to experience a real day-in-the-life crisis before deciding.`,
        },
      ],
    };
    updated.weeklyActionPlan = buildDefaultWeeklyActionPlan(updated);
    return updated;
  });
}

async function handleLaunchSim(pathId, forceRestart = false) {
  const state = getState();
  const career = state.careerPaths.find((p) => p.id === pathId);
  if (!career) return;

  // If already completed this exact simulation and not forcing restart, show verdict
  if (!forceRestart && state.simulation?.careerId === career.id && state.simulation?.completed) {
    setState((prev) => ({ ...prev, activeView: 'simulator', selectedPathId: career.id }));
    return;
  }

  setState((prev) => ({
    ...prev,
    activeView: 'simulator',
    selectedPathId: career.id,
    busy: { ...prev.busy, sim: true },
    simulation: {
      careerId: career.id,
      careerTitle: career.title,
      currentStep: 1,
      completed: false,
      scores: { analytical: 55, creative: 55, execution: 55 },
      activeScenario: null,
      lastFeedback: null,
      history: [],
      verdict: null,
    },
  }));

  const { data, source } = await generateSimulationStep({
    profile: getState().profile,
    career,
    stepNumber: 1,
    history: [],
  });

  setState((prev) => ({
    ...prev,
    lastAiSource: source,
    busy: { ...prev.busy, sim: false },
    simulation: {
      ...prev.simulation,
      activeScenario: data,
    },
  }));
}

async function handleSubmitSimMove(userResponse) {
  const state = getState();
  const sim = state.simulation;
  const career = state.careerPaths.find((p) => p.id === sim.careerId);
  if (!career || !sim.activeScenario || state.busy.sim) return;

  const stepNumber = sim.currentStep;
  setState((prev) => ({ ...prev, busy: { ...prev.busy, sim: true } }));

  const { data: evalData, source } = await evaluateSimulationStep({
    profile: state.profile,
    career,
    scenarioObj: sim.activeScenario,
    userResponse,
    currentScores: sim.scores,
    stepNumber,
  });

  const deltas = evalData.deltas || { analytical: 8, creative: 8, execution: 8 };
  const nextScores = {
    analytical: Math.min(99, sim.scores.analytical + (Number(deltas.analytical) || 6)),
    creative: Math.min(99, sim.scores.creative + (Number(deltas.creative) || 6)),
    execution: Math.min(99, sim.scores.execution + (Number(deltas.execution) || 6)),
  };

  const historyEntry = {
    step: stepNumber,
    scenario: sim.activeScenario.scenario,
    chosenLabel: userResponse,
    feedback: evalData.feedback,
    deltas,
  };

  const nextHistory = [...sim.history, historyEntry];

  if (stepNumber >= 3) {
    setState((prev) => ({
      ...prev,
      lastAiSource: source,
      busy: { ...prev.busy, sim: false },
      simulation: {
        ...prev.simulation,
        scores: nextScores,
        history: nextHistory,
        lastFeedback: evalData.feedback,
        completed: true,
        verdict: evalData.verdict,
        activeScenario: null,
      },
      copilotMessages: [
        ...prev.copilotMessages,
        {
          role: 'assistant',
          text: `Simulation complete for **${career.title}**! Your Day-to-Day Fit scored **${evalData.verdict?.enjoymentScore || 88}%** (A:${nextScores.analytical} / C:${nextScores.creative} / E:${nextScores.execution}). Ready to lock this path and build your 4-week roadmap?`,
        },
      ],
    }));
    return;
  }

  const nextStep = stepNumber + 1;
  setState((prev) => ({
    ...prev,
    lastAiSource: source,
    simulation: {
      ...prev.simulation,
      currentStep: nextStep,
      scores: nextScores,
      history: nextHistory,
      lastFeedback: evalData.feedback,
      activeScenario: null,
    },
  }));

  const { data: nextScenario } = await generateSimulationStep({
    profile: getState().profile,
    career,
    stepNumber: nextStep,
    history: nextHistory,
  });

  setState((prev) => ({
    ...prev,
    busy: { ...prev.busy, sim: false },
    simulation: {
      ...prev.simulation,
      activeScenario: nextScenario,
    },
  }));
}

async function handleLockInAndRoadmap(pathId) {
  const state = getState();
  const career = state.careerPaths.find((p) => p.id === pathId);
  if (!career) return;

  if (state.lockedPathId === career.id && state.roadmap) {
    setState((prev) => ({ ...prev, activeView: 'roadmap' }));
    return;
  }

  setState((prev) => ({
    ...prev,
    lockedPathId: career.id,
    selectedPathId: career.id,
    activeView: 'roadmap',
    busy: { ...prev.busy, roadmap: true },
  }));

  const { data: roadmapData, source } = await generateRoadmap({
    profile: state.profile,
    career,
    simScores: state.simulation?.scores,
  });

  const w1 = roadmapData?.weeks?.[0]?.tasks || [];
  const proactivePlan = [
    { id: `ap-${Date.now()}-1`, title: w1[0]?.title || `Start Week 1 milestone for ${career.title}`, tag: 'Week 1', done: false },
    { id: `ap-${Date.now()}-2`, title: w1[1]?.title || 'Set up public GitHub portfolio repo', tag: 'Proof', done: false },
    { id: `ap-${Date.now()}-3`, title: 'Generate a 48-hour Weekend Sprint mini-project', tag: 'Sprint', done: false },
  ];

  setState((prev) => ({
    ...prev,
    lastAiSource: source,
    roadmap: roadmapData,
    weeklyActionPlan: proactivePlan,
    weekendSprint: null,
    busy: { ...prev.busy, roadmap: false },
    copilotMessages: [
      ...prev.copilotMessages,
      {
        role: 'assistant',
        text: `Locked in **${career.title}**! I generated your 4-week Proof-of-Work roadmap and updated **This Week's Action Plan**. Click **Weekend Sprint Generator** when you're ready for a custom 48-hour portfolio build!`,
      },
    ],
  }));
}

async function handleGenerateSprint() {
  const state = getState();
  const career = getLockedCareer(state);
  if (!career || state.busy.sprint) return;

  const completedTasks = [];
  (state.roadmap?.weeks || []).forEach((w) => {
    w.tasks.forEach((t) => {
      if (t.done) completedTasks.push(t.title);
    });
  });

  setState((prev) => ({ ...prev, busy: { ...prev.busy, sprint: true } }));
  const { data: sprintData, source } = await generateWeekendSprint({
    profile: state.profile,
    career,
    completedTasks,
  });

  setState((prev) => ({
    ...prev,
    lastAiSource: source,
    weekendSprint: sprintData,
    busy: { ...prev.busy, sprint: false },
    copilotMessages: [
      ...prev.copilotMessages,
      {
        role: 'assistant',
        text: `Generated your 48-hour Weekend Sprint: **${sprintData.title}** (${sprintData.difficulty}). Check off each step as you build to boost your Career Readiness Score!`,
      },
    ],
  }));
}

async function handleOpenPitch(oppId) {
  const opp = CURATED_OPPORTUNITIES.find((o) => o.id === oppId);
  if (!opp) return;
  syncWizardInputsToState();
  const state = getState();
  const career = getLockedCareer(state);

  setState((prev) => ({
    ...prev,
    mobileCopilotOpen: true,
    scrollCoPilotToPitch: true,
    copiedPitchId: null,
    activePitchStrategy: { opportunity: opp, strategy: null, loading: true },
  }));

  const { data: strategy, source } = await generatePitchStrategy({
    profile: state.profile,
    career,
    opportunity: opp,
  });

  setState((prev) => ({
    ...prev,
    lastAiSource: source,
    scrollCoPilotToPitch: true,
    activePitchStrategy: { opportunity: opp, strategy, loading: false },
    copilotMessages: [
      ...prev.copilotMessages,
      {
        role: 'assistant',
        text: `Loaded your tailored **3-point pitch & prep plan** for **${opp.title}** in the Pitch Strategy card above!`,
      },
    ],
  }));
}

async function handleCopilotSend(messageText) {
  const text = (messageText || '').trim();
  if (!text || getState().busy.copilot) return;

  setState((prev) => ({
    ...prev,
    busy: { ...prev.busy, copilot: true },
    copilotMessages: [...prev.copilotMessages, { role: 'user', text }],
  }));

  const { data: res, source } = await chatWithCoPilot({
    state: getState(),
    userMessage: text,
  });

  setState((prev) => {
    let nextRoadmap = prev.roadmap;
    let nextActionPlan = prev.weeklyActionPlan;

    if (res?.roadmapPatch) {
      if (nextRoadmap && Array.isArray(nextRoadmap.weeks) && nextRoadmap.weeks.length > 0) {
        const updatedWeeks = nextRoadmap.weeks.map((w, idx) =>
          idx === 0 && Array.isArray(res.roadmapPatch.week1Tasks)
            ? { ...w, tasks: res.roadmapPatch.week1Tasks }
            : w
        );
        nextRoadmap = {
          ...nextRoadmap,
          adjustedNote: res.roadmapPatch.adjustedNote || nextRoadmap.adjustedNote,
          weeks: updatedWeeks,
        };
      }
      if (Array.isArray(res.roadmapPatch.weeklyActionPlan)) {
        nextActionPlan = res.roadmapPatch.weeklyActionPlan;
      }
    }

    return {
      ...prev,
      lastAiSource: source,
      roadmap: nextRoadmap,
      weeklyActionPlan: nextActionPlan,
      busy: { ...prev.busy, copilot: false },
      copilotMessages: [
        ...prev.copilotMessages,
        { role: 'assistant', text: res?.reply || 'Updated your workspace context.' },
      ],
    };
  });
}

// ============================================================================
// Global Event Delegation
// ============================================================================
root.addEventListener('click', (e) => {
  const el = e.target.closest('[data-action]');
  if (!el) return;
  const action = el.dataset.action;

  if (action === 'nav') {
    syncWizardInputsToState();
    const view = el.dataset.view;
    setState((prev) => ({ ...prev, activeView: view, mobileNavOpen: false, scrollCoPilotToPitch: false }));
  } else if (action === 'load-demo') {
    loadDemoPersona(el.dataset.demo);
  } else if (action === 'reset-os') {
    resetState();
  } else if (action === 'toggle-mobile-nav') {
    setState((prev) => ({ ...prev, mobileNavOpen: !prev.mobileNavOpen }));
  } else if (action === 'close-mobile-nav' || action === 'close-mobile-nav-backdrop') {
    setState((prev) => ({ ...prev, mobileNavOpen: false }));
  } else if (action === 'open-mobile-copilot') {
    setState((prev) => ({ ...prev, mobileCopilotOpen: true }));
  } else if (action === 'close-mobile-copilot' || action === 'close-mobile-copilot-backdrop') {
    setState((prev) => ({ ...prev, mobileCopilotOpen: false }));
  } else if (action === 'open-settings') {
    setState((prev) => ({ ...prev, settingsOpen: true }));
  } else if (action === 'close-settings' || action === 'close-settings-backdrop') {
    setState((prev) => ({ ...prev, settingsOpen: false }));
  } else if (action === 'clear-api-key') {
    setUserApiKey('');
    setState((prev) => ({ ...prev, settingsOpen: false }));
  } else if (action === 'close-pitch-card') {
    setState((prev) => ({ ...prev, activePitchStrategy: null, scrollCoPilotToPitch: false }));
  } else if (action === 'copy-pitch-hook') {
    const pitch = getState().activePitchStrategy;
    if (pitch?.strategy?.hookLine && navigator.clipboard) {
      navigator.clipboard.writeText(pitch.strategy.hookLine).catch(() => {});
    }
    setState((prev) => ({ ...prev, copiedPitchId: pitch?.opportunity?.id || null }));
  } else if (action === 'goto-step') {
    syncWizardInputsToState();
    setState((prev) => ({ ...prev, onboardingStep: Number(el.dataset.step) || 1 }));
  } else if (action === 'prev-step') {
    syncWizardInputsToState();
    setState((prev) => ({ ...prev, onboardingStep: Math.max(1, prev.onboardingStep - 1) }));
  } else if (action === 'next-step') {
    syncWizardInputsToState();
    setState((prev) => ({ ...prev, onboardingStep: Math.min(5, prev.onboardingStep + 1) }));
  } else if (action === 'select-edu') {
    syncWizardInputsToState();
    updateCustomProfile({ educationLevel: el.dataset.value });
  } else if (action === 'toggle-activity') {
    const value = el.dataset.value;
    const curr = getState().profile.flowActivities || [];
    const exists = curr.includes(value);
    const next = exists ? curr.filter((x) => x !== value) : [...curr.slice(-3), value];
    updateCustomProfile({ flowActivities: next });
  } else if (action === 'select-workstyle') {
    updateCustomProfile({ workStyle: el.dataset.value });
  } else if (action === 'select-goal') {
    updateCustomProfile({ yearGoal: el.dataset.value });
  } else if (action === 'select-bandwidth') {
    syncWizardInputsToState();
    updateCustomProfile({ weeklyBandwidth: el.dataset.value });
  } else if (action === 'reopen-wizard') {
    setState((prev) => ({ ...prev, onboardingStep: 1 }));
  } else if (action === 'analyze-ikigai') {
    handleAnalyzeIkigai();
  } else if (action === 'launch-sim') {
    handleLaunchSim(el.dataset.pathId, el.dataset.force === 'true');
  } else if (action === 'lock-path-direct' || action === 'lock-in-and-roadmap') {
    handleLockInAndRoadmap(el.dataset.pathId);
  } else if (action === 'sim-choose') {
    handleSubmitSimMove(el.dataset.choiceLabel);
  } else if (action === 'generate-sprint') {
    handleGenerateSprint();
  } else if (action === 'open-pitch') {
    handleOpenPitch(el.dataset.oppId);
  } else if (action === 'copilot-quick') {
    handleCopilotSend(el.dataset.prompt);
  }
});

root.addEventListener('input', (e) => {
  const el = e.target;
  if (el.id === 'input-student-name') {
    const raw = el.value.trim();
    const displayName = raw || 'Student Explorer';
    const level = getState().profile.educationLevel || 'Class 10';
    const leftName = document.querySelector('[data-sync="profile-name"]');
    const rightName = document.querySelector('[data-sync="copilot-name"]');
    if (leftName) leftName.textContent = displayName;
    if (rightName) rightName.textContent = `${displayName} • ${level}`;
  }
});

root.addEventListener('change', (e) => {
  const el = e.target;
  if (el.id === 'input-student-name' || el.id === 'input-custom-goal' || el.id === 'input-extra-context') {
    syncWizardInputsToState();
    return;
  }
  const action = el.dataset?.action;
  if (!action) return;

  if (action === 'toggle-roadmap-task') {
    const weekNum = Number(el.dataset.week);
    const taskId = el.dataset.taskId;
    setState((prev) => {
      if (!prev.roadmap) return prev;
      return {
        ...prev,
        roadmap: {
          ...prev.roadmap,
          weeks: prev.roadmap.weeks.map((w) =>
            w.week === weekNum
              ? {
                  ...w,
                  tasks: w.tasks.map((t) => (t.id === taskId ? { ...t, done: el.checked } : t)),
                }
              : w
          ),
        },
      };
    });
  } else if (action === 'toggle-sprint-step') {
    const stepId = el.dataset.stepId;
    setState((prev) => {
      if (!prev.weekendSprint) return prev;
      return {
        ...prev,
        weekendSprint: {
          ...prev.weekendSprint,
          checklist: prev.weekendSprint.checklist.map((s) =>
            s.id === stepId ? { ...s, done: el.checked } : s
          ),
        },
      };
    });
  } else if (action === 'toggle-weekly-action') {
    const actionId = el.dataset.actionId;
    setState((prev) => ({
      ...prev,
      weeklyActionPlan: prev.weeklyActionPlan.map((item) =>
        item.id === actionId ? { ...item, done: el.checked } : item
      ),
    }));
  }
});

root.addEventListener('submit', (e) => {
  e.preventDefault();
  const form = e.target;
  const formType = form.dataset?.form;
  if (!formType) return;

  if (formType === 'sim-custom') {
    const input = form.querySelector('[name="customMove"]');
    const val = input?.value?.trim();
    if (val) handleSubmitSimMove(val);
  } else if (formType === 'copilot-chat') {
    const input = form.querySelector('[name="copilotInput"]');
    const val = input?.value?.trim();
    if (val) {
      input.value = '';
      handleCopilotSend(val);
    }
  } else if (formType === 'save-api-key') {
    const input = form.querySelector('[name="apiKey"]');
    setUserApiKey(input?.value || '');
    setState((prev) => ({ ...prev, settingsOpen: false }));
  }
});

// Boot Application
subscribe(() => render());
detectGeminiMode().then(() => render());
render();
