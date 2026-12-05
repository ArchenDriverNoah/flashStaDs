import { describe, expect, it } from 'vitest';
import { filterCards, sortStudyQueue } from '../utils/cardFilterUtils';
import type { Flashcard, SubjectFolder, TopicTag } from '../types/flashcardTypes';

const now = new Date('2026-12-04T12:00:00.000Z');

const sampleFolders: SubjectFolder[] = [
  {
    id: 'f-root',
    name: 'Computer Science',
    parentId: null,
    color: '#3b82f6',
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  },
  {
    id: 'f-child',
    name: 'Algorithms',
    parentId: 'f-root',
    color: '#8b5cf6',
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  },
];

const sampleTopics: TopicTag[] = [
  { id: 't-graph', name: 'graph-theory', color: '#3b82f6', createdAt: now.toISOString() },
  { id: 't-dp', name: 'dynamic-programming', color: '#10b981', createdAt: now.toISOString() },
];

const sampleCards: Flashcard[] = [
  {
    id: 'c-1',
    front: 'BFS',
    back: 'Level-order traversal',
    subjectFolderId: 'f-child',
    topicIds: ['t-graph'],
    scheduling: {
      due: '2026-12-04T11:00:00.000Z',
      stability: 3,
      difficulty: 5,
      elapsedDays: 1,
      scheduledDays: 1,
      learningSteps: 0,
      reps: 2,
      lapses: 0,
      state: 'review',
    },
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  },
  {
    id: 'c-2',
    front: 'Bellman-Ford',
    back: 'Shortest paths with negative weights',
    subjectFolderId: 'f-root',
    topicIds: ['t-graph', 't-dp'],
    scheduling: {
      due: '2026-12-10T12:00:00.000Z',
      stability: 8,
      difficulty: 5,
      elapsedDays: 2,
      scheduledDays: 6,
      learningSteps: 0,
      reps: 3,
      lapses: 0,
      state: 'review',
    },
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  },
  {
    id: 'c-3',
    front: 'Memoization',
    back: 'Top-down DP caching',
    subjectFolderId: 'f-child',
    topicIds: ['t-dp'],
    scheduling: {
      due: now.toISOString(),
      stability: 0,
      difficulty: 0,
      elapsedDays: 0,
      scheduledDays: 0,
      learningSteps: 0,
      reps: 0,
      lapses: 0,
      state: 'new',
    },
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
  },
];

describe('cardFilterUtils', () => {
  it('filters hierarchically when includeSubfolders is true or false', () => {
    const withSubfolders = filterCards(
      sampleCards,
      sampleFolders,
      sampleTopics,
      {
        subjectFolderId: 'f-root',
        includeSubfolders: true,
        topicIds: [],
        topicMatchMode: 'any',
        status: 'all',
        searchQuery: '',
      },
      now,
    );
    expect(withSubfolders).toHaveLength(3);

    const directOnly = filterCards(
      sampleCards,
      sampleFolders,
      sampleTopics,
      {
        subjectFolderId: 'f-root',
        includeSubfolders: false,
        topicIds: [],
        topicMatchMode: 'any',
        status: 'all',
        searchQuery: '',
      },
      now,
    );
    expect(directOnly.map((card) => card.id)).toEqual(['c-2']);
  });

  it('filters by multi-topic any vs all and due status', () => {
    const allTopics = filterCards(
      sampleCards,
      sampleFolders,
      sampleTopics,
      {
        subjectFolderId: null,
        includeSubfolders: true,
        topicIds: ['t-graph', 't-dp'],
        topicMatchMode: 'all',
        status: 'all',
        searchQuery: '',
      },
      now,
    );
    expect(allTopics.map((card) => card.id)).toEqual(['c-2']);

    const dueOnly = filterCards(
      sampleCards,
      sampleFolders,
      sampleTopics,
      {
        subjectFolderId: null,
        includeSubfolders: true,
        topicIds: [],
        topicMatchMode: 'any',
        status: 'due',
        searchQuery: '',
      },
      now,
    );
    expect(dueOnly.map((card) => card.id)).toEqual(['c-1', 'c-3']);
  });

  it('prioritizes due review cards ahead of non-due cards in study queue', () => {
    const sorted = sortStudyQueue(sampleCards, now);
    expect(sorted.map((card) => card.id)).toEqual(['c-1', 'c-3', 'c-2']);
  });
});
