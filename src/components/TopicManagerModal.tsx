import { useState } from 'react';
import { Check, Pencil, Plus, Tag, Trash2, X } from 'lucide-react';
import type { Flashcard, TopicTag } from '../types/flashcardTypes';

interface TopicManagerModalProps {
  topics: TopicTag[];
  cards: Flashcard[];
  onCreateTopic: (name: string) => TopicTag | null;
  onRenameTopic: (topicId: string, newName: string) => void;
  onDeleteTopic: (topicId: string) => void;
  onClose: () => void;
}

export function TopicManagerModal({
  topics,
  cards,
  onCreateTopic,
  onRenameTopic,
  onDeleteTopic,
  onClose,
}: TopicManagerModalProps) {
  const [newTopicName, setNewTopicName] = useState('');
  const [editingTopicId, setEditingTopicId] = useState<string | null>(null);
  const [editingTopicName, setEditingTopicName] = useState('');

  const handleCreate = (event: React.FormEvent) => {
    event.preventDefault();
    if (!newTopicName.trim()) {
      return;
    }
    onCreateTopic(newTopicName);
    setNewTopicName('');
  };

  const countCardsWithTopic = (topicId: string) =>
    cards.filter((card) => card.topicIds.includes(topicId)).length;

  return (
    <div className="modalBackdrop" onClick={onClose}>
      <div className="modalDialog" onClick={(event) => event.stopPropagation()}>
        <div className="modalHeader">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Tag size={18} />
            <h3 className="modalTitle">Manage Topic Tags</h3>
          </div>
          <button type="button" className="iconActionBtn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleCreate} style={{ display: 'flex', gap: '8px' }}>
          <input
            className="inputField"
            type="text"
            placeholder="New topic tag (e.g., eigenvalues, bayesian-inference)"
            value={newTopicName}
            onChange={(event) => setNewTopicName(event.target.value)}
          />
          <button
            type="submit"
            className="btn btnPrimary"
            disabled={!newTopicName.trim()}
          >
            <Plus size={15} />
            Add
          </button>
        </form>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {topics.length === 0 ? (
            <p style={{ margin: 0, color: 'var(--textMuted)', fontSize: '13.5px' }}>
              No topic tags created yet.
            </p>
          ) : (
            topics
              .slice()
              .sort((a, b) => a.name.localeCompare(b.name))
              .map((topic) => {
                const isEditing = editingTopicId === topic.id;
                const usageCount = countCardsWithTopic(topic.id);

                return (
                  <div
                    key={topic.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '10px',
                      padding: '8px 12px',
                      borderRadius: 'var(--radiusMd)',
                      border: '1px solid var(--borderSubtle)',
                      background: 'var(--bgSurfaceElevated)',
                    }}
                  >
                    {isEditing ? (
                      <input
                        className="inputField"
                        type="text"
                        autoFocus
                        value={editingTopicName}
                        onChange={(event) => setEditingTopicName(event.target.value)}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter') {
                            onRenameTopic(topic.id, editingTopicName);
                            setEditingTopicId(null);
                          } else if (event.key === 'Escape') {
                            setEditingTopicId(null);
                          }
                        }}
                      />
                    ) : (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span
                          className="folderColorDot"
                          style={{ backgroundColor: topic.color }}
                        />
                        <span style={{ fontWeight: 600, fontSize: '13.5px' }}>
                          #{topic.name}
                        </span>
                        <span className="countBadge">
                          {usageCount} {usageCount === 1 ? 'card' : 'cards'}
                        </span>
                      </div>
                    )}

                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      {isEditing ? (
                        <button
                          type="button"
                          className="btn btnSm btnPrimary"
                          onClick={() => {
                            onRenameTopic(topic.id, editingTopicName);
                            setEditingTopicId(null);
                          }}
                        >
                          <Check size={14} />
                          Save
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="iconActionBtn"
                          title="Rename topic"
                          onClick={() => {
                            setEditingTopicId(topic.id);
                            setEditingTopicName(topic.name);
                          }}
                        >
                          <Pencil size={14} />
                        </button>
                      )}
                      <button
                        type="button"
                        className="iconActionBtn"
                        title="Delete topic"
                        onClick={() => onDeleteTopic(topic.id)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                );
              })
          )}
        </div>
      </div>
    </div>
  );
}
