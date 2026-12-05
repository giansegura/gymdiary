export const GUIDE_IDS = [
  'how-much-to-lift',
  'log-template',
  'progressive-overload',
  'track-workouts',
  'bench-press',
  'squat',
  'deadlift',
] as const;

export type GuideId = (typeof GUIDE_IDS)[number];

export const GUIDE_PUBLISHED = '2026-12-02';

export const EXERCISE_GUIDES_PUBLISHED = '2026-12-02';

export const GUIDES_REVISED = '2026-12-05';

export const RELATED: Record<GuideId, readonly GuideId[]> = {
  'how-much-to-lift': ['progressive-overload', 'track-workouts', 'log-template'],
  'log-template': ['track-workouts', 'progressive-overload', 'how-much-to-lift'],
  'progressive-overload': ['how-much-to-lift', 'track-workouts', 'log-template'],
  'track-workouts': ['log-template', 'progressive-overload', 'how-much-to-lift'],
  'bench-press': ['squat', 'deadlift', 'how-much-to-lift'],
  squat: ['deadlift', 'bench-press', 'how-much-to-lift'],
  deadlift: ['squat', 'bench-press', 'how-much-to-lift'],
};
