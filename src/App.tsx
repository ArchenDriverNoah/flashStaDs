import { useEffect, useMemo, useState } from 'react';
import { BackupExportView } from './components/BackupExportView';
import { CardBrowserView } from './components/CardBrowserView';
import { CardEditModal } from './components/CardEditModal';
import { ImportGuideView } from './components/ImportGuideView';
import { Sidebar } from './components/Sidebar';
import { StudySessionView } from './components/StudySessionView';
import { TopicManagerModal } from './components/TopicManagerModal';
import { appConfig } from './config/appConfig';
import { useFlashcardStore, type CardDraftInput } from './hooks/useFlashcardStore';
import type {
  AppView,
  Flashcard,
  StudyFilterState,
} from './types/flashcardTypes';
import { buildFolderTree, isCardDue } from './utils/folderTreeUtils';

const initialFilterState: StudyFilterState = {
  subjectFolderId: null,
  includeSubfolders: true,
  topicIds: [],
  topicMatchMode: 'any',
  status: 'all',
  searchQuery: '',
};

export function App() {
  const {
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
  } = useFlashcardStore();

  const [activeView, setActiveView] = useState<AppView>('study');
  const [filter, setFilter] = useState<StudyFilterState>(initialFilterState);
  const [isTopicManagerOpen, setIsTopicManagerOpen] = useState(false);
  const [editingModalState, setEditingModalState] = useState<{
    isOpen: boolean;
    card: Flashcard | null;
  }>({ isOpen: false, card: null });

  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    try {
      const saved = localStorage.getItem(`${appConfig.storageKeyPrefix}Theme`);
      return saved === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });

  useEffect(() => {
    document.title = `${appConfig.appName} — Lecture Flashcard Studio`;
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem(`${appConfig.storageKeyPrefix}Theme`, theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  const folderTreeNodes = useMemo(
    () => buildFolderTree(collection.folders, collection.cards),
    [collection.folders, collection.cards],
  );

  const totalDueCount = useMemo(
    () => collection.cards.filter((card) => isCardDue(card)).length,
    [collection.cards],
  );

  const handleSelectFolderFromSidebar = (folderId: string | null) => {
    setFilter((prev) => ({
      ...prev,
      subjectFolderId: folderId,
    }));
    if (activeView === 'import' || activeView === 'backup') {
      setActiveView('study');
    }
  };

  const handleSaveCard = (draft: CardDraftInput, existingCardId?: string) => {
    if (existingCardId) {
      updateCard(existingCardId, draft);
    } else {
      createCard(draft);
    }
  };

  if (!isLoaded) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'grid',
          placeItems: 'center',
          color: 'var(--textSecondary)',
        }}
      >
        Loading flashcard collection...
      </div>
    );
  }

  return (
    <div className="appShell">
      <Sidebar
        activeView={activeView}
        onSelectView={setActiveView}
        treeNodes={folderTreeNodes}
        allFolders={collection.folders}
        selectedFolderId={filter.subjectFolderId}
        totalCardCount={collection.cards.length}
        totalDueCount={totalDueCount}
        topicCount={collection.topics.length}
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        onSelectFolder={handleSelectFolderFromSidebar}
        onCreateFolder={createFolder}
        onRenameFolder={renameFolder}
        onDeleteFolder={deleteFolder}
        onOpenTopicManager={() => setIsTopicManagerOpen(true)}
      />

      <main className="mainContent">
        {activeView === 'study' && (
          <StudySessionView
            cards={collection.cards}
            folders={collection.folders}
            topics={collection.topics}
            filter={filter}
            onChangeFilter={setFilter}
            onOpenTopicManager={() => setIsTopicManagerOpen(true)}
            onRecordReview={recordCardReview}
            onEditCard={(card) => setEditingModalState({ isOpen: true, card })}
            onNavigateToImport={() => setActiveView('import')}
          />
        )}

        {activeView === 'browse' && (
          <CardBrowserView
            cards={collection.cards}
            folders={collection.folders}
            topics={collection.topics}
            filter={filter}
            onChangeFilter={setFilter}
            onOpenTopicManager={() => setIsTopicManagerOpen(true)}
            onCreateCard={() => setEditingModalState({ isOpen: true, card: null })}
            onEditCard={(card) => setEditingModalState({ isOpen: true, card })}
            onDeleteCard={deleteCard}
          />
        )}

        {activeView === 'import' && (
          <ImportGuideView
            folders={collection.folders}
            defaultFolderId={filter.subjectFolderId}
            onCreateFolder={createFolder}
            onImportCards={importExternalCards}
            onCompleteToStudy={() => setActiveView('study')}
          />
        )}

        {activeView === 'backup' && (
          <BackupExportView
            collection={collection}
            onRestoreBackup={restoreCollectionBackup}
            onResetToStarter={resetToStarterCollection}
          />
        )}
      </main>

      {isTopicManagerOpen && (
        <TopicManagerModal
          topics={collection.topics}
          cards={collection.cards}
          onCreateTopic={createTopic}
          onRenameTopic={renameTopic}
          onDeleteTopic={deleteTopic}
          onClose={() => setIsTopicManagerOpen(false)}
        />
      )}

      {editingModalState.isOpen && (
        <CardEditModal
          card={editingModalState.card}
          defaultFolderId={filter.subjectFolderId}
          folders={collection.folders}
          topics={collection.topics}
          onCreateTopic={createTopic}
          onSave={handleSaveCard}
          onClose={() => setEditingModalState({ isOpen: false, card: null })}
        />
      )}
    </div>
  );
}
export default App;
