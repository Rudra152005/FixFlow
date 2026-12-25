/**
 * Deterministic, configurable priority calculation engine.
 * Combines issue severity, community support (upvotes), and elapsed age.
 */
export const PRIORITY_CONFIG = {
  severityWeights: {
    Low: 15,
    Medium: 35,
    High: 60,
    Critical: 85,
  },
  pointsPerUpvote: 5,
  maxUpvotePoints: 30,
  pointsPerDayOpen: 5,
  maxAgePoints: 25,
  thresholds: {
    critical: 85,
    high: 60,
    medium: 35,
  },
};

export const calculatePriority = ({
  severity = 'Medium',
  upvoteCount = 0,
  createdAt = new Date(),
  now = new Date(),
}) => {
  const severityWeight =
    PRIORITY_CONFIG.severityWeights[severity] ?? PRIORITY_CONFIG.severityWeights.Medium;

  const safeUpvotes = Math.max(0, Number(upvoteCount) || 0);
  const supporterScore = Math.min(
    safeUpvotes * PRIORITY_CONFIG.pointsPerUpvote,
    PRIORITY_CONFIG.maxUpvotePoints
  );

  const createdMs = new Date(createdAt).getTime();
  const nowMs = new Date(now).getTime();
  const ageHours = Math.max(0, (nowMs - createdMs) / (1000 * 60 * 60));
  const fullDaysOpen = Math.floor(ageHours / 24);
  const ageScore = Math.min(
    fullDaysOpen * PRIORITY_CONFIG.pointsPerDayOpen,
    PRIORITY_CONFIG.maxAgePoints
  );

  const score = severityWeight + supporterScore + ageScore;

  let priority = 'Low';
  if (score >= PRIORITY_CONFIG.thresholds.critical) {
    priority = 'Critical';
  } else if (score >= PRIORITY_CONFIG.thresholds.high) {
    priority = 'High';
  } else if (score >= PRIORITY_CONFIG.thresholds.medium) {
    priority = 'Medium';
  }

  return {
    priority,
    priorityScore: score,
    breakdown: {
      severityWeight,
      supporterScore,
      ageScore,
    },
  };
};
