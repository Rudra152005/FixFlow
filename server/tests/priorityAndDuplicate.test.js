import test from 'node:test';
import assert from 'node:assert/strict';
import { calculatePriority } from '../src/services/priorityService.js';
import {
  computeTitleSimilarity,
  tokenizeTitle,
} from '../src/services/duplicateService.js';

test('calculatePriority computes transparent scores from severity, upvotes, and age', () => {
  const now = new Date('2026-01-10T12:00:00Z');

  const lowFresh = calculatePriority({
    severity: 'Low',
    upvoteCount: 0,
    createdAt: now,
    now,
  });
  assert.equal(lowFresh.priority, 'Low');
  assert.equal(lowFresh.priorityScore, 15);

  const mediumWithUpvotes = calculatePriority({
    severity: 'Medium',
    upvoteCount: 5, // +25 pts => 35 + 25 = 60
    createdAt: now,
    now,
  });
  assert.equal(mediumWithUpvotes.priorityScore, 60);
  assert.equal(mediumWithUpvotes.priority, 'High');

  const cappedAgeAndUpvotes = calculatePriority({
    severity: 'Medium',
    upvoteCount: 20, // capped at +30
    createdAt: new Date('2026-01-01T12:00:00Z'), // 9 days => capped at +25
    now,
  });
  assert.equal(cappedAgeAndUpvotes.priorityScore, 90);
  assert.equal(cappedAgeAndUpvotes.priority, 'Critical');
});

test('duplicate title similarity detects matching keywords and ignores stop words', () => {
  const tokens = tokenizeTitle('The projector is not working in Room 204');
  assert.ok(tokens.includes('projector'));
  assert.ok(tokens.includes('204'));
  assert.ok(!tokens.includes('the'));

  const highSim = computeTitleSimilarity(
    'Projector broken in Lecture Hall 204',
    'Projector not working in Lecture Hall 204'
  );
  assert.ok(highSim >= 0.6, `Expected high similarity, got ${highSim}`);

  const lowSim = computeTitleSimilarity(
    'Projector broken in Lecture Hall 204',
    'Water cooler leaking near hostel gate'
  );
  assert.equal(lowSim, 0);
});
