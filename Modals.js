// Modals: CareerOS AI Engine Settings Modal

import { icon, escapeHtml } from '../icons.js';
import { getUserApiKey, getGeminiStatus } from '../gemini.js';

export function renderSettingsModal(isOpen) {
  if (!isOpen) return '';
  const status = getGeminiStatus();
  const currentKey = getUserApiKey();

  return `
    <div class="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4" data-action="close-settings-backdrop">
      <div class="os-card rounded-2xl max-w-md w-full p-6 space-y-4 border-white/15" onclick="event.stopPropagation()">
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-2">
            ${icon('sparkles', 'w-4 h-4 text-emerald-400')}
            <h3 class="text-base font-bold text-white">CareerOS AI Engine</h3>
          </div>
          <button data-action="close-settings" class="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5">
            ${icon('close', 'w-4 h-4')}
          </button>
        </div>

        <div class="p-3.5 rounded-xl bg-slate-900/80 border border-white/10 text-xs space-y-1.5">
          <div class="flex items-center justify-between">
            <span class="text-slate-400">Engine Status:</span>
            <span class="font-mono font-semibold text-emerald-400">${escapeHtml(status.label)}</span>
          </div>
          <p class="text-[11px] text-slate-300 leading-relaxed">
            <strong>No Gemini API key is required.</strong> All 4 modules (Ikigai Discovery, 3-Step Micro-Simulator, 4-Week Roadmap & Weekend Sprint, and Co-Pilot Agent) work completely locally with zero external API keys or login.
          </p>
        </div>

        <form data-form="save-api-key" class="space-y-3 pt-1 border-t border-white/10">
          <div>
            <label class="block text-xs font-medium text-slate-400 mb-1.5">Optional: Connect External Gemini API Key</label>
            <input
              type="password"
              name="apiKey"
              value="${escapeHtml(currentKey)}"
              placeholder="Not needed — leave blank for built-in engine"
              class="w-full px-3.5 py-2.5 rounded-xl bg-slate-900 border border-white/10 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 font-mono"
            />
          </div>
          <div class="flex items-center justify-between gap-2 pt-1">
            <button
              type="button"
              data-action="clear-api-key"
              class="px-3 py-2 rounded-xl text-xs text-slate-300 hover:text-white hover:bg-white/5 transition"
            >
              Use Built-in Engine
            </button>
            <button
              type="submit"
              class="px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white transition"
            >
              Save
            </button>
          </div>
        </form>
      </div>
    </div>
  `;
}
