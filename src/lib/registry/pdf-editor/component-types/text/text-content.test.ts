import { describe, expect, it } from 'vitest';
import {
  applyPdfTextStyle,
  createPdfTextSegment,
  createPdfVariableTextSegment,
  createPdfTextSegmentsFromContent,
  expandPdfTextSelectionToVariables,
  getPdfTextContent,
  normalizePdfTextSegments,
  removePdfTextStyle,
  type PdfTextSegment
} from './text-content';

describe('PDF rich text segments', () => {
  it('splits a segment into left, styled selection and right fragments', () => {
    const source = [createPdfTextSegment('exemple : mon animal', { fontSize: 12 })];

    const result = applyPdfTextStyle(source, 4, 13, { fontWeight: 'bold' });

    expect(result).toEqual([
      createPdfTextSegment('exem', { fontSize: 12 }),
      createPdfTextSegment('ple : mon', { fontSize: 12, fontWeight: 'bold' }),
      createPdfTextSegment(' animal', { fontSize: 12 })
    ]);
    expect(getPdfTextContent(result)).toBe('exemple : mon animal');
  });

  it('applies a style across multiple existing segments without losing their styles', () => {
    const source = [
      createPdfTextSegment('Hello ', { fontSize: 12 }),
      createPdfTextSegment('beautiful', { fontSize: 14, color: '#111111' }),
      createPdfTextSegment(' world', { fontSize: 12 })
    ];

    const result = applyPdfTextStyle(source, 3, 16, { fontWeight: 'bold' });

    expect(result).toEqual([
      createPdfTextSegment('Hel', { fontSize: 12 }),
      createPdfTextSegment('lo ', { fontSize: 12, fontWeight: 'bold' }),
      createPdfTextSegment('beautiful', {
        fontSize: 14,
        color: '#111111',
        fontWeight: 'bold'
      }),
      createPdfTextSegment(' ', { fontSize: 12, fontWeight: 'bold' }),
      createPdfTextSegment('world', { fontSize: 12 })
    ]);
    expect(getPdfTextContent(result)).toBe('Hello beautiful world');
  });

  it('merges adjacent fragments when the resulting styles are identical', () => {
    const source = [
      createPdfTextSegment('Hello ', { fontSize: 12 }),
      createPdfTextSegment('world', { fontSize: 12 })
    ];

    const result = applyPdfTextStyle(source, 0, 11, { color: '#ff0000' });

    expect(result).toEqual([
      createPdfTextSegment('Hello world', { fontSize: 12, color: '#ff0000' })
    ]);
  });

  it('preserves existing inline styles and overrides only patched properties', () => {
    const source = [
      createPdfTextSegment('animal', {
        fontSize: 12,
        color: '#111111',
        fontWeight: 'normal'
      })
    ];

    const result = applyPdfTextStyle(source, 1, 5, {
      fontWeight: 'bold',
      color: '#ff0000'
    });

    expect(result).toEqual([
      createPdfTextSegment('a', {
        fontSize: 12,
        color: '#111111',
        fontWeight: 'normal'
      }),
      createPdfTextSegment('nima', {
        fontSize: 12,
        color: '#ff0000',
        fontWeight: 'bold'
      }),
      createPdfTextSegment('l', {
        fontSize: 12,
        color: '#111111',
        fontWeight: 'normal'
      })
    ]);
  });

  it('removes style properties from only the selected range', () => {
    const source = [
      createPdfTextSegment('one two', {
        fontSize: 12,
        fontWeight: 'bold',
        color: '#222222'
      })
    ];

    const result = removePdfTextStyle(source, 4, 7, 'fontWeight');

    expect(result).toEqual([
      createPdfTextSegment('one ', {
        fontSize: 12,
        fontWeight: 'bold',
        color: '#222222'
      }),
      createPdfTextSegment('two', {
        fontSize: 12,
        color: '#222222'
      })
    ]);
  });

  it('normalizes reversed and out-of-bounds selections', () => {
    const source = [createPdfTextSegment('abcdef')];

    expect(applyPdfTextStyle(source, 5, -2, { fontStyle: 'italic' })).toEqual([
      createPdfTextSegment('abcde', { fontStyle: 'italic' }),
      createPdfTextSegment('f')
    ]);
  });

  it('returns an unchanged normalized value for a collapsed selection', () => {
    const source = [
      createPdfTextSegment('ab', { fontSize: 12 }),
      createPdfTextSegment('cd', { fontSize: 12 })
    ];

    expect(applyPdfTextStyle(source, 2, 2, { fontWeight: 'bold' })).toEqual([
      createPdfTextSegment('abcd', { fontSize: 12 })
    ]);
  });

  it('normalizes adjacent equal styles and removes empty fragments', () => {
    const source: PdfTextSegment[] = [
      createPdfTextSegment('A', { fontSize: 12 }),
      createPdfTextSegment('', { fontSize: 20 }),
      createPdfTextSegment('B', { fontSize: 12 }),
      createPdfTextSegment('C', { fontSize: 14 })
    ];

    expect(normalizePdfTextSegments(source)).toEqual([
      createPdfTextSegment('AB', { fontSize: 12 }),
      createPdfTextSegment('C', { fontSize: 14 })
    ]);
  });

  it('does not mutate the original segment array or styles', () => {
    const source = [createPdfTextSegment('sample', { fontSize: 12 })];
    const snapshot = structuredClone(source);

    applyPdfTextStyle(source, 1, 4, { fontWeight: 'bold' });

    expect(source).toEqual(snapshot);
  });

  it('uses JavaScript string offsets, including UTF-16 surrogate pairs', () => {
    const source = [createPdfTextSegment('A🐈B')];

    const result = applyPdfTextStyle(source, 1, 3, { fontWeight: 'bold' });

    expect(result).toEqual([
      createPdfTextSegment('A'),
      createPdfTextSegment('🐈', { fontWeight: 'bold' }),
      createPdfTextSegment('B')
    ]);
  });

  it('keeps a variable atomic when a selection touches only part of it', () => {
    const source = [
      createPdfTextSegment('Hello '),
      createPdfVariableTextSegment('customer-id', '{{customer_name}}', { color: '#222222' }),
      createPdfTextSegment(', welcome!')
    ];

    const result = applyPdfTextStyle(source, 9, 12, { fontWeight: 'bold' });

    expect(result).toEqual([
      createPdfTextSegment('Hello '),
      createPdfVariableTextSegment('customer-id', '{{customer_name}}', {
        color: '#222222',
        fontWeight: 'bold'
      }),
      createPdfTextSegment(', welcome!')
    ]);
    expect(result.filter((segment) => segment.type === 'variable')).toHaveLength(1);
    expect(getPdfTextContent(result)).toBe('Hello {{customer_name}}, welcome!');
  });

  it('keeps variable identity and styles when selection spans text and a variable', () => {
    const source = [
      createPdfTextSegment('Hi '),
      createPdfVariableTextSegment('customer-id', '{{customer_name}}'),
      createPdfTextSegment('!')
    ];

    const result = applyPdfTextStyle(source, 1, 8, { color: '#ff0000' });

    expect(result).toEqual([
      createPdfTextSegment('H', { }),
      createPdfTextSegment('i ', { color: '#ff0000' }),
      createPdfVariableTextSegment('customer-id', '{{customer_name}}', { color: '#ff0000' }),
      createPdfTextSegment('!', {})
    ]);
  });

  it('upgrades legacy variable tokens into stable variable segments', () => {
    expect(createPdfTextSegmentsFromContent('Hello {{abc-123}}!', [
      { id: 'abc-123', name: 'customer_name' }
    ])).toEqual([
      createPdfTextSegment('Hello '),
      createPdfVariableTextSegment('abc-123', '{{customer_name}}'),
      createPdfTextSegment('!')
    ]);
  });

  it('expands a partial selection to the complete variable boundaries', () => {
    const segments = [
      createPdfTextSegment('Hello '),
      createPdfVariableTextSegment('customer-id', '{{customer_name}}'),
      createPdfTextSegment('!')
    ];

    expect(expandPdfTextSelectionToVariables(segments, 9, 12)).toEqual({
      start: 6,
      end: 23
    });
  });
});
