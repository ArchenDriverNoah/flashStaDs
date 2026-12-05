import { useState } from 'react';
import { Plus, RotateCcw, X } from 'lucide-react';
import type { CardDraftInput } from '../hooks/useFlashcardStore';
import type { Flashcard, SubjectFolder, TopicTag } from '../types/flashcardTypes';
import { formatFolderBreadcrumbPath } from '../utils/folderTreeUtils';

interface CardEditModalProps {
  card: Flashcard | null;
  defaultFolderId: string | null;
  folders: SubjectFolder[];
  topics: TopicTag[];
  onCreateTopic: (name: string) => TopicTag | null;
  onSave: (draft: CardDraftInput, existingCardId?: string) => void;
  onClose: () => void;
}

export function CardEditModal({
  card,
  defaultFolderId,
  folders,
  topics,
  onCreateTopic,
  onSave,
  onClose,
}: CardEditModalProps) {
  const [front, setFront] = useState(card?.front ?? '');
  const [back, setBack] = useState(card?.back ?? '');
  const [subjectFolderId, setSubjectFolderId] = useState<string | null>(
    card ? card.subjectFolderId : defaultFolderId,
  );
  const [topicIds, setTopicIds] = useState<string[]>(card?.topicIds ?? []);
  const [newTopicInput, setNewTopicInput] = useState('');
  const [resetScheduling, setResetScheduling] = useState(false);

  const toggleTopicId = (topicId: string) => {
    setTopicIds((prev) =>
      prev.includes(topicId) ? prev.filter((id) => id !== topicId) : [...prev, topicId],
    );
  };

  const handleAddInlineTopic = () => {
    const trimmed = newTopicInput.trim();
    if (!trimmed) {
      return;
    }
    const created = onCreateTopic(trimmed);
    if (created) {
      setTopicIds((prev) => (prev.includes(created.id) ? prev : [...prev, created.id]));
    }
    setNewTopicInput('');
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!front.trim() || !back.trim()) {
      return;
    }
    onSave(
      {
        front,
        back,
        subjectFolderId,
        topicIds,
        resetScheduling,
      },
      card?.id,
    );
    onClose();
  };

  return (
    <div className="modalBackdrop" onClick={onClose}>
      <div className="modalDialog" onClick={(event) => event.stopPropagation()}>
        <div className="modalHeader">
          <h3 className="modalTitle">{card ? 'Edit Flashcard' : 'Create Flashcard'}</h3>
          <button type="button" className="iconActionBtn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '14px' }}>
          <div>
            <label className="fieldLabel" htmlFor="cardFrontInput">
              Front (Term / Lecture Concept / Question)
            </label>
            <textarea
              id="cardFrontInput"
              className="textareaField"
              autoFocus
              rows={3}
              placeholder="e.g., Central Limit Theorem (CLT)"
              value={front}
              onChange={(event) => setFront(event.target.value)}
            />
          </div>

          <div>
            <label className="fieldLabel" htmlFor="cardBackInput">
              Back (Definition / Explanation / Formula)
            </label>
            <textarea
              id="cardBackInput"
              className="textareaField"
              rows={5}
              placeholder="Write the clear, exam-ready definition or explanation..."
              value={back}
              onChange={(event) => setBack(event.target.value)}
            />
          </div>

          <div>
            <label className="fieldLabel" htmlFor="cardFolderSelect">
              Subject Folder
            </label>
            <select
              id="cardFolderSelect"
              className="selectField"
              value={subjectFolderId ?? ''}
              onChange={(event) =>
                setSubjectFolderId(event.target.value ? event.target.value : null)
              }
            >
              <option value="">Unfiled</option>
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
            <span className="fieldLabel">Topic Tags</span>
            <div className="topicChipList" style={{ marginBottom: '8px' }}>
              {topics
                .slice()
                .sort((a, b) => a.name.localeCompare(b.name))
                .map((topic) => {
                  const selected = topicIds.includes(topic.id);
                  return (
                    <button
                      key={topic.id}
                      type="button"
                      className={`topicChip ${selected ? 'topicChipSelected' : ''}`}
                      onClick={() => toggleTopicId(topic.id)}
                    >
                      #{topic.name}
                    </button>
                  );
                })}
            </div>

            <div style={{ display: 'flex', gap: '8px' }}>
              <input
                className="inputField"
                type="text"
                placeholder="Add new topic tag..."
                value={newTopicInput}
                onChange={(event) => setNewTopicInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault();
                    handleAddInlineTopic();
                  }
                }}
              />
              <button
                type="button"
                className="btn"
                onClick={handleAddInlineTopic}
                disabled={!newTopicInput.trim()}
              >
                <Plus size={14} />
                Add Tag
              </button>
            </div>
          </div>

          {card && (
            <div
              style={{
                padding: '12px 14px',
                borderRadius: 'var(--radiusMd)',
                background: 'var(--bgSurfaceElevated)',
                border: '1px solid var(--borderSubtle)',
                display: 'grid',
                gap: '8px',
                fontSize: '12.5px',
              }}
            >
              <div style={{ color: 'var(--textSecondary)' }}>
                <strong>FSRS Scheduling Preserved:</strong> State{' '}
                <code>{card.scheduling.state}</code> · Reps{' '}
                <code>{card.scheduling.reps}</code> · Stability{' '}
                <code>{card.scheduling.stability.toFixed(2)}d</code> · Difficulty{' '}
                <code>{card.scheduling.difficulty.toFixed(2)}</code>
              </div>

              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  cursor: 'pointer',
                  color: resetScheduling ? 'var(--statusAgain)' : 'var(--textPrimary)',
                }}
              >
                <input
                  type="checkbox"
                  checked={resetScheduling}
                  onChange={(event) => setResetScheduling(event.target.checked)}
                />
                <RotateCcw size={13} />
                Manual reset: clear FSRS scheduling state and treat card as New
              </label>
            </div>
          )}

          <div className="headerActions" style={{ justifyContent: 'flex-end' }}>
            <button type="button" className="btn" onClick={onClose}>
              Cancel
            </button>
            <button
              type="submit"
              className="btn btnPrimary"
              disabled={!front.trim() || !back.trim()}
            >
              {card ? 'Save Card Updates' : 'Create Card'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
