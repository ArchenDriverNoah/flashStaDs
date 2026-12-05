import {
  type Card as FsrsCard,
  type Grade,
  Rating,
  State,
  createEmptyCard,
  fsrs,
  generatorParameters,
} from 'ts-fsrs';
import { appConfig } from '../config/appConfig';
import type {
  CardSchedulingState,
  CardState,
  IntervalPreviewMap,
  ReviewRating,
} from '../types/flashcardTypes';

const fsrsParams = generatorParameters({
  request_retention: appConfig.defaultRequestRetention,
  enable_fuzz: true,
  enable_short_term: true,
});

const fsrsInstance = fsrs(fsrsParams);

const ratingToGradeMap: Record<ReviewRating, Grade> = {
  again: Rating.Again,
  hard: Rating.Hard,
  good: Rating.Good,
  easy: Rating.Easy,
};

const ratingMetadata: Array<{
  rating: ReviewRating;
  label: string;
  shortcutKey: string;
}> = [
  { rating: 'again', label: 'Again', shortcutKey: '1' },
  { rating: 'hard', label: 'Hard', shortcutKey: '2' },
  { rating: 'good', label: 'Good', shortcutKey: '3' },
  { rating: 'easy', label: 'Easy', shortcutKey: '4' },
];

function mapFsrsStateToCardState(state: State): CardState {
  switch (state) {
    case State.New:
      return 'new';
    case State.Learning:
      return 'learning';
    case State.Review:
      return 'review';
    case State.Relearning:
      return 'relearning';
  }
}

function mapCardStateToFsrsState(state: CardState): State {
  switch (state) {
    case 'new':
      return State.New;
    case 'learning':
      return State.Learning;
    case 'review':
      return State.Review;
    case 'relearning':
      return State.Relearning;
  }
}

export function createInitialSchedulingState(now: Date = new Date()): CardSchedulingState {
  const emptyCard = createEmptyCard(now);
  return fromFsrsCard(emptyCard);
}

export function toFsrsCard(scheduling: CardSchedulingState): FsrsCard {
  return {
    due: new Date(scheduling.due),
    stability: scheduling.stability,
    difficulty: scheduling.difficulty,
    elapsed_days: scheduling.elapsedDays,
    scheduled_days: scheduling.scheduledDays,
    learning_steps: scheduling.learningSteps,
    reps: scheduling.reps,
    lapses: scheduling.lapses,
    state: mapCardStateToFsrsState(scheduling.state),
    last_review: scheduling.lastReview ? new Date(scheduling.lastReview) : undefined,
  };
}

export function fromFsrsCard(card: FsrsCard): CardSchedulingState {
  return {
    due: card.due.toISOString(),
    stability: Number(card.stability.toFixed(4)),
    difficulty: Number(card.difficulty.toFixed(4)),
    elapsedDays: card.elapsed_days,
    scheduledDays: card.scheduled_days,
    learningSteps: card.learning_steps,
    reps: card.reps,
    lapses: card.lapses,
    state: mapFsrsStateToCardState(card.state),
    ...(card.last_review ? { lastReview: card.last_review.toISOString() } : {}),
  };
}

export function formatIntervalDuration(fromDate: Date, toDate: Date): string {
  const diffMs = Math.max(0, toDate.getTime() - fromDate.getTime());
  const diffMinutes = Math.round(diffMs / 60000);

  if (diffMinutes < 1) {
    return '< 1 min';
  }
  if (diffMinutes < 60) {
    return `${diffMinutes} min`;
  }
  const diffHours = Math.round(diffMinutes / 60);
  if (diffHours < 24) {
    return `${diffHours} hr`;
  }
  const diffDays = Math.round(diffMs / 86400000);
  if (diffDays < 30) {
    return `${diffDays} ${diffDays === 1 ? 'day' : 'days'}`;
  }
  const diffMonths = diffDays / 30;
  if (diffMonths < 12) {
    return `${diffMonths.toFixed(1).replace(/\.0$/, '')} mo`;
  }
  const diffYears = diffDays / 365;
  return `${diffYears.toFixed(1).replace(/\.0$/, '')} yr`;
}

export function getIntervalPreviews(
  scheduling: CardSchedulingState,
  now: Date = new Date(),
): IntervalPreviewMap {
  const fsrsCard = toFsrsCard(scheduling);
  const previewRecord = fsrsInstance.repeat(fsrsCard, now);

  const previews = {} as IntervalPreviewMap;
  for (const item of ratingMetadata) {
    const grade = ratingToGradeMap[item.rating];
    const outcome = previewRecord[grade];
    previews[item.rating] = {
      rating: item.rating,
      label: item.label,
      shortcutKey: item.shortcutKey,
      intervalLabel: formatIntervalDuration(now, outcome.card.due),
      nextDue: outcome.card.due.toISOString(),
    };
  }

  return previews;
}

export interface ReviewOutcome {
  nextScheduling: CardSchedulingState;
  elapsedDays: number;
  scheduledDays: number;
  previousState: CardState;
  nextState: CardState;
}

export function scheduleCardReview(
  scheduling: CardSchedulingState,
  rating: ReviewRating,
  now: Date = new Date(),
): ReviewOutcome {
  const fsrsCard = toFsrsCard(scheduling);
  const grade = ratingToGradeMap[rating];
  const result = fsrsInstance.next(fsrsCard, now, grade);

  return {
    nextScheduling: fromFsrsCard(result.card),
    elapsedDays: result.log.elapsed_days,
    scheduledDays: result.card.scheduled_days,
    previousState: scheduling.state,
    nextState: mapFsrsStateToCardState(result.card.state),
  };
}
