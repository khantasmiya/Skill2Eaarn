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

test('filterAndSortOpportunities filters by category and search query', () => {
  const frontendOnly = filterAndSortOpportunities(
    SEED_OPPORTUNITIES,
    '',
    'Frontend',
    'highest'
  );
  assert.ok(frontendOnly.length >= 2);
  assert.ok(frontendOnly.every((o) => o.category === 'Frontend'));

  const treasurySearch = filterAndSortOpportunities(
    SEED_OPPORTUNITIES,
    'treasury',
    'All',
    'highest'
  );
  assert.equal(treasurySearch.length, 1);
  assert.equal(treasurySearch[0].id, 'opp-1');
});

test('filterAndSortOpportunities sorts highest budget and shortest duration', () => {
  const byHighest = filterAndSortOpportunities(
    SEED_OPPORTUNITIES,
    '',
    'All',
    'highest'
  );
  assert.ok(byHighest[0].budgetUsd >= byHighest[1].budgetUsd);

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

test('formatCurrency and validateEmail behave deterministically', () => {
  assert.equal(formatCurrency(6800), '$6,800');
  assert.equal(validateEmail('maya.lin@skill2earn.io'), true);
  assert.equal(validateEmail('not-an-email'), false);
});
