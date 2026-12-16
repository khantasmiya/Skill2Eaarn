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

test('filterAndSortOpportunities sorts highest INR budget and shortest duration', () => {
  const byHighest = filterAndSortOpportunities(
    SEED_OPPORTUNITIES,
    '',
    'All',
    'highest'
  );
  assert.ok(byHighest[0].budgetInr >= byHighest[1].budgetInr);

  const byShortest = filterAndSortOpportunities(
    SEED_OPPORTUNITIES,
    '',
    'All',
    'shortest'
  );
  assert.ok(byShortest[0].durationWeeks <= byShortest[1].durationWeeks);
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
