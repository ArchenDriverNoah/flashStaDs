# flashStaDs

An Anki-inspired spaced-repetition flashcard studio tailored for **university lecture definitions**, built with **TypeScript**, **React**, **Vite**, and **FSRS** (`ts-fsrs`).

flashStaDs keeps AI generation completely external: you generate structured JSON decks outside the app (e.g., by giving Gemini, Claude, or ChatGPT your lecture PDF script + the built-in prompt template), then validate, organize, tag, study, and back them up cleanly inside the app.

---

## Features

- **Hierarchical Subject Folders & Topic Tags**: Organize cards by nested course/module folders (e.g. `Computer Science / Algorithms & Data Structures`) and multi-topic tags (`#graph-theory`, `#asymptotics`), with full create, rename/move, and delete support.
- **Study Filter Launchpad**: Filter cards by subject folder (with optional subfolder inclusion), one or more topic tags (`Any` or `All` match mode), card status (`Due`, `All`, `New`, `Learning`, `Review`), or full-text search.
- **Anki-Core FSRS Learning Engine (`ts-fsrs`)**:
  - Front-to-back reveal flow with keyboard shortcuts (`Space` / `Enter` to flip, `1`–`4` to rate, `E` to edit mid-session).
  - `Again`, `Hard`, `Good`, and `Easy` ratings with live FSRS next-interval previews.
  - Tracks stability, difficulty, due timestamps, reps, lapses, and review logs.
  - Session summary stats showing cards reviewed, retention/pass rate, ratings breakdown, and remaining due count.
- **In-App "Create & Import Deck" Guide**:
  - Copyable LLM/Gemini prompt template and exact JSON schema + example deck.
  - File upload (`.json`) or paste importer with detailed validation errors and syntax hints.
  - Interactive pre-import review step to assign target subject folders, auto-create nested subfolders, and add/edit topic tags.
- **Non-Destructive Card Editing**: Edit front, back, subject folder, or topic tags inline/modal at any time while preserving FSRS review history (with an explicit manual reset option when needed).
- **Local Persistence & Shareability**: Persists reliably in IndexedDB (with `localStorage` fallback), and supports full collection backup/restore JSON as well as clean shareable deck exports (without personal review history).

---

## Tech Stack

- **Frontend**: React 19, TypeScript 5, Vite
- **Spaced Repetition**: [`ts-fsrs`](https://github.com/open-spaced-repetition/ts-fsrs)
- **Icons**: `lucide-react`
- **Testing**: Vitest + jsdom

---

## Getting Started

### 1. Prerequisites

- Node.js `>= 20` and `npm`

### 2. Clone & Install

```bash
git clone <your-repo-url> flashStaDs
cd flashStaDs
npm install
```

### 3. Environment Variables (Optional)

Copy `.env.example` to `.env` if you want to customize app metadata or FSRS defaults (never commit secrets or `.env` files):

```bash
cp .env.example .env
```

Available variables in `.env.example`:

| Variable | Default | Description |
| --- | --- | --- |
| `VITE_APP_NAME` | `flashStaDs` | Display title shown in the sidebar and page title |
| `VITE_STORAGE_KEY_PREFIX` | `flashStaDs` | Prefix for IndexedDB database and localStorage keys |
| `VITE_DEFAULT_REQUEST_RETENTION` | `0.90` | Desired FSRS retention target (`0.70` – `0.99`) |
| `VITE_DEFAULT_DAILY_REVIEW_LIMIT` | `100` | Default daily review guidance target |

### 4. Run Locally

```bash
npm run dev
```

### 5. Typecheck, Test & Build

```bash
npm run typecheck
npm test
npm run build
```

---

## External Deck Creation & JSON Format

flashStaDs does **not** call any external LLM API or require uploading PDFs into the app. Instead, generate your deck externally and import the resulting JSON:

1. Open **Create & Import Deck** inside the app.
2. Copy the **LLM / Gemini Prompt Template** and attach your lecture PDF script or notes in Gemini / ChatGPT / Claude.
3. Paste the returned JSON or upload the `.json` file into the importer.
4. Review the parsed cards, adjust the target **Subject Folder** or **Topic Tags**, and add them to your collection.

### JSON Deck Schema (`schemaVersion: 1`)

All fields use consistent `camelCase`:

```json
{
  "schemaVersion": 1,
  "deckTitle": "Algorithms & Data Structures — Lecture 04: Graph Traversal",
  "suggestedSubjectFolder": "Computer Science / Algorithms & Data Structures",
  "cards": [
    {
      "front": "Breadth-First Search (BFS)",
      "back": "A graph traversal algorithm that explores all vertices at distance k from the source before exploring vertices at distance k + 1, using a FIFO queue. Guarantees shortest paths in unweighted graphs in O(|V| + |E|) time.",
      "topicTags": ["graph-algorithms", "traversal", "shortest-path"],
      "suggestedSubjectFolder": "Computer Science / Algorithms & Data Structures"
    }
  ]
}
```

### Copy-Pasteable LLM / Gemini Prompt Template

```text
You are a university teaching assistant creating precision flashcards from lecture notes or a PDF script.

TASK:
Read the attached lecture script/notes and extract the key definitions, theorems, formulas, and conceptual distinctions into a valid JSON flashcard deck following the EXACT schema below.

RULES:
1. Output ONLY raw valid JSON (no markdown code fences, no commentary before or after).
2. Use camelCase field names exactly as shown below.
3. Make every "front" concise and unambiguous (e.g., a term, theorem name, or direct concept question).
4. Make every "back" self-contained, accurate, and exam-ready (include intuition, formal definition, and time/space complexity or boundary conditions where relevant).
5. Assign 1 to 4 concise lowercase kebab-case tags in "topicTags" per card (e.g. ["linear-algebra", "eigenvalues"]).
6. Set "suggestedSubjectFolder" to a clear Course / Module path (e.g. "Mathematics / Linear Algebra").
7. Keep the original language of the input lecture script/notes on the flashcards ("front", "back", "deckTitle", and "suggestedSubjectFolder"); do not translate the content into another language.

REQUIRED JSON SCHEMA:
{
  "schemaVersion": 1,
  "deckTitle": "<Course Name — Lecture Topic>",
  "suggestedSubjectFolder": "<Course / Module>",
  "cards": [
    {
      "front": "<Term or concise conceptual question>",
      "back": "<Clear, rigorous definition or explanation>",
      "topicTags": ["<topic-1>", "<topic-2>"],
      "suggestedSubjectFolder": "<Optional per-card folder override>"
    }
  ]
}
```

---

## Architecture Overview

```text
src/
├── config/
│   └── appConfig.ts            # Typed environment configuration loader
├── types/
│   └── flashcardTypes.ts       # Domain models (camelCase across app & JSON)
├── scheduler/
│   └── fsrsScheduler.ts        # ts-fsrs wrapper, previews, camelCase state mapper
├── storage/
│   └── flashcardStorage.ts     # IndexedDB persistence with localStorage fallback
├── utils/
│   ├── cardFilterUtils.ts      # Multi-criteria filtering and FSRS queue sorting
│   ├── deckExportUtils.ts      # Collection backup & shareable deck JSON builders
│   ├── deckValidator.ts        # Strict deck JSON validator, schema & prompt template
│   ├── folderTreeUtils.ts      # Hierarchical folder tree, breadcrumbs & counts
│   ├── idGenerator.ts          # UUID generator
│   └── sampleDeckSeed.ts       # First-run starter university lecture cards
├── hooks/
│   └── useFlashcardStore.ts    # Centralized React state & CRUD/import actions
├── components/
│   ├── Sidebar.tsx             # Navigation, theme toggle, folder tree & topics link
│   ├── FolderTree.tsx          # Nested folder tree with create/rename/delete modals
│   ├── TopicManagerModal.tsx   # Create, rename, and delete topic tags
│   ├── StudyFilterBar.tsx      # Subject, topic, status, and search filter controls
│   ├── StudySessionView.tsx    # Anki-style flip/rate study flow + session summary
│   ├── CardBrowserView.tsx     # Searchable card list with export & quick edit
│   ├── CardEditModal.tsx       # Content editor preserving FSRS history (+ manual reset)
│   ├── ImportGuideView.tsx     # External deck guide, validator & tag review importer
│   └── BackupExportView.tsx    # Full backup/restore & classmate deck sharing
└── tests/                      # Vitest unit tests for core logic
```

---

## Contributing

1. Fork the repository and create a feature branch (`git checkout -b feat/my-improvement`).
2. Follow the existing `camelCase` naming convention for all custom variables, functions, properties, and JSON fields.
3. Run `npm run typecheck` and `npm test` before opening a pull request.

## License

MIT
