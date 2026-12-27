/**
 * Serializable inline text model used by the PDF text component.
 *
 * Selection offsets are UTF-16 offsets, matching String.slice() and the
 * browser Selection API. The model stays independent from any editor UI.
 */
export type PdfTextStyleValue = string | number | boolean;
export type PdfTextStyle = Record<string, PdfTextStyleValue>;
export type PdfTextStylePatch = Record<string, PdfTextStyleValue | null | undefined>;

export interface PdfTextSegment {
  type: 'text';
  style: PdfTextStyle;
  content: string;
}

export function createPdfTextSegment(
  content: string,
  style: PdfTextStyle = {}
): PdfTextSegment {
  return {
    type: 'text',
    style: { ...style },
    content
  };
}

function areStylesEqual(left: PdfTextStyle, right: PdfTextStyle): boolean {
  const leftKeys = Object.keys(left).sort();
  const rightKeys = Object.keys(right).sort();

  if (leftKeys.length !== rightKeys.length) return false;

  return leftKeys.every(
    (key, index) => key === rightKeys[index] && left[key] === right[key]
  );
}

/**
 * Removes empty fragments and joins adjacent fragments with identical styles.
 * Input and output are never mutated.
 */
export function normalizePdfTextSegments(
  segments: readonly PdfTextSegment[]
): PdfTextSegment[] {
  const normalized: PdfTextSegment[] = [];

  for (const segment of segments) {
    if (segment.type !== 'text' || segment.content.length === 0) continue;

    const style = { ...segment.style };
    const previous = normalized.at(-1);

    if (previous && areStylesEqual(previous.style, style)) {
      previous.content += segment.content;
      continue;
    }

    normalized.push(createPdfTextSegment(segment.content, style));
  }

  return normalized;
}

export function getPdfTextContent(segments: readonly PdfTextSegment[]): string {
  return segments.map((segment) => segment.content).join('');
}

/**
 * Applies a style patch to a half-open text range [start, end).
 *
 * Segments intersecting the selection are split into left / selected / right
 * fragments. A null or undefined style value removes that property from the
 * selected fragment. Adjacent fragments with identical styles are merged.
 */
export function applyPdfTextStyle(
  segments: readonly PdfTextSegment[],
  selectionStart: number,
  selectionEnd: number,
  stylePatch: PdfTextStylePatch
): PdfTextSegment[] {
  const source = normalizePdfTextSegments(segments);
  const totalLength = source.reduce((length, segment) => length + segment.content.length, 0);

  if (
    !Number.isFinite(selectionStart) ||
    !Number.isFinite(selectionEnd) ||
    Object.keys(stylePatch).length === 0
  ) {
    return source;
  }

  const start = Math.max(0, Math.min(totalLength, Math.min(selectionStart, selectionEnd)));
  const end = Math.max(0, Math.min(totalLength, Math.max(selectionStart, selectionEnd)));

  if (start === end) return source;

  const result: PdfTextSegment[] = [];
  let cursor = 0;

  for (const segment of source) {
    const segmentStart = cursor;
    const segmentEnd = cursor + segment.content.length;
    cursor = segmentEnd;

    const overlapStart = Math.max(start, segmentStart);
    const overlapEnd = Math.min(end, segmentEnd);

    if (overlapStart >= overlapEnd) {
      result.push(createPdfTextSegment(segment.content, segment.style));
      continue;
    }

    const localStart = overlapStart - segmentStart;
    const localEnd = overlapEnd - segmentStart;

    if (localStart > 0) {
      result.push(
        createPdfTextSegment(segment.content.slice(0, localStart), segment.style)
      );
    }

    const selectedStyle: PdfTextStyle = { ...segment.style };
    for (const [property, value] of Object.entries(stylePatch)) {
      if (value === null || value === undefined) {
        delete selectedStyle[property];
      } else {
        selectedStyle[property] = value;
      }
    }

    result.push(
      createPdfTextSegment(segment.content.slice(localStart, localEnd), selectedStyle)
    );

    if (localEnd < segment.content.length) {
      result.push(
        createPdfTextSegment(segment.content.slice(localEnd), segment.style)
      );
    }
  }

  return normalizePdfTextSegments(result);
}

/** Convenience method to remove one or more inline style properties on a range. */
export function removePdfTextStyle(
  segments: readonly PdfTextSegment[],
  selectionStart: number,
  selectionEnd: number,
  ...properties: string[]
): PdfTextSegment[] {
  return applyPdfTextStyle(
    segments,
    selectionStart,
    selectionEnd,
    Object.fromEntries(properties.map((property) => [property, null]))
  );
}
