import {
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Clock,
  Send,
} from 'lucide-react';
import {
  EngagementMilestone,
  LearningTrack,
  Opportunity,
  PageId,
} from '../types/app';
import {
  calculateOverallStudioProgress,
  formatCurrency,
} from '../utils/workspaceLogic';

interface DashboardPageProps {
  engagements: EngagementMilestone[];
  onSubmitMilestone: (id: string) => void;
  opportunities: Opportunity[];
  savedIds: string[];
  onToggleSave: (id: string) => void;
  tracks: LearningTrack[];
  completedLessonIds: string[];
  onNavigate: (page: PageId) => void;
  compactTables: boolean;
}

export function DashboardPage({
  engagements,
  onSubmitMilestone,
  opportunities,
  savedIds,
  onToggleSave,
  tracks,
  completedLessonIds,
  onNavigate,
  compactTables,
}: DashboardPageProps) {
  const studioProgress = calculateOverallStudioProgress(
    tracks,
    completedLessonIds
  );

  const sampleBudgetTotal = engagements.reduce(
    (sum, item) => sum + item.budgetInr,
    0
  );
  const activeCount = engagements.filter(
    (item) => item.status === 'Active' || item.status === 'In Review'
  ).length;

  const recommendedOpps = opportunities.slice(0, 3);

  const renderStatus = (status: EngagementMilestone['status']) => {
    if (status === 'Demo Complete') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-400">
          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
          Demo Complete
        </span>
      );
    }
    if (status === 'In Review') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-violet-400">
          <Clock className="w-3.5 h-3.5" aria-hidden="true" />
          In Review (Demo)
        </span>
      );
    }
    if (status === 'Active') {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-400">
          <Clock className="w-3.5 h-3.5" aria-hidden="true" />
          Active (Demo)
        </span>
      );
    }
    return (
      <span className="text-xs font-medium text-zinc-400">
        Scheduled (Demo)
      </span>
    );
  };

  return (
    <div className="space-y-8">
      <div className="px-4 py-2.5 rounded-lg border border-zinc-800/80 bg-[#111115] text-xs text-zinc-400">
        Fictional demo data — sample INR sprint budgets, milestones, and
        organisations shown below are illustrative placeholders only (no live
        earnings, verified clients, or escrow).
      </div>

      {/* 4-Column KPI Summary Strip */}
      <section aria-label="Workspace summary metrics">
        <div className="grid grid-cols-2 lg:grid-cols-4 border border-zinc-800/80 rounded-xl bg-[#111115] divide-y lg:divide-y-0 lg:divide-x divide-zinc-800/80">
          <div className="p-5">
            <div className="text-xs text-zinc-400">
              Fictional Sample Earnings / Budgets
            </div>
            <div className="font-mono text-2xl font-semibold text-zinc-100 mt-1.5 tabular-nums">
              {formatCurrency(sampleBudgetTotal)}
            </div>
            <div className="text-xs text-zinc-500 mt-1">
              4 fictional INR samples (no live earnings)
            </div>
          </div>
          <div className="p-5">
            <div className="text-xs text-zinc-400">
              Sample Engagements (Demo)
            </div>
            <div className="font-mono text-2xl font-semibold text-zinc-100 mt-1.5 tabular-nums">
              {activeCount}
            </div>
            <div className="text-xs text-zinc-500 mt-1">
              Local milestone preview only
            </div>
          </div>
          <div className="p-5">
            <div className="text-xs text-zinc-400">Studio Progress</div>
            <div className="font-mono text-2xl font-semibold text-zinc-100 mt-1.5 tabular-nums">
              {studioProgress.percentage}%
            </div>
            <div className="text-xs text-zinc-500 mt-1 tabular-nums">
              {studioProgress.completed} of {studioProgress.total} lessons
            </div>
          </div>
          <div className="p-5">
            <div className="text-xs text-zinc-400">Saved Opportunities</div>
            <div className="font-mono text-2xl font-semibold text-zinc-100 mt-1.5 tabular-nums">
              {savedIds.length}
            </div>
            <div className="text-xs text-zinc-500 mt-1">Bookmarked locally</div>
          </div>
        </div>
      </section>

      {/* Active Engagements & Milestone Ledger */}
      <section className="rounded-xl border border-zinc-800/80 bg-[#111115] overflow-hidden">
        <div className="px-6 py-4 border-b border-zinc-800/80 flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-semibold text-zinc-100">
              Fictional Sample Milestones (Demo Data)
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Preview local milestone state changes on illustrative INR sprint
              entries.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('discover')}
            className="text-xs font-medium text-violet-400 hover:text-violet-300 whitespace-nowrap shrink-0"
          >
            Open SmartMatch feed
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-zinc-800/80 text-xs font-medium text-zinc-400 bg-[#0D0D11]">
                <th className="px-6 py-3">Fictional Project &amp; Org</th>
                <th className="px-6 py-3">Sample Milestone</th>
                <th className="px-6 py-3">Target Date</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3 text-right">Sample Budget</th>
                <th className="px-6 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/60 text-sm">
              {engagements.map((item) => (
                <tr
                  key={item.id}
                  className="hover:bg-zinc-900/50 transition-colors"
                >
                  <td className={`px-6 ${compactTables ? 'py-2.5' : 'py-3.5'}`}>
                    <div className="font-medium text-zinc-100">
                      {item.projectTitle}
                    </div>
                    <div className="text-xs text-zinc-400">{item.client}</div>
                  </td>
                  <td
                    className={`px-6 text-zinc-300 ${
                      compactTables ? 'py-2.5' : 'py-3.5'
                    }`}
                  >
                    {item.milestoneName}
                  </td>
                  <td
                    className={`px-6 text-xs text-zinc-400 font-mono tabular-nums whitespace-nowrap ${
                      compactTables ? 'py-2.5' : 'py-3.5'
                    }`}
                  >
                    {item.dueDate}
                  </td>
                  <td
                    className={`px-6 whitespace-nowrap ${
                      compactTables ? 'py-2.5' : 'py-3.5'
                    }`}
                  >
                    {renderStatus(item.status)}
                  </td>
                  <td
                    className={`px-6 text-right font-mono font-medium text-zinc-100 tabular-nums whitespace-nowrap ${
                      compactTables ? 'py-2.5' : 'py-3.5'
                    }`}
                  >
                    {formatCurrency(item.budgetInr)}
                  </td>
                  <td
                    className={`px-6 text-right whitespace-nowrap ${
                      compactTables ? 'py-2.5' : 'py-3.5'
                    }`}
                  >
                    {item.status === 'Active' ? (
                      <button
                        type="button"
                        onClick={() => onSubmitMilestone(item.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-violet-600 hover:bg-violet-500 text-white text-xs font-medium transition-colors"
                      >
                        <Send className="w-3 h-3" aria-hidden="true" />
                        <span>Mark Reviewed</span>
                      </button>
                    ) : (
                      <span className="text-xs text-zinc-500">
                        {item.status === 'In Review'
                          ? 'In review (demo)'
                          : item.status === 'Demo Complete'
                          ? 'Completed (demo)'
                          : 'Upcoming'}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Bottom 2-Column Split: Sample Opportunities + Learning Next */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 rounded-xl border border-zinc-800/80 bg-[#111115] overflow-hidden">
          <div className="px-6 py-4 border-b border-zinc-800/80 flex items-center justify-between gap-4">
            <h2 className="font-display text-base font-semibold text-zinc-100">
              Sample Opportunity Listings (Fictional Demo)
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('discover')}
              className="inline-flex items-center gap-1 text-xs font-medium text-violet-400 hover:text-violet-300 whitespace-nowrap"
            >
              <span>View all</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
          <div className="divide-y divide-zinc-800/60">
            {recommendedOpps.map((opp) => {
              const isSaved = savedIds.includes(opp.id);
              return (
                <div
                  key={opp.id}
                  className="px-6 py-4 flex items-start justify-between gap-4 hover:bg-zinc-900/40 transition-colors"
                >
                  <div className="min-w-0">
                    <button
                      type="button"
                      onClick={() => onNavigate('discover')}
                      className="text-sm font-semibold text-zinc-100 hover:text-violet-300 transition-colors text-left"
                    >
                      {opp.title}
                    </button>
                    <p className="text-xs text-zinc-400 mt-1">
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
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleSave(opp.id)}
                    aria-label={
                      isSaved
                        ? `Remove ${opp.title} from saved`
                        : `Save ${opp.title}`
                    }
                    className={`p-2 rounded-lg border transition-colors shrink-0 ${
                      isSaved
                        ? 'border-violet-500/40 bg-violet-600/15 text-violet-300'
                        : 'border-zinc-800 text-zinc-400 hover:text-zinc-100 hover:border-zinc-700'
                    }`}
                  >
                    <Bookmark
                      className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`}
                    />
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        <section className="lg:col-span-5 rounded-xl border border-zinc-800/80 bg-[#111115] p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-semibold text-zinc-100">
                Learning Studio Progress
              </h2>
              <span className="font-mono text-xs text-violet-400 tabular-nums">
                {studioProgress.percentage}% complete
              </span>
            </div>
            <div className="w-full h-2 bg-zinc-800 rounded-full overflow-hidden mt-3">
              <div
                className="h-full bg-violet-600 transition-all duration-200"
                style={{ width: `${studioProgress.percentage}%` }}
              />
            </div>

            <div className="mt-5 space-y-3">
              {tracks.map((track) => {
                const done = track.lessons.filter((l) =>
                  completedLessonIds.includes(l.id)
                ).length;
                return (
                  <div
                    key={track.id}
                    className="py-2.5 border-b border-zinc-800/60 last:border-b-0 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-zinc-200 truncate">
                        {track.title}
                      </div>
                      <div className="text-xs text-zinc-500">
                        {track.category} · {track.level}
                      </div>
                    </div>
                    <span className="font-mono text-xs text-zinc-400 tabular-nums shrink-0">
                      {done}/{track.lessons.length}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('studio')}
            className="mt-6 w-full py-2.5 px-4 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-sm font-medium text-zinc-100 transition-colors"
          >
            Continue Learning Studio
          </button>
        </section>
      </div>
    </div>
  );
}
