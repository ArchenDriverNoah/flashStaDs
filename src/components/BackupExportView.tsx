import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  RotateCcw,
  Share2,
  Upload,
} from 'lucide-react';
import type {
  FlashcardCollectionState,
  SubjectFolder,
} from '../types/flashcardTypes';
import {
  buildCollectionBackupPayload,
  buildExternalDeckExport,
  downloadJsonFile,
  validateCollectionBackupJson,
} from '../utils/deckExportUtils';
import {
  formatFolderBreadcrumbPath,
  getDescendantFolderIds,
} from '../utils/folderTreeUtils';

interface BackupExportViewProps {
  collection: FlashcardCollectionState;
  onRestoreBackup: (
    backup: FlashcardCollectionState,
    mode: 'replace' | 'merge',
  ) => void;
  onResetToStarter: () => void;
}

export function BackupExportView({
  collection,
  onRestoreBackup,
  onResetToStarter,
}: BackupExportViewProps) {
  const [shareFolderId, setShareFolderId] = useState<string>('');
  const [restoreJsonInput, setRestoreJsonInput] = useState('');
  const [restoreMode, setRestoreMode] = useState<'merge' | 'replace'>('merge');
  const [statusBanner, setStatusBanner] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const handleDownloadFullBackup = () => {
    const payload = buildCollectionBackupPayload(collection);
    const dateStamp = new Date().toISOString().slice(0, 10);
    downloadJsonFile(`flashstads-backup-${dateStamp}.json`, payload);
    setStatusBanner({
      type: 'success',
      text: `Exported full backup (${collection.cards.length} cards, ${collection.folders.length} folders, ${collection.reviewLogs.length} review logs).`,
    });
  };

  const handleDownloadShareableDeck = () => {
    const allowedFolders = shareFolderId
      ? getDescendantFolderIds(collection.folders, shareFolderId)
      : null;

    const cardsToShare = allowedFolders
      ? collection.cards.filter(
          (card) => card.subjectFolderId && allowedFolders.has(card.subjectFolderId),
        )
      : collection.cards;

    const folderPath = shareFolderId
      ? formatFolderBreadcrumbPath(collection.folders, shareFolderId)
      : 'All Subjects';

    const payload = buildExternalDeckExport(
      cardsToShare,
      collection.folders,
      collection.topics,
      `${folderPath} — Shared Lecture Deck`,
      shareFolderId ? folderPath : undefined,
    );

    downloadJsonFile('flashstads-shared-deck.json', payload);
    setStatusBanner({
      type: 'success',
      text: `Exported shareable deck JSON with ${cardsToShare.length} cards (without personal review logs).`,
    });
  };

  const handleBackupFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      setRestoreJsonInput(content);
    };
    reader.readAsText(file);
    event.target.value = '';
  };

  const handleApplyRestore = () => {
    const validation = validateCollectionBackupJson(restoreJsonInput);
    if (!validation.isValid || !validation.data) {
      setStatusBanner({
        type: 'error',
        text: validation.errorMessage ?? 'Invalid backup JSON.',
      });
      return;
    }

    onRestoreBackup(validation.data, restoreMode);
    setStatusBanner({
      type: 'success',
      text:
        restoreMode === 'replace'
          ? `Replaced collection with backup (${validation.data.cards.length} cards).`
          : `Merged backup into collection (${validation.data.cards.length} cards inspected).`,
    });
    setRestoreJsonInput('');
  };

  return (
    <div className="viewStack">
      <div className="pageHeader">
        <div>
          <h1 className="pageTitle">Backup, Restore & Share</h1>
          <p className="pageDescription">
            All folders, topics, flashcards, FSRS scheduling states, and review logs persist
            locally in IndexedDB + localStorage. Export JSON files anytime for backup or
            sharing.
          </p>
        </div>
      </div>

      {statusBanner && (
        <div
          className={statusBanner.type === 'success' ? 'successAlert' : 'errorAlert'}
          style={{ display: 'flex', alignItems: 'center', gap: '8px' }}
        >
          {statusBanner.type === 'success' ? (
            <CheckCircle2 size={17} />
          ) : (
            <AlertTriangle size={17} />
          )}
          <span>{statusBanner.text}</span>
        </div>
      )}

      <div className="twoColumnGrid">
        <div className="surfaceCard surfaceCardStack">
          <div>
            <span className="eyebrow">Local Archive</span>
            <h2 className="sectionHeading" style={{ marginTop: '4px' }}>
              Full Collection Backup
            </h2>
          </div>
          <p
            className="tabularNums"
            style={{ margin: 0, color: 'var(--textSecondary)', fontSize: '0.9rem', lineHeight: 1.6 }}
          >
            Includes all {collection.folders.length} folders, {collection.topics.length} topic
            tags, {collection.cards.length} cards (with FSRS stability/difficulty/due state),
            and {collection.reviewLogs.length} review log entries.
          </p>
          <div>
            <button
              type="button"
              className="btn btnPrimary"
              onClick={handleDownloadFullBackup}
            >
              <Download size={15} />
              Download Full Backup (.json)
            </button>
          </div>
        </div>

        <div className="surfaceCard surfaceCardStack">
          <div>
            <span className="eyebrow">Collaboration</span>
            <h2 className="sectionHeading" style={{ marginTop: '4px' }}>
              Share Deck with Classmates
            </h2>
          </div>
          <p style={{ margin: 0, color: 'var(--textSecondary)', fontSize: '0.9rem', lineHeight: 1.6 }}>
            Exports a clean external-deck JSON (front, back, topicTags, suggestedSubjectFolder)
            without your personal FSRS review history so others can import it directly.
          </p>

          <div>
            <label className="fieldLabel" htmlFor="shareFolderSelect">
              Subject Folder to Share
            </label>
            <select
              id="shareFolderSelect"
              className="selectField"
              value={shareFolderId}
              onChange={(event) => setShareFolderId(event.target.value)}
            >
              <option value="">Entire Collection</option>
              {collection.folders.map((folder: SubjectFolder) => (
                <option key={folder.id} value={folder.id}>
                  {formatFolderBreadcrumbPath(collection.folders, folder.id)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <button type="button" className="btn" onClick={handleDownloadShareableDeck}>
              <Share2 size={15} />
              Export Shareable Deck (.json)
            </button>
          </div>
        </div>
      </div>

      <div className="surfaceCard surfaceCardStack">
        <div className="modalHeader" style={{ flexWrap: 'wrap' }}>
          <div>
            <span className="eyebrow">Recovery</span>
            <h2 className="sectionHeading" style={{ marginTop: '4px' }}>
              Restore or Merge Backup JSON
            </h2>
          </div>
          <label className="btn btnSm" style={{ cursor: 'pointer' }}>
            <Upload size={14} />
            Load Backup File
            <input
              type="file"
              accept=".json,application/json"
              style={{ display: 'none' }}
              onChange={handleBackupFileUpload}
            />
          </label>
        </div>

        <div className="statusPillsRow">
          <button
            type="button"
            className={`statusPill ${restoreMode === 'merge' ? 'statusPillActive' : ''}`}
            onClick={() => setRestoreMode('merge')}
          >
            Merge new items into existing collection
          </button>
          <button
            type="button"
            className={`statusPill ${restoreMode === 'replace' ? 'statusPillActive' : ''}`}
            onClick={() => setRestoreMode('replace')}
          >
            Replace entire collection
          </button>
        </div>

        <textarea
          className="textareaField monoTextarea"
          rows={7}
          placeholder="Paste a previously exported flashStaDs full backup JSON here..."
          value={restoreJsonInput}
          onChange={(event) => setRestoreJsonInput(event.target.value)}
        />

        <div className="headerActions" style={{ justifyContent: 'space-between' }}>
          <button
            type="button"
            className="btn btnPrimary"
            disabled={!restoreJsonInput.trim()}
            onClick={handleApplyRestore}
          >
            Restore Collection Backup
          </button>

          <button
            type="button"
            className="btn btnDanger"
            onClick={() => {
              onResetToStarter();
              setStatusBanner({
                type: 'success',
                text: 'Collection reset to starter university sample cards.',
              });
            }}
          >
            <RotateCcw size={14} />
            Reset to Starter Sample Deck
          </button>
        </div>
      </div>
    </div>
  );
}
