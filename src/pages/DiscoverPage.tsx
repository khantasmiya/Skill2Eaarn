import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  Pencil,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import {
  BudgetRangeFilter,
  DurationFilter,
  Opportunity,
  OpportunityCategory,
  ProposalRecord,
  SkillLevel,
  SortOption,
  UserProfile,
} from '../types/app';
import {
  filterAndSortOpportunities,
  formatCurrency,
} from '../utils/workspaceLogic';
import { SlideOver } from '../components/SlideOver';

export interface SmartMatchMeta {
  queryText: string;
  model: string;
  embeddingDimension: number;
  similarityEngine: string;
}

export interface SmartMatchSessionState {
  queryText: string;
  scores: Record<string, number>;
  ranks: Record<string, number>;
  meta: SmartMatchMeta | null;
}

interface DiscoverPageProps {
  opportunities: Opportunity[];
  savedIds: string[];
  appliedIds: string[];
  proposals: Record<string, ProposalRecord>;
  onToggleSave: (id: string) => void;
  onApply: (id: string, proposalNote: string) => void;
  onUpdateProposal?: (id: string, proposalNote: string) => void;
  profile: UserProfile;
  isCloudSynced?: boolean;
  smartMatchState?: SmartMatchSessionState;
  onSmartMatchStateChange?: (next: SmartMatchSessionState) => void;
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

const BUDGET_OPTIONS: Array<{ value: BudgetRangeFilter; label: string }> = [
  { value: 'all', label: 'All Budgets' },
  { value: 'under-15k', label: 'Under ₹15,000' },
  { value: '15k-30k', label: '₹15,000 – ₹30,000' },
  { value: 'above-30k', label: 'Above ₹30,000' },
];

const DURATION_OPTIONS: Array<{ value: DurationFilter; label: string }> = [
  { value: 'all', label: 'Any Duration' },
  { value: '1-week', label: '1 Week' },
  { value: 'up-to-2-weeks', label: 'Up to 2 Weeks' },
  { value: '3-plus-weeks', label: '3+ Weeks' },
];

const MAX_QUERY_LENGTH = 4000;
const MIN_PROPOSAL_LENGTH = 20;

function formatProposalTimestamp(iso?: string): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

export function DiscoverPage({
  opportunities,
  savedIds,
  appliedIds,
  proposals,
  onToggleSave,
  onApply,
  onUpdateProposal,
  profile,
  isCloudSynced = false,
  smartMatchState,
  onSmartMatchStateChange,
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
  const [budgetRange, setBudgetRange] = useState<BudgetRangeFilter>('all');
  const [durationFilter, setDurationFilter] = useState<DurationFilter>('all');

  const initialHasScores =
    Boolean(smartMatchState) &&
    Object.keys(smartMatchState?.scores ?? {}).length > 0;
  const [sortBy, setSortBy] = useState<SortOption>(
    initialHasScores ? 'relevance' : 'highest'
  );
  const lastManualSortRef = useRef<Exclude<SortOption, 'relevance'>>('highest');

  const [activeOppId, setActiveOppId] = useState<string | null>(null);
  const [draftNotes, setDraftNotes] = useState<Record<string, string>>({});
  const [isEditingProposal, setIsEditingProposal] = useState(false);
  const [proposalError, setProposalError] = useState('');
  const [proposalFeedback, setProposalFeedback] = useState('');

  // Local fallback state if parent doesn't supply controlled SmartMatch state
  const [localSmartMatchState, setLocalSmartMatchState] =
    useState<SmartMatchSessionState>(() => ({
      queryText: defaultProfileQuery,
      scores: {},
      ranks: {},
      meta: null,
    }));

  const currentSmartMatch = smartMatchState ?? localSmartMatchState;
  const matchScores = currentSmartMatch.scores;
  const matchRanks = currentSmartMatch.ranks;
  const smartMatchMeta = currentSmartMatch.meta;
  const smartMatchQuery =
    currentSmartMatch.queryText || defaultProfileQuery;

  const updateSmartMatch = (next: SmartMatchSessionState) => {
    if (onSmartMatchStateChange) {
      onSmartMatchStateChange(next);
    } else {
      setLocalSmartMatchState(next);
    }
  };

  // Keep query synced with profile updates unless user edited it manually
  const lastSyncedProfileQueryRef = useRef<string>(defaultProfileQuery);
  useEffect(() => {
    if (defaultProfileQuery === lastSyncedProfileQueryRef.current) return;
    const wasUsingPreviousProfileQuery =
      !currentSmartMatch.queryText ||
      currentSmartMatch.queryText === lastSyncedProfileQueryRef.current;
    lastSyncedProfileQueryRef.current = defaultProfileQuery;
    if (wasUsingPreviousProfileQuery) {
      updateSmartMatch({
        ...currentSmartMatch,
        queryText: defaultProfileQuery,
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [defaultProfileQuery]);

  const [isMatching, setIsMatching] = useState(false);
  const [matchError, setMatchError] = useState<string | null>(null);
  const [matchCanRetry, setMatchCanRetry] = useState(false);
  const matchAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      matchAbortRef.current?.abort();
    };
  }, []);

  const hasSmartMatch = Object.keys(matchScores).length > 0;
  const effectiveSortBy: SortOption =
    sortBy === 'relevance' && !hasSmartMatch
      ? lastManualSortRef.current
      : sortBy;

  const activeOpp = useMemo(
    () =>
      activeOppId
        ? opportunities.find((opp) => opp.id === activeOppId) ?? null
        : null,
    [activeOppId, opportunities]
  );

  const visibleOpportunities = useMemo(
    () =>
      filterAndSortOpportunities(
        opportunities,
        searchQuery,
        selectedCategory,
        effectiveSortBy,
        selectedLevel,
        {
          budgetRange,
          maxDurationWeeks: durationFilter,
          matchScores: hasSmartMatch ? matchScores : undefined,
          matchRanks: hasSmartMatch ? matchRanks : undefined,
        }
      ),
    [
      opportunities,
      searchQuery,
      selectedCategory,
      effectiveSortBy,
      selectedLevel,
      budgetRange,
      durationFilter,
      hasSmartMatch,
      matchScores,
      matchRanks,
    ]
  );

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    selectedCategory !== 'All' ||
    selectedLevel !== 'All' ||
    budgetRange !== 'all' ||
    durationFilter !== 'all';

  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('All');
    setSelectedLevel('All');
    setBudgetRange('all');
    setDurationFilter('all');
  };

  const handleSortChange = (nextSort: SortOption) => {
    if (nextSort !== 'relevance') {
      lastManualSortRef.current = nextSort;
    }
    setSortBy(nextSort);
  };

  const handleRunSmartMatch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (opportunities.length === 0) {
      setMatchError('No opportunities are currently loaded to rank.');
      setMatchCanRetry(false);
      return;
    }

    const trimmed = smartMatchQuery.trim();
    if (!trimmed) {
      setMatchError(
        'Enter your skills, role, or interests before running SmartMatch.'
      );
      setMatchCanRetry(false);
      return;
    }
    if (trimmed.length > MAX_QUERY_LENGTH) {
      setMatchError(
        `SmartMatch query cannot exceed ${MAX_QUERY_LENGTH} characters.`
      );
      setMatchCanRetry(false);
      return;
    }

    matchAbortRef.current?.abort();
    const controller = new AbortController();
    matchAbortRef.current = controller;

    setIsMatching(true);
    setMatchError(null);
    setMatchCanRetry(false);

    try {
      const response = await fetch('/api/match', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          queryText: trimmed,
          candidates: opportunities.map((opp) => ({
            id: opp.id,
            text: `${opp.title}. Category: ${opp.category}. Level: ${opp.skillLevel}. Location: ${opp.location}. ${opp.summary} Deliverables: ${opp.deliverables.join(
              '; '
            )}. Skills: ${opp.requiredSkills.join(', ')}`,
          })),
        }),
      });
      const data = await response.json();
      if (controller.signal.aborted) return;

      if (!response.ok) {
        updateSmartMatch({
          queryText: smartMatchQuery,
          scores: {},
          ranks: {},
          meta: null,
        });
        setMatchError(
          data.error || 'SmartMatch request could not be completed.'
        );
        setMatchCanRetry(response.status >= 500);
        return;
      }
      if (!data.configured) {
        updateSmartMatch({
          queryText: smartMatchQuery,
          scores: {},
          ranks: {},
          meta: null,
        });
        setMatchError(
          data.message ||
            'Configure PARAM_API_KEY in server secrets to run BharatGen Param 2 SmartMatch.'
        );
        setMatchCanRetry(false);
        return;
      }
      if (data.similarityEngine !== 'numpy') {
        updateSmartMatch({
          queryText: smartMatchQuery,
          scores: {},
          ranks: {},
          meta: null,
        });
        setMatchError(
          'NumPy cosine similarity engine did not execute. No alternative ranking engine is used.'
        );
        setMatchCanRetry(true);
        return;
      }

      const embeddingDimension = Number(data.embeddingDimension);
      if (!Number.isInteger(embeddingDimension) || embeddingDimension <= 0) {
        updateSmartMatch({
          queryText: smartMatchQuery,
          scores: {},
          ranks: {},
          meta: null,
        });
        setMatchError(
          'SmartMatch response did not report a valid positive embedding dimension.'
        );
        setMatchCanRetry(true);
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
        updateSmartMatch({
          queryText: smartMatchQuery,
          scores: {},
          ranks: {},
          meta: null,
        });
        setMatchError(
          'SmartMatch response contained invalid cosine similarity entries.'
        );
        setMatchCanRetry(true);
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

      updateSmartMatch({
        queryText: smartMatchQuery,
        scores: nextScores,
        ranks: nextRanks,
        meta: {
          queryText: data.queryText || trimmed,
          model: data.model || 'param2-embedding',
          embeddingDimension,
          similarityEngine: 'numpy',
        },
      });
      setSortBy('relevance');
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      setMatchError(
        'Unable to reach the /api/match endpoint. Keyword filtering remains active.'
      );
      setMatchCanRetry(true);
    } finally {
      if (matchAbortRef.current === controller) {
        matchAbortRef.current = null;
        setIsMatching(false);
      }
    }
  };

  const handleClearSmartMatch = () => {
    matchAbortRef.current?.abort();
    matchAbortRef.current = null;
    setIsMatching(false);
    updateSmartMatch({
      queryText: smartMatchQuery,
      scores: {},
      ranks: {},
      meta: null,
    });
    setMatchError(null);
    setMatchCanRetry(false);
    if (sortBy === 'relevance') {
      setSortBy(lastManualSortRef.current);
    }
  };

  const handleOpenDetail = (opp: Opportunity) => {
    setActiveOppId(opp.id);
    setIsEditingProposal(false);
    setProposalError('');
    setProposalFeedback('');
  };

  const currentDraftValue = activeOpp
    ? draftNotes[activeOpp.id] ?? ''
    : '';

  const setCurrentDraftValue = (value: string) => {
    if (!activeOpp) return;
    setDraftNotes((prev) => ({
      ...prev,
      [activeOpp.id]: value,
    }));
  };

  const handleSubmitProposal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeOpp) return;

    const alreadyApplied = appliedIds.includes(activeOpp.id);
    if (alreadyApplied && !isEditingProposal) {
      setProposalError('A demo proposal is already saved for this listing.');
      return;
    }

    const trimmed = currentDraftValue.trim();
    if (trimmed.length < MIN_PROPOSAL_LENGTH) {
      setProposalError(
        `Include at least ${MIN_PROPOSAL_LENGTH} characters outlining your approach and sample timeline.`
      );
      return;
    }

    if (alreadyApplied && isEditingProposal) {
      if (onUpdateProposal) {
        onUpdateProposal(activeOpp.id, trimmed);
      } else {
        onApply(activeOpp.id, trimmed);
      }
      setIsEditingProposal(false);
      setProposalError('');
      setProposalFeedback(
        isCloudSynced
          ? 'Proposal draft updated and synced to Cloud Firestore.'
          : 'Proposal draft updated in local browser demo state.'
      );
      return;
    }

    onApply(activeOpp.id, trimmed);
    setDraftNotes((prev) => {
      const next = { ...prev };
      delete next[activeOpp.id];
      return next;
    });
    setProposalError('');
    setProposalFeedback(
      isCloudSynced
        ? 'Demo proposal saved and synced to Cloud Firestore.'
        : 'Demo proposal saved in local browser demo state.'
    );
  };

  const handleStartEditProposal = () => {
    if (!activeOpp) return;
    const existingText = proposals[activeOpp.id]?.note ?? '';
    setDraftNotes((prev) => ({
      ...prev,
      [activeOpp.id]: existingText,
    }));
    setProposalError('');
    setProposalFeedback('');
    setIsEditingProposal(true);
  };

  const activeProposal = activeOpp ? proposals[activeOpp.id] : undefined;
  const activeIsApplied = activeOpp
    ? appliedIds.includes(activeOpp.id)
    : false;
  const activeIsSaved = activeOpp ? savedIds.includes(activeOpp.id) : false;
  const isSmartMatchQueryStale = Boolean(
    smartMatchMeta && smartMatchQuery.trim() !== smartMatchMeta.queryText
  );

  return (
    <div className="space-y-6">
      <div className="px-4 py-2.5 rounded-lg border border-zinc-800/80 bg-[#111115] text-xs text-zinc-400">
        Fictional demo data — sample Indian clients, INR budgets, and project
        briefs below are illustrative placeholders for UI preview and BharatGen
        Param 2 cosine-similarity matching only. No real clients, payments, or
        escrow contracts are connected.
      </div>

      {/* SmartMatch Panel (BharatGen Param 2 + NumPy Cosine Similarity) */}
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
              and ranks opportunities strictly by Python NumPy cosine
              similarity.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                updateSmartMatch({
                  ...currentSmartMatch,
                  queryText: defaultProfileQuery,
                });
                setMatchError(null);
                setMatchCanRetry(false);
              }}
              className="px-3 py-1.5 rounded-lg border border-zinc-800 hover:border-zinc-700 text-xs font-medium text-zinc-300 hover:text-zinc-100 whitespace-nowrap"
            >
              Use My Profile
            </button>
            {(smartMatchMeta || isMatching) && (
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
              updateSmartMatch({
                ...currentSmartMatch,
                queryText: e.target.value,
              });
              if (matchError) {
                setMatchError(null);
                setMatchCanRetry(false);
              }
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
            className="px-4 py-2.5 rounded-lg border border-rose-500/30 bg-rose-500/10 text-xs text-rose-300 flex flex-wrap items-center justify-between gap-2"
          >
            <span>{matchError}</span>
            {matchCanRetry && (
              <button
                type="button"
                onClick={() => void handleRunSmartMatch()}
                className="px-2.5 py-1 rounded-md border border-rose-400/40 bg-rose-500/20 hover:bg-rose-500/30 text-rose-100 font-medium transition-colors shrink-0"
              >
                Retry
              </button>
            )}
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
            {isSmartMatchQueryStale && (
              <p className="text-amber-300">
                Query modified — click Run SmartMatch to refresh cosine
                similarity scores for the updated text.
              </p>
            )}
          </div>
        )}
      </section>

      {/* Search, Filter Tabs, Level, Budget, Duration & Sort Bar */}
      <div className="p-4 sm:p-5 rounded-xl border border-zinc-800/80 bg-[#111115] space-y-4">
        <div className="flex flex-col lg:flex-row gap-3">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <label htmlFor="discover-search" className="sr-only">
              Search opportunities by title, client, deliverables, or skill
            </label>
            <input
              id="discover-search"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search skills, titles, deliverables (e.g. React GST, Canva, Hindi)..."
              className="w-full pl-10 pr-9 py-2.5 rounded-lg bg-[#09090B] border border-zinc-800 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-violet-500"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search query"
                className="p-1 rounded-md text-zinc-500 hover:text-zinc-200 absolute right-2.5 top-1/2 -translate-y-1/2"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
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

            <div>
              <label htmlFor="discover-budget" className="sr-only">
                Filter by sample INR budget
              </label>
              <select
                id="discover-budget"
                value={budgetRange}
                onChange={(e) =>
                  setBudgetRange(e.target.value as BudgetRangeFilter)
                }
                className="px-3 py-2.5 rounded-lg bg-[#09090B] border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
              >
                {BUDGET_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="discover-duration" className="sr-only">
                Filter by duration
              </label>
              <select
                id="discover-duration"
                value={durationFilter}
                onChange={(e) =>
                  setDurationFilter(e.target.value as DurationFilter)
                }
                className="px-3 py-2.5 rounded-lg bg-[#09090B] border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
              >
                {DURATION_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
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
                value={effectiveSortBy}
                onChange={(e) =>
                  handleSortChange(e.target.value as SortOption)
                }
                className="px-3 py-2.5 rounded-lg bg-[#09090B] border border-zinc-800 text-sm text-zinc-200 focus:outline-none focus:border-violet-500"
              >
                {hasSmartMatch && (
                  <option value="relevance">
                    SmartMatch Cosine Similarity
                  </option>
                )}
                <option value="highest">Highest INR Budget</option>
                <option value="lowest">Lowest INR Budget</option>
                <option value="newest">Newest First</option>
                <option value="shortest">Shortest Duration</option>
              </select>
            </div>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div
            className="flex items-center gap-1 p-1 rounded-lg bg-[#09090B] border border-zinc-800/80 overflow-x-auto max-w-full"
            role="tablist"
            aria-label="Filter opportunities by category"
          >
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

          <div className="flex items-center gap-3">
            {hasActiveFilters && visibleOpportunities.length > 0 && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-violet-400 hover:text-violet-300 transition-colors"
              >
                <RotateCcw className="w-3 h-3" aria-hidden="true" />
                <span>Reset Filters</span>
              </button>
            )}
            <span className="text-xs text-zinc-400 font-mono tabular-nums">
              {visibleOpportunities.length} of {opportunities.length} fictional{' '}
              {visibleOpportunities.length === 1 ? 'listing' : 'listings'}
            </span>
          </div>
        </div>
      </div>

      {/* Results List */}
      {opportunities.length === 0 ? (
        <div className="p-12 rounded-xl border border-zinc-800/80 bg-[#111115] text-center">
          <h2 className="font-display text-lg font-semibold text-zinc-100">
            No sample opportunities available
          </h2>
          <p className="text-sm text-zinc-400 mt-1.5">
            The opportunity catalog is currently empty.
          </p>
        </div>
      ) : visibleOpportunities.length === 0 ? (
        <div className="p-12 rounded-xl border border-zinc-800/80 bg-[#111115] text-center">
          <h2 className="font-display text-lg font-semibold text-zinc-100">
            No matching sample opportunities
          </h2>
          <p className="text-sm text-zinc-400 mt-1.5">
            Try clearing your search terms or resetting category, level, budget,
            and duration filters.
          </p>
          <button
            type="button"
            onClick={handleResetFilters}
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
            const hasSavedProposal = Boolean(proposals[opp.id]?.note);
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
                      aria-pressed={isSaved}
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
                        ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/20'
                        : 'bg-violet-600 hover:bg-violet-500 text-white'
                    }`}
                  >
                    {isApplied
                      ? hasSavedProposal
                        ? 'View Proposal'
                        : 'Proposal Saved'
                      : 'View Brief'}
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
        onClose={() => {
          setActiveOppId(null);
          setIsEditingProposal(false);
          setProposalError('');
          setProposalFeedback('');
        }}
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
            <div className="px-3.5 py-2.5 rounded-lg border border-zinc-800/80 bg-[#09090B] text-xs text-zinc-400 leading-relaxed">
              <span className="text-zinc-200 font-medium">
                Fictional Demo Listing:
              </span>{' '}
              Client identity, INR budget, applicant counts, and draft proposal
              below are illustrative placeholders only—not a verified employer,
              live job contract, or escrow payout.
            </div>

            <div className="grid grid-cols-2 gap-4 p-4 rounded-lg bg-[#09090B] border border-zinc-800/80">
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
              <div>
                <div className="text-xs text-zinc-500">Location</div>
                <div className="text-sm font-medium text-zinc-100 mt-1 flex items-center gap-1.5">
                  <MapPin
                    className="w-3.5 h-3.5 text-zinc-400 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{activeOpp.location}</span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs text-zinc-400">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-zinc-500" aria-hidden="true" />
                Posted {activeOpp.postedDaysAgo}{' '}
                {activeOpp.postedDaysAgo === 1 ? 'day' : 'days'} ago (demo)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-zinc-500" aria-hidden="true" />
                {activeOpp.applicantCount} sample applicants (illustrative)
              </span>
            </div>

            {typeof matchScores[activeOpp.id] === 'number' && (
              <div className="p-3.5 rounded-lg border border-violet-500/30 bg-[#09090B] flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-mono text-violet-300 tabular-nums">
                  SmartMatch Rank #{matchRanks[activeOpp.id]} · Cosine
                  Similarity: {matchScores[activeOpp.id].toFixed(4)}
                </span>
                <span className="text-zinc-400">
                  NumPy vector alignment via param2-embedding (not probability)
                </span>
              </div>
            )}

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
                Required Skills
              </h3>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {activeOpp.requiredSkills.map((skill) => (
                  <span
                    key={skill}
                    className="px-2.5 py-1 rounded-md border border-zinc-800 bg-[#09090B] text-xs text-zinc-300"
                  >
                    {skill}
                  </span>
                ))}
              </div>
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

            <div className="pt-4 border-t border-zinc-800/80 space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-medium text-zinc-300">
                    Bookmark Status
                  </div>
                  <div className="text-xs text-zinc-500 mt-0.5">
                    {activeIsSaved
                      ? isCloudSynced
                        ? 'Bookmarked in your Cloud Firestore workspace (independent of proposal status).'
                        : 'Bookmarked in local browser demo mode (independent of proposal status).'
                      : 'Save this listing to review or compare in Saved Opportunities.'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onToggleSave(activeOpp.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border text-xs font-medium transition-colors shrink-0 ${
                    activeIsSaved
                      ? 'border-violet-500/40 bg-violet-600/15 text-violet-300 hover:bg-violet-600/25'
                      : 'border-zinc-800 hover:border-zinc-700 text-zinc-300 hover:text-zinc-100'
                  }`}
                >
                  <Bookmark
                    className={`w-3.5 h-3.5 ${activeIsSaved ? 'fill-current' : ''}`}
                    aria-hidden="true"
                  />
                  <span>{activeIsSaved ? 'Saved' : 'Save for Later'}</span>
                </button>
              </div>

              {proposalFeedback && (
                <div
                  role="status"
                  className="px-3.5 py-2.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-xs text-emerald-300"
                >
                  {proposalFeedback}
                </div>
              )}

              {activeIsApplied && !isEditingProposal ? (
                <div className="p-4 rounded-lg border border-emerald-500/30 bg-emerald-500/10 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                      <div>
                        <div className="text-sm font-medium text-zinc-100">
                          Demo proposal saved for {activeOpp.client}
                        </div>
                        <p className="text-xs text-zinc-400 mt-1">
                          {isCloudSynced
                            ? 'Synced to your Cloud Firestore workspace (users/{uid}/workspace/state) for preview. No real application, payment, or contract is submitted.'
                            : 'Saved locally in browser demo mode for UI preview. Sign in to sync across devices.'}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={handleStartEditProposal}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-zinc-700 bg-[#09090B] hover:border-zinc-600 text-xs font-medium text-zinc-200 transition-colors shrink-0"
                    >
                      <Pencil className="w-3 h-3" aria-hidden="true" />
                      <span>
                        {activeProposal?.note ? 'Edit Proposal' : 'Add Note'}
                      </span>
                    </button>
                  </div>

                  {activeProposal?.note ? (
                    <div className="p-3 rounded-md bg-[#09090B] border border-zinc-800/80 space-y-1.5">
                      <div className="text-[11px] font-medium text-zinc-400">
                        Your Saved Proposal Note
                      </div>
                      <p className="text-sm text-zinc-200 whitespace-pre-wrap leading-relaxed">
                        {activeProposal.note}
                      </p>
                      {(activeProposal.updatedAt || activeProposal.submittedAt) && (
                        <div className="text-[11px] text-zinc-500 font-mono">
                          {activeProposal.updatedAt
                            ? `Updated ${formatProposalTimestamp(activeProposal.updatedAt)}`
                            : `Saved ${formatProposalTimestamp(activeProposal.submittedAt)}`}
                        </div>
                      )}
                    </div>
                  ) : (
                    <p className="text-xs text-zinc-400">
                      This application was marked without proposal text. Click
                      &ldquo;Add Note&rdquo; to attach your approach and
                      timeline.
                    </p>
                  )}
                </div>
              ) : (
                <form onSubmit={handleSubmitProposal} className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="proposal-note"
                      className="block text-sm font-semibold text-zinc-100"
                    >
                      {activeIsApplied
                        ? 'Update Saved Demo Proposal'
                        : 'Save Demo Proposal Draft'}
                    </label>
                    <span className="text-xs font-mono text-zinc-500 tabular-nums">
                      {currentDraftValue.trim().length}/{MIN_PROPOSAL_LENGTH}{' '}
                      min chars
                    </span>
                  </div>
                  <textarea
                    id="proposal-note"
                    rows={4}
                    value={currentDraftValue}
                    onChange={(e) => {
                      setCurrentDraftValue(e.target.value);
                      if (proposalError) setProposalError('');
                    }}
                    placeholder="Outline how you would approach this deliverable, tools used, and your estimated timeline..."
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#09090B] border border-zinc-800 text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-violet-500"
                  />
                  {proposalError && (
                    <p role="alert" className="text-xs text-rose-400">
                      {proposalError}
                    </p>
                  )}
                  <div className="flex items-center justify-end gap-2.5 pt-1">
                    {activeIsApplied && isEditingProposal && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsEditingProposal(false);
                          setProposalError('');
                        }}
                        className="px-3.5 py-2 rounded-lg border border-zinc-800 hover:border-zinc-700 text-xs font-medium text-zinc-300"
                      >
                        Cancel
                      </button>
                    )}
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-sm font-medium transition-colors"
                    >
                      {activeIsApplied
                        ? 'Update Proposal'
                        : 'Save Demo Proposal'}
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
