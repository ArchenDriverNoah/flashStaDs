import { Search, SlidersHorizontal, X } from 'lucide-react';
import type {
  StudyFilterState,
  StudyStatusFilter,
  SubjectFolder,
  TopicTag,
} from '../types/flashcardTypes';
import type { FilterSummaryCounts } from '../utils/cardFilterUtils';
import { formatFolderBreadcrumbPath } from '../utils/folderTreeUtils';

interface StudyFilterBarProps {
  filter: StudyFilterState;
  folders: SubjectFolder[];
  topics: TopicTag[];
  counts: FilterSummaryCounts;
  onChangeFilter: (updater: (prev: StudyFilterState) => StudyFilterState) => void;
  onOpenTopicManager: () => void;
}

const statusOptions: Array<{
  value: StudyStatusFilter;
  label: string;
  countKey: keyof FilterSummaryCounts;
}> = [
  { value: 'due', label: 'Due', countKey: 'due' },
  { value: 'all', label: 'All', countKey: 'total' },
  { value: 'new', label: 'New', countKey: 'newCount' },
  { value: 'learning', label: 'Learning', countKey: 'learningCount' },
  { value: 'review', label: 'Review', countKey: 'reviewCount' },
];

export function StudyFilterBar({
  filter,
  folders,
  topics,
  counts,
  onChangeFilter,
  onOpenTopicManager,
}: StudyFilterBarProps) {
  const toggleTopicId = (topicId: string) => {
    onChangeFilter((prev) => ({
      ...prev,
      topicIds: prev.topicIds.includes(topicId)
        ? prev.topicIds.filter((id) => id !== topicId)
        : [...prev.topicIds, topicId],
    }));
  };

  const hasActiveFilters =
    filter.subjectFolderId !== null ||
    filter.topicIds.length > 0 ||
    filter.status !== 'all' ||
    filter.searchQuery.trim().length > 0;

  return (
    <div className="surfaceCard" style={{ display: 'grid', gap: '16px' }}>
      <div className="filterGrid">
        <div>
          <label className="fieldLabel" htmlFor="filterFolderSelect">
            Subject Folder
          </label>
          <select
            id="filterFolderSelect"
            className="selectField"
            value={filter.subjectFolderId ?? ''}
            onChange={(event) =>
              onChangeFilter((prev) => ({
                ...prev,
                subjectFolderId: event.target.value ? event.target.value : null,
              }))
            }
          >
            <option value="">All Subject Folders</option>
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
          <label className="fieldLabel" htmlFor="filterSearchInput">
            Search Front, Back, Folder, or Topic
          </label>
          <div style={{ position: 'relative' }}>
            <Search
              size={15}
              style={{
                position: 'absolute',
                left: '11px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--textMuted)',
              }}
            />
            <input
              id="filterSearchInput"
              className="inputField"
              style={{ paddingLeft: '34px' }}
              type="text"
              placeholder="Search lecture definitions..."
              value={filter.searchQuery}
              onChange={(event) =>
                onChangeFilter((prev) => ({
                  ...prev,
                  searchQuery: event.target.value,
                }))
              }
            />
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minHeight: '39px' }}>
          <label
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              fontSize: '13px',
              color: 'var(--textSecondary)',
              cursor: 'pointer',
            }}
          >
            <input
              type="checkbox"
              checked={filter.includeSubfolders}
              onChange={(event) =>
                onChangeFilter((prev) => ({
                  ...prev,
                  includeSubfolders: event.target.checked,
                }))
              }
            />
            Include subfolders
          </label>

          {hasActiveFilters && (
            <button
              type="button"
              className="btn btnSm"
              onClick={() =>
                onChangeFilter(() => ({
                  subjectFolderId: null,
                  includeSubfolders: true,
                  topicIds: [],
                  topicMatchMode: 'any',
                  status: 'all',
                  searchQuery: '',
                }))
              }
            >
              <X size={13} />
              Reset Filters
            </button>
          )}
        </div>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
        <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--textMuted)' }}>
          STATUS:
        </span>
        <div className="statusPillsRow">
          {statusOptions.map((option) => {
            const isActive = filter.status === option.value;
            return (
              <button
                key={option.value}
                type="button"
                className={`statusPill ${isActive ? 'statusPillActive' : ''}`}
                onClick={() =>
                  onChangeFilter((prev) => ({
                    ...prev,
                    status: option.value,
                  }))
                }
              >
                <span>{option.label}</span>
                <span>({counts[option.countKey]})</span>
              </button>
            );
          })}
        </div>
      </div>

      <div style={{ display: 'grid', gap: '8px' }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '8px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--textMuted)' }}>
              TOPICS:
            </span>
            {filter.topicIds.length > 1 && (
              <button
                type="button"
                className="btn btnSm"
                onClick={() =>
                  onChangeFilter((prev) => ({
                    ...prev,
                    topicMatchMode: prev.topicMatchMode === 'any' ? 'all' : 'any',
                  }))
                }
              >
                Match: {filter.topicMatchMode === 'any' ? 'Any Selected' : 'All Selected'}
              </button>
            )}
          </div>

          <button type="button" className="btn btnSm" onClick={onOpenTopicManager}>
            <SlidersHorizontal size={13} />
            Manage Topics
          </button>
        </div>

        <div className="topicChipList">
          {topics.length === 0 ? (
            <span style={{ fontSize: '12.5px', color: 'var(--textMuted)' }}>
              No topics yet. Add topics when creating, editing, or importing cards.
            </span>
          ) : (
            topics
              .slice()
              .sort((a, b) => a.name.localeCompare(b.name))
              .map((topic) => {
                const isSelected = filter.topicIds.includes(topic.id);
                return (
                  <button
                    key={topic.id}
                    type="button"
                    className={`topicChip ${isSelected ? 'topicChipSelected' : ''}`}
                    onClick={() => toggleTopicId(topic.id)}
                  >
                    #{topic.name}
                  </button>
                );
              })
          )}
        </div>
      </div>
    </div>
  );
}
