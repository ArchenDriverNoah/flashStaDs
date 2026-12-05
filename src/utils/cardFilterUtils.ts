import type {
  Flashcard,
  StudyFilterState,
  SubjectFolder,
  TopicTag,
} from '../types/flashcardTypes';
import {
  formatFolderBreadcrumbPath,
  getDescendantFolderIds,
  isCardDue,
} from './folderTreeUtils';

export function filterCards(
  cards: Flashcard[],
  folders: SubjectFolder[],
  topics: TopicTag[],
  filter: StudyFilterState,
  now: Date = new Date(),
): Flashcard[] {
  const topicNameById = new Map(topics.map((topic) => [topic.id, topic.name.toLowerCase()]));
  const allowedFolderIds =
    filter.subjectFolderId !== null
      ? filter.includeSubfolders
        ? getDescendantFolderIds(folders, filter.subjectFolderId)
        : new Set([filter.subjectFolderId])
      : null;

  const normalizedQuery = filter.searchQuery.trim().toLowerCase();

  return cards.filter((card) => {
    if (allowedFolderIds) {
      if (!card.subjectFolderId || !allowedFolderIds.has(card.subjectFolderId)) {
        return false;
      }
    }

    if (filter.topicIds.length > 0) {
      if (filter.topicMatchMode === 'all') {
        const hasAllTopics = filter.topicIds.every((topicId) =>
          card.topicIds.includes(topicId),
        );
        if (!hasAllTopics) {
          return false;
        }
      } else {
        const hasAnyTopic = filter.topicIds.some((topicId) =>
          card.topicIds.includes(topicId),
        );
        if (!hasAnyTopic) {
          return false;
        }
      }
    }

    if (filter.status === 'due') {
      if (!isCardDue(card, now)) {
        return false;
      }
    } else if (filter.status === 'learning') {
      if (
        card.scheduling.state !== 'learning' &&
        card.scheduling.state !== 'relearning'
      ) {
        return false;
      }
    } else if (filter.status !== 'all') {
      if (card.scheduling.state !== filter.status) {
        return false;
      }
    }

    if (normalizedQuery.length > 0) {
      const frontMatch = card.front.toLowerCase().includes(normalizedQuery);
      const backMatch = card.back.toLowerCase().includes(normalizedQuery);
      const folderPath = formatFolderBreadcrumbPath(folders, card.subjectFolderId).toLowerCase();
      const folderMatch = folderPath.includes(normalizedQuery);
      const topicMatch = card.topicIds.some((topicId) =>
        (topicNameById.get(topicId) ?? '').includes(normalizedQuery),
      );

      if (!frontMatch && !backMatch && !folderMatch && !topicMatch) {
        return false;
      }
    }

    return true;
  });
}

export function sortStudyQueue(
  cards: Flashcard[],
  now: Date = new Date(),
): Flashcard[] {
  return [...cards].sort((leftCard, rightCard) => {
    const leftDue = isCardDue(leftCard, now);
    const rightDue = isCardDue(rightCard, now);
    if (leftDue !== rightDue) {
      return leftDue ? -1 : 1;
    }

    const leftStatePriority = getStateStudyPriority(leftCard.scheduling.state);
    const rightStatePriority = getStateStudyPriority(rightCard.scheduling.state);
    if (leftStatePriority !== rightStatePriority) {
      return leftStatePriority - rightStatePriority;
    }

    return (
      new Date(leftCard.scheduling.due).getTime() -
      new Date(rightCard.scheduling.due).getTime()
    );
  });
}

function getStateStudyPriority(state: Flashcard['scheduling']['state']): number {
  switch (state) {
    case 'relearning':
      return 0;
    case 'learning':
      return 1;
    case 'review':
      return 2;
    case 'new':
      return 3;
  }
}

export interface FilterSummaryCounts {
  total: number;
  due: number;
  newCount: number;
  learningCount: number;
  reviewCount: number;
}

export function computeCardCounts(
  cards: Flashcard[],
  now: Date = new Date(),
): FilterSummaryCounts {
  let due = 0;
  let newCount = 0;
  let learningCount = 0;
  let reviewCount = 0;

  for (const card of cards) {
    if (isCardDue(card, now)) {
      due += 1;
    }
    switch (card.scheduling.state) {
      case 'new':
        newCount += 1;
        break;
      case 'learning':
      case 'relearning':
        learningCount += 1;
        break;
      case 'review':
        reviewCount += 1;
        break;
    }
  }

  return {
    total: cards.length,
    due,
    newCount,
    learningCount,
    reviewCount,
  };
}
