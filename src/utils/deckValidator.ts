import type {
  DeckValidationIssue,
  DeckValidationResult,
  ExternalDeckCardInput,
  ExternalDeckPayload,
} from '../types/flashcardTypes';

export const currentDeckSchemaVersion = 1;

export const exampleExternalDeck: ExternalDeckPayload = {
  schemaVersion: 1,
  deckTitle: 'Algorithms & Data Structures — Lecture 04: Graph Traversal',
  suggestedSubjectFolder: 'Computer Science / Algorithms & Data Structures',
  cards: [
    {
      front: 'Breadth-First Search (BFS)',
      back: 'A graph traversal algorithm that explores all vertices at distance k from the source before exploring vertices at distance k + 1, using a FIFO queue. Guarantees shortest paths in unweighted graphs in O(|V| + |E|) time.',
      topicTags: ['graph-algorithms', 'traversal', 'shortest-path'],
    },
    {
      front: 'Topological Ordering',
      back: 'A linear ordering of vertices in a directed acyclic graph (DAG) such that for every directed edge (u, v), vertex u appears before v in the ordering.',
      topicTags: ['graph-algorithms', 'dag'],
    },
    {
      front: 'Strongly Connected Component (SCC)',
      back: 'A maximal subgraph of a directed graph in which every vertex is reachable from every other vertex in the subgraph.',
      topicTags: ['graph-algorithms', 'connectivity'],
    },
  ],
};

export const llmPromptTemplate = `You are a university teaching assistant creating precision flashcards from lecture notes or a PDF script.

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

LECTURE SCRIPT / NOTES:
<<<PASTE YOUR LECTURE NOTES OR ATTACH YOUR PDF HERE>>>`;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function buildJsonSyntaxHint(errorMessage: string): string {
  const lower = errorMessage.toLowerCase();
  if (lower.includes('trailing comma') || lower.includes('expected double-quoted property')) {
    return 'Remove trailing commas after the last item in arrays or objects, and ensure all property keys use double quotes (").';
  }
  if (lower.includes('unexpected token') && lower.includes('`')) {
    return 'Remove markdown code fences such as ```json and ``` before importing.';
  }
  if (lower.includes('unterminated string')) {
    return 'Check for unescaped double quotes (\\") or literal line breaks inside a string value.';
  }
  return 'Verify that the input starts with { and ends with }, uses double quotes for all keys/strings, and has no trailing commas.';
}

export function stripMarkdownCodeFences(rawInput: string): string {
  const trimmed = rawInput.trim();
  const fencedMatch = trimmed.match(/^```(?:json)?\s*\n([\s\S]*?)\n```$/i);
  if (fencedMatch) {
    return fencedMatch[1].trim();
  }
  return trimmed;
}

export function validateExternalDeckJson(rawInput: string): DeckValidationResult {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return {
      isValid: false,
      deck: null,
      issues: [
        {
          path: '$',
          message: 'Input is empty.',
          hint: 'Paste a JSON deck or upload a .json file matching the deck schema.',
        },
      ],
    };
  }

  const normalizedInput = stripMarkdownCodeFences(trimmed);
  let parsed: unknown;

  try {
    parsed = JSON.parse(normalizedInput);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Invalid JSON syntax.';
    return {
      isValid: false,
      deck: null,
      issues: [
        {
          path: '$',
          message: `JSON syntax error: ${message}`,
          hint: buildJsonSyntaxHint(message),
        },
      ],
    };
  }

  if (!isPlainObject(parsed)) {
    return {
      isValid: false,
      deck: null,
      issues: [
        {
          path: '$',
          message: 'Root JSON value must be an object containing a "cards" array.',
          hint: 'Wrap your cards in { "schemaVersion": 1, "cards": [ ... ] }.',
        },
      ],
    };
  }

  const issues: DeckValidationIssue[] = [];

  let schemaVersion = currentDeckSchemaVersion;
  if (parsed.schemaVersion !== undefined) {
    if (
      typeof parsed.schemaVersion !== 'number' ||
      !Number.isInteger(parsed.schemaVersion) ||
      parsed.schemaVersion < 1
    ) {
      issues.push({
        path: '$.schemaVersion',
        message: '"schemaVersion" must be a positive integer (currently 1).',
      });
    } else if (parsed.schemaVersion > currentDeckSchemaVersion) {
      issues.push({
        path: '$.schemaVersion',
        message: `Unsupported schemaVersion ${parsed.schemaVersion}. Maximum supported version is ${currentDeckSchemaVersion}.`,
      });
    } else {
      schemaVersion = parsed.schemaVersion;
    }
  }

  if (parsed.deckTitle !== undefined && typeof parsed.deckTitle !== 'string') {
    issues.push({
      path: '$.deckTitle',
      message: '"deckTitle" must be a string when provided.',
    });
  }

  if (
    parsed.suggestedSubjectFolder !== undefined &&
    typeof parsed.suggestedSubjectFolder !== 'string'
  ) {
    issues.push({
      path: '$.suggestedSubjectFolder',
      message: '"suggestedSubjectFolder" must be a string (for example, "Biology / Cell Biology").',
    });
  }

  if (!Array.isArray(parsed.cards)) {
    issues.push({
      path: '$.cards',
      message: 'Missing or invalid "cards" array.',
      hint: 'Every deck JSON must include a "cards": [ ... ] array with at least one card.',
    });
    return { isValid: false, deck: null, issues };
  }

  if (parsed.cards.length === 0) {
    issues.push({
      path: '$.cards',
      message: '"cards" array cannot be empty.',
      hint: 'Add at least one card object with "front" and "back" text.',
    });
  }

  const validatedCards: ExternalDeckCardInput[] = [];

  parsed.cards.forEach((rawCard, index) => {
    const basePath = `$.cards[${index}]`;
    if (!isPlainObject(rawCard)) {
      issues.push({
        path: basePath,
        message: `Card at index ${index} must be an object.`,
      });
      return;
    }

    const frontValue = typeof rawCard.front === 'string' ? rawCard.front.trim() : '';
    const backValue = typeof rawCard.back === 'string' ? rawCard.back.trim() : '';

    if (!frontValue) {
      issues.push({
        path: `${basePath}.front`,
        message: `Card #${index + 1} is missing a non-empty "front" string.`,
      });
    }

    if (!backValue) {
      issues.push({
        path: `${basePath}.back`,
        message: `Card #${index + 1} is missing a non-empty "back" string.`,
      });
    }

    let topicTags: string[] = [];
    if (rawCard.topicTags !== undefined) {
      if (!Array.isArray(rawCard.topicTags)) {
        issues.push({
          path: `${basePath}.topicTags`,
          message: `Card #${index + 1} "topicTags" must be an array of strings.`,
        });
      } else {
        const invalidTagIndex = rawCard.topicTags.findIndex(
          (tag) => typeof tag !== 'string' || tag.trim().length === 0,
        );
        if (invalidTagIndex !== -1) {
          issues.push({
            path: `${basePath}.topicTags[${invalidTagIndex}]`,
            message: `Card #${index + 1} contains an empty or non-string topic tag.`,
          });
        } else {
          topicTags = Array.from(
            new Set(rawCard.topicTags.map((tag) => (tag as string).trim())),
          );
        }
      }
    }

    let suggestedSubjectFolder: string | undefined;
    if (rawCard.suggestedSubjectFolder !== undefined) {
      if (typeof rawCard.suggestedSubjectFolder !== 'string') {
        issues.push({
          path: `${basePath}.suggestedSubjectFolder`,
          message: `Card #${index + 1} "suggestedSubjectFolder" must be a string.`,
        });
      } else if (rawCard.suggestedSubjectFolder.trim().length > 0) {
        suggestedSubjectFolder = rawCard.suggestedSubjectFolder.trim();
      }
    }

    validatedCards.push({
      front: frontValue,
      back: backValue,
      topicTags,
      ...(suggestedSubjectFolder ? { suggestedSubjectFolder } : {}),
    });
  });

  if (issues.length > 0) {
    return {
      isValid: false,
      deck: null,
      issues,
    };
  }

  return {
    isValid: true,
    deck: {
      schemaVersion,
      deckTitle:
        typeof parsed.deckTitle === 'string' && parsed.deckTitle.trim().length > 0
          ? parsed.deckTitle.trim()
          : undefined,
      suggestedSubjectFolder:
        typeof parsed.suggestedSubjectFolder === 'string' &&
        parsed.suggestedSubjectFolder.trim().length > 0
          ? parsed.suggestedSubjectFolder.trim()
          : undefined,
      cards: validatedCards,
    },
    issues: [],
  };
}
