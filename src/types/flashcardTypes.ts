export type CardState = 'new' | 'learning' | 'review' | 'relearning';

export type ReviewRating = 'again' | 'hard' | 'good' | 'easy';

export type StudyStatusFilter = 'all' | 'due' | 'new' | 'learning' | 'review';

export type TopicMatchMode = 'any' | 'all';

export type AppView = 'study' | 'browse' | 'import' | 'backup';

export interface SubjectFolder {
  id: string;
  name: string;
  parentId: string | null;
  color: string;
  createdAt: string;
  updatedAt: string;
}

export interface FolderTreeNode {
  folder: SubjectFolder;
  depth: number;
  children: FolderTreeNode[];
  directCardCount: number;
  totalCardCount: number;
  dueCardCount: number;
}

export interface TopicTag {
  id: string;
  name: string;
  color: string;
  createdAt: string;
}

export interface CardSchedulingState {
  due: string;
  stability: number;
  difficulty: number;
  elapsedDays: number;
  scheduledDays: number;
  learningSteps: number;
  reps: number;
  lapses: number;
  state: CardState;
  lastReview?: string;
}

export interface Flashcard {
  id: string;
  front: string;
  back: string;
  subjectFolderId: string | null;
  topicIds: string[];
  scheduling: CardSchedulingState;
  createdAt: string;
  updatedAt: string;
}

export interface ReviewLogEntry {
  id: string;
  cardId: string;
  rating: ReviewRating;
  reviewedAt: string;
  elapsedDays: number;
  scheduledDays: number;
  previousState: CardState;
  nextState: CardState;
  durationMs: number;
}

export interface StudyFilterState {
  subjectFolderId: string | null;
  includeSubfolders: boolean;
  topicIds: string[];
  topicMatchMode: TopicMatchMode;
  status: StudyStatusFilter;
  searchQuery: string;
}

export interface IntervalPreviewOption {
  rating: ReviewRating;
  label: string;
  shortcutKey: string;
  intervalLabel: string;
  nextDue: string;
}

export type IntervalPreviewMap = Record<ReviewRating, IntervalPreviewOption>;

export interface SessionRatingCounts {
  again: number;
  hard: number;
  good: number;
  easy: number;
}

export interface SessionSummaryStats {
  reviewedCount: number;
  ratingCounts: SessionRatingCounts;
  accuracyPercent: number;
  remainingDueCount: number;
  averageDurationSeconds: number;
  startedAt: string;
  completedAt: string;
}

export interface ExternalDeckCardInput {
  front: string;
  back: string;
  topicTags: string[];
  suggestedSubjectFolder?: string;
}

export interface ExternalDeckPayload {
  schemaVersion: number;
  deckTitle?: string;
  suggestedSubjectFolder?: string;
  cards: ExternalDeckCardInput[];
}

export interface DeckValidationIssue {
  path: string;
  message: string;
  hint?: string;
}

export interface DeckValidationResult {
  isValid: boolean;
  deck: ExternalDeckPayload | null;
  issues: DeckValidationIssue[];
}

export interface FlashcardCollectionState {
  schemaVersion: number;
  folders: SubjectFolder[];
  topics: TopicTag[];
  cards: Flashcard[];
  reviewLogs: ReviewLogEntry[];
}

export interface CollectionBackupPayload extends FlashcardCollectionState {
  exportedAt: string;
  appName: string;
}
