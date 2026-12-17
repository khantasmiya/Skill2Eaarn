import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { Opportunity, PageId } from '../types/app';
import { formatCurrency } from '../utils/workspaceLogic';

interface SavedPageProps {
  opportunities: Opportunity[];
  savedIds: string[];
  appliedIds: string[];
  savedNotes: Record<string, string>;
  onUpdateNote: (id: string, note: string) => void;
  onRemoveSaved: (id: string) => void;
  onApplyQuick: (id: string) => void;
  onNavigate: (page: PageId) => void;
  isCloudSynced?: boolean;
}

export function SavedPage({
  opportunities,
  savedIds,
  appliedIds,
  savedNotes,
  onUpdateNote,
  onRemoveSaved,
  onApplyQuick,
  onNavigate,
  isCloudSynced = false,
}: SavedPageProps) {
  const [statusFilter, setStatusFilter] = useState<
    'all' | 'pending' | 'applied'
  >('all');

  const savedOpportunities = opportunities.filter((opp) =>
    savedIds.includes(opp.id)
  );

  const filtered = savedOpportunities.filter((opp) => {
    const applied = appliedIds.includes(opp.id);
    if (statusFilter === 'applied') return applied;
    if (statusFilter === 'pending') return !applied;
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="px-4 py-2.5 rounded-lg border border-zinc-800/80 bg-[#111115] text-xs text-zinc-400">
        {isCloudSynced
          ? 'Fictional demo bookmarks — saved opportunities, INR budgets, and notes are synced to your Cloud Firestore workspace (no real client submissions).'
          : 'Fictional demo bookmarks — saved opportunities, INR budgets, and notes are stored locally in your browser.'}
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div
          className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#111115] border border-zinc-800/80 self-start overflow-x-auto max-w-full"
          role="tablist"
          aria-label="Filter saved opportunities by status"
        >
          {[
            { id: 'all', label: `All Saved (${savedOpportunities.length})` },
            {
              id: 'pending',
              label: 'Not Drafted',
            },
            {
              id: 'applied',
              label: 'Proposal Saved',
            },
          ].map((tab) => {
            const active = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() =>
                  setStatusFilter(tab.id as 'all' | 'pending' | 'applied')
                }
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-violet-600 text-white'
                    : 'text-zinc-400 hover:text-zinc-100'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <span className="text-xs font-mono text-zinc-400 tabular-nums shrink-0">
          Showing {filtered.length} of {savedOpportunities.length} saved
        </span>
      </div>

      {savedOpportunities.length === 0 ? (
        <div className="p-12 rounded-xl border border-zinc-800/80 bg-[#111115] text-center">
          <h2 className="font-display text-lg font-semibold text-zinc-100">
            No saved sample opportunities yet
          </h2>
          <p className="text-sm text-zinc-400 mt-1.5 max-w-md mx-auto">
            Bookmark fictional INR briefs in Discover Opportunities to compare
            deliverables and store local notes.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('discover')}
            className="mt-5 px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-sm font-medium transition-colors"
          >
            Browse Opportunities
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="p-10 rounded-xl border border-zinc-800/80 bg-[#111115] text-center">
          <p className="text-sm text-zinc-400">
            No saved items match the current status filter.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((opp) => {
            const isApplied = appliedIds.includes(opp.id);
            const noteValue = savedNotes[opp.id] ?? '';

            return (
              <article
                key={opp.id}
                className="p-6 rounded-xl border border-zinc-800/80 bg-[#111115] space-y-4"
              >
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-xs text-zinc-400">
                      <span>{opp.client}</span>
                      <span className="mx-1.5 text-zinc-600" aria-hidden="true">
                        ·
                      </span>
                      <span>{opp.category}</span>
                      <span className="mx-1.5 text-zinc-600" aria-hidden="true">
                        ·
                      </span>
                      <span>{opp.skillLevel}</span>
                      <span className="mx-1.5 text-zinc-600" aria-hidden="true">
                        ·
                      </span>
                      <span className="font-mono text-zinc-200 tabular-nums">
                        {formatCurrency(opp.budgetInr)}
                      </span>
                    </p>
                    <h2 className="font-display text-lg font-semibold text-zinc-100 mt-1">
                      {opp.title}
                    </h2>
                    <p className="text-sm text-zinc-400 mt-2 leading-relaxed">
                      {opp.summary}
                    </p>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onApplyQuick(opp.id)}
                      disabled={isApplied}
                      className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                        isApplied
                          ? 'bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 cursor-default'
                          : 'bg-violet-600 hover:bg-violet-500 text-white'
                      }`}
                    >
                      {isApplied ? 'Proposal Saved' : 'Save Demo Draft'}
                    </button>

                    <button
                      type="button"
                      onClick={() => onRemoveSaved(opp.id)}
                      aria-label={`Remove ${opp.title} from saved`}
                      className="p-2 rounded-lg border border-zinc-800 text-zinc-400 hover:text-rose-300 hover:border-rose-500/40 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="pt-3 border-t border-zinc-800/80">
                  <label
                    htmlFor={`note-${opp.id}`}
                    className="block text-xs font-medium text-zinc-400 mb-1.5"
                  >
                    Private Proposal Note (Local Demo Only — Not Submitted)
                  </label>
                  <input
                    id={`note-${opp.id}`}
                    type="text"
                    value={noteValue}
                    onChange={(e) => onUpdateNote(opp.id, e.target.value)}
                    placeholder="Add a reminder on deliverables, sample links, or timeline..."
                    className="w-full px-3.5 py-2 rounded-lg bg-[#09090B] border border-zinc-800 text-sm text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-violet-500"
                  />
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
