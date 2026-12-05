import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  FileJson,
  FolderPlus,
  Plus,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  ExternalDeckCardInput,
  ExternalDeckPayload,
  SubjectFolder,
} from '../types/flashcardTypes';
import {
  exampleExternalDeck,
  llmPromptTemplate,
  validateExternalDeckJson,
} from '../utils/deckValidator';
import { formatFolderBreadcrumbPath } from '../utils/folderTreeUtils';

interface ImportGuideViewProps {
  folders: SubjectFolder[];
  defaultFolderId: string | null;
  onCreateFolder: (name: string, parentId: string | null) => SubjectFolder | null;
  onImportCards: (
    cards: ExternalDeckCardInput[],
    targetFolderId: string | null,
    autoCreateSuggestedFolders: boolean,
  ) => { addedCount: number; createdFoldersCount: number; createdTopicsCount: number };
  onCompleteToStudy: () => void;
}

interface ReviewCardRow extends ExternalDeckCardInput {
  rowId: string;
  include: boolean;
}

export function ImportGuideView({
  folders,
  defaultFolderId,
  onCreateFolder,
  onImportCards,
  onCompleteToStudy,
}: ImportGuideViewProps) {
  const [rawJsonInput, setRawJsonInput] = useState('');
  const [copiedTarget, setCopiedTarget] = useState<'prompt' | 'example' | null>(null);

  const [parsedDeck, setParsedDeck] = useState<ExternalDeckPayload | null>(null);
  const [reviewRows, setReviewRows] = useState<ReviewCardRow[]>([]);
  const [targetFolderId, setTargetFolderId] = useState<string | null>(defaultFolderId);
  const [autoCreateSuggestedFolders, setAutoCreateSuggestedFolders] = useState(true);
  const [newFolderName, setNewFolderName] = useState('');
  const [bulkTopicInput, setBulkTopicInput] = useState('');
  const [validationIssues, setValidationIssues] = useState<
    Array<{ path: string; message: string; hint?: string }>
  >([]);
  const [importSummaryMessage, setImportSummaryMessage] = useState<string | null>(null);

  const exampleJsonString = useMemo(
    () => JSON.stringify(exampleExternalDeck, null, 2),
    [],
  );

  const copyText = async (text: string, label: 'prompt' | 'example') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedTarget(label);
      window.setTimeout(() => setCopiedTarget(null), 1800);
    } catch {
      // Clipboard API unavailable in restricted contexts
    }
  };

  const handleValidateAndPreview = (sourceText: string) => {
    setImportSummaryMessage(null);
    const result = validateExternalDeckJson(sourceText);
    if (!result.isValid || !result.deck) {
      setParsedDeck(null);
      setReviewRows([]);
      setValidationIssues(result.issues);
      return;
    }

    setValidationIssues([]);
    setParsedDeck(result.deck);
    setReviewRows(
      result.deck.cards.map((card, index) => ({
        ...card,
        suggestedSubjectFolder:
          card.suggestedSubjectFolder ?? result.deck?.suggestedSubjectFolder,
        rowId: `import-row-${index}`,
        include: true,
      })),
    );
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const content = typeof reader.result === 'string' ? reader.result : '';
      setRawJsonInput(content);
      handleValidateAndPreview(content);
    };
    reader.readAsText(file);
    event.target.value = '';
  };

  const handleCreateTargetFolder = () => {
    const trimmed = newFolderName.trim();
    if (!trimmed) {
      return;
    }
    const created = onCreateFolder(trimmed, targetFolderId);
    if (created) {
      setTargetFolderId(created.id);
    }
    setNewFolderName('');
  };

  const handleAddBulkTopic = () => {
    const trimmed = bulkTopicInput.trim();
    if (!trimmed) {
      return;
    }
    setReviewRows((prev) =>
      prev.map((row) =>
        row.include && !row.topicTags.includes(trimmed)
          ? { ...row, topicTags: [...row.topicTags, trimmed] }
          : row,
      ),
    );
    setBulkTopicInput('');
  };

  const handleCommitImport = () => {
    const selectedCards = reviewRows
      .filter((row) => row.include && row.front.trim() && row.back.trim())
      .map(({ front, back, topicTags, suggestedSubjectFolder }) => ({
        front,
        back,
        topicTags,
        suggestedSubjectFolder,
      }));

    if (selectedCards.length === 0) {
      return;
    }

    const stats = onImportCards(
      selectedCards,
      targetFolderId,
      autoCreateSuggestedFolders,
    );

    setImportSummaryMessage(
      `Imported ${stats.addedCount} cards (${stats.createdFoldersCount} new folders, ${stats.createdTopicsCount} new topic tags).`,
    );
    setParsedDeck(null);
    setReviewRows([]);
    setRawJsonInput('');
  };

  const selectedCount = reviewRows.filter((row) => row.include).length;

  return (
    <div style={{ display: 'grid', gap: '20px' }}>
      <div className="pageHeader">
        <div>
          <h1 className="pageTitle">Create & Import Deck</h1>
          <p className="pageDescription">
            Generate lecture flashcards outside the app using any LLM (Gemini, Claude, ChatGPT)
            with your PDF script, then validate, tag, and import the JSON here.
          </p>
        </div>
      </div>

      {importSummaryMessage && (
        <div
          className="successAlert"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 600 }}>
            <CheckCircle2 size={18} />
            <span>{importSummaryMessage}</span>
          </div>
          <button type="button" className="btn btnSm btnPrimary" onClick={onCompleteToStudy}>
            Study Imported Cards
          </button>
        </div>
      )}

      <div className="surfaceCard" style={{ display: 'grid', gap: '14px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Sparkles size={18} color="var(--accentPrimary)" />
          <h2 style={{ margin: 0, fontSize: '17px' }}>
            Step-by-Step External Creation Workflow
          </h2>
        </div>

        <ol
          style={{
            margin: 0,
            paddingLeft: '20px',
            display: 'grid',
            gap: '6px',
            color: 'var(--textSecondary)',
            fontSize: '13.5px',
            lineHeight: 1.55,
          }}
        >
          <li>
            Open Gemini (or any LLM), attach your university lecture PDF script or paste your
            notes, and copy the prompt template below.
          </li>
          <li>
            Verify the AI outputs JSON matching the required schema (<code>front</code>,{' '}
            <code>back</code>, <code>topicTags</code>, and optional{' '}
            <code>suggestedSubjectFolder</code>).
          </li>
          <li>
            Paste the JSON or upload the <code>.json</code> file below to validate it, adjust
            subject folders and topic tags, and commit the cards to your collection.
          </li>
        </ol>
      </div>

      <div className="twoColumnGrid">
        <div className="surfaceCard" style={{ display: 'grid', gap: '12px' }}>
          <div className="modalHeader">
            <h3 style={{ margin: 0, fontSize: '15.5px' }}>
              LLM / Gemini Prompt Template
            </h3>
            <button
              type="button"
              className="btn btnSm"
              onClick={() => copyText(llmPromptTemplate, 'prompt')}
            >
              {copiedTarget === 'prompt' ? <Check size={14} /> : <Copy size={14} />}
              {copiedTarget === 'prompt' ? 'Copied' : 'Copy Prompt'}
            </button>
          </div>
          <pre className="codeBlock" style={{ maxHeight: '300px', overflowY: 'auto' }}>
            {llmPromptTemplate}
          </pre>
        </div>

        <div className="surfaceCard" style={{ display: 'grid', gap: '12px' }}>
          <div className="modalHeader">
            <h3 style={{ margin: 0, fontSize: '15.5px' }}>
              JSON Schema & Example Deck
            </h3>
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                type="button"
                className="btn btnSm"
                onClick={() => {
                  setRawJsonInput(exampleJsonString);
                  handleValidateAndPreview(exampleJsonString);
                }}
              >
                Load Example
              </button>
              <button
                type="button"
                className="btn btnSm"
                onClick={() => copyText(exampleJsonString, 'example')}
              >
                {copiedTarget === 'example' ? <Check size={14} /> : <Copy size={14} />}
                {copiedTarget === 'example' ? 'Copied' : 'Copy JSON'}
              </button>
            </div>
          </div>
          <pre className="codeBlock" style={{ maxHeight: '300px', overflowY: 'auto' }}>
            {exampleJsonString}
          </pre>
        </div>
      </div>

      <div className="surfaceCard" style={{ display: 'grid', gap: '14px' }}>
        <div className="modalHeader" style={{ flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <FileJson size={18} color="var(--accentPrimary)" />
            <h2 style={{ margin: 0, fontSize: '17px' }}>Upload or Paste Deck JSON</h2>
          </div>

          <label className="btn btnSm" style={{ cursor: 'pointer' }}>
            <Upload size={14} />
            Upload .json File
            <input
              type="file"
              accept=".json,application/json"
              style={{ display: 'none' }}
              onChange={handleFileUpload}
            />
          </label>
        </div>

        <textarea
          className="textareaField monoTextarea"
          rows={9}
          placeholder='Paste your generated JSON deck here (starts with { "schemaVersion": 1, "cards": [ ... ] })'
          value={rawJsonInput}
          onChange={(event) => setRawJsonInput(event.target.value)}
        />

        <div className="headerActions">
          <button
            type="button"
            className="btn btnPrimary"
            disabled={!rawJsonInput.trim()}
            onClick={() => handleValidateAndPreview(rawJsonInput)}
          >
            Validate & Review Cards
          </button>
          {rawJsonInput && (
            <button
              type="button"
              className="btn"
              onClick={() => {
                setRawJsonInput('');
                setParsedDeck(null);
                setReviewRows([]);
                setValidationIssues([]);
              }}
            >
              Clear
            </button>
          )}
        </div>

        {validationIssues.length > 0 && (
          <div className="errorAlert">
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700 }}>
              <AlertTriangle size={17} />
              <span>
                Found {validationIssues.length}{' '}
                {validationIssues.length === 1 ? 'issue' : 'issues'} in deck JSON:
              </span>
            </div>
            <ul style={{ margin: 0, paddingLeft: '18px', display: 'grid', gap: '6px' }}>
              {validationIssues.map((issue, idx) => (
                <li key={`${issue.path}-${idx}`} style={{ fontSize: '13px' }}>
                  <code>{issue.path}</code>: {issue.message}
                  {issue.hint && (
                    <div style={{ opacity: 0.9, marginTop: '2px' }}>Hint: {issue.hint}</div>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {parsedDeck && (
        <div className="surfaceCard" style={{ display: 'grid', gap: '16px' }}>
          <div className="modalHeader" style={{ flexWrap: 'wrap' }}>
            <div>
              <h2 style={{ margin: 0, fontSize: '18px' }}>
                Review & Adjust Before Import ({selectedCount} selected)
              </h2>
              {parsedDeck.deckTitle && (
                <p style={{ margin: '4px 0 0', fontSize: '13px', color: 'var(--textSecondary)' }}>
                  Deck: {parsedDeck.deckTitle}
                </p>
              )}
            </div>

            <button
              type="button"
              className="btn btnPrimary"
              disabled={selectedCount === 0}
              onClick={handleCommitImport}
            >
              <CheckCircle2 size={15} />
              Add {selectedCount} {selectedCount === 1 ? 'Card' : 'Cards'} to Collection
            </button>
          </div>

          <div className="filterGrid">
            <div>
              <label className="fieldLabel" htmlFor="importTargetFolder">
                Target Base Subject Folder
              </label>
              <select
                id="importTargetFolder"
                className="selectField"
                value={targetFolderId ?? ''}
                onChange={(event) =>
                  setTargetFolderId(event.target.value ? event.target.value : null)
                }
              >
                <option value="">Top-level / Unfiled</option>
                {folders
                  .slice()
                  .sort((a, b) =>
                    formatFolderBreadcrumbPath(folders, a.id).localeCompare(
                      formatFolderBreadcrumbPath(folders, b.id),
                    ),
                  )
                  .map((folder) => (
                    <option key={folder.id} value={folder.id}>
                      {formatFolderBreadcrumbPath(folders, folder.id)}
                    </option>
                  ))}
              </select>
            </div>

            <div>
              <label className="fieldLabel" htmlFor="importNewFolderInput">
                Or Create New Target Folder
              </label>
              <div style={{ display: 'flex', gap: '8px' }}>
                <input
                  id="importNewFolderInput"
                  className="inputField"
                  type="text"
                  placeholder="New folder name..."
                  value={newFolderName}
                  onChange={(event) => setNewFolderName(event.target.value)}
                />
                <button
                  type="button"
                  className="btn"
                  disabled={!newFolderName.trim()}
                  onClick={handleCreateTargetFolder}
                >
                  <FolderPlus size={14} />
                  Create
                </button>
              </div>
            </div>

            <div>
              <label className="fieldLabel" htmlFor="importBulkTopicInput">
                Add Topic Tag to All Selected
              </label>
              <div style={{ display: 'flex', gap: '8px' }}>
                <input
                  id="importBulkTopicInput"
                  className="inputField"
                  type="text"
                  placeholder="e.g., exam-2"
                  value={bulkTopicInput}
                  onChange={(event) => setBulkTopicInput(event.target.value)}
                />
                <button
                  type="button"
                  className="btn"
                  disabled={!bulkTopicInput.trim()}
                  onClick={handleAddBulkTopic}
                >
                  <Plus size={14} />
                  Apply
                </button>
              </div>
            </div>
          </div>

          <label
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              fontSize: '13.5px',
              cursor: 'pointer',
            }}
          >
            <input
              type="checkbox"
              checked={autoCreateSuggestedFolders}
              onChange={(event) => setAutoCreateSuggestedFolders(event.target.checked)}
            />
            Automatically create nested subfolders from each card&apos;s{' '}
            <code>suggestedSubjectFolder</code> (e.g.,{' '}
            <code>{parsedDeck.suggestedSubjectFolder ?? 'Course / Module'}</code>)
          </label>

          <div className="cardsTableList">
            {reviewRows.map((row, index) => (
              <div
                key={row.rowId}
                className="cardBrowserItem"
                style={{ opacity: row.include ? 1 : 0.5 }}
              >
                <div className="cardBrowserMain" style={{ gap: '10px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <input
                      type="checkbox"
                      checked={row.include}
                      onChange={(event) =>
                        setReviewRows((prev) =>
                          prev.map((item) =>
                            item.rowId === row.rowId
                              ? { ...item, include: event.target.checked }
                              : item,
                          ),
                        )
                      }
                    />
                    <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--textMuted)' }}>
                      CARD #{index + 1}
                    </span>
                    {row.suggestedSubjectFolder && (
                      <span className="countBadge">{row.suggestedSubjectFolder}</span>
                    )}
                  </div>

                  <input
                    className="inputField"
                    value={row.front}
                    onChange={(event) =>
                      setReviewRows((prev) =>
                        prev.map((item) =>
                          item.rowId === row.rowId
                            ? { ...item, front: event.target.value }
                            : item,
                        ),
                      )
                    }
                  />

                  <textarea
                    className="textareaField"
                    rows={3}
                    value={row.back}
                    onChange={(event) =>
                      setReviewRows((prev) =>
                        prev.map((item) =>
                          item.rowId === row.rowId
                            ? { ...item, back: event.target.value }
                            : item,
                        ),
                      )
                    }
                  />

                  <div>
                    <label className="fieldLabel">Topic Tags (comma-separated)</label>
                    <input
                      className="inputField"
                      value={row.topicTags.join(', ')}
                      onChange={(event) => {
                        const tags = event.target.value
                          .split(',')
                          .map((tag) => tag.trim())
                          .filter((tag) => tag.length > 0);
                        setReviewRows((prev) =>
                          prev.map((item) =>
                            item.rowId === row.rowId ? { ...item, topicTags: tags } : item,
                          ),
                        );
                      }}
                    />
                  </div>
                </div>

                <button
                  type="button"
                  className="btn btnSm btnDanger"
                  title="Remove from import"
                  onClick={() =>
                    setReviewRows((prev) => prev.filter((item) => item.rowId !== row.rowId))
                  }
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
