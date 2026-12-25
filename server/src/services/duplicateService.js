import Issue, { normalizeText } from '../models/Issue.js';
import { ACTIVE_STATUSES } from '../utils/constants.js';

const STOP_WORDS = new Set([
  'the',
  'a',
  'an',
  'is',
  'are',
  'was',
  'in',
  'on',
  'at',
  'of',
  'for',
  'to',
  'and',
  'or',
  'with',
  'not',
  'issue',
  'problem',
  'broken',
  'damaged',
  'please',
  'fix',
  'room',
  'block',
]);

export const tokenizeTitle = (title = '') => {
  const normalized = normalizeText(title);
  const tokens = normalized
    .split(' ')
    .filter((token) => token.length >= 2 && !STOP_WORDS.has(token));

  // Fall back to all normalized tokens if stop-word removal leaves nothing.
  if (tokens.length === 0) {
    return normalized.split(' ').filter((token) => token.length >= 2);
  }
  return Array.from(new Set(tokens));
};

export const computeTitleSimilarity = (titleA, titleB) => {
  const normA = normalizeText(titleA);
  const normB = normalizeText(titleB);

  if (!normA || !normB) return 0;
  if (normA === normB) return 1;

  const tokensA = tokenizeTitle(normA);
  const tokensB = tokenizeTitle(normB);

  if (tokensA.length === 0 || tokensB.length === 0) return 0;

  const setB = new Set(tokensB);
  let overlap = 0;
  for (const token of tokensA) {
    if (setB.has(token)) overlap += 1;
  }

  const unionSize = new Set([...tokensA, ...tokensB]).size;
  let score = unionSize > 0 ? overlap / unionSize : 0;

  if (normA.includes(normB) || normB.includes(normA)) {
    score = Math.max(score, 0.75);
  }

  return Number(score.toFixed(2));
};

const escapeRegex = (str = '') => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Checks active issues in the same category and campus area for likely duplicates.
 */
export const findSimilarIssues = async ({ title, category, building = '' }) => {
  if (!title || !category) return [];

  const filter = {
    status: { $in: ACTIVE_STATUSES },
    category,
  };

  const candidates = await Issue.find(filter)
    .select('title normalizedTitle category building location status priority upvoteCount createdAt')
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();

  const normalizedBuilding = building.trim().toLowerCase();

  const scored = candidates
    .map((candidate) => {
      const titleSimilarity = computeTitleSimilarity(title, candidate.title);
      const sameBuilding =
        normalizedBuilding &&
        candidate.building.trim().toLowerCase() === normalizedBuilding;

      // Boost slightly when both category and building match, without matching unrelated titles.
      const combinedScore = sameBuilding && titleSimilarity > 0
        ? Math.min(1, Number((titleSimilarity + 0.15).toFixed(2)))
        : titleSimilarity;

      return {
        ...candidate,
        sameBuilding: Boolean(sameBuilding),
        similarityScore: combinedScore,
        similarityPercent: Math.round(combinedScore * 100),
      };
    })
    .filter((item) => {
      if (item.sameBuilding && item.similarityScore >= 0.35) return true;
      return item.similarityScore >= 0.5;
    })
    .sort((a, b) => b.similarityScore - a.similarityScore || b.upvoteCount - a.upvoteCount)
    .slice(0, 5);

  return scored;
};

export { escapeRegex };
