import React, { useMemo, useState } from 'react';
import {
  Bookmark,
  CheckCircle2,
  Loader2,
  Search,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import {
  Opportunity,
  OpportunityCategory,
  SkillLevel,
  SortOption,
  UserProfile,
} from '../types/app';
import {
  filterAndSortOpportunities,
  formatCurrency,
} from '../utils/workspaceLogic';
import { SlideOver } from '../components/SlideOver';

interface DiscoverPageProps {
  opportunities: Opportunity[];
  savedIds: string[];
  appliedIds: string[];
  onToggleSave: (id: string) => void;
  onApply: (id: string, proposalNote: string) => void;
  profile: UserProfile;
}

const CATEGORIES: Array<OpportunityCategory | 'All'> = [
  'All',
  'Coding',
  'Design & Decks',
  'Video Editing',
  'Teaching',
  'Typing & Docs',
];

const SKILL_LEVELS: Array<SkillLevel | 'All'> = [
  'All',
  'Beginner',
  'Intermediate',
  'Advanced',
];

const MAX_QUERY_LENGTH = 4000;

interface SmartMatchMeta {
  queryText: string;
  model: string;
  embeddingDimension: number;
  similarityEngine: string;
}

export function DiscoverPage({
  opportunities,
  savedIds,
  appliedIds,
  onToggleSave,
  onApply,
  profile,
}: DiscoverPageProps) {
  const defaultProfileQuery = useMemo(
    () =>
      `${profile.role}. Skills: ${profile.skills.join(', ')}. ${profile.bio}`,
    [profile]
  );

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<
    OpportunityCategory | 'All'
  >('All');
  const [selectedLevel, setSelectedLevel] = useState<SkillLevel | 'All'>('All');
  const [sortBy, setSortBy] = useState<SortOption>('highest');
  const [activeOpp, setActiveOpp] = useState<Opportunity | null>(null);
  const [proposalNote, setProposalNote] = useState('');
  const [proposalError, setProposalError] = useState('');

  // SmartMatch state via BharatGen Param 2 API (/api/match)
  const [smartMatchQuery, setSmartMatchQuery] = useState(defaultProfileQuery);
  const [matchScores, setMatchScores] = useState<Record<string, number>>({});
  const [matchRanks, setMatchRanks] = useState<Record<string, number>>({});
  const [smartMatchMeta, setSmartMatchMeta] = useState<SmartMatchMeta | null>(
    null
  );
  const [isMatching, setIsMatching] = useState(false);
  const [matchError, setMatchError] = useState<string | null>(null);

  const visibleOpportunities = useMemo(() => {
    const base = filterAndSortOpportunities(
      opportunities,
      searchQuery,
      selectedCategory,
      sortBy,
      selectedLevel
    );
    if (Object.keys(matchScores).length === 0) {
      return base;
    }
    return [...base].sort(
      (a, b) => (matchScores[b.id] ?? -2) - (matchScores[a.id] ?? -2)
    );
  }, [
    opportunities,
    searchQuery,
    selectedCategory,
    selectedLevel,
    sortBy,
    matchScores,
  ]);

  const handleRunSmartMatch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = smartMatchQuery.trim();
    if (!trimmed) {
      setMatchError(
        'Enter your skills, role, or interests before running SmartMatch.'
      );
      return;
    }
    if (trimmed.length > MAX_QUERY_LENGTH) {
      setMatchError(
        `SmartMatch query cannot exceed ${MAX_QUERY_LENGTH} characters.`
      );
      return;
    }

    setIsMatching(true);
    setMatchError(null);
    try {
      const response = await fetch('/api/match', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          queryText: trimmed,
          candidates: opportunities.map((opp) => ({
            id: opp.id,
            text: `${opp.title}. Category: ${opp.category}. Level: ${opp.skillLevel}. ${opp.summary} Skills: ${opp.requiredSkills.join(
              ', '
            )}`,
          })),
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setMatchScores({});
        setMatchRanks({});
        setSmartMatchMeta(null);
        setMatchError(
          data.error || 'SmartMatch request could not be completed.'
        );
        return;
      }
      if (!data.configured) {
        setMatchScores({});
        setMatchRanks({});
        setSmartMatchMeta(null);
        setMatchError(
          data.message ||
            'Configure PARAM_API_KEY in server secrets to run BharatGen Param 2 SmartMatch.'
        );
        return;
      }
      if (data.similarityEngine !== 'numpy') {
        setMatchScores({});
        setMatchRanks({});
        setSmartMatchMeta(null);
        setMatchError(
          'NumPy cosine similarity engine did not execute. No alternative ranking engine is used.'
        );
        return;
      }

      const embeddingDimension = Number(data.embeddingDimension);
      if (!Number.isInteger(embeddingDimension) || embeddingDimension <= 0) {
        setMatchScores({});
        setMatchRanks({});
        setSmartMatchMeta(null);
        setMatchError(
          'SmartMatch response did not report a valid positive embedding dimension.'
        );
        return;
      }

      if (
        !Array.isArray(data.results) ||
        !data.results.every(
          (item: { id?: unknown; similarity?: unknown }) =>
            item &&
            typeof item.id === 'string' &&
            typeof item.similarity === 'number' &&
            Number.isFinite(item.similarity)
        )
      ) {
        setMatchScores({});
        setMatchRanks({});
        setSmartMatchMeta(null);
        setMatchError(
          'SmartMatch response contained invalid cosine similarity entries.'
        );
        return;
      }

      const nextScores: Record<string, number> = {};
      const nextRanks: Record<string, number> = {};
      (data.results as Array<{ id: string; similarity: number }>).forEach(
        (item, index) => {
          nextScores[item.id] = item.similarity;
          nextRanks[item.id] = index + 1;
        }
      );

      setMatchScores(nextScores);
      setMatchRanks(nextRanks);
      setSmartMatchMeta({
        queryText: data.queryText || trimmed,
        model: data.model || 'param2-embedding',
        embeddingDimension,
        similarityEngine: 'numpy',
      });
    } catch {
      setMatchError(
        'Unable to reach the /api/match endpoint. Keyword filtering remains active.'
      );
    } finally {
      setIsMatching(false);
    }
  };

  const handleClearSmartMatch = () => {
    setMatchScores({});
    setMatchRanks({});
    setSmartMatchMeta(null);
    setMatchError(null);
  };

  const handleOpenDetail = (opp: Opportunity) => {
    setActiveOpp(opp);
    setProposalNote('');
    setProposalError('');
  };

  const handleSubmitProposal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeOpp) return;
    if (proposalNote.trim().length < 20) {
      setProposalError(
        'Include at least 20 characters outlining your approach and sample timeline.'
      );
      return;
    }
    onApply(activeOpp.id, proposalNote.trim());
    setProposalError('');
    setProposalNote('');
  };

  return (
    <div className="space-y-6">
      <div className="px-4 py-2.5 rounded-lg border border-zinc-800/80 bg-[#111115] text-xs text-zinc-400">
        Fictional demo data — sample Indian clients, INR budgets, and project
        briefs below are illustrative placeholders for UI preview and BharatGen
        Param 2 cosine-similarity matching only.
      </div>

      {/* SmartMatch Panel (BharatGen Param 2 + Cosine Similarity) */}
      <section
        aria-label="SmartMatch semantic ranking"
        className="p-4 sm:p-5 rounded-xl border border-zinc-800/80 bg-[#111115] space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold text-zinc-100 flex items-center gap-2">
              <Sparkles
                className="w-4 h-4 text-violet-400 shrink-0"
                aria-hidden="true"
              />
              <span>SmartMatch · BharatGen Param 2 Semantic Ranking</span>
            </h2>
            <p className="text-xs text-zinc-400 mt-1">
              Generates live embeddings via{' '}
              <code className="font-mono text-zinc-300">param2-embedding</code>{' '}
              and ranks opportunities strictly by NumPy cosine similarity.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setSmartMatchQuery(defaultProfileQuery);
                setMatchError(null);
              }}
              className="px-3 py-1.5 rounded-lg border border-zinc-800 hover:border-zinc-700 text-xs font-medium text-zinc-300 hover:text-zinc-100 whitespace-nowrap"
            >
              Use My Profile
            </button>
            {smartMatchMeta && (
              <button
                type="button"
                onClick={handleClearSmartMatch}
                className="px-3 py-1.5 rounded-lg border border-zinc-800 hover:border-zinc-700 text-xs font-medium text-zinc-400 hover:text-zinc-100 whitespace-nowrap"
              >
                Clear Ranking
              </button>
            )}
          </div>
        </div>

        <form
          onSubmit={handleRunSmartMatch}
          className="flex flex-col md:flex-row gap-3"
        >
          <label htmlFor="smartmatch-query" className="sr-only">
            SmartMatch skill query
          </label>
          <input
            id="smartmatch-query"
            type="text"
            value={smartMatchQuery}
            onChange={(e) => {
              setSmartMatchQuery(e.target.value);
              if (matchError) setMatchError(null);
            }}
            placeholder="Describe your skills (e.g. Canva pitch decks, Hindi video subtitles, React dashboards, typing)..."
            className="flex-1 px-3.5 py-2.5 rounded-lg bg-[#09090B] border border-zinc-800 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-violet-500"
          />
          <button
            type="submit"
            disabled={isMatching}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
          >
            {isMatching && (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            )}
            <span>
              {isMatching ? 'Embedding with Param 2...' : 'Run SmartMatch'}
            </span>
          </button>
        </form>

        {matchError && (
          <div
            role="alert"
            className="px-4 py-2.5 rounded-lg border border-rose-500/30 bg-rose-500/10 text-xs text-rose-300"
          >
            {matchError}
          </div>
        )}

        {smartMatchMeta && (
          <div className="p-4 rounded-lg border border-violet-500/30 bg-[#09090B] space-y-2 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-medium text-violet-300">
                SmartMatch Active · Raw cosine similarity scores measure vector
                alignment (not accuracy or probability)
              </span>
              <span className="font-mono text-zinc-400">
                Model: {smartMatchMeta.model} · Dim:{' '}
                {smartMatchMeta.embeddingDimension} · Engine:{' '}
                {smartMatchMeta.similarityEngine}
              </span>
            </div>
            <p className="text-zinc-400 leading-relaxed">
              <span className="text-zinc-200 font-medium">Embedded query: </span>
              {smartMatchMeta.queryText}
            </p>
          </div>
        )}
      </section>

      {/* Search, Filter Tabs, Skill Level & Sort Bar */}
      <div className="p-4 sm:p-5 rounded-xl border border-zinc-800/80 bg-[#111115] space-y-4">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <label htmlFor="discover-search" className="sr-only">
              Search opportunities by title, client, or skill
            </label>
            <input
              id="discover-search"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter by keyword (e.g. GST, Canva, Video, Typing, Python)..."
              className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-[#09090B] border border-zinc-800 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-violet-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div>
              <label htmlFor="discover-level" className="sr-only">
                Filter by skill level
              </label>
              <select
                id="discover-level"
                value={selectedLevel}
                onChange={(e) =>
                  setSelectedLevel(e.target.value as SkillLevel | 'All')
                }
                className="px-3 py-2.5 rounded-lg bg-[#09090B] border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
              >
                {SKILL_LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl}>
                    {lvl === 'All' ? 'All Levels' : lvl}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2">
              <SlidersHorizontal
                className="w-4 h-4 text-zinc-500 shrink-0"
                aria-hidden="true"
              />
              <label htmlFor="discover-sort" className="sr-only">
                Sort opportunities
              </label>
              <select
                id="discover-sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="px-3 py-2.5 rounded-lg bg-[#09090B] border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
              >
                <option value="highest">Highest INR Budget</option>
                <option value="newest">Newest First</option>
                <option value="shortest">Shortest Duration</option>
              </select>
            </div>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div
          className="flex flex-wrap items-center justify-between gap-3 pt-1"
          role="tablist"
          aria-label="Filter opportunities by category"
        >
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#09090B] border border-zinc-800/80 overflow-x-auto max-w-full">
            {CATEGORIES.map((category) => {
              const active = selectedCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedCategory(category)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-violet-600 text-white'
                      : 'text-zinc-400 hover:text-zinc-100'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>

          <span className="text-xs text-zinc-400 font-mono tabular-nums">
            {visibleOpportunities.length} fictional{' '}
            {visibleOpportunities.length === 1 ? 'listing' : 'listings'}
          </span>
        </div>
      </div>

      {/* Results List */}
      {visibleOpportunities.length === 0 ? (
        <div className="p-12 rounded-xl border border-zinc-800/80 bg-[#111115] text-center">
          <h2 className="font-display text-lg font-semibold text-zinc-100">
            No matching sample opportunities
          </h2>
          <p className="text-sm text-zinc-400 mt-1.5">
            Try clearing your keyword search or resetting category and level
            filters.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setSelectedCategory('All');
              setSelectedLevel('All');
            }}
            className="mt-5 px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-sm font-medium transition-colors"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {visibleOpportunities.map((opp) => {
            const isSaved = savedIds.includes(opp.id);
            const isApplied = appliedIds.includes(opp.id);
            const similarity = matchScores[opp.id];
            const rank = matchRanks[opp.id];

            return (
              <article
                key={opp.id}
                className="p-6 rounded-xl border border-zinc-800/80 bg-[#111115] flex flex-col justify-between hover:border-zinc-700 transition-colors"
              >
                <div>
                  <div className="flex items-start justify-between gap-4">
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
                        <span>{opp.location}</span>
                      </p>
                      <h2 className="font-display text-lg font-semibold text-zinc-100 mt-1.5 leading-snug">
                        {opp.title}
                      </h2>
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

                  <p className="text-sm text-zinc-400 mt-3 leading-relaxed">
                    {opp.summary}
                  </p>

                  <p className="text-xs text-zinc-500 mt-4">
                    {opp.requiredSkills.join(' · ')}
                  </p>
                </div>

                <div className="mt-5 pt-4 border-t border-zinc-800/80 flex items-center justify-between gap-3">
                  <div className="flex flex-wrap items-baseline gap-3">
                    <span className="font-mono text-base font-semibold text-zinc-100 tabular-nums">
                      {formatCurrency(opp.budgetInr)}
                    </span>
                    <span className="text-xs text-zinc-400 font-mono tabular-nums">
                      {opp.durationWeeks}w demo
                    </span>
                    {typeof similarity === 'number' && (
                      <span className="text-xs font-mono text-violet-400 tabular-nums">
                        #{rank} · Cosine Similarity: {similarity.toFixed(4)}
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => handleOpenDetail(opp)}
                    className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      isApplied
                        ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                        : 'bg-violet-600 hover:bg-violet-500 text-white'
                    }`}
                  >
                    {isApplied ? 'Proposal Saved' : 'View Brief'}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Opportunity Detail & Proposal Drawer */}
      <SlideOver
        isOpen={Boolean(activeOpp)}
        onClose={() => setActiveOpp(null)}
        title={activeOpp?.title ?? ''}
        subtitle={
          activeOpp
            ? `${activeOpp.client} · ${activeOpp.category} · ${formatCurrency(
                activeOpp.budgetInr
              )}`
            : undefined
        }
      >
        {activeOpp && (
          <div className="space-y-6">
            <div className="px-3.5 py-2 rounded-lg border border-zinc-800/80 bg-[#09090B] text-xs text-zinc-400">
              Fictional demo listing — client name, INR budget, and draft
              proposal below are illustrative placeholders only (no verified
              client, escrow, or live application).
            </div>

            <div className="grid grid-cols-3 gap-3 p-4 rounded-lg bg-[#09090B] border border-zinc-800/80">
              <div>
                <div className="text-xs text-zinc-500">Sample INR Budget</div>
                <div className="font-mono text-sm font-semibold text-zinc-100 mt-1 tabular-nums">
                  {formatCurrency(activeOpp.budgetInr)}
                </div>
              </div>
              <div>
                <div className="text-xs text-zinc-500">Skill Level</div>
                <div className="font-mono text-sm font-semibold text-zinc-100 mt-1">
                  {activeOpp.skillLevel}
                </div>
              </div>
              <div>
                <div className="text-xs text-zinc-500">Duration</div>
                <div className="font-mono text-sm font-semibold text-zinc-100 mt-1 tabular-nums">
                  {activeOpp.durationWeeks} weeks
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-zinc-100">
                Fictional Project Scope
              </h3>
              <p className="text-sm text-zinc-400 mt-2 leading-relaxed">
                {activeOpp.summary}
              </p>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-zinc-100">
                Sample Deliverables
              </h3>
              <ul className="mt-2.5 space-y-2 text-sm text-zinc-300">
                {activeOpp.deliverables.map((del) => (
                  <li key={del} className="flex items-start gap-2.5">
                    <span
                      className="w-1.5 h-1.5 rounded-full bg-violet-400 mt-2 shrink-0"
                      aria-hidden="true"
                    />
                    <span>{del}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="pt-4 border-t border-zinc-800/80">
              {appliedIds.includes(activeOpp.id) ? (
                <div className="p-4 rounded-lg border border-emerald-500/30 bg-emerald-500/10 flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <div className="text-sm font-medium text-zinc-100">
                      Demo proposal saved for {activeOpp.client}
                    </div>
                    <p className="text-xs text-zinc-400 mt-1">
                      Saved locally in browser state for UI preview. No real
                      application, payment, or work contract is submitted.
                    </p>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmitProposal} className="space-y-3">
                  <label
                    htmlFor="proposal-note"
                    className="block text-sm font-semibold text-zinc-100"
                  >
                    Save Demo Proposal Draft
                  </label>
                  <textarea
                    id="proposal-note"
                    rows={4}
                    value={proposalNote}
                    onChange={(e) => {
                      setProposalNote(e.target.value);
                      if (proposalError) setProposalError('');
                    }}
                    placeholder="Outline how you would approach this deliverable, tools used, and your estimated timeline..."
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#09090B] border border-zinc-800 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-violet-500"
                  />
                  {proposalError && (
                    <p className="text-xs text-rose-400">{proposalError}</p>
                  )}
                  <div className="flex items-center justify-between gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => onToggleSave(activeOpp.id)}
                      className="px-3.5 py-2 rounded-lg border border-zinc-800 hover:border-zinc-700 text-xs font-medium text-zinc-300"
                    >
                      {savedIds.includes(activeOpp.id)
                        ? 'Saved'
                        : 'Save for Later'}
                    </button>
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-sm font-medium transition-colors"
                    >
                      Save Demo Proposal
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}
      </SlideOver>
    </div>
  );
}
