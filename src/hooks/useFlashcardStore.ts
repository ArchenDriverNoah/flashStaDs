import { useCallback, useEffect, useRef, useState } from 'react';
import { createInitialSchedulingState, scheduleCardReview } from '../scheduler/fsrsScheduler';
import { loadCollectionState, saveCollectionState } from '../storage/flashcardStorage';
import type {
  ExternalDeckCardInput,
  Flashcard,
  FlashcardCollectionState,
  ReviewLogEntry,
  ReviewRating,
  SubjectFolder,
  TopicTag,
} from '../types/flashcardTypes';
import {
  getDescendantFolderIds,
  isDescendantFolder,
  parseFolderPathSegments,
  pickFolderColor,
} from '../utils/folderTreeUtils';
import { createUniqueId } from '../utils/idGenerator';
import { createStarterCollection } from '../utils/sampleDeckSeed';

export interface CardDraftInput {
  front: string;
  back: string;
  subjectFolderId: string | null;
  topicIds: string[];
  resetScheduling?: boolean;
}

export interface ImportCardDraft extends ExternalDeckCardInput {
  selected: boolean;
}

const emptyCollectionState: FlashcardCollectionState = {
  schemaVersion: 1,
  folders: [],
  topics: [],
  cards: [],
  reviewLogs: [],
};

export function useFlashcardStore() {
  const [collection, setCollection] = useState<FlashcardCollectionState>(emptyCollectionState);
  const [isLoaded, setIsLoaded] = useState(false);
  const persistTimeoutRef = useRef<number | null>(null);
  const collectionRef = useRef<FlashcardCollectionState>(collection);
  collectionRef.current = collection;

  useEffect(() => {
    let cancelled = false;
    loadCollectionState().then((loaded) => {
      if (cancelled) {
        return;
      }
      if (loaded) {
        setCollection(loaded);
      } else {
        const starter = createStarterCollection();
        setCollection(starter);
        void saveCollectionState(starter);
      }
      setIsLoaded(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!isLoaded) {
      return;
    }
    if (persistTimeoutRef.current !== null) {
      window.clearTimeout(persistTimeoutRef.current);
    }
    persistTimeoutRef.current = window.setTimeout(() => {
      void saveCollectionState(collection);
    }, 120);

    return () => {
      if (persistTimeoutRef.current !== null) {
        window.clearTimeout(persistTimeoutRef.current);
      }
    };
  }, [collection, isLoaded]);

  const createFolder = useCallback(
    (name: string, parentId: string | null, color?: string): SubjectFolder | null => {
      const trimmed = name.trim();
      if (!trimmed) {
        return null;
      }
      const nowIso = new Date().toISOString();
      const newFolder: SubjectFolder = {
        id: createUniqueId('folder'),
        name: trimmed,
        parentId,
        color: color ?? pickFolderColor(Math.floor(Math.random() * 100)),
        createdAt: nowIso,
        updatedAt: nowIso,
      };
      setCollection((prev) => ({
        ...prev,
        folders: [...prev.folders, newFolder],
      }));
      return newFolder;
    },
    [],
  );

  const renameFolder = useCallback(
    (folderId: string, newName: string, newParentId?: string | null) => {
      const trimmed = newName.trim();
      if (!trimmed) {
        return;
      }
      const nowIso = new Date().toISOString();
      setCollection((prev) => {
        const safeParentId =
          newParentId === undefined
            ? undefined
            : newParentId === folderId || isDescendantFolder(prev.folders, newParentId, folderId)
              ? undefined
              : newParentId;

        return {
          ...prev,
          folders: prev.folders.map((folder) =>
            folder.id === folderId
              ? {
                  ...folder,
                  name: trimmed,
                  ...(safeParentId !== undefined ? { parentId: safeParentId } : {}),
                  updatedAt: nowIso,
                }
              : folder,
          ),
        };
      });
    },
    [],
  );

  const deleteFolder = useCallback((folderId: string, deleteContainedCards: boolean) => {
    const nowIso = new Date().toISOString();
    setCollection((prev) => {
      const targetFolder = prev.folders.find((folder) => folder.id === folderId);
      const fallbackParentId = targetFolder?.parentId ?? null;
      const folderIdsToRemove = getDescendantFolderIds(prev.folders, folderId);

      const remainingFolders = prev.folders.filter(
        (folder) => !folderIdsToRemove.has(folder.id),
      );

      const updatedCards = deleteContainedCards
        ? prev.cards.filter(
            (card) => !card.subjectFolderId || !folderIdsToRemove.has(card.subjectFolderId),
          )
        : prev.cards.map((card) =>
            card.subjectFolderId && folderIdsToRemove.has(card.subjectFolderId)
              ? {
                  ...card,
                  subjectFolderId: fallbackParentId,
                  updatedAt: nowIso,
                }
              : card,
          );

      return {
        ...prev,
        folders: remainingFolders,
        cards: updatedCards,
      };
    });
  }, []);

  const createTopic = useCallback((name: string, color?: string): TopicTag | null => {
    const trimmed = name.trim();
    if (!trimmed) {
      return null;
    }
    let createdTopic: TopicTag | null = null;
    setCollection((prev) => {
      const existing = prev.topics.find(
        (topic) => topic.name.toLowerCase() === trimmed.toLowerCase(),
      );
      if (existing) {
        createdTopic = existing;
        return prev;
      }
      const newTopic: TopicTag = {
        id: createUniqueId('topic'),
        name: trimmed,
        color: color ?? pickFolderColor(prev.topics.length + 2),
        createdAt: new Date().toISOString(),
      };
      createdTopic = newTopic;
      return {
        ...prev,
        topics: [...prev.topics, newTopic],
      };
    });
    return createdTopic;
  }, []);

  const renameTopic = useCallback((topicId: string, newName: string) => {
    const trimmed = newName.trim();
    if (!trimmed) {
      return;
    }
    setCollection((prev) => {
      const duplicate = prev.topics.find(
        (topic) =>
          topic.id !== topicId && topic.name.toLowerCase() === trimmed.toLowerCase(),
      );
      if (duplicate) {
        return prev;
      }
      return {
        ...prev,
        topics: prev.topics.map((topic) =>
          topic.id === topicId ? { ...topic, name: trimmed } : topic,
        ),
      };
    });
  }, []);

  const deleteTopic = useCallback((topicId: string) => {
    const nowIso = new Date().toISOString();
    setCollection((prev) => ({
      ...prev,
      topics: prev.topics.filter((topic) => topic.id !== topicId),
      cards: prev.cards.map((card) =>
        card.topicIds.includes(topicId)
          ? {
              ...card,
              topicIds: card.topicIds.filter((id) => id !== topicId),
              updatedAt: nowIso,
            }
          : card,
      ),
    }));
  }, []);

  const createCard = useCallback((draft: CardDraftInput): Flashcard | null => {
    const front = draft.front.trim();
    const back = draft.back.trim();
    if (!front || !back) {
      return null;
    }
    const now = new Date();
    const nowIso = now.toISOString();
    const newCard: Flashcard = {
      id: createUniqueId('card'),
      front,
      back,
      subjectFolderId: draft.subjectFolderId,
      topicIds: Array.from(new Set(draft.topicIds)),
      scheduling: createInitialSchedulingState(now),
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    setCollection((prev) => ({
      ...prev,
      cards: [newCard, ...prev.cards],
    }));
    return newCard;
  }, []);

  const updateCard = useCallback((cardId: string, draft: CardDraftInput) => {
    const front = draft.front.trim();
    const back = draft.back.trim();
    if (!front || !back) {
      return;
    }
    const now = new Date();
    const nowIso = now.toISOString();
    setCollection((prev) => ({
      ...prev,
      cards: prev.cards.map((card) =>
        card.id === cardId
          ? {
              ...card,
              front,
              back,
              subjectFolderId: draft.subjectFolderId,
              topicIds: Array.from(new Set(draft.topicIds)),
              scheduling: draft.resetScheduling
                ? createInitialSchedulingState(now)
                : card.scheduling,
              updatedAt: nowIso,
            }
          : card,
      ),
    }));
  }, []);

  const deleteCard = useCallback((cardId: string) => {
    setCollection((prev) => ({
      ...prev,
      cards: prev.cards.filter((card) => card.id !== cardId),
      reviewLogs: prev.reviewLogs.filter((entry) => entry.cardId !== cardId),
    }));
  }, []);

  const recordCardReview = useCallback(
    (cardId: string, rating: ReviewRating, durationMs: number): ReviewLogEntry | null => {
      const now = new Date();
      const nowIso = now.toISOString();
      let createdLog: ReviewLogEntry | null = null;

      setCollection((prev) => {
        const targetCard = prev.cards.find((card) => card.id === cardId);
        if (!targetCard) {
          return prev;
        }
        const outcome = scheduleCardReview(targetCard.scheduling, rating, now);
        const logEntry: ReviewLogEntry = {
          id: createUniqueId('log'),
          cardId,
          rating,
          reviewedAt: nowIso,
          elapsedDays: outcome.elapsedDays,
          scheduledDays: outcome.scheduledDays,
          previousState: outcome.previousState,
          nextState: outcome.nextState,
          durationMs: Math.max(0, Math.round(durationMs)),
        };
        createdLog = logEntry;

        return {
          ...prev,
          cards: prev.cards.map((card) =>
            card.id === cardId
              ? {
                  ...card,
                  scheduling: outcome.nextScheduling,
                  updatedAt: nowIso,
                }
              : card,
          ),
          reviewLogs: [...prev.reviewLogs, logEntry],
        };
      });

      return createdLog;
    },
    [],
  );

  const importExternalCards = useCallback(
    (
      importedCards: ExternalDeckCardInput[],
      targetFolderId: string | null,
      autoCreateSuggestedFolders: boolean,
    ): { addedCount: number; createdFoldersCount: number; createdTopicsCount: number } => {
      const now = new Date();
      const nowIso = now.toISOString();
      const prev = collectionRef.current;
      const nextFolders = [...prev.folders];
      const nextTopics = [...prev.topics];
      let addedCount = 0;
      let createdFoldersCount = 0;
      let createdTopicsCount = 0;

      const ensureFolderForPath = (pathString: string): string | null => {
        const segments = parseFolderPathSegments(pathString);
        if (segments.length === 0) {
          return targetFolderId;
        }
        let currentParentId: string | null = targetFolderId;
        for (const segment of segments) {
          const existing = nextFolders.find(
            (folder) =>
              folder.parentId === currentParentId &&
              folder.name.toLowerCase() === segment.toLowerCase(),
          );
          if (existing) {
            currentParentId = existing.id;
          } else {
            const newFolder: SubjectFolder = {
              id: createUniqueId('folder'),
              name: segment,
              parentId: currentParentId,
              color: pickFolderColor(nextFolders.length),
              createdAt: nowIso,
              updatedAt: nowIso,
            };
            nextFolders.push(newFolder);
            createdFoldersCount += 1;
            currentParentId = newFolder.id;
          }
        }
        return currentParentId;
      };

      const ensureTopicId = (tagName: string): string | null => {
        const cleaned = tagName.trim();
        if (!cleaned) {
          return null;
        }
        const existing = nextTopics.find(
          (topic) => topic.name.toLowerCase() === cleaned.toLowerCase(),
        );
        if (existing) {
          return existing.id;
        }
        const created: TopicTag = {
          id: createUniqueId('topic'),
          name: cleaned,
          color: pickFolderColor(nextTopics.length + 3),
          createdAt: nowIso,
        };
        nextTopics.push(created);
        createdTopicsCount += 1;
        return created.id;
      };

      const newCards: Flashcard[] = [];
      for (const item of importedCards) {
        const front = item.front.trim();
        const back = item.back.trim();
        if (!front || !back) {
          continue;
        }
        const resolvedFolderId =
          autoCreateSuggestedFolders && item.suggestedSubjectFolder
            ? ensureFolderForPath(item.suggestedSubjectFolder)
            : targetFolderId;

        const topicIds = Array.from(
          new Set(
            item.topicTags
              .map((tag) => ensureTopicId(tag))
              .filter((id): id is string => id !== null),
          ),
        );

        newCards.push({
          id: createUniqueId('card'),
          front,
          back,
          subjectFolderId: resolvedFolderId,
          topicIds,
          scheduling: createInitialSchedulingState(now),
          createdAt: nowIso,
          updatedAt: nowIso,
        });
        addedCount += 1;
      }

      setCollection((current) => ({
        ...current,
        folders: nextFolders,
        topics: nextTopics,
        cards: [...newCards, ...current.cards],
      }));

      return { addedCount, createdFoldersCount, createdTopicsCount };
    },
    [],
  );

  const restoreCollectionBackup = useCallback(
    (backup: FlashcardCollectionState, mode: 'replace' | 'merge') => {
      if (mode === 'replace') {
        setCollection(backup);
        return;
      }

      setCollection((prev) => {
        const existingFolderIds = new Set(prev.folders.map((folder) => folder.id));
        const existingTopicIds = new Set(prev.topics.map((topic) => topic.id));
        const existingCardIds = new Set(prev.cards.map((card) => card.id));
        const existingLogIds = new Set(prev.reviewLogs.map((log) => log.id));

        return {
          schemaVersion: 1,
          folders: [
            ...prev.folders,
            ...backup.folders.filter((folder) => !existingFolderIds.has(folder.id)),
          ],
          topics: [
            ...prev.topics,
            ...backup.topics.filter((topic) => !existingTopicIds.has(topic.id)),
          ],
          cards: [
            ...prev.cards,
            ...backup.cards.filter((card) => !existingCardIds.has(card.id)),
          ],
          reviewLogs: [
            ...prev.reviewLogs,
            ...backup.reviewLogs.filter((log) => !existingLogIds.has(log.id)),
          ],
        };
      });
    },
    [],
  );

  const resetToStarterCollection = useCallback(() => {
    setCollection(createStarterCollection());
  }, []);

  return {
    collection,
    isLoaded,
    createFolder,
    renameFolder,
    deleteFolder,
    createTopic,
    renameTopic,
    deleteTopic,
    createCard,
    updateCard,
    deleteCard,
    recordCardReview,
    importExternalCards,
    restoreCollectionBackup,
    resetToStarterCollection,
  };
}
