import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateOverallStudioProgress,
  calculateTrackProgress,
  filterAndSortOpportunities,
  formatCurrency,
  toggleSavedId,
  validateEmail,
} from './workspaceLogic';
import { SEED_LEARNING_TRACKS, SEED_OPPORTUNITIES } from '../data/seedData';

test('filterAndSortOpportunities filters by category, skill level, and search query', () => {
  const codingOnly = filterAndSortOpportunities(
    SEED_OPPORTUNITIES,
    '',
    'Coding',
    'highest'
  );
  assert.ok(codingOnly.length >= 2);
  assert.ok(codingOnly.every((o) => o.category === 'Coding'));

  const beginnerOnly = filterAndSortOpportunities(
    SEED_OPPORTUNITIES,
    '',
    'All',
    'highest',
    'Beginner'
  );
  assert.ok(beginnerOnly.length >= 2);
  assert.ok(beginnerOnly.every((o) => o.skillLevel === 'Beginner'));

  const gstSearch = filterAndSortOpportunities(
    SEED_OPPORTUNITIES,
    'GST',
    'All',
    'highest'
  );
  assert.equal(gstSearch.length, 1);
  assert.equal(gstSearch[0].id, 'opp-1');
});

test('filterAndSortOpportunities sorts highest/lowest INR budget, shortest duration, and SmartMatch relevance', () => {
  const byHighest = filterAndSortOpportunities(
    SEED_OPPORTUNITIES,
    '',
    'All',
    'highest'
  );
  assert.ok(byHighest[0].budgetInr >= byHighest[1].budgetInr);

  const byLowest = filterAndSortOpportunities(
    SEED_OPPORTUNITIES,
    '',
    'All',
    'lowest'
  );
  assert.ok(byLowest[0].budgetInr <= byLowest[1].budgetInr);
  assert.equal(byLowest[0].id, 'opp-3');

  const byShortest = filterAndSortOpportunities(
    SEED_OPPORTUNITIES,
    '',
    'All',
    'shortest'
  );
  assert.ok(byShortest[0].durationWeeks <= byShortest[1].durationWeeks);

  const matchScores = {
    'opp-3': 0.9123,
    'opp-1': 0.41,
    'opp-7': 0.77,
  };
  const byRelevance = filterAndSortOpportunities(
    SEED_OPPORTUNITIES,
    '',
    'All',
    'relevance',
    'All',
    { matchScores }
  );
  assert.equal(byRelevance[0].id, 'opp-3');
  assert.equal(byRelevance[1].id, 'opp-7');
  assert.equal(byRelevance[2].id, 'opp-1');

  // Manual sort overrides SmartMatch ordering while scores exist
  const manualOverride = filterAndSortOpportunities(
    SEED_OPPORTUNITIES,
    '',
    'All',
    'highest',
    'All',
    { matchScores }
  );
  assert.equal(manualOverride[0].id, 'opp-1');
});

test('filterAndSortOpportunities supports multi-word tokenized search across deliverables and combined budget/duration filters', () => {
  const multiWord = filterAndSortOpportunities(
    SEED_OPPORTUNITIES,
    'React CSV',
    'Coding',
    'highest',
    'Advanced'
  );
  assert.equal(multiWord.length, 1);
  assert.equal(multiWord[0].id, 'opp-1');

  const under15kShort = filterAndSortOpportunities(
    SEED_OPPORTUNITIES,
    '',
    'All',
    'highest',
    'All',
    { budgetRange: 'under-15k', maxDurationWeeks: '1-week' }
  );
  assert.ok(under15kShort.length >= 2);
  assert.ok(
    under15kShort.every((o) => o.budgetInr < 15000 && o.durationWeeks <= 1)
  );

  const midBudget = filterAndSortOpportunities(
    SEED_OPPORTUNITIES,
    '',
    'All',
    'highest',
    'All',
    { budgetRange: '15k-30k', maxDurationWeeks: 'up-to-2-weeks' }
  );
  assert.ok(midBudget.length >= 2);
  assert.ok(
    midBudget.every(
      (o) =>
        o.budgetInr >= 15000 && o.budgetInr <= 30000 && o.durationWeeks <= 2
    )
  );
});

test('toggleSavedId adds and removes opportunity IDs cleanly', () => {
  const added = toggleSavedId(['opp-1'], 'opp-2');
  assert.deepEqual(added, ['opp-1', 'opp-2']);

  const removed = toggleSavedId(added, 'opp-1');
  assert.deepEqual(removed, ['opp-2']);
});

test('calculateTrackProgress and calculateOverallStudioProgress compute percentages accurately', () => {
  const track = SEED_LEARNING_TRACKS[0];
  const halfDone = calculateTrackProgress(track, [
    track.lessons[0].id,
    track.lessons[1].id,
  ]);
  assert.equal(halfDone.completed, 2);
  assert.equal(halfDone.total, 4);
  assert.equal(halfDone.percentage, 50);

  const overall = calculateOverallStudioProgress(SEED_LEARNING_TRACKS, [
    track.lessons[0].id,
  ]);
  assert.equal(overall.completed, 1);
  assert.equal(overall.total, 10);
  assert.equal(overall.percentage, 10);
});

test('formatCurrency formats INR and validateEmail behaves deterministically', () => {
  assert.equal(formatCurrency(55000), '₹55,000');
  assert.equal(formatCurrency(1200), '₹1,200');
  assert.equal(validateEmail('ananya.sharma@example.com'), true);
  assert.equal(validateEmail('not-an-email'), false);
});
