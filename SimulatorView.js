// Module 2: "Day-in-the-Life" 3-Step Interactive Micro-Simulator

import { icon, escapeHtml } from '../icons.js';

export function renderSimulatorView(state) {
  const sim = state.simulation;
  const activeCareer =
    state.careerPaths.find((p) => p.id === sim.careerId) ||
    state.careerPaths.find((p) => p.id === state.selectedPathId) ||
    state.careerPaths[0];

  if (!activeCareer) {
    return `
      <div class="max-w-2xl mx-auto os-card rounded-2xl p-8 text-center space-y-4 animate-fade-up">
        <div class="w-12 h-12 rounded-2xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-400 flex items-center justify-center mx-auto">
          ${icon('cpu', 'w-6 h-6')}
        </div>
        <h2 class="text-xl font-bold text-white">No Career Path Selected Yet</h2>
        <p class="text-sm text-slate-400">
          Complete the 5-step Ikigai Discovery or load a 1-click Demo Persona first to test-drive a Day-in-the-Life crisis simulation.
        </p>
        <button
          data-action="nav"
          data-view="onboarding"
          class="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-sm font-semibold text-white transition inline-flex items-center gap-2"
        >
          ${icon('compass', 'w-4 h-4')}
          <span>Go to Ikigai Discovery</span>
        </button>
      </div>
    `;
  }

  const scores = sim.scores || { analytical: 50, creative: 50, execution: 50 };

  return `
    <div class="max-w-4xl mx-auto space-y-5 animate-fade-up">
      <!-- Simulator Telemetry Header -->
      <div class="os-card rounded-2xl p-5 md:p-6 space-y-4">
        <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div class="inline-flex items-center gap-2 text-xs font-mono text-indigo-400">
              ${icon('cpu', 'w-4 h-4')}
              <span>DAY-IN-THE-LIFE MICRO-SIMULATOR</span>
            </div>
            <h1 class="text-xl md:text-2xl font-bold text-white mt-1">
              Simulating: ${escapeHtml(activeCareer.title)}
            </h1>
            <p class="text-xs text-slate-400 mt-0.5">
              3 real-world workplace crises • Gemini scores your natural reflexes across Analytical, Creative & Execution.
            </p>
          </div>

          <div class="flex items-center gap-2 flex-wrap">
            ${state.careerPaths
              .map(
                (p) => `
              <button
                data-action="launch-sim"
                data-path-id="${escapeHtml(p.id)}"
                class="px-3 py-1.5 rounded-lg text-xs font-medium border transition ${
                  p.id === activeCareer.id
                    ? 'bg-indigo-600/20 border-indigo-400 text-indigo-200'
                    : 'bg-slate-900/60 border-white/10 text-slate-400 hover:text-white'
                }"
              >
                ${escapeHtml(p.title.split('(')[0].trim())}
              </button>
            `
              )
              .join('')}
          </div>
        </div>

        <!-- Live Natural Aptitude Telemetry Bars -->
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
          ${renderScoreGauge('Analytical', scores.analytical, 'bg-sky-500', 'text-sky-300')}
          ${renderScoreGauge('Creative', scores.creative, 'bg-violet-500', 'text-violet-300')}
          ${renderScoreGauge('Execution', scores.execution, 'bg-emerald-500', 'text-emerald-300')}
        </div>
      </div>

      ${
        sim.completed && sim.verdict
          ? renderSimulationVerdict(state, activeCareer, sim)
          : renderActiveStep(state, activeCareer, sim)
      }
    </div>
  `;
}

function renderScoreGauge(label, value, barCls, textCls) {
  const safeVal = Math.max(0, Math.min(100, Number(value) || 0));
  return `
    <div class="p-3 rounded-xl bg-slate-900/80 border border-white/5 space-y-2">
      <div class="flex items-center justify-between text-xs">
        <span class="font-medium text-slate-300">${label}</span>
        <span class="font-mono font-bold ${textCls}">${safeVal}/100</span>
      </div>
      <div class="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
        <div class="h-full ${barCls} rounded-full transition-all duration-500" style="width: ${safeVal}%"></div>
      </div>
    </div>
  `;
}

function renderActiveStep(state, activeCareer, sim) {
  if (state.busy.sim && !sim.activeScenario) {
    return `
      <div class="os-card rounded-2xl p-8 text-center space-y-3">
        <div class="w-8 h-8 border-2 border-indigo-500/30 border-t-indigo-400 rounded-full animate-spin mx-auto"></div>
        <p class="text-sm text-slate-300">Gemini is spawning your next workplace scenario...</p>
      </div>
    `;
  }

  const sc = sim.activeScenario;
  if (!sc) {
    return `
      <div class="os-card rounded-2xl p-6 text-center space-y-4">
        <p class="text-sm text-slate-300">Ready to step into the shoes of a <strong>${escapeHtml(activeCareer.title)}</strong>?</p>
        <button
          data-action="launch-sim"
          data-path-id="${escapeHtml(activeCareer.id)}"
          class="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-sm font-semibold text-white transition"
        >
          Start Step 1 Crisis
        </button>
      </div>
    `;
  }

  return `
    <div class="space-y-4">
      ${
        sim.lastFeedback
          ? `
        <div class="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-start gap-3">
          <div class="p-1.5 rounded-lg bg-emerald-500/20 text-emerald-300 mt-0.5">
            ${icon('sparkles', 'w-4 h-4')}
          </div>
          <div class="space-y-1">
            <div class="text-xs font-mono uppercase tracking-wider text-emerald-300">Previous Move Evaluation</div>
            <p class="text-sm text-slate-200 leading-relaxed">${escapeHtml(sim.lastFeedback)}</p>
          </div>
        </div>
      `
          : ''
      }

      <div class="os-card rounded-2xl p-6 space-y-5">
        <div class="flex items-center justify-between gap-3">
          <span class="px-2.5 py-1 rounded-md bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs font-mono">
            SCENARIO 0${sim.currentStep} / 03 • ${escapeHtml(sc.timeStamp || 'Live Ops')}
          </span>
          <span class="text-xs text-slate-400">Choose 1 move or write your own</span>
        </div>

        <div class="space-y-2">
          <h2 class="text-lg md:text-xl font-bold text-white">${escapeHtml(sc.title)}</h2>
          <p class="text-sm md:text-base text-slate-200 leading-relaxed">${escapeHtml(sc.scenario)}</p>
        </div>

        <!-- 3 Strategic Choices -->
        <div class="space-y-2.5">
          ${(sc.choices || [])
            .map(
              (choice) => `
            <button
              data-action="sim-choose"
              data-choice-label="${escapeHtml(choice.label)}"
              ${state.busy.sim ? 'disabled' : ''}
              class="w-full text-left p-4 rounded-xl bg-slate-900/80 hover:bg-indigo-950/50 border border-white/10 hover:border-indigo-400/50 transition-all group flex items-start gap-3.5 disabled:opacity-50"
            >
              <span class="w-7 h-7 rounded-lg bg-white/5 group-hover:bg-indigo-500/20 border border-white/10 group-hover:border-indigo-400/40 text-xs font-mono font-bold text-slate-300 group-hover:text-indigo-200 flex items-center justify-center flex-shrink-0 mt-0.5">
                ${escapeHtml(choice.id)}
              </span>
              <span class="text-sm text-slate-200 group-hover:text-white leading-relaxed">${escapeHtml(choice.label)}</span>
            </button>
          `
            )
            .join('')}
        </div>

        <!-- Custom Free-Text Strategy Input -->
        <form data-form="sim-custom" class="pt-3 border-t border-white/10 space-y-2">
          <label class="block text-xs font-medium text-slate-400">Or type your own custom decision:</label>
          <div class="flex flex-col sm:flex-row gap-2.5">
            <input
              type="text"
              name="customMove"
              placeholder="e.g., Freeze the coupon banner, inspect UPI error codes, and message top 10 users..."
              ${state.busy.sim ? 'disabled' : ''}
              class="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-900/90 border border-white/10 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
            />
            <button
              type="submit"
              ${state.busy.sim ? 'disabled' : ''}
              class="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-sm font-semibold text-white transition flex items-center justify-center gap-2 disabled:opacity-50"
            >
              ${
                state.busy.sim
                  ? `<span class="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span><span>Evaluating...</span>`
                  : `${icon('send', 'w-4 h-4')}<span>Submit Move</span>`
              }
            </button>
          </div>
        </form>
      </div>
    </div>
  `;
}

function renderSimulationVerdict(state, activeCareer, sim) {
  const v = sim.verdict;
  const isLocked = state.lockedPathId === activeCareer.id;

  return `
    <div class="space-y-5">
      <!-- Verdict Hero Card -->
      <div class="os-card rounded-2xl p-6 md:p-7 border-emerald-500/35 space-y-5">
        <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div class="space-y-1">
            <div class="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-semibold">
              ${icon('trophy', 'w-3.5 h-3.5')}
              <span>Simulation Complete • Day-in-the-Life Verdict</span>
            </div>
            <h2 class="text-xl md:text-2xl font-bold text-white pt-1">${escapeHtml(v.headline)}</h2>
          </div>
          <div class="px-4 py-3 rounded-2xl bg-slate-900/90 border border-white/10 text-center min-w-[140px]">
            <div class="text-[11px] font-mono uppercase text-slate-400">Day-to-Day Fit</div>
            <div class="text-2xl font-extrabold font-mono text-emerald-400">${escapeHtml(v.enjoymentScore)}%</div>
          </div>
        </div>

        <p class="text-sm md:text-base text-slate-200 leading-relaxed">${escapeHtml(v.summary)}</p>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div class="p-4 rounded-xl bg-slate-900/70 border border-white/5 space-y-2">
            <div class="text-xs font-mono uppercase text-emerald-400">Natural Strengths Observed</div>
            <ul class="space-y-1.5">
              ${(v.strengths || [])
                .map(
                  (s) => `
                <li class="text-xs text-slate-200 flex items-center gap-2">
                  <span class="text-emerald-400">${icon('check', 'w-3.5 h-3.5')}</span>
                  <span>${escapeHtml(s)}</span>
                </li>
              `
                )
                .join('')}
            </ul>
          </div>
          <div class="p-4 rounded-xl bg-slate-900/70 border border-white/5 space-y-2">
            <div class="text-xs font-mono uppercase text-amber-400">Honest Watchout</div>
            <p class="text-xs text-slate-300 leading-relaxed">${escapeHtml(v.watchout)}</p>
          </div>
        </div>

        <!-- Primary Action Bar -->
        <div class="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
          <button
            data-action="launch-sim"
            data-path-id="${escapeHtml(activeCareer.id)}"
            data-force="true"
            class="px-4 py-2.5 rounded-xl text-xs font-medium border border-white/10 hover:bg-white/5 text-slate-300 transition flex items-center gap-2"
          >
            ${icon('refresh', 'w-3.5 h-3.5')}
            <span>Re-run Simulation</span>
          </button>

          <button
            data-action="lock-in-and-roadmap"
            data-path-id="${escapeHtml(activeCareer.id)}"
            ${state.busy.roadmap ? 'disabled' : ''}
            class="px-5 py-2.5 rounded-xl text-sm font-semibold bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white shadow-lg shadow-emerald-600/20 transition flex items-center gap-2"
          >
            ${
              state.busy.roadmap
                ? `<span class="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span><span>Building 4-Week Roadmap...</span>`
                : `${icon('lock', 'w-4 h-4')}<span>${
                    isLocked ? 'Open Locked 4-Week Roadmap' : 'Lock In This Career & Build 4-Week Roadmap'
                  }</span>`
            }
          </button>
        </div>
      </div>

      <!-- Decision Log Replay -->
      <div class="os-card rounded-2xl p-5 space-y-3">
        <div class="text-xs font-mono uppercase tracking-wider text-slate-400">Your 3-Step Crisis Log</div>
        <div class="space-y-3">
          ${(sim.history || [])
            .map(
              (item) => `
            <div class="p-3.5 rounded-xl bg-slate-900/70 border border-white/5 space-y-1.5">
              <div class="flex items-center justify-between text-[11px] font-mono text-indigo-300">
                <span>STEP 0${item.step}</span>
                <span>+A:${item.deltas?.analytical || 0} +C:${item.deltas?.creative || 0} +E:${item.deltas?.execution || 0}</span>
              </div>
              <p class="text-xs text-slate-400">${escapeHtml(item.scenario)}</p>
              <p class="text-xs text-white font-medium">Move: ${escapeHtml(item.chosenLabel)}</p>
              <p class="text-xs text-emerald-300/90">${escapeHtml(item.feedback)}</p>
            </div>
          `
            )
            .join('')}
        </div>
      </div>
    </div>
  `;
}
