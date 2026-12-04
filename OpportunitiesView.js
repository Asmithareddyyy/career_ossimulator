// Block 5: Full Opportunity Radar View (Strictly Grade-Matched)

import { icon, escapeHtml } from '../icons.js';
import { getMatchedOpportunities, getPersonaSummary } from '../store.js';

export function renderOpportunitiesView(state) {
  const opps = getMatchedOpportunities(state, 10);
  const summary = getPersonaSummary(state);
  const activePitchId = state.activePitchStrategy?.opportunity?.id;
  const isSchool = summary.educationLevel === 'Class 10' || summary.educationLevel === 'Class 11-12';

  return `
    <div class="max-w-5xl mx-auto space-y-6 animate-fade-up">
      <div class="os-card rounded-2xl p-5 md:p-6 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div class="space-y-1">
          <div class="inline-flex items-center gap-2 text-xs font-mono text-indigo-400">
            ${icon('radar', 'w-4 h-4')}
            <span>BLOCK 5 • OPPORTUNITY RADAR</span>
          </div>
          <h1 class="text-xl md:text-2xl font-bold text-white">
            ${isSchool ? 'School-Eligible Competitions, Olympiads & Tinkering Programs' : 'College Hackathons, Internships & Competitions'}
          </h1>
          <p class="text-xs md:text-sm text-slate-300">
            Active Persona: <span class="text-white font-semibold">${escapeHtml(summary.name)}</span>
            • <span class="text-indigo-300 font-medium">${escapeHtml(summary.educationLevel)}</span>
            • <span class="text-emerald-300 font-medium">${escapeHtml(summary.careerTrack)}</span>
          </p>
        </div>
        <div class="px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-xs font-mono text-emerald-300 self-start md:self-center">
          ${opps.length} Eligible Matches
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        ${opps
          .map((opp) => {
            const isSelected = activePitchId === opp.id;
            return `
              <div class="os-card os-card-hover rounded-2xl p-5 flex flex-col justify-between gap-4 ${
                isSelected ? 'border-amber-400/70 ring-1 ring-amber-400/25' : ''
              }">
                <div class="space-y-3">
                  <div class="flex items-center justify-between gap-2">
                    <span class="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-indigo-500/15 text-indigo-300 border border-indigo-500/25">
                      ${escapeHtml(opp.type)}
                    </span>
                    <span class="px-2 py-0.5 rounded-md bg-amber-500/10 border border-amber-500/20 text-amber-300 text-[11px] font-mono flex items-center gap-1">
                      ${icon('clock', 'w-3 h-3')}
                      <span>${escapeHtml(opp.deadline)}</span>
                    </span>
                  </div>

                  <div>
                    <h2 class="text-base font-bold text-white leading-snug">${escapeHtml(opp.title)}</h2>
                    <p class="text-xs text-slate-400 mt-1.5 leading-relaxed">${escapeHtml(opp.summary)}</p>
                  </div>

                  <div class="grid grid-cols-2 gap-2 pt-1 text-[11px]">
                    <div class="p-2.5 rounded-lg bg-slate-900/75 border border-white/5">
                      <div class="text-slate-500 font-mono uppercase text-[10px]">Reward / Impact</div>
                      <div class="text-emerald-300 font-medium mt-0.5">${escapeHtml(opp.prize)}</div>
                    </div>
                    <div class="p-2.5 rounded-lg bg-slate-900/75 border border-white/5">
                      <div class="text-slate-500 font-mono uppercase text-[10px]">Eligibility</div>
                      <div class="text-slate-200 mt-0.5">${escapeHtml(opp.eligibility)}</div>
                    </div>
                  </div>
                </div>

                <div class="pt-3 border-t border-white/10 flex items-center gap-2.5">
                  <button
                    data-action="open-pitch"
                    data-opp-id="${escapeHtml(opp.id)}"
                    class="flex-1 py-2.5 px-3.5 rounded-xl text-xs font-bold bg-amber-400 hover:bg-amber-300 text-slate-950 shadow-sm transition flex items-center justify-center gap-2"
                  >
                    ${icon('sparkles', 'w-3.5 h-3.5 text-slate-950')}
                    <span>Generate Pitch/Application Strategy</span>
                  </button>
                  <a
                    href="${escapeHtml(opp.url)}"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="p-2.5 rounded-xl border border-white/10 hover:bg-white/5 text-slate-300 transition"
                    title="Open official portal"
                  >
                    ${icon('external', 'w-4 h-4')}
                  </a>
                </div>
              </div>
            `;
          })
          .join('')}
      </div>
    </div>
  `;
}
