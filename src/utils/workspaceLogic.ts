import {
  BudgetRangeFilter,
  DurationFilter,
  LearningTrack,
  Opportunity,
  OpportunityCategory,
  SkillLevel,
  SortOption,
} from '../types/app';

export interface OpportunityFilterOptions {
  budgetRange?: BudgetRangeFilter;
  maxDurationWeeks?: DurationFilter;
  matchScores?: Record<string, number>;
  matchRanks?: Record<string, number>;
}

export function filterAndSortOpportunities(
  opportunities: Opportunity[],
  query: string,
  category: OpportunityCategory | 'All',
  sortBy: SortOption,
  skillLevel: SkillLevel | 'All' = 'All',
  options: OpportunityFilterOptions = {}
): Opportunity[] {
  const normalizedQuery = query.trim().toLowerCase();
  const tokens = normalizedQuery
    ? normalizedQuery.split(/\s+/).filter(Boolean)
    : [];
  const budgetRange = options.budgetRange ?? 'all';
  const durationFilter = options.maxDurationWeeks ?? 'all';
  const matchScores = options.matchScores;
  const matchRanks = options.matchRanks;

  const filtered = opportunities.filter((item) => {
    const matchesCategory = category === 'All' || item.category === category;
    if (!matchesCategory) {
      return false;
    }
    const matchesLevel =
      skillLevel === 'All' || item.skillLevel === skillLevel;
    if (!matchesLevel) {
      return false;
    }
    if (budgetRange === 'under-15k' && item.budgetInr >= 15000) {
      return false;
    }
    if (
      budgetRange === '15k-30k' &&
      (item.budgetInr < 15000 || item.budgetInr > 30000)
    ) {
      return false;
    }
    if (budgetRange === 'above-30k' && item.budgetInr <= 30000) {
      return false;
    }
    if (durationFilter === '1-week' && item.durationWeeks > 1) {
      return false;
    }
    if (durationFilter === 'up-to-2-weeks' && item.durationWeeks > 2) {
      return false;
    }
    if (durationFilter === '3-plus-weeks' && item.durationWeeks < 3) {
      return false;
    }
    if (tokens.length === 0) {
      return true;
    }
    const searchable = [
      item.title,
      item.client,
      item.summary,
      item.category,
      item.skillLevel,
      item.location,
      ...item.requiredSkills,
      ...item.deliverables,
    ]
      .join(' ')
      .toLowerCase();
    return tokens.every((token) => searchable.includes(token));
  });

  return [...filtered].sort((a, b) => {
    if (sortBy === 'relevance' && matchScores) {
      const scoreDiff = (matchScores[b.id] ?? -2) - (matchScores[a.id] ?? -2);
      if (scoreDiff !== 0) {
        return scoreDiff;
      }
      if (matchRanks) {
        const rankDiff =
          (matchRanks[a.id] ?? Number.MAX_SAFE_INTEGER) -
          (matchRanks[b.id] ?? Number.MAX_SAFE_INTEGER);
        if (rankDiff !== 0) {
          return rankDiff;
        }
      }
    }
    if (sortBy === 'highest') {
      const diff = b.budgetInr - a.budgetInr;
      if (diff !== 0) return diff;
    }
    if (sortBy === 'lowest') {
      const diff = a.budgetInr - b.budgetInr;
      if (diff !== 0) return diff;
    }
    if (sortBy === 'shortest') {
      const diff = a.durationWeeks - b.durationWeeks;
      if (diff !== 0) return diff;
    }
    const ageDiff = a.postedDaysAgo - b.postedDaysAgo;
    if (ageDiff !== 0) return ageDiff;
    return a.id.localeCompare(b.id);
  });
}

export function toggleSavedId(savedIds: string[], targetId: string): string[] {
  if (savedIds.includes(targetId)) {
    return savedIds.filter((id) => id !== targetId);
  }
  return [...savedIds, targetId];
}

export function calculateTrackProgress(
  track: LearningTrack,
  completedLessonIds: string[]
): { completed: number; total: number; percentage: number } {
  const total = track.lessons.length;
  if (total === 0) {
    return { completed: 0, total: 0, percentage: 0 };
  }
  const completed = track.lessons.filter((lesson) =>
    completedLessonIds.includes(lesson.id)
  ).length;
  const percentage = Math.round((completed / total) * 100);
  return { completed, total, percentage };
}

export function calculateOverallStudioProgress(
  tracks: LearningTrack[],
  completedLessonIds: string[]
): { completed: number; total: number; percentage: number } {
  const allLessons = tracks.flatMap((t) => t.lessons);
  const total = allLessons.length;
  if (total === 0) {
    return { completed: 0, total: 0, percentage: 0 };
  }
  const completed = allLessons.filter((lesson) =>
    completedLessonIds.includes(lesson.id)
  ).length;
  return {
    completed,
    total,
    percentage: Math.round((completed / total) * 100),
  };
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function validateEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}
