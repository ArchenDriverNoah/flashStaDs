import { describe, expect, it } from 'vitest';
import { exampleExternalDeck, validateExternalDeckJson } from '../utils/deckValidator';

describe('deckValidator', () => {
  it('validates the built-in example external deck', () => {
    const raw = JSON.stringify(exampleExternalDeck, null, 2);
    const result = validateExternalDeckJson(raw);

    expect(result.isValid).toBe(true);
    expect(result.issues).toHaveLength(0);
    expect(result.deck?.cards).toHaveLength(exampleExternalDeck.cards.length);
  });

  it('strips markdown json fences before validating', () => {
    const raw = '```json\n' + JSON.stringify(exampleExternalDeck) + '\n```';
    const result = validateExternalDeckJson(raw);

    expect(result.isValid).toBe(true);
    expect(result.deck?.deckTitle).toBe(exampleExternalDeck.deckTitle);
  });

  it('reports helpful syntax hints for malformed JSON', () => {
    const result = validateExternalDeckJson('{ "cards": [ { "front": "Q", "back": "A", } ] }');

    expect(result.isValid).toBe(false);
    expect(result.issues[0].path).toBe('$');
    expect(result.issues[0].message).toContain('JSON syntax error');
    expect(result.issues[0].hint).toBeTruthy();
  });

  it('reports field-level validation issues for incomplete cards', () => {
    const invalidPayload = JSON.stringify({
      schemaVersion: 1,
      cards: [
        {
          front: '   ',
          back: 'Definition',
          topicTags: 'not-an-array',
        },
      ],
    });
    const result = validateExternalDeckJson(invalidPayload);

    expect(result.isValid).toBe(false);
    expect(result.issues.map((issue) => issue.path)).toEqual(
      expect.arrayContaining(['$.cards[0].front', '$.cards[0].topicTags']),
    );
  });
});
