// Module 4: Persistent Right-Hand "Co-Pilot Agent" Sidebar & Mobile Drawer

import { icon, escapeHtml } from '../icons.js';
import {
  getMatchedOpportunities,
  getPersonaSummary,
  buildDefaultWeeklyActionPlan,
} from '../store.js';

function formatMessageText(text) {
  const escaped = escapeHtml(text || '');
  return escaped
    .replace(/\*\*(.+?)\*\*/g, '<strong class="text-white font-semibold">$1</strong>')
    .replace(/\*(.+?)\*/g, '<em class="text-indigo-200">$1</em>')
    .replace(/`(.+?)`/g, '<code class="px-1 py-0.5 rounded bg-white/10 text-indigo-200 font-mono text-[11px]">$1</code>');
}

function renderActivePitchCard(activePitch, copiedId) {
  if (!activePitch) return '';
  const { opportunity, strategy, loading } = activePitch;

  return `
    <div id="copilot-pitch-card" class="p-3.5 rounded-xl bg-gradient-to-b from-amber-500/15 to-slate-900/95 border border-amber-400/50 space-y-3 animate-fade-up">
      <div class="flex items-start justify-between gap-2">
        <div>
          <div class="text-[10px] font-mono uppercase tracking-wider text-amber-300 flex items-center gap-1">
            ${icon('sparkles', 'w-3 h-3')}
            <span>Pitch & Prep Plan</span>
          </div>
          <div class="text-xs font-bold text-white leading-snug mt-0.5">${escapeHtml(opportunity.title)}</div>
        </div>
        <button
          data-action="close-pitch-card"
          class="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 flex-shrink-0"
          title="Dismiss strategy"
        >
          ${icon('close', 'w-3.5 h-3.5')}
        </button>
      </div>

      ${
        loading
          ? `
        <div class="py-4 text-center space-y-2">
          <div class="w-5 h-5 border-2 border-amber-400/30 border-t-amber-400 rounded-full animate-spin mx-auto"></div>
          <p class="text-[11px] text-slate-300">Crafting tailored 3-point pitch...</p>
        </div>
      `
          : `
        <div class="space-y-2.5">
          <div class="p-2.5 rounded-lg bg-slate-950/70 border border-white/10 space-y-1">
            <div class="flex items-center justify-between gap-2">
              <span class="text-[10px] font-mono uppercase text-indigo-300">Tailored Pitch Hook</span>
              <button
                data-action="copy-pitch-hook"
                class="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/10 hover:bg-white/20 text-slate-200 transition"
              >
                ${copiedId === opportunity.id ? 'Copied!' : 'Copy'}
              </button>
            </div>
            <p class="text-[11px] text-slate-100 leading-relaxed">${escapeHtml(strategy.hookLine)}</p>
          </div>

          <div class="space-y-1.5">
            <div class="text-[10px] font-mono uppercase text-slate-400">3-Point Preparation Plan</div>
            ${(strategy.threeStepPlan || [])
              .map(
                (step, idx) => `
              <div class="flex items-start gap-2 p-2 rounded-lg bg-slate-950/60 border border-white/5 text-[11px] text-slate-200 leading-snug">
                <span class="w-4 h-4 rounded bg-amber-400 text-slate-950 font-mono font-bold text-[10px] flex items-center justify-center flex-shrink-0 mt-0.5">
                  ${idx + 1}
                </span>
                <span>${escapeHtml(step)}</span>
              </div>
            `
              )
              .join('')}
          </div>

          <div class="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-[11px] text-emerald-200 leading-snug">
            <strong class="text-emerald-300">Edge:</strong> ${escapeHtml(strategy.submissionEdge)}
          </div>
        </div>
      `
      }
    </div>
  `;
}

export function renderCoPilotContent(state) {
  const summary = getPersonaSummary(state);
  const sim = state.simulation;
  const topOpps = getMatchedOpportunities(state, 2);
  const actionPlan =
    Array.isArray(state.weeklyActionPlan) && state.weeklyActionPlan.length > 0
      ? state.weeklyActionPlan
      : buildDefaultWeeklyActionPlan(state);

  const quickPrompts = [
    'I only have 5 hours this week, adjust my plan',
    'What project should I ship this weekend?',
    'How do I stand out in competitions?',
  ];

  return `
    <div class="flex flex-col h-full bg-[#0d1017]">
      <!-- Co-Pilot Header -->
      <div class="p-4 border-b border-white/10 flex items-center justify-between gap-2 flex-shrink-0">
        <div class="flex items-center gap-2.5">
          <div class="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center text-white shadow-md shadow-indigo-500/20">
            ${icon('bot', 'w-4 h-4')}
          </div>
          <div>
            <div class="flex items-center gap-1.5">
              <span class="text-sm font-bold text-white">Co-Pilot Agent</span>
              <span class="w-2 h-2 rounded-full bg-emerald-400 status-dot-live"></span>
            </div>
            <div class="text-[10px] font-mono text-slate-400">BLOCK 8 • PROACTIVE MEMORY</div>
          </div>
        </div>
        <button
          data-action="close-mobile-copilot"
          class="xl:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5"
          aria-label="Close Co-Pilot"
        >
          ${icon('close', 'w-4 h-4')}
        </button>
      </div>

      <!-- Scrollable Agent Sections -->
      <div id="copilot-scroll-container" class="flex-1 overflow-y-auto p-4 space-y-4">
        <!-- Context Memory Strip (Exact Single Source of Truth) -->
        <div class="p-3 rounded-xl bg-slate-900/90 border border-white/10 space-y-2">
          <div class="flex items-center justify-between text-[10px] font-mono uppercase tracking-wider text-slate-400">
            <span>Active Context Memory</span>
            <span class="text-emerald-400">${summary.readiness}% Ready</span>
          </div>
          <div data-sync="copilot-name" class="text-xs text-white font-semibold truncate">
            ${escapeHtml(summary.name)} • ${escapeHtml(summary.educationLevel)}
          </div>
          <div class="flex items-center justify-between text-[11px] text-slate-300 gap-2">
            <span class="truncate">${escapeHtml(summary.careerTrack)}</span>
            ${
              sim?.completed
                ? `<span class="font-mono text-[10px] px-1.5 py-0.5 rounded bg-indigo-500/15 text-indigo-300 flex-shrink-0">A:${sim.scores.analytical} C:${sim.scores.creative} E:${sim.scores.execution}</span>`
                : ''
            }
          </div>
        </div>

        <!-- Interactive Pitch & Prep Strategy Card (Populated on click) -->
        ${renderActivePitchCard(state.activePitchStrategy, state.copiedPitchId)}

        <!-- Proactive "This Week's Action Plan" (Always 3 Concrete Tasks) -->
        <div class="space-y-2">
          <div class="flex items-center justify-between">
            <span class="text-[11px] font-mono uppercase tracking-wider text-indigo-300 flex items-center gap-1.5">
              ${icon('bolt', 'w-3.5 h-3.5 text-amber-400')}
              <span>This Week's Action Plan</span>
            </span>
            <span class="text-[10px] font-mono text-slate-400">${summary.readiness}% Index</span>
          </div>
          <div class="space-y-1.5">
            ${actionPlan
              .slice(0, 3)
              .map(
                (item) => `
              <label class="flex items-start gap-2.5 p-2.5 rounded-xl bg-slate-900/70 hover:bg-slate-900 border border-white/5 cursor-pointer transition">
                <input
                  type="checkbox"
                  class="os-checkbox mt-0.5"
                  data-action="toggle-weekly-action"
                  data-action-id="${escapeHtml(item.id)}"
                  ${item.done ? 'checked' : ''}
                />
                <div class="flex-1 min-w-0">
                  <div class="text-xs leading-snug ${item.done ? 'line-through text-slate-500' : 'text-slate-200'}">
                    ${escapeHtml(item.title)}
                  </div>
                </div>
                <span class="px-1.5 py-0.5 rounded bg-white/5 text-[9px] font-mono text-indigo-300 flex-shrink-0">
                  ${escapeHtml(item.tag)}
                </span>
              </label>
            `
              )
              .join('')}
          </div>
        </div>

        <!-- Opportunity Radar Mini-Feed (Strictly Grade-Matched) -->
        <div class="space-y-2">
          <div class="flex items-center justify-between">
            <span class="text-[11px] font-mono uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              ${icon('radar', 'w-3.5 h-3.5 text-emerald-400')}
              <span>Opportunity Radar</span>
            </span>
            <button
              data-action="nav"
              data-view="opportunities"
              class="text-[11px] text-indigo-400 hover:text-indigo-300 font-medium"
            >
              View All →
            </button>
          </div>
          <div class="space-y-2">
            ${topOpps
              .map(
                (opp) => `
              <div class="p-3 rounded-xl bg-slate-900/80 border border-white/10 space-y-2">
                <div class="flex items-center justify-between gap-2">
                  <span class="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300">
                    ${escapeHtml(opp.type)}
                  </span>
                  <span class="text-[10px] font-mono text-amber-300">${escapeHtml(opp.deadline)}</span>
                </div>
                <div class="text-xs font-semibold text-white leading-snug">${escapeHtml(opp.title)}</div>
                <button
                  data-action="open-pitch"
                  data-opp-id="${escapeHtml(opp.id)}"
                  class="w-full py-2 px-2.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-[11px] font-bold text-slate-950 transition flex items-center justify-center gap-1.5"
                >
                  ${icon('sparkles', 'w-3 h-3 text-slate-950')}
                  <span>Generate Pitch/Application Strategy</span>
                </button>
              </div>
            `
              )
              .join('')}
          </div>
        </div>

        <!-- Co-Pilot Chat Thread -->
        <div class="space-y-2 pt-2 border-t border-white/10">
          <div class="text-[11px] font-mono uppercase tracking-wider text-slate-400">Live Agent Chat</div>
          <div id="copilot-chat-log" class="space-y-2.5">
            ${(state.copilotMessages || [])
              .map((m) =>
                m.role === 'user'
                  ? `
                <div class="flex justify-end">
                  <div class="max-w-[88%] px-3 py-2 rounded-2xl rounded-br-sm bg-indigo-600 text-xs text-white leading-relaxed">
                    ${escapeHtml(m.text)}
                  </div>
                </div>
              `
                  : `
                <div class="flex justify-start">
                  <div class="max-w-[92%] px-3 py-2.5 rounded-2xl rounded-bl-sm bg-slate-900 border border-white/10 text-xs text-slate-200 leading-relaxed">
                    ${formatMessageText(m.text)}
                  </div>
                </div>
              `
              )
              .join('')}
            ${
              state.busy.copilot
                ? `
              <div class="flex justify-start">
                <div class="px-3 py-2 rounded-2xl bg-slate-900 border border-white/10 text-xs text-slate-400 flex items-center gap-2">
                  <span class="w-3 h-3 border-2 border-indigo-400/30 border-t-indigo-400 rounded-full animate-spin"></span>
                  <span>Adjusting your CareerOS plan...</span>
                </div>
              </div>
            `
                : ''
            }
          </div>
        </div>
      </div>

      <!-- Chat Input + Quick Adjustment Chips -->
      <div class="p-3.5 border-t border-white/10 bg-[#0b0e14] space-y-2.5 flex-shrink-0">
        <div class="flex gap-1.5 overflow-x-auto pb-1">
          ${quickPrompts
            .map(
              (qp) => `
            <button
              data-action="copilot-quick"
              data-prompt="${escapeHtml(qp)}"
              ${state.busy.copilot ? 'disabled' : ''}
              class="px-2.5 py-1 rounded-full bg-white/5 hover:bg-indigo-500/20 border border-white/10 text-[10px] text-slate-300 whitespace-nowrap transition flex-shrink-0"
            >
              ${escapeHtml(qp)}
            </button>
          `
            )
            .join('')}
        </div>
        <form data-form="copilot-chat" class="flex items-center gap-2">
          <input
            type="text"
            name="copilotInput"
            placeholder="Ask or re-plan (e.g. only 5 hrs this week)..."
            ${state.busy.copilot ? 'disabled' : ''}
            class="flex-1 px-3 py-2 rounded-xl bg-slate-900 border border-white/10 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
          />
          <button
            type="submit"
            ${state.busy.copilot ? 'disabled' : ''}
            class="p-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white transition disabled:opacity-50"
            aria-label="Send to Co-Pilot"
          >
            ${icon('send', 'w-4 h-4')}
          </button>
        </form>
      </div>
    </div>
  `;
}
