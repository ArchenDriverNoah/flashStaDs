import { appConfig } from '../config/appConfig';
import type {
  CollectionBackupPayload,
  ExternalDeckPayload,
  Flashcard,
  FlashcardCollectionState,
  SubjectFolder,
  TopicTag,
} from '../types/flashcardTypes';
import { formatFolderBreadcrumbPath } from './folderTreeUtils';

export function buildExternalDeckExport(
  cards: Flashcard[],
  folders: SubjectFolder[],
  topics: TopicTag[],
  deckTitle?: string,
  suggestedSubjectFolder?: string,
): ExternalDeckPayload {
  const topicNameById = new Map(topics.map((topic) => [topic.id, topic.name]));

  return {
    schemaVersion: 1,
    ...(deckTitle ? { deckTitle } : {}),
    ...(suggestedSubjectFolder ? { suggestedSubjectFolder } : {}),
    cards: cards.map((card) => {
      const folderPath = formatFolderBreadcrumbPath(folders, card.subjectFolderId);
      const topicTags = card.topicIds
        .map((topicId) => topicNameById.get(topicId))
        .filter((name): name is string => Boolean(name));

      return {
        front: card.front,
        back: card.back,
        topicTags,
        ...(card.subjectFolderId ? { suggestedSubjectFolder: folderPath } : {}),
      };
    }),
  };
}

export function buildCollectionBackupPayload(
  state: FlashcardCollectionState,
): CollectionBackupPayload {
  return {
    ...state,
    exportedAt: new Date().toISOString(),
    appName: appConfig.appName,
  };
}

export interface BackupValidationResult {
  isValid: boolean;
  data: FlashcardCollectionState | null;
  errorMessage?: string;
}

export function validateCollectionBackupJson(rawInput: string): BackupValidationResult {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { isValid: false, data: null, errorMessage: 'Backup JSON input is empty.' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch (error) {
    return {
      isValid: false,
      data: null,
      errorMessage:
        error instanceof Error ? `Invalid JSON: ${error.message}` : 'Invalid JSON syntax.',
    };
  }

  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    return {
      isValid: false,
      data: null,
      errorMessage: 'Backup JSON must be an object.',
    };
  }

  const candidate = parsed as Record<string, unknown>;
  if (
    !Array.isArray(candidate.folders) ||
    !Array.isArray(candidate.topics) ||
    !Array.isArray(candidate.cards) ||
    !Array.isArray(candidate.reviewLogs)
  ) {
    return {
      isValid: false,
      data: null,
      errorMessage:
        'Backup JSON must contain "folders", "topics", "cards", and "reviewLogs" arrays.',
    };
  }

  return {
    isValid: true,
    data: {
      schemaVersion: typeof candidate.schemaVersion === 'number' ? candidate.schemaVersion : 1,
      folders: candidate.folders as SubjectFolder[],
      topics: candidate.topics as TopicTag[],
      cards: candidate.cards as Flashcard[],
      reviewLogs: candidate.reviewLogs as FlashcardCollectionState['reviewLogs'],
    },
  };
}

export function downloadJsonFile(filename: string, data: unknown): void {
  const serialized = JSON.stringify(data, null, 2);
  const blob = new Blob([serialized], { type: 'application/json' });
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = objectUrl;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(objectUrl);
}
