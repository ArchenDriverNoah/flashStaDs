import type { Flashcard, FolderTreeNode, SubjectFolder } from '../types/flashcardTypes';

export const folderPaletteColors = [
  '#3b82f6',
  '#8b5cf6',
  '#10b981',
  '#f59e0b',
  '#ec4899',
  '#06b6d4',
  '#f97316',
  '#6366f1',
];

export function pickFolderColor(indexHint: number): string {
  return folderPaletteColors[Math.abs(indexHint) % folderPaletteColors.length];
}

export function isCardDue(card: Flashcard, now: Date = new Date()): boolean {
  if (card.scheduling.state === 'new') {
    return true;
  }
  return new Date(card.scheduling.due).getTime() <= now.getTime();
}

export function getDescendantFolderIds(
  folders: SubjectFolder[],
  rootFolderId: string,
): Set<string> {
  const result = new Set<string>([rootFolderId]);
  let added = true;

  while (added) {
    added = false;
    for (const folder of folders) {
      if (folder.parentId && result.has(folder.parentId) && !result.has(folder.id)) {
        result.add(folder.id);
        added = true;
      }
    }
  }

  return result;
}

export function isDescendantFolder(
  folders: SubjectFolder[],
  candidateParentId: string | null,
  folderId: string,
): boolean {
  if (!candidateParentId) {
    return false;
  }
  const descendants = getDescendantFolderIds(folders, folderId);
  return descendants.has(candidateParentId);
}

export function getFolderBreadcrumb(
  folders: SubjectFolder[],
  folderId: string | null,
): SubjectFolder[] {
  if (!folderId) {
    return [];
  }
  const folderById = new Map(folders.map((folder) => [folder.id, folder]));
  const chain: SubjectFolder[] = [];
  const visited = new Set<string>();
  let currentId: string | null = folderId;

  while (currentId && !visited.has(currentId)) {
    visited.add(currentId);
    const current = folderById.get(currentId);
    if (!current) {
      break;
    }
    chain.unshift(current);
    currentId = current.parentId;
  }

  return chain;
}

export function formatFolderBreadcrumbPath(
  folders: SubjectFolder[],
  folderId: string | null,
): string {
  const chain = getFolderBreadcrumb(folders, folderId);
  if (chain.length === 0) {
    return 'Unfiled';
  }
  return chain.map((folder) => folder.name).join(' / ');
}

export function buildFolderTree(
  folders: SubjectFolder[],
  cards: Flashcard[],
  now: Date = new Date(),
): FolderTreeNode[] {
  const childrenByParent = new Map<string | null, SubjectFolder[]>();
  const directCardsByFolder = new Map<string, Flashcard[]>();

  for (const folder of folders) {
    const parentKey = folder.parentId ?? null;
    const list = childrenByParent.get(parentKey) ?? [];
    list.push(folder);
    childrenByParent.set(parentKey, list);
  }

  for (const list of childrenByParent.values()) {
    list.sort((a, b) => a.name.localeCompare(b.name));
  }

  for (const card of cards) {
    if (!card.subjectFolderId) {
      continue;
    }
    const list = directCardsByFolder.get(card.subjectFolderId) ?? [];
    list.push(card);
    directCardsByFolder.set(card.subjectFolderId, list);
  }

  const visited = new Set<string>();

  function buildNode(folder: SubjectFolder, depth: number): FolderTreeNode {
    visited.add(folder.id);
    const childFolders = (childrenByParent.get(folder.id) ?? []).filter(
      (child) => !visited.has(child.id),
    );
    const children = childFolders.map((child) => buildNode(child, depth + 1));
    const directCards = directCardsByFolder.get(folder.id) ?? [];
    const directCardCount = directCards.length;
    const directDueCount = directCards.filter((card) => isCardDue(card, now)).length;

    const totalCardCount =
      directCardCount + children.reduce((sum, child) => sum + child.totalCardCount, 0);
    const dueCardCount =
      directDueCount + children.reduce((sum, child) => sum + child.dueCardCount, 0);

    return {
      folder,
      depth,
      children,
      directCardCount,
      totalCardCount,
      dueCardCount,
    };
  }

  const folderIds = new Set(folders.map((folder) => folder.id));
  const roots = folders
    .filter((folder) => !folder.parentId || !folderIds.has(folder.parentId))
    .sort((a, b) => a.name.localeCompare(b.name));

  return roots.map((root) => buildNode(root, 0));
}

export function parseFolderPathSegments(folderPath: string): string[] {
  return folderPath
    .split(/[/›>]/)
    .map((segment) => segment.trim())
    .filter((segment) => segment.length > 0);
}
