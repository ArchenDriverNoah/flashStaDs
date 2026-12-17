import {
  BookOpen,
  Database,
  FilePlus2,
  Layers,
  Moon,
  Sun,
  Tag,
} from 'lucide-react';
import { appConfig } from '../config/appConfig';
import type {
  AppView,
  FolderTreeNode,
  SubjectFolder,
} from '../types/flashcardTypes';
import { FolderTree } from './FolderTree';

interface SidebarProps {
  activeView: AppView;
  onSelectView: (view: AppView) => void;
  treeNodes: FolderTreeNode[];
  allFolders: SubjectFolder[];
  selectedFolderId: string | null;
  totalCardCount: number;
  totalDueCount: number;
  topicCount: number;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onSelectFolder: (folderId: string | null) => void;
  onCreateFolder: (name: string, parentId: string | null) => void;
  onRenameFolder: (folderId: string, newName: string, newParentId?: string | null) => void;
  onDeleteFolder: (folderId: string, deleteContainedCards: boolean) => void;
  onOpenTopicManager: () => void;
}

const navItems: Array<{
  view: AppView;
  label: string;
  icon: typeof BookOpen;
}> = [
  { view: 'study', label: 'Study & Filter', icon: BookOpen },
  { view: 'browse', label: 'Card Browser', icon: Layers },
  { view: 'import', label: 'Create & Import Deck', icon: FilePlus2 },
  { view: 'backup', label: 'Backup & Export', icon: Database },
];

export function Sidebar({
  activeView,
  onSelectView,
  treeNodes,
  allFolders,
  selectedFolderId,
  totalCardCount,
  totalDueCount,
  topicCount,
  theme,
  onToggleTheme,
  onSelectFolder,
  onCreateFolder,
  onRenameFolder,
  onDeleteFolder,
  onOpenTopicManager,
}: SidebarProps) {
  return (
    <aside className="sidebarPanel">
      <div className="brandRow">
        <div className="brandIdentity">
          <div className="brandTitleLine">
            <span className="brandStatusDot" aria-hidden="true" />
            <h1 className="brandTitle">{appConfig.appName}</h1>
          </div>
          <p className="brandSubtitle">FSRS Lecture Flashcards</p>
        </div>

        <button
          type="button"
          className="themeTogglePill"
          title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          onClick={onToggleTheme}
        >
          {theme === 'dark' ? <Sun size={13} /> : <Moon size={13} />}
          <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
        </button>
      </div>

      <nav className="navList" aria-label="Primary navigation">
        {navItems.map((item) => {
          const IconComponent = item.icon;
          const isActive = activeView === item.view;
          return (
            <button
              key={item.view}
              type="button"
              className={`navButton ${isActive ? 'navButtonActive' : ''}`}
              onClick={() => onSelectView(item.view)}
            >
              <IconComponent size={16} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <FolderTree
        treeNodes={treeNodes}
        allFolders={allFolders}
        selectedFolderId={selectedFolderId}
        totalCardCount={totalCardCount}
        totalDueCount={totalDueCount}
        onSelectFolder={onSelectFolder}
        onCreateFolder={onCreateFolder}
        onRenameFolder={onRenameFolder}
        onDeleteFolder={onDeleteFolder}
      />

      <div className="sidebarSection">
        <div className="sidebarSectionHeader">
          <span>Topics</span>
          <span className="countBadge">{topicCount}</span>
        </div>

        <button type="button" className="navButton" onClick={onOpenTopicManager}>
          <Tag size={15} />
          <span>Manage Topic Tags</span>
        </button>
      </div>
    </aside>
  );
}
