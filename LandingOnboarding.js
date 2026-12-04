// Module 1: Landing Launchpad, 1-Click Demo Personas & 5-Step Ikigai Discovery Wizard

import {
  EDUCATION_LEVELS,
  FLOW_ACTIVITIES,
  WORK_STYLES,
  YEAR_GOALS,
  WEEKLY_BANDWIDTHS,
  DEMO_PERSONAS,
} from '../data.js';
import { icon, escapeHtml } from '../icons.js';

export function renderOnboardingView(state) {
  const step = state.onboardingStep;
  const p = state.profile;

  if (step === 6 && state.careerPaths.length > 0) {
    return renderCareerPathsView(state);
  }

  return `
    <div class="max-w-4xl mx-auto space-y-6 animate-fade-up">
      <!-- Hero + 1-Click Demo Personas Banner -->
      <div class="os-card rounded-2xl p-6 md:p-7 relative overflow-hidden">
        <div class="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div class="space-y-2 max-w-xl">
            <div class="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/25 text-indigo-300 text-xs font-medium">
              ${icon('sparkles', 'w-3.5 h-3.5')}
              <span>Block 1 • Ikigai Career Discovery</span>
            </div>
            <h1 class="text-2xl md:text-3xl font-bold tracking-tight text-white">
              Test-drive your future career before committing years to it.
            </h1>
            <p class="text-sm text-slate-400 leading-relaxed">
              Answer 5 fast questions. Gemini maps your natural flow into <span class="text-slate-200 font-medium">3 distinct paths</span>—then throws you into a live Day-in-the-Life crisis simulation.
            </p>
          </div>

          <!-- 1-Click Judge Demo Personas -->
          <div class="flex flex-col gap-2.5 min-w-[280px]">
            <div class="text-[11px] font-mono uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              ${icon('bolt', 'w-3.5 h-3.5 text-amber-400')}
              <span>1-Click Load Demo Persona</span>
            </div>
            ${Object.values(DEMO_PERSONAS)
              .map(
                (demo) => `
              <button
                data-action="load-demo"
                data-demo="${demo.id}"
                class="group text-left px-3.5 py-2.5 rounded-xl bg-slate-900/80 hover:bg-indigo-950/50 border border-white/10 hover:border-indigo-400/40 transition-all flex items-center justify-between gap-3"
              >
                <div>
                  <div class="flex items-center gap-2">
                    <span class="text-xs font-semibold text-white group-hover:text-indigo-200">${escapeHtml(demo.name)}</span>
                    <span class="px-1.5 py-0.5 text-[10px] font-mono rounded bg-indigo-500/15 text-indigo-300 border border-indigo-500/20">${escapeHtml(demo.badge)}</span>
                  </div>
                  <p class="text-[11px] text-slate-400 line-clamp-1 mt-0.5">${escapeHtml(demo.headline)}</p>
                </div>
                <span class="text-slate-500 group-hover:text-indigo-300 transition-transform group-hover:translate-x-0.5">
                  ${icon('arrowRight', 'w-4 h-4')}
                </span>
              </button>
            `
              )
              .join('')}
          </div>
        </div>
      </div>

      <!-- 5-Step Interactive Onboarding Wizard -->
      <div class="os-card rounded-2xl p-6 md:p-8 space-y-6">
        <!-- Stepper Header -->
        <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-5 border-b border-white/10">
          <div>
            <span class="text-xs font-mono text-indigo-400">STEP 0${step} / 05</span>
            <h2 class="text-lg font-semibold text-white mt-0.5">${escapeHtml(getStepTitle(step))}</h2>
          </div>
          <div class="flex items-center gap-1.5">
            ${[1, 2, 3, 4, 5]
              .map(
                (n) => `
              <button
                data-action="goto-step"
                data-step="${n}"
                class="h-2 rounded-full transition-all ${
                  n === step
                    ? 'w-8 bg-indigo-500'
                    : n < step
                    ? 'w-4 bg-emerald-500/80'
                    : 'w-4 bg-slate-700/80'
                }"
                title="Step ${n}"
              ></button>
            `
              )
              .join('')}
          </div>
        </div>

        <!-- Step Body -->
        <div class="min-h-[260px]">
          ${renderWizardStepContent(step, p)}
        </div>

        <!-- Navigation Controls -->
        <div class="flex items-center justify-between pt-4 border-t border-white/10">
          <button
            data-action="prev-step"
            class="px-4 py-2 rounded-xl text-sm font-medium border border-white/10 text-slate-300 hover:bg-white/5 transition flex items-center gap-2 ${
              step === 1 ? 'opacity-40 pointer-events-none' : ''
            }"
          >
            ${icon('arrowLeft', 'w-4 h-4')}
            <span>Back</span>
          </button>

          ${
            step < 5
              ? `
            <button
              data-action="next-step"
              class="px-5 py-2.5 rounded-xl text-sm font-semibold bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-600/20 transition flex items-center gap-2"
            >
              <span>Continue</span>
              ${icon('arrowRight', 'w-4 h-4')}
            </button>
          `
              : `
            <button
              data-action="analyze-ikigai"
              ${state.busy.paths ? 'disabled' : ''}
              class="px-5 py-2.5 rounded-xl text-sm font-semibold bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white shadow-lg shadow-indigo-600/25 transition flex items-center gap-2 disabled:opacity-60"
            >
              ${
                state.busy.paths
                  ? `<span class="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span><span>Gemini Analyzing Ikigai...</span>`
                  : `${icon('sparkles', 'w-4 h-4')}<span>Generate My 3 Career Paths</span>`
              }
            </button>
          `
          }
        </div>
      </div>
    </div>
  `;
}

function getStepTitle(step) {
  switch (step) {
    case 1:
      return 'Where are you right now in your academic journey?';
    case 2:
      return 'What subjects or activities make you lose track of time?';
    case 3:
      return 'Which natural work style feels most like you?';
    case 4:
      return 'What is your #1 goal for the next 12 months?';
    case 5:
      return 'How much weekly time can you commit (and any constraints)?';
    default:
      return 'Your Ikigai Discovery';
  }
}

function renderWizardStepContent(step, p) {
  if (step === 1) {
    return `
      <div class="space-y-4">
        <div>
          <label class="block text-xs font-medium text-slate-400 mb-1.5">Your First Name (optional)</label>
          <input
            type="text"
            id="input-student-name"
            value="${escapeHtml(p.name || '')}"
            placeholder="e.g., Rohan, Ananya, Karthik..."
            class="w-full max-w-sm px-3.5 py-2.5 rounded-xl bg-slate-900/90 border border-white/10 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
          />
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          ${EDUCATION_LEVELS.map((lvl) => {
            const active = p.educationLevel === lvl.id;
            return `
              <button
                data-action="select-edu"
                data-value="${escapeHtml(lvl.id)}"
                class="text-left p-4 rounded-xl border transition-all ${
                  active
                    ? 'bg-indigo-600/15 border-indigo-400 shadow-md shadow-indigo-500/10'
                    : 'bg-slate-900/60 border-white/10 hover:border-white/25'
                }"
              >
                <div class="flex items-center justify-between">
                  <span class="text-sm font-semibold text-white">${escapeHtml(lvl.label)}</span>
                  ${active ? `<span class="text-indigo-400">${icon('check', 'w-4 h-4')}</span>` : ''}
                </div>
                <p class="text-xs text-slate-400 mt-1.5">${escapeHtml(lvl.sub)}</p>
              </button>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }

  if (step === 2) {
    return `
      <div class="space-y-3">
        <p class="text-xs text-slate-400">Pick 1 to 4 activities where you enter "flow state" easily:</p>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          ${FLOW_ACTIVITIES.map((act) => {
            const selected = (p.flowActivities || []).includes(act);
            return `
              <button
                data-action="toggle-activity"
                data-value="${escapeHtml(act)}"
                class="text-left px-4 py-3 rounded-xl border text-sm transition-all flex items-center justify-between gap-3 ${
                  selected
                    ? 'bg-indigo-600/15 border-indigo-400 text-white'
                    : 'bg-slate-900/60 border-white/10 text-slate-300 hover:border-white/25'
                }"
              >
                <span>${escapeHtml(act)}</span>
                <span class="w-5 h-5 rounded-md border flex items-center justify-center flex-shrink-0 ${
                  selected ? 'bg-indigo-500 border-indigo-500 text-white' : 'border-slate-600'
                }">
                  ${selected ? icon('check', 'w-3.5 h-3.5') : ''}
                </span>
              </button>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }

  if (step === 3) {
    return `
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        ${WORK_STYLES.map((ws) => {
          const active = p.workStyle === ws.id;
          return `
            <button
              data-action="select-workstyle"
              data-value="${escapeHtml(ws.id)}"
              class="text-left p-4 rounded-xl border transition-all ${
                active
                  ? 'bg-indigo-600/15 border-indigo-400 shadow-md shadow-indigo-500/10'
                  : 'bg-slate-900/60 border-white/10 hover:border-white/25'
              }"
            >
              <div class="flex items-center justify-between">
                <span class="text-base font-semibold text-white">${escapeHtml(ws.label)}</span>
                ${active ? `<span class="text-indigo-400">${icon('check', 'w-4 h-4')}</span>` : ''}
              </div>
              <p class="text-xs text-slate-400 mt-1.5 leading-relaxed">${escapeHtml(ws.desc)}</p>
            </button>
          `;
        }).join('')}
      </div>
    `;
  }

  if (step === 4) {
    return `
      <div class="space-y-3">
        <div class="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          ${YEAR_GOALS.map((goal) => {
            const active = p.yearGoal === goal;
            return `
              <button
                data-action="select-goal"
                data-value="${escapeHtml(goal)}"
                class="text-left px-4 py-3.5 rounded-xl border text-sm transition-all flex items-center justify-between gap-3 ${
                  active
                    ? 'bg-indigo-600/15 border-indigo-400 text-white'
                    : 'bg-slate-900/60 border-white/10 text-slate-300 hover:border-white/25'
                }"
              >
                <span>${escapeHtml(goal)}</span>
                ${active ? `<span class="text-indigo-400 flex-shrink-0">${icon('check', 'w-4 h-4')}</span>` : ''}
              </button>
            `;
          }).join('')}
        </div>
        <div class="pt-2">
          <label class="block text-xs font-medium text-slate-400 mb-1.5">Or type a custom 1-year goal</label>
          <input
            type="text"
            id="input-custom-goal"
            value="${escapeHtml(p.yearGoal || '')}"
            placeholder="e.g., Crack GSOC or decide between MPC and Design"
            class="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/90 border border-white/10 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
          />
        </div>
      </div>
    `;
  }

  return `
    <div class="space-y-5">
      <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
        ${WEEKLY_BANDWIDTHS.map((bw) => {
          const active = p.weeklyBandwidth === bw.id;
          return `
            <button
              data-action="select-bandwidth"
              data-value="${escapeHtml(bw.id)}"
              class="text-left p-4 rounded-xl border transition-all ${
                active
                  ? 'bg-indigo-600/15 border-indigo-400'
                  : 'bg-slate-900/60 border-white/10 hover:border-white/25'
              }"
            >
              <div class="flex items-center justify-between">
                <span class="text-sm font-semibold text-white">${escapeHtml(bw.label)}</span>
                ${active ? `<span class="text-indigo-400">${icon('check', 'w-4 h-4')}</span>` : ''}
              </div>
              <p class="text-xs text-slate-400 mt-1.5">${escapeHtml(bw.desc)}</p>
            </button>
          `;
        }).join('')}
      </div>

      <div>
        <label class="block text-xs font-medium text-slate-400 mb-1.5">
          Anything else Gemini should know? (Stream confusion, family expectations, current skills...)
        </label>
        <textarea
          id="input-extra-context"
          rows="3"
          placeholder="e.g., Parents want JEE coaching, I enjoy coding + visual design equally and know basic Python..."
          class="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/90 border border-white/10 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
        >${escapeHtml(p.extraContext || '')}</textarea>
      </div>
    </div>
  `;
}

function renderCareerPathsView(state) {
  const p = state.profile;
  const archetypeStyles = {
    'The Safe Bet': {
      badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
      bar: 'bg-emerald-500',
      ring: 'hover:border-emerald-400/50',
    },
    'The High-Growth Tech Path': {
      badge: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
      bar: 'bg-indigo-500',
      ring: 'hover:border-indigo-400/50',
    },
    'The Wildcard Hybrid Role': {
      badge: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
      bar: 'bg-amber-500',
      ring: 'hover:border-amber-400/50',
    },
  };

  return `
    <div class="max-w-5xl mx-auto space-y-6 animate-fade-up">
      <!-- Top Summary Header -->
      <div class="os-card rounded-2xl p-5 md:p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div class="flex items-center gap-2 text-xs font-mono text-indigo-400">
            ${icon('compass', 'w-4 h-4')}
            <span>IKIGAI SYNTHESIS COMPLETE • ${escapeHtml(p.educationLevel)}</span>
          </div>
          <h1 class="text-xl md:text-2xl font-bold text-white mt-1">
            3 Tailored Career Vectors for ${escapeHtml(p.name || 'You')}
          </h1>
          <p class="text-xs md:text-sm text-slate-400 mt-1">
            Click <span class="text-white font-medium">"Test-Drive in Micro-Simulator"</span> on any path to run a 3-step Day-in-the-Life crisis simulation before locking it in.
          </p>
        </div>
        <button
          data-action="reopen-wizard"
          class="px-3.5 py-2 rounded-xl text-xs font-medium border border-white/10 text-slate-300 hover:bg-white/5 transition flex items-center gap-2 self-start md:self-center"
        >
          ${icon('refresh', 'w-3.5 h-3.5')}
          <span>Edit Quiz Answers</span>
        </button>
      </div>

      <!-- 3 Career Path Cards -->
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-5">
        ${state.careerPaths
          .map((path) => {
            const st = archetypeStyles[path.archetype] || archetypeStyles['The High-Growth Tech Path'];
            const isLocked = state.lockedPathId === path.id;
            return `
              <div class="os-card os-card-hover rounded-2xl p-5 flex flex-col justify-between gap-5 ${
                isLocked ? 'border-emerald-400/60 ring-1 ring-emerald-500/20' : st.ring
              }">
                <div class="space-y-4">
                  <div class="flex items-center justify-between gap-2">
                    <span class="px-2.5 py-1 rounded-full text-[11px] font-semibold border ${st.badge}">
                      ${escapeHtml(path.archetype)}
                    </span>
                    <span class="text-xs font-mono font-semibold text-slate-200">
                      ${escapeHtml(path.matchScore)}% Fit
                    </span>
                  </div>

                  <div>
                    <h2 class="text-lg font-bold text-white leading-snug">${escapeHtml(path.title)}</h2>
                    <p class="text-xs text-slate-400 mt-1">${escapeHtml(path.tagline)}</p>
                  </div>

                  <!-- Fit Progress Bar -->
                  <div class="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                    <div class="h-full ${st.bar} rounded-full" style="width: ${Number(path.matchScore) || 85}%"></div>
                  </div>

                  <div class="p-3 rounded-xl bg-slate-900/80 border border-white/5 space-y-2">
                    <div class="text-[11px] font-mono uppercase tracking-wider text-slate-400">Why It Fits You</div>
                    <p class="text-xs text-slate-200 leading-relaxed">${escapeHtml(path.whyItFits)}</p>
                  </div>

                  <div class="space-y-2 text-xs">
                    <div>
                      <span class="text-slate-400 font-medium">Stream / Degree Path:</span>
                      <p class="text-slate-200 mt-0.5">${escapeHtml(path.streamOrDegree)}</p>
                    </div>
                    <div>
                      <span class="text-slate-400 font-medium">India Outlook:</span>
                      <p class="text-slate-300 mt-0.5">${escapeHtml(path.indiaOutlook)}</p>
                    </div>
                  </div>

                  <div class="flex flex-wrap gap-1.5">
                    ${(path.keySkills || [])
                      .map(
                        (skill) =>
                          `<span class="px-2 py-0.5 rounded-md bg-white/5 border border-white/10 text-[11px] text-slate-300">${escapeHtml(skill)}</span>`
                      )
                      .join('')}
                  </div>
                </div>

                <div class="pt-3 border-t border-white/10 flex flex-col gap-2">
                  <button
                    data-action="launch-sim"
                    data-path-id="${escapeHtml(path.id)}"
                    class="w-full py-2.5 px-4 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white transition flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/20"
                  >
                    ${icon('cpu', 'w-4 h-4')}
                    <span>Test-Drive in Micro-Simulator</span>
                  </button>
                  <button
                    data-action="lock-path-direct"
                    data-path-id="${escapeHtml(path.id)}"
                    class="w-full py-2 px-3 rounded-xl text-xs font-medium border border-white/10 hover:bg-white/5 text-slate-300 transition flex items-center justify-center gap-1.5"
                  >
                    ${isLocked ? `${icon('check', 'w-3.5 h-3.5 text-emerald-400')}<span>Locked In — View Roadmap</span>` : `${icon('lock', 'w-3.5 h-3.5')}<span>Lock In & Generate Roadmap</span>`}
                  </button>
                </div>
              </div>
            `;
          })
          .join('')}
      </div>
    </div>
  `;
}
