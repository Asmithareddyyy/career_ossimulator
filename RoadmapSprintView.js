// Module 3: Proof-of-Work 4-Week Roadmap & 48-Hour Weekend Sprint Generator

import { icon, escapeHtml } from '../icons.js';
import { computeReadinessScore, getLockedCareer } from '../store.js';

export function renderRoadmapView(state) {
  const lockedCareer = getLockedCareer(state);
  const roadmap = state.roadmap;
  const readiness = computeReadinessScore(state);

  if (!lockedCareer || !roadmap) {
    return `
      <div class="max-w-2xl mx-auto os-card rounded-2xl p-8 text-center space-y-4 animate-fade-up">
        <div class="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center mx-auto">
          ${icon('map', 'w-6 h-6')}
        </div>
        <h2 class="text-xl font-bold text-white">Lock In a Career to Unlock Your Roadmap</h2>
        <p class="text-sm text-slate-400">
          Pick one of your 3 career paths (or run the Day-in-the-Life Simulator first) to generate a live 4-week Proof-of-Work roadmap and Weekend Sprint.
        </p>
        <div class="flex items-center justify-center gap-3 flex-wrap pt-2">
          <button
            data-action="nav"
            data-view="onboarding"
            class="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-sm font-semibold text-white transition inline-flex items-center gap-2"
          >
            ${icon('compass', 'w-4 h-4')}
            <span>Explore Career Paths</span>
          </button>
          <button
            data-action="load-demo"
            data-demo="priya"
            class="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-white/10 text-sm font-medium text-slate-200 transition"
          >
            Load Priya Demo
          </button>
        </div>
      </div>
    `;
  }

  let totalTasks = 0;
  let doneTasks = 0;
  (roadmap.weeks || []).forEach((w) => {
    (w.tasks || []).forEach((t) => {
      totalTasks += 1;
      if (t.done) doneTasks += 1;
    });
  });

  return `
    <div class="max-w-5xl mx-auto space-y-6 animate-fade-up">
      <!-- Live Career Readiness Score Header -->
      <div class="os-card rounded-2xl p-5 md:p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
        <div class="space-y-1.5">
          <div class="inline-flex items-center gap-2 text-xs font-mono text-emerald-400">
            ${icon('lock', 'w-3.5 h-3.5')}
            <span>LOCKED VECTOR • ${escapeHtml(state.profile.educationLevel)}</span>
          </div>
          <h1 class="text-xl md:text-2xl font-bold text-white">${escapeHtml(roadmap.careerTitle || lockedCareer.title)}</h1>
          <p class="text-xs text-slate-400">
            ${escapeHtml(roadmap.adjustedNote || '4-Week Proof-of-Work Execution Plan')} •
            <span class="text-slate-200 font-medium">${doneTasks}/${totalTasks} milestones verified</span>
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-4">
          <!-- Readiness Meter Pill -->
          <div class="px-4 py-3 rounded-xl bg-slate-900/90 border border-white/10 flex items-center gap-4 min-w-[220px]">
            <div class="relative w-12 h-12 flex items-center justify-center flex-shrink-0">
              <svg class="w-12 h-12 -rotate-90" viewBox="0 0 48 48">
                <circle cx="24" cy="24" r="20" stroke="rgba(255,255,255,0.08)" stroke-width="4" fill="none" />
                <circle
                  cx="24"
                  cy="24"
                  r="20"
                  stroke="#10b981"
                  stroke-width="4"
                  fill="none"
                  stroke-linecap="round"
                  stroke-dasharray="125.6"
                  stroke-dashoffset="${125.6 - (125.6 * readiness) / 100}"
                  class="progress-ring-circle"
                />
              </svg>
              <span class="absolute text-xs font-mono font-bold text-white">${readiness}%</span>
            </div>
            <div>
              <div class="text-[11px] font-mono uppercase tracking-wider text-slate-400">Career Readiness</div>
              <div class="text-xs font-semibold text-emerald-300">
                ${readiness >= 75 ? 'Interview / Hackathon Ready' : readiness >= 45 ? 'Building Momentum' : 'Foundation Stage'}
              </div>
            </div>
          </div>

          <!-- Weekend Sprint Generator CTA -->
          <button
            data-action="generate-sprint"
            ${state.busy.sprint ? 'disabled' : ''}
            class="px-4 py-3 rounded-xl text-xs md:text-sm font-semibold bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 shadow-lg shadow-amber-500/20 transition flex items-center gap-2 disabled:opacity-60"
          >
            ${
              state.busy.sprint
                ? `<span class="w-4 h-4 border-2 border-slate-900/30 border-t-slate-900 rounded-full animate-spin"></span><span>Generating 48h Sprint...</span>`
                : `${icon('rocket', 'w-4 h-4')}<span>${state.weekendSprint ? 'Regenerate Weekend Sprint' : 'Weekend Sprint Generator'}</span>`
            }
          </button>
        </div>
      </div>

      <!-- 48-Hour Weekend Sprint Mini-Project Card -->
      ${renderWeekendSprintCard(state.weekendSprint)}

      <!-- 4-Week Milestone Grid -->
      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        ${(roadmap.weeks || [])
          .map((week) => {
            const wTotal = week.tasks?.length || 0;
            const wDone = (week.tasks || []).filter((t) => t.done).length;
            const wPct = wTotal ? Math.round((wDone / wTotal) * 100) : 0;

            return `
              <div class="os-card rounded-2xl p-5 flex flex-col justify-between gap-4">
                <div class="space-y-3">
                  <div class="flex items-center justify-between gap-2">
                    <span class="px-2.5 py-0.5 rounded-md bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 text-[11px] font-mono">
                      WEEK 0${escapeHtml(week.week)}
                    </span>
                    <span class="text-xs font-mono text-slate-400">${wDone}/${wTotal} done (${wPct}%)</span>
                  </div>

                  <div>
                    <h3 class="text-base font-bold text-white">${escapeHtml(week.title)}</h3>
                    <p class="text-xs text-slate-400 mt-1">${escapeHtml(week.focus)}</p>
                  </div>

                  <div class="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                    <div class="h-full bg-indigo-500 rounded-full transition-all duration-300" style="width: ${wPct}%"></div>
                  </div>

                  <div class="space-y-2 pt-1">
                    ${(week.tasks || [])
                      .map(
                        (task) => `
                      <label class="flex items-start gap-3 p-2.5 rounded-xl bg-slate-900/60 hover:bg-slate-900 border border-white/5 cursor-pointer transition">
                        <input
                          type="checkbox"
                          class="os-checkbox mt-0.5"
                          data-action="toggle-roadmap-task"
                          data-week="${week.week}"
                          data-task-id="${escapeHtml(task.id)}"
                          ${task.done ? 'checked' : ''}
                        />
                        <div class="flex-1 min-w-0">
                          <div class="text-xs leading-relaxed ${
                            task.done ? 'line-through text-slate-500' : 'text-slate-200'
                          }">${escapeHtml(task.title)}</div>
                        </div>
                        <span class="px-1.5 py-0.5 rounded bg-white/5 text-[10px] font-mono text-slate-400 flex-shrink-0">
                          ${escapeHtml(task.est || '1h')}
                        </span>
                      </label>
                    `
                      )
                      .join('')}
                  </div>
                </div>
              </div>
            `;
          })
          .join('')}
      </div>
    </div>
  `;
}

function renderWeekendSprintCard(sprint) {
  if (!sprint) {
    return `
      <div class="os-card rounded-2xl p-5 border-dashed border-amber-500/30 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div class="space-y-1">
          <div class="text-xs font-mono text-amber-400 flex items-center gap-1.5">
            ${icon('bolt', 'w-3.5 h-3.5')}
            <span>BLOCK 4 • PROOF-OF-WORK MINI-PROJECT</span>
          </div>
          <h3 class="text-base font-bold text-white">Want a portfolio-worthy project you can actually finish this weekend?</h3>
          <p class="text-xs text-slate-400">
            Click <strong>Weekend Sprint Generator</strong> above—Gemini will scope a 48-hour build matched to your exact skill level.
          </p>
        </div>
      </div>
    `;
  }

  const doneCount = (sprint.checklist || []).filter((c) => c.done).length;
  const totalCount = (sprint.checklist || []).length;

  return `
    <div class="os-card rounded-2xl p-5 md:p-6 border-amber-500/30 space-y-4">
      <div class="flex flex-col md:flex-row md:items-start md:justify-between gap-3">
        <div class="space-y-1">
          <div class="inline-flex items-center gap-2 text-xs font-mono text-amber-400">
            ${icon('rocket', 'w-3.5 h-3.5')}
            <span>48-HOUR WEEKEND SPRINT • ${escapeHtml(sprint.difficulty)}</span>
          </div>
          <h2 class="text-lg md:text-xl font-bold text-white">${escapeHtml(sprint.title)}</h2>
          <p class="text-xs md:text-sm text-slate-300">${escapeHtml(sprint.tagline)}</p>
        </div>
        <span class="px-3 py-1.5 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-300 text-xs font-mono self-start">
          ${doneCount}/${totalCount} Sprint Steps
        </span>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div class="lg:col-span-1 p-4 rounded-xl bg-slate-900/75 border border-white/5 space-y-3">
          <div>
            <div class="text-[11px] font-mono uppercase text-slate-400">Problem Statement</div>
            <p class="text-xs text-slate-200 leading-relaxed mt-1">${escapeHtml(sprint.problemStatement)}</p>
          </div>
          <div>
            <div class="text-[11px] font-mono uppercase text-slate-400 mb-1.5">Recommended Stack</div>
            <div class="flex flex-wrap gap-1.5">
              ${(sprint.techStack || [])
                .map(
                  (t) =>
                    `<span class="px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/20 text-[11px] text-amber-200">${escapeHtml(t)}</span>`
                )
                .join('')}
            </div>
          </div>
        </div>

        <div class="lg:col-span-2 space-y-2">
          <div class="text-[11px] font-mono uppercase text-slate-400">48-Hour Execution Checklist</div>
          ${(sprint.checklist || [])
            .map(
              (item) => `
            <label class="flex items-start gap-3 p-3 rounded-xl bg-slate-900/75 hover:bg-slate-900 border border-white/5 cursor-pointer transition">
              <input
                type="checkbox"
                class="os-checkbox mt-0.5"
                data-action="toggle-sprint-step"
                data-step-id="${escapeHtml(item.id)}"
                ${item.done ? 'checked' : ''}
              />
              <span class="text-xs leading-relaxed ${item.done ? 'line-through text-slate-500' : 'text-slate-200'}">
                ${escapeHtml(item.step)}
              </span>
            </label>
          `
            )
            .join('')}
        </div>
      </div>
    </div>
  `;
}
