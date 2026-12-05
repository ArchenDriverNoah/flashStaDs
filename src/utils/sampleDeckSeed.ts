import { createInitialSchedulingState } from '../scheduler/fsrsScheduler';
import type { FlashcardCollectionState } from '../types/flashcardTypes';

export function createStarterCollection(now: Date = new Date()): FlashcardCollectionState {
  const isoNow = now.toISOString();

  const csFolderId = 'folder-cs-root';
  const algoFolderId = 'folder-cs-algorithms';
  const statsFolderId = 'folder-stats-root';

  const topicAsymptoticsId = 'topic-asymptotics';
  const topicGraphTheoryId = 'topic-graph-theory';
  const topicProbabilityId = 'topic-probability';
  const topicInferenceId = 'topic-inference';

  return {
    schemaVersion: 1,
    folders: [
      {
        id: csFolderId,
        name: 'Computer Science',
        parentId: null,
        color: '#3b82f6',
        createdAt: isoNow,
        updatedAt: isoNow,
      },
      {
        id: algoFolderId,
        name: 'Algorithms & Data Structures',
        parentId: csFolderId,
        color: '#8b5cf6',
        createdAt: isoNow,
        updatedAt: isoNow,
      },
      {
        id: statsFolderId,
        name: 'Probability & Statistics',
        parentId: null,
        color: '#10b981',
        createdAt: isoNow,
        updatedAt: isoNow,
      },
    ],
    topics: [
      {
        id: topicAsymptoticsId,
        name: 'asymptotics',
        color: '#3b82f6',
        createdAt: isoNow,
      },
      {
        id: topicGraphTheoryId,
        name: 'graph-theory',
        color: '#8b5cf6',
        createdAt: isoNow,
      },
      {
        id: topicProbabilityId,
        name: 'probability',
        color: '#10b981',
        createdAt: isoNow,
      },
      {
        id: topicInferenceId,
        name: 'statistical-inference',
        color: '#f59e0b',
        createdAt: isoNow,
      },
    ],
    cards: [
      {
        id: 'card-sample-1',
        front: 'Master Theorem (Asymptotic Recurrences)',
        back: 'Provides tight asymptotic bounds for divide-and-conquer recurrences of the form T(n) = aT(n/b) + f(n) with a >= 1, b > 1, comparing f(n) against the watershed function n^(log_b(a)).',
        subjectFolderId: algoFolderId,
        topicIds: [topicAsymptoticsId],
        scheduling: createInitialSchedulingState(now),
        createdAt: isoNow,
        updatedAt: isoNow,
      },
      {
        id: 'card-sample-2',
        front: "Dijkstra's Algorithm — Core Invariant & Limitation",
        back: 'Maintains a priority queue of tentative distances and greedily finalizes the closest unvisited vertex. Runs in O((|V| + |E|) log |V|) with a binary heap, but requires all edge weights to be non-negative.',
        subjectFolderId: algoFolderId,
        topicIds: [topicGraphTheoryId, topicAsymptoticsId],
        scheduling: createInitialSchedulingState(now),
        createdAt: isoNow,
        updatedAt: isoNow,
      },
      {
        id: 'card-sample-3',
        front: 'Central Limit Theorem (CLT)',
        back: 'For i.i.d. random variables X_1, ..., X_n with finite mean mu and finite variance sigma^2 > 0, the standardized sample mean sqrt(n)(X_bar - mu) / sigma converges in distribution to N(0, 1) as n approaches infinity.',
        subjectFolderId: statsFolderId,
        topicIds: [topicProbabilityId, topicInferenceId],
        scheduling: createInitialSchedulingState(now),
        createdAt: isoNow,
        updatedAt: isoNow,
      },
      {
        id: 'card-sample-4',
        front: 'Maximum Likelihood Estimation (MLE)',
        back: 'A parameter estimation method that chooses theta_hat maximizing the likelihood function L(theta | x) = P(X = x | theta), equivalently maximizing the log-likelihood ell(theta).',
        subjectFolderId: statsFolderId,
        topicIds: [topicInferenceId],
        scheduling: createInitialSchedulingState(now),
        createdAt: isoNow,
        updatedAt: isoNow,
      },
    ],
    reviewLogs: [],
  };
}
