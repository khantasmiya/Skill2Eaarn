import {
  LearningTrack,
  Opportunity,
  OpportunityCategory,
  SortOption,
} from '../types/app';

export function filterAndSortOpportunities(
  opportunities: Opportunity[],
  query: string,
  category: OpportunityCategory | 'All',
  sortBy: SortOption
): Opportunity[] {
  const normalizedQuery = query.trim().toLowerCase();

  const filtered = opportunities.filter((item) => {
    const matchesCategory = category === 'All' || item.category === category;
    if (!matchesCategory) {
      return false;
    }
    if (!normalizedQuery) {
      return true;
    }
    const searchable = [
      item.title,
      item.client,
      item.summary,
      item.category,
      ...item.requiredSkills,
    ]
      .join(' ')
      .toLowerCase();
    return searchable.includes(normalizedQuery);
  });

  return [...filtered].sort((a, b) => {
    if (sortBy === 'highest') {
      return b.budgetUsd - a.budgetUsd;
    }
    if (sortBy === 'shortest') {
      return a.durationWeeks - b.durationWeeks;
    }
    return a.postedDaysAgo - b.postedDaysAgo;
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
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function validateEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}
