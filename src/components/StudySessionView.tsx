import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  Pencil,
  Play,
  RotateCcw,
} from 'lucide-react';
import { getIntervalPreviews } from '../scheduler/fsrsScheduler';
import type {
  Flashcard,
  ReviewRating,
  SessionRatingCounts,
  SessionSummaryStats,
  StudyFilterState,
  SubjectFolder,
  TopicTag,
} from '../types/flashcardTypes';
import {
  computeCardCounts,
  filterCards,
  sortStudyQueue,
} from '../utils/cardFilterUtils';
import { formatFolderBreadcrumbPath, isCardDue } from '../utils/folderTreeUtils';
import { StudyFilterBar } from './StudyFilterBar';

interface StudySessionViewProps {
  cards: Flashcard[];
  folders: SubjectFolder[];
  topics: TopicTag[];
  filter: StudyFilterState;
  onChangeFilter: (updater: (prev: StudyFilterState) => StudyFilterState) => void;
  onOpenTopicManager: () => void;
  onRecordReview: (cardId: string, rating: ReviewRating, durationMs: number) => void;
  onEditCard: (card: Flashcard) => void;
  onNavigateToImport: () => void;
}

const emptyRatingCounts: SessionRatingCounts = {
  again: 0,
  hard: 0,
  good: 0,
  easy: 0,
};

export function StudySessionView({
  cards,
  folders,
  topics,
  filter,
  onChangeFilter,
  onOpenTopicManager,
  onRecordReview,
  onEditCard,
  onNavigateToImport,
}: StudySessionViewProps) {
  const [sessionQueue, setSessionQueue] = useState<string[]>([]);
  const [isStudying, setIsStudying] = useState(false);
  const [isRevealed, setIsRevealed] = useState(false);
  const [reviewedCount, setReviewedCount] = useState(0);
  const [ratingCounts, setRatingCounts] = useState<SessionRatingCounts>(emptyRatingCounts);
  const [totalDurationMs, setTotalDurationMs] = useState(0);
  const [sessionStartedAt, setSessionStartedAt] = useState<string>('');
  const [summaryStats, setSummaryStats] = useState<SessionSummaryStats | null>(null);
  const cardShownAtRef = useRef<number>(Date.now());

  const topicById = useMemo(
    () => new Map(topics.map((topic) => [topic.id, topic])),
    [topics],
  );
  const cardById = useMemo(
    () => new Map(cards.map((card) => [card.id, card])),
    [cards],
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

  const dueMatchingCards = useMemo(
    () => sortStudyQueue(filteredCards.filter((card) => isCardDue(card))),
    [filteredCards],
  );

  const allMatchingSorted = useMemo(
    () => sortStudyQueue(filteredCards),
    [filteredCards],
  );

  const currentCardId = sessionQueue[0] ?? null;
  const currentCard = currentCardId ? cardById.get(currentCardId) ?? null : null;

  const intervalPreviews = useMemo(() => {
    if (!currentCard || !isRevealed) {
      return null;
    }
    return getIntervalPreviews(currentCard.scheduling, new Date());
  }, [currentCard, isRevealed]);

  const finishSession = useCallback(
    (
      finalReviewedCount: number,
      finalRatingCounts: SessionRatingCounts,
      finalDurationMs: number,
      startedAtIso: string,
    ) => {
      const passingCount = finalRatingCounts.good + finalRatingCounts.easy;
      const accuracyPercent =
        finalReviewedCount > 0
          ? Math.round((passingCount / finalReviewedCount) * 100)
          : 0;
      const averageDurationSeconds =
        finalReviewedCount > 0
          ? Number((finalDurationMs / finalReviewedCount / 1000).toFixed(1))
          : 0;

      const remainingDueCount = filteredCards.filter((card) => isCardDue(card)).length;

      setSummaryStats({
        reviewedCount: finalReviewedCount,
        ratingCounts: finalRatingCounts,
        accuracyPercent,
        remainingDueCount,
        averageDurationSeconds,
        startedAt: startedAtIso,
        completedAt: new Date().toISOString(),
      });
      setIsStudying(false);
      setIsRevealed(false);
      setSessionQueue([]);
    },
    [filteredCards],
  );

  const startSession = (mode: 'due' | 'all') => {
    const selectedCards = mode === 'due' ? dueMatchingCards : allMatchingSorted;
    if (selectedCards.length === 0) {
      return;
    }
    setSessionQueue(selectedCards.map((card) => card.id));
    setIsStudying(true);
    setIsRevealed(false);
    setReviewedCount(0);
    setRatingCounts(emptyRatingCounts);
    setTotalDurationMs(0);
    setSummaryStats(null);
    setSessionStartedAt(new Date().toISOString());
    cardShownAtRef.current = Date.now();
  };

  const handleRateCard = useCallback(
    (rating: ReviewRating) => {
      if (!currentCard || !isRevealed) {
        return;
      }

      const elapsedMs = Math.max(0, Date.now() - cardShownAtRef.current);
      onRecordReview(currentCard.id, rating, elapsedMs);

      const nextReviewedCount = reviewedCount + 1;
      const nextRatingCounts: SessionRatingCounts = {
        ...ratingCounts,
        [rating]: ratingCounts[rating] + 1,
      };
      const nextDurationMs = totalDurationMs + elapsedMs;

      setReviewedCount(nextReviewedCount);
      setRatingCounts(nextRatingCounts);
      setTotalDurationMs(nextDurationMs);

      const remainingQueue = sessionQueue.slice(1);
      if (rating === 'again') {
        // Re-queue missed card inside the same session for active recall
        remainingQueue.push(currentCard.id);
      }

      if (remainingQueue.length === 0) {
        finishSession(
          nextReviewedCount,
          nextRatingCounts,
          nextDurationMs,
          sessionStartedAt,
        );
      } else {
        setSessionQueue(remainingQueue);
        setIsRevealed(false);
        cardShownAtRef.current = Date.now();
      }
    },
    [
      currentCard,
      finishSession,
      isRevealed,
      onRecordReview,
      ratingCounts,
      reviewedCount,
      sessionQueue,
      sessionStartedAt,
      totalDurationMs,
    ],
  );

  useEffect(() => {
    if (!isStudying || !currentCard) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (event.code === 'Space' || event.key === 'Enter') {
        if (!isRevealed) {
          event.preventDefault();
          setIsRevealed(true);
        }
        return;
      }

      if (event.key.toLowerCase() === 'e') {
        event.preventDefault();
        onEditCard(currentCard);
        return;
      }

      if (!isRevealed) {
        return;
      }

      switch (event.key) {
        case '1':
          event.preventDefault();
          handleRateCard('again');
          break;
        case '2':
          event.preventDefault();
          handleRateCard('hard');
          break;
        case '3':
          event.preventDefault();
          handleRateCard('good');
          break;
        case '4':
          event.preventDefault();
          handleRateCard('easy');
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentCard, handleRateCard, isRevealed, isStudying, onEditCard]);

  if (isStudying && currentCard) {
    const totalPlanned = reviewedCount + sessionQueue.length;
    const progressPercent =
      totalPlanned > 0 ? Math.round((reviewedCount / totalPlanned) * 100) : 0;

    return (
      <div className="studyStage">
        <div className="studyTopBar">
          <div className="studyProgressMeta">
            <span className="eyebrow">Active Study</span>
            <span className="studyProgressNumbers">
              Reviewed <strong>{reviewedCount}</strong> · Remaining{' '}
              <strong>{sessionQueue.length}</strong>
            </span>
          </div>
          <div className="headerActions">
            <button
              type="button"
              className="btn btnSm"
              onClick={() => onEditCard(currentCard)}
            >
              <Pencil size={14} />
              Edit Card
            </button>
            <button
              type="button"
              className="btn btnSm"
              onClick={() =>
                finishSession(
                  reviewedCount,
                  ratingCounts,
                  totalDurationMs,
                  sessionStartedAt,
                )
              }
            >
              End Session
            </button>
          </div>
        </div>

        <div className="progressBarTrack" aria-label="Session progress">
          <div className="progressBarFill" style={{ width: `${progressPercent}%` }} />
        </div>

        <div className="flashcardFrame">
          <div className="cardMetaRow">
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', alignItems: 'center' }}>
              <span className="countBadge">
                {formatFolderBreadcrumbPath(folders, currentCard.subjectFolderId)}
              </span>
              {currentCard.topicIds.map((topicId) => {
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

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span
                className={`stateBadge stateBadge${currentCard.scheduling.state.charAt(0).toUpperCase()}${currentCard.scheduling.state.slice(1)}`}
              >
                {currentCard.scheduling.state}
              </span>
              <span className="cardMetaStats">
                Reps {currentCard.scheduling.reps} · S{' '}
                {currentCard.scheduling.stability.toFixed(1)}d
              </span>
            </div>
          </div>

          <div className="cardPromptArea">
            <div>
              <div className="cardSideLabel">Term / Question</div>
              <div className="cardFrontText">{currentCard.front}</div>
            </div>

            {isRevealed && (
              <>
                <hr className="cardDivider" />
                <div>
                  <div className="cardSideLabel">Definition / Explanation</div>
                  <div className="cardBackText">{currentCard.back}</div>
                </div>
              </>
            )}
          </div>

          {!isRevealed ? (
            <button
              type="button"
              className="btn btnPrimary showAnswerBtn"
              onClick={() => setIsRevealed(true)}
            >
              <Eye size={16} />
              <span>Show Answer</span>
              <span className="kbdHint">Space</span>
            </button>
          ) : (
            intervalPreviews && (
              <div className="ratingGrid">
                {(['again', 'hard', 'good', 'easy'] as ReviewRating[]).map((ratingKey) => {
                  const option = intervalPreviews[ratingKey];
                  const ratingClass = `ratingBtn${option.label}`;
                  return (
                    <button
                      key={ratingKey}
                      type="button"
                      className={`ratingBtn ${ratingClass}`}
                      onClick={() => handleRateCard(ratingKey)}
                    >
                      <span className="ratingLabel">
                        <span className="kbdHint">{option.shortcutKey}</span>
                        <span>{option.label}</span>
                      </span>
                      <span className="ratingInterval">{option.intervalLabel}</span>
                    </button>
                  );
                })}
              </div>
            )
          )}
        </div>

        <div className="studyFooterHint">
          <span className="studyFooterHintGroup">
            <span className="kbdHint">Space</span> flip
          </span>
          <span aria-hidden="true">·</span>
          <span className="studyFooterHintGroup">
            <span className="kbdHint">1</span>–<span className="kbdHint">4</span> rate
          </span>
          <span aria-hidden="true">·</span>
          <span className="studyFooterHintGroup">
            <span className="kbdHint">E</span> edit
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="viewStack">
      <div className="pageHeader">
        <div>
          <h1 className="pageTitle">Study & Filter</h1>
          <p className="pageDescription">
            Filter lecture cards by subject folder, topic tags, or FSRS review status before
            starting your session.
          </p>
        </div>

        <div className="headerActions">
          <button
            type="button"
            className="btn"
            onClick={() => startSession('all')}
            disabled={allMatchingSorted.length === 0}
          >
            <RotateCcw size={15} />
            Cram / Practice All ({allMatchingSorted.length})
          </button>
          <button
            type="button"
            className="btn btnPrimary"
            onClick={() => startSession('due')}
            disabled={dueMatchingCards.length === 0}
          >
            <Play size={15} />
            Study Due Cards ({dueMatchingCards.length})
          </button>
        </div>
      </div>

      {summaryStats && (
        <div className="surfaceCard surfaceCardStack summaryCard">
          <div className="modalHeader">
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <CheckCircle2 size={20} color="var(--statusGood)" />
              <div>
                <h2 className="sectionHeading">Session Summary</h2>
                <p
                  className="tabularNums"
                  style={{ margin: '2px 0 0', fontSize: '0.84rem', color: 'var(--textSecondary)' }}
                >
                  Completed {summaryStats.reviewedCount}{' '}
                  {summaryStats.reviewedCount === 1 ? 'review' : 'reviews'} · Avg{' '}
                  {summaryStats.averageDurationSeconds}s / card
                </p>
              </div>
            </div>
            <button
              type="button"
              className="btn btnSm"
              onClick={() => setSummaryStats(null)}
            >
              Dismiss
            </button>
          </div>

          <div className="statsBar">
            <div className="statTile">
              <span className="statLabel">Cards Reviewed</span>
              <span className="statValue">{summaryStats.reviewedCount}</span>
            </div>
            <div className="statTile">
              <span className="statLabel">Retention / Pass Rate</span>
              <span className="statValue statValueGood">
                {summaryStats.accuracyPercent}%
              </span>
            </div>
            <div className="statTile">
              <span className="statLabel">Ratings Breakdown</span>
              <span className="statBreakdown">
                Again {summaryStats.ratingCounts.again} · Hard {summaryStats.ratingCounts.hard}{' '}
                · Good {summaryStats.ratingCounts.good} · Easy {summaryStats.ratingCounts.easy}
              </span>
            </div>
            <div className="statTile">
              <span className="statLabel">Remaining Due</span>
              <span className="statValue">{dueMatchingCards.length}</span>
            </div>
          </div>
        </div>
      )}

      <StudyFilterBar
        filter={filter}
        folders={folders}
        topics={topics}
        counts={scopeCounts}
        onChangeFilter={onChangeFilter}
        onOpenTopicManager={onOpenTopicManager}
      />

      <div className="statsBar">
        <div className="statTile">
          <span className="statLabel">Matching Filter</span>
          <span className="statValue">{filteredCards.length}</span>
        </div>
        <div className="statTile">
          <span className="statLabel">Due Now</span>
          <span className="statValue statValueAccent">
            {dueMatchingCards.length}
          </span>
        </div>
        <div className="statTile">
          <span className="statLabel">New Cards</span>
          <span className="statValue">
            {scopeCounts.newCount}
          </span>
        </div>
        <div className="statTile">
          <span className="statLabel">Learning / Review</span>
          <span className="statValue">
            {scopeCounts.learningCount} / {scopeCounts.reviewCount}
          </span>
        </div>
      </div>

      {cards.length === 0 ? (
        <div className="surfaceCard emptyStateCard">
          <span className="eyebrow">Empty Collection</span>
          <h3 className="sectionHeading">Your flashcard collection is empty</h3>
          <p>
            Generate a JSON lecture deck externally with Gemini or another LLM and import it in
            seconds.
          </p>
          <button
            type="button"
            className="btn btnPrimary"
            style={{ marginTop: '6px' }}
            onClick={onNavigateToImport}
          >
            Open Create & Import Guide
          </button>
        </div>
      ) : filteredCards.length === 0 ? (
        <div className="surfaceCard emptyStateCard">
          <p>No cards match your current folder, topic, status, or search filters.</p>
        </div>
      ) : (
        <div className="surfaceCard surfaceCardStack">
          <div
            style={{
              display: 'flex',
              alignItems: 'baseline',
              justifyContent: 'space-between',
              gap: '12px',
              flexWrap: 'wrap',
            }}
          >
            <h3 className="sectionHeading tabularNums">
              Queue Preview ({filteredCards.length}{' '}
              {filteredCards.length === 1 ? 'card' : 'cards'})
            </h3>
            <span className="eyebrow">Ordered by due status &amp; FSRS priority</span>
          </div>

          <div className="cardsTableList">
            {allMatchingSorted.slice(0, 8).map((card, index) => (
              <div key={card.id} className="cardBrowserItem">
                <span className="cardIndexNum">{String(index + 1).padStart(2, '0')}</span>
                <div className="cardBrowserMain">
                  <div className="cardBrowserFront">{card.front}</div>
                  <div className="cardBrowserMeta">
                    <span>{formatFolderBreadcrumbPath(folders, card.subjectFolderId)}</span>
                    {card.topicIds.map((topicId) => {
                      const topic = topicById.get(topicId);
                      return topic ? (
                        <span key={topic.id} className="topicChip">
                          #{topic.name}
                        </span>
                      ) : null;
                    })}
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span
                    className={`stateBadge stateBadge${card.scheduling.state.charAt(0).toUpperCase()}${card.scheduling.state.slice(1)}`}
                  >
                    {card.scheduling.state}
                  </span>
                  <button
                    type="button"
                    className="iconActionBtn"
                    title="Edit card"
                    onClick={() => onEditCard(card)}
                  >
                    <Pencil size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
