import { describe, expect, it } from 'vitest';
import {
  buildFolderTree,
  formatFolderBreadcrumbPath,
  isDescendantFolder,
  parseFolderPathSegments,
} from '../utils/folderTreeUtils';
import type { Flashcard, SubjectFolder } from '../types/flashcardTypes';

const nowIso = '2026-12-04T12:00:00.000Z';

const folders: SubjectFolder[] = [
  { id: 'f1', name: 'Math', parentId: null, color: '#3b82f6', createdAt: nowIso, updatedAt: nowIso },
  { id: 'f2', name: 'Linear Algebra', parentId: 'f1', color: '#8b5cf6', createdAt: nowIso, updatedAt: nowIso },
];

const cards: Flashcard[] = [
  {
    id: 'c1',
    front: 'Eigenvalue',
    back: 'Scalar lambda such that Av = lambda v',
    subjectFolderId: 'f2',
    topicIds: [],
    scheduling: {
      due: nowIso,
      stability: 0,
      difficulty: 0,
      elapsedDays: 0,
      scheduledDays: 0,
      learningSteps: 0,
      reps: 0,
      lapses: 0,
      state: 'new',
    },
    createdAt: nowIso,
    updatedAt: nowIso,
  },
];

describe('folderTreeUtils', () => {
  it('builds nested folder trees with rolled-up counts', () => {
    const tree = buildFolderTree(folders, cards, new Date(nowIso));
    expect(tree).toHaveLength(1);
    expect(tree[0].folder.name).toBe('Math');
    expect(tree[0].directCardCount).toBe(0);
    expect(tree[0].totalCardCount).toBe(1);
    expect(tree[0].children[0].directCardCount).toBe(1);
  });

  it('formats breadcrumbs, detects descendants, and parses folder paths', () => {
    expect(formatFolderBreadcrumbPath(folders, 'f2')).toBe('Math / Linear Algebra');
    expect(isDescendantFolder(folders, 'f2', 'f1')).toBe(true);
    expect(parseFolderPathSegments('Computer Science / Systems > Lecture 02')).toEqual([
      'Computer Science',
      'Systems',
      'Lecture 02',
    ]);
  });
});
