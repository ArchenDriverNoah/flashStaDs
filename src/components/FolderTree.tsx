import { useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Folder,
  FolderPlus,
  Pencil,
  Trash2,
  X,
} from 'lucide-react';
import type { FolderTreeNode, SubjectFolder } from '../types/flashcardTypes';
import { formatFolderBreadcrumbPath, isDescendantFolder } from '../utils/folderTreeUtils';

interface FolderTreeProps {
  treeNodes: FolderTreeNode[];
  allFolders: SubjectFolder[];
  selectedFolderId: string | null;
  totalCardCount: number;
  totalDueCount: number;
  onSelectFolder: (folderId: string | null) => void;
  onCreateFolder: (name: string, parentId: string | null) => void;
  onRenameFolder: (folderId: string, newName: string, newParentId?: string | null) => void;
  onDeleteFolder: (folderId: string, deleteContainedCards: boolean) => void;
}

interface FolderEditorState {
  mode: 'create' | 'edit';
  folderId?: string;
  name: string;
  parentId: string | null;
}

interface FolderDeleteState {
  folder: SubjectFolder;
  affectedCardCount: number;
}

export function FolderTree({
  treeNodes,
  allFolders,
  selectedFolderId,
  totalCardCount,
  totalDueCount,
  onSelectFolder,
  onCreateFolder,
  onRenameFolder,
  onDeleteFolder,
}: FolderTreeProps) {
  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(() => new Set());
  const [editorState, setEditorState] = useState<FolderEditorState | null>(null);
  const [deleteState, setDeleteState] = useState<FolderDeleteState | null>(null);
  const [deleteContainedCards, setDeleteContainedCards] = useState(false);

  const toggleExpand = (folderId: string) => {
    setCollapsedIds((prev) => {
      const next = new Set(prev);
      if (next.has(folderId)) {
        next.delete(folderId);
      } else {
        next.add(folderId);
      }
      return next;
    });
  };

  const openCreateModal = (parentId: string | null) => {
    setEditorState({
      mode: 'create',
      name: '',
      parentId,
    });
  };

  const openEditModal = (folder: SubjectFolder) => {
    setEditorState({
      mode: 'edit',
      folderId: folder.id,
      name: folder.name,
      parentId: folder.parentId,
    });
  };

  const handleSaveEditor = (event: React.FormEvent) => {
    event.preventDefault();
    if (!editorState || !editorState.name.trim()) {
      return;
    }
    if (editorState.mode === 'create') {
      onCreateFolder(editorState.name, editorState.parentId);
    } else if (editorState.folderId) {
      onRenameFolder(editorState.folderId, editorState.name, editorState.parentId);
    }
    setEditorState(null);
  };

  const handleConfirmDelete = () => {
    if (!deleteState) {
      return;
    }
    if (selectedFolderId === deleteState.folder.id) {
      onSelectFolder(deleteState.folder.parentId);
    }
    onDeleteFolder(deleteState.folder.id, deleteContainedCards);
    setDeleteState(null);
    setDeleteContainedCards(false);
  };

  const renderNode = (node: FolderTreeNode) => {
    const isCollapsed = collapsedIds.has(node.folder.id);
    const hasChildren = node.children.length > 0;
    const isSelected = selectedFolderId === node.folder.id;

    return (
      <div key={node.folder.id}>
        <div
          className={`folderRow ${isSelected ? 'folderRowActive' : ''}`}
          style={{ paddingLeft: `${8 + node.depth * 14}px` }}
          onClick={() => onSelectFolder(node.folder.id)}
          role="button"
          tabIndex={0}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault();
              onSelectFolder(node.folder.id);
            }
          }}
        >
          {hasChildren ? (
            <button
              type="button"
              className="iconActionBtn"
              aria-label={isCollapsed ? 'Expand folder' : 'Collapse folder'}
              onClick={(event) => {
                event.stopPropagation();
                toggleExpand(node.folder.id);
              }}
            >
              {isCollapsed ? <ChevronRight size={14} /> : <ChevronDown size={14} />}
            </button>
          ) : (
            <span style={{ width: '22px', display: 'inline-block', flexShrink: 0 }} />
          )}

          <span
            className="folderColorDot"
            style={{ backgroundColor: node.folder.color }}
          />
          <span className="folderNameText" title={node.folder.name}>
            {node.folder.name}
          </span>

          <div className="folderRowActions">
            <button
              type="button"
              className="iconActionBtn"
              title="Add subfolder"
              onClick={(event) => {
                event.stopPropagation();
                openCreateModal(node.folder.id);
              }}
            >
              <FolderPlus size={13} />
            </button>
            <button
              type="button"
              className="iconActionBtn"
              title="Rename or move folder"
              onClick={(event) => {
                event.stopPropagation();
                openEditModal(node.folder);
              }}
            >
              <Pencil size={13} />
            </button>
            <button
              type="button"
              className="iconActionBtn"
              title="Delete folder"
              onClick={(event) => {
                event.stopPropagation();
                setDeleteContainedCards(false);
                setDeleteState({
                  folder: node.folder,
                  affectedCardCount: node.totalCardCount,
                });
              }}
            >
              <Trash2 size={13} />
            </button>
          </div>

          <span className={`countBadge ${node.dueCardCount > 0 ? 'countBadgeDue' : ''}`}>
            {node.dueCardCount}/{node.totalCardCount}
          </span>
        </div>

        {hasChildren && !isCollapsed && (
          <div>{node.children.map((childNode) => renderNode(childNode))}</div>
        )}
      </div>
    );
  };

  return (
    <div className="sidebarSection">
      <div className="sidebarSectionHeader">
        <span>Subject Folders</span>
        <button
          type="button"
          className="iconActionBtn"
          title="Create top-level subject folder"
          onClick={() => openCreateModal(null)}
        >
          <FolderPlus size={15} />
        </button>
      </div>

      <div className="folderTreeList">
        <div
          className={`folderRow ${selectedFolderId === null ? 'folderRowActive' : ''}`}
          onClick={() => onSelectFolder(null)}
          role="button"
          tabIndex={0}
          onKeyDown={(event) => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault();
              onSelectFolder(null);
            }
          }}
        >
          <Folder size={14} />
          <span className="folderNameText">All Subjects</span>
          <span className={`countBadge ${totalDueCount > 0 ? 'countBadgeDue' : ''}`}>
            {totalDueCount}/{totalCardCount}
          </span>
        </div>

        {treeNodes.map((node) => renderNode(node))}
      </div>

      {editorState && (
        <div className="modalBackdrop" onClick={() => setEditorState(null)}>
          <div className="modalDialog" onClick={(event) => event.stopPropagation()}>
            <div className="modalHeader">
              <h3 className="modalTitle">
                {editorState.mode === 'create'
                  ? 'New Subject Folder'
                  : 'Rename / Move Subject Folder'}
              </h3>
              <button
                type="button"
                className="iconActionBtn"
                onClick={() => setEditorState(null)}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveEditor} style={{ display: 'grid', gap: '14px' }}>
              <div>
                <label className="fieldLabel" htmlFor="folderNameInput">
                  Folder Name
                </label>
                <input
                  id="folderNameInput"
                  className="inputField"
                  type="text"
                  autoFocus
                  placeholder="e.g., Linear Algebra or Lecture 05"
                  value={editorState.name}
                  onChange={(event) =>
                    setEditorState((prev) =>
                      prev ? { ...prev, name: event.target.value } : null,
                    )
                  }
                />
              </div>

              <div>
                <label className="fieldLabel" htmlFor="parentFolderSelect">
                  Parent Subject Folder
                </label>
                <select
                  id="parentFolderSelect"
                  className="selectField"
                  value={editorState.parentId ?? ''}
                  onChange={(event) =>
                    setEditorState((prev) =>
                      prev
                        ? {
                            ...prev,
                            parentId: event.target.value ? event.target.value : null,
                          }
                        : null,
                    )
                  }
                >
                  <option value="">Top-level (Root)</option>
                  {allFolders
                    .filter((candidate) => {
                      if (!editorState.folderId) {
                        return true;
                      }
                      return (
                        candidate.id !== editorState.folderId &&
                        !isDescendantFolder(allFolders, candidate.id, editorState.folderId)
                      );
                    })
                    .map((folder) => (
                      <option key={folder.id} value={folder.id}>
                        {formatFolderBreadcrumbPath(allFolders, folder.id)}
                      </option>
                    ))}
                </select>
              </div>

              <div className="headerActions" style={{ justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  className="btn"
                  onClick={() => setEditorState(null)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btnPrimary"
                  disabled={!editorState.name.trim()}
                >
                  {editorState.mode === 'create' ? 'Create Folder' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {deleteState && (
        <div className="modalBackdrop" onClick={() => setDeleteState(null)}>
          <div className="modalDialog" onClick={(event) => event.stopPropagation()}>
            <div className="modalHeader">
              <h3 className="modalTitle">Delete "{deleteState.folder.name}"?</h3>
              <button
                type="button"
                className="iconActionBtn"
                onClick={() => setDeleteState(null)}
              >
                <X size={18} />
              </button>
            </div>

            <p style={{ margin: 0, color: 'var(--textSecondary)', lineHeight: 1.55 }}>
              This folder and any nested subfolders contain{' '}
              <strong>{deleteState.affectedCardCount}</strong>{' '}
              {deleteState.affectedCardCount === 1 ? 'card' : 'cards'}. Choose how to handle
              contained cards:
            </p>

            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                cursor: 'pointer',
                fontSize: '13.5px',
              }}
            >
              <input
                type="checkbox"
                checked={deleteContainedCards}
                onChange={(event) => setDeleteContainedCards(event.target.checked)}
              />
              Also permanently delete cards inside this folder (otherwise move them to parent /
              Unfiled)
            </label>

            <div className="headerActions" style={{ justifyContent: 'flex-end' }}>
              <button type="button" className="btn" onClick={() => setDeleteState(null)}>
                Cancel
              </button>
              <button type="button" className="btn btnDanger" onClick={handleConfirmDelete}>
                Delete Folder
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
