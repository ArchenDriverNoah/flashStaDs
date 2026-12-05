import { useMemo } from 'react';
import { Download, Pencil, Plus, Trash2 } from 'lucide-react';
import type {
  Flashcard,
  StudyFilterState,
  SubjectFolder,
  TopicTag,
} from '../types/flashcardTypes';
import { computeCardCounts, filterCards } from '../utils/cardFilterUtils';
import { buildExternalDeckExport, downloadJsonFile } from '../utils/deckExportUtils';
import { formatFolderBreadcrumbPath, isCardDue } from '../utils/folderTreeUtils';
import { StudyFilterBar } from './StudyFilterBar';

interface CardBrowserViewProps {
  cards: Flashcard[];
  folders: SubjectFolder[];
  topics: TopicTag[];
  filter: StudyFilterState;
  onChangeFilter: (updater: (prev: StudyFilterState) => StudyFilterState) => void;
  onOpenTopicManager: () => void;
  onCreateCard: () => void;
  onEditCard: (card: Flashcard) => void;
  onDeleteCard: (cardId: string) => void;
}

export function CardBrowserView({
  cards,
  folders,
  topics,
  filter,
  onChangeFilter,
  onOpenTopicManager,
  onCreateCard,
  onEditCard,
  onDeleteCard,
}: CardBrowserViewProps) {
  const topicById = useMemo(
    () => new Map(topics.map((topic) => [topic.id, topic])),
    [topics],
  );

  const scopeMatchingCards = useMemo(
    () =>
      filterCards(cards, folders, topics, {
        ...filter,
        status: 'all',
      }),
    [cards, folders, topics, filter],
  );

  const scopeCounts = useMemo(
    () => computeCardCounts(scopeMatchingCards),
    [scopeMatchingCards],
  );

  const filteredCards = useMemo(
    () => filterCards(cards, folders, topics, filter),
    [cards, folders, topics, filter],
  );

  const handleExportFilteredDeck = () => {
    const folderLabel = filter.subjectFolderId
      ? formatFolderBreadcrumbPath(folders, filter.subjectFolderId)
      : undefined;
    const payload = buildExternalDeckExport(
      filteredCards,
      folders,
      topics,
      folderLabel ? `${folderLabel} — Shared Deck` : 'flashStaDs Filtered Deck',
      folderLabel,
    );
    downloadJsonFile('flashstads-filtered-deck.json', payload);
  };

  return (
    <div style={{ display: 'grid', gap: '20px' }}>
      <div className="pageHeader">
        <div>
          <h1 className="pageTitle">Card Browser</h1>
          <p className="pageDescription">
            Inspect, search, edit, or export any flashcard. Content edits preserve FSRS review
            history unless manually reset.
          </p>
        </div>

        <div className="headerActions">
          <button
            type="button"
            className="btn"
            onClick={handleExportFilteredDeck}
            disabled={filteredCards.length === 0}
          >
            <Download size={15} />
            Export Matching ({filteredCards.length})
          </button>
          <button type="button" className="btn btnPrimary" onClick={onCreateCard}>
            <Plus size={15} />
            New Flashcard
          </button>
        </div>
      </div>

      <StudyFilterBar
        filter={filter}
        folders={folders}
        topics={topics}
        counts={scopeCounts}
        onChangeFilter={onChangeFilter}
        onOpenTopicManager={onOpenTopicManager}
      />

      {filteredCards.length === 0 ? (
        <div className="surfaceCard" style={{ textAlign: 'center', padding: '32px' }}>
          <p style={{ margin: 0, color: 'var(--textSecondary)' }}>
            No cards match the active filters.
          </p>
        </div>
      ) : (
        <div className="cardsTableList">
          {filteredCards.map((card) => {
            const dueNow = isCardDue(card);
            return (
              <div key={card.id} className="cardBrowserItem">
                <div className="cardBrowserMain">
                  <div className="cardBrowserFront">{card.front}</div>
                  <div className="cardBrowserBack">{card.back}</div>
                  <div className="cardBrowserMeta">
                    <span className="countBadge">
                      {formatFolderBreadcrumbPath(folders, card.subjectFolderId)}
                    </span>
                    <span
                      className={`stateBadge stateBadge${card.scheduling.state.charAt(0).toUpperCase()}${card.scheduling.state.slice(1)}`}
                    >
                      {card.scheduling.state}
                    </span>
                    <span>
                      {dueNow
                        ? 'Due now'
                        : `Due ${new Date(card.scheduling.due).toLocaleDateString()}`}
                    </span>
                    <span>
                      Reps: {card.scheduling.reps} · Stability:{' '}
                      {card.scheduling.stability.toFixed(1)}d · Diff:{' '}
                      {card.scheduling.difficulty.toFixed(1)}
                    </span>
                    {card.topicIds.map((topicId) => {
                      const topic = topicById.get(topicId);
                      if (!topic) {
                        return null;
                      }
                      return (
                        <span key={topic.id} className="topicChip">
                          #{topic.name}
                        </span>
                      );
                    })}
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <button
                    type="button"
                    className="btn btnSm"
                    onClick={() => onEditCard(card)}
                  >
                    <Pencil size={13} />
                    Edit
                  </button>
                  <button
                    type="button"
                    className="btn btnSm btnDanger"
                    title="Delete card"
                    onClick={() => onDeleteCard(card.id)}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
