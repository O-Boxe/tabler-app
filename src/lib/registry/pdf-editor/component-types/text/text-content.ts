/**
 * Serializable inline text model used by the PDF text component.
 * Selection offsets use UTF-16, matching String.slice() and the DOM Selection API.
 */
export type PdfTextStyleValue = string | number | boolean;
export type PdfTextStyle = Record<string, PdfTextStyleValue>;
export type PdfTextStylePatch = Record<string, PdfTextStyleValue | null | undefined>;

export interface PdfTextSegment {
  type: 'text';
  style: PdfTextStyle;
  content: string;
}

export interface PdfVariableTextSegment {
  type: 'variable';
  variableId: string;
  /** Resolved editor preview value (for example {{customer_name}}). */
  content: string;
  style: PdfTextStyle;
}

export type PdfRichTextSegment = PdfTextSegment | PdfVariableTextSegment;

export interface PdfTextVariableReference {
  id: string;
  name: string;
}

export function createPdfTextSegment(content: string, style: PdfTextStyle = {}): PdfTextSegment {
  return { type: 'text', style: { ...style }, content };
}

export function createPdfVariableTextSegment(
  variableId: string,
  content: string,
  style: PdfTextStyle = {}
): PdfVariableTextSegment {
  return { type: 'variable', variableId, content, style: { ...style } };
}

function areStylesEqual(left: PdfTextStyle, right: PdfTextStyle): boolean {
  const leftKeys = Object.keys(left).sort();
  const rightKeys = Object.keys(right).sort();
  return leftKeys.length === rightKeys.length &&
    leftKeys.every((key, index) => key === rightKeys[index] && left[key] === right[key]);
}

function applyStylePatch(style: PdfTextStyle, patch: PdfTextStylePatch): PdfTextStyle {
  const next = { ...style };
  for (const [property, value] of Object.entries(patch)) {
    if (value === null || value === undefined) delete next[property];
    else next[property] = value;
  }
  return next;
}

/** Normalize text fragments, but never merge or discard variable atoms. */
export function normalizePdfTextSegments(
  segments: readonly PdfRichTextSegment[]
): PdfRichTextSegment[] {
  const normalized: PdfRichTextSegment[] = [];
  for (const segment of segments) {
    if (segment.type === 'variable') {
      if (!segment.variableId) continue;
      normalized.push(createPdfVariableTextSegment(segment.variableId, segment.content ?? '', segment.style ?? {}));
      continue;
    }
    if (segment.content.length === 0) continue;
    const style = { ...segment.style };
    const previous = normalized.at(-1);
    if (previous?.type === 'text' && areStylesEqual(previous.style, style)) {
      previous.content += segment.content;
    } else {
      normalized.push(createPdfTextSegment(segment.content, style));
    }
  }
  return normalized;
}

export function getPdfTextContent(segments: readonly PdfRichTextSegment[]): string {
  return segments.map((segment) => segment.content).join('');
}

/** Upgrade legacy {{variableId}} tokens into atomic variable segments. */
export function createPdfTextSegmentsFromContent(
  content: string,
  variables: readonly PdfTextVariableReference[],
  style: PdfTextStyle = {}
): PdfRichTextSegment[] {
  const byId = new Map(variables.map((variable) => [variable.id, variable]));
  const pattern = /\\{\\{([\\w-]+)\\}\\}/g;
  const result: PdfRichTextSegment[] = [];
  let cursor = 0;
  for (const match of content.matchAll(pattern)) {
    const id = match[1];
    const variable = byId.get(id);
    const index = match.index ?? 0;
    if (!variable) continue;
    if (index > cursor) result.push(createPdfTextSegment(content.slice(cursor, index), style));
    result.push(createPdfVariableTextSegment(id, `{{${variable.name}}}`, style));
    cursor = index + match[0].length;
  }
  if (cursor < content.length || result.length === 0) {
    result.push(createPdfTextSegment(content.slice(cursor), style));
  }
  return normalizePdfTextSegments(result);
}

/** Refreshes the display value of variable atoms when a variable is renamed. */
export function resolvePdfVariablePreview(
  segments: readonly PdfRichTextSegment[],
  variables: readonly PdfTextVariableReference[]
): PdfRichTextSegment[] {
  const names = new Map(variables.map((variable) => [variable.id, variable.name]));
  return normalizePdfTextSegments(segments.map((segment) =>
    segment.type === 'variable'
      ? createPdfVariableTextSegment(segment.variableId, `{{${names.get(segment.variableId) ?? segment.variableId}}}`, segment.style)
      : createPdfTextSegment(segment.content, segment.style)
  ));
}

/** Expand a selection to include every variable atom it intersects. */
export function expandPdfTextSelectionToVariables(
  segments: readonly PdfRichTextSegment[],
  selectionStart: number,
  selectionEnd: number
): { start: number; end: number } {
  const source = normalizePdfTextSegments(segments);
  const totalLength = source.reduce((length, segment) => length + segment.content.length, 0);
  let start = Math.max(0, Math.min(totalLength, Math.min(selectionStart, selectionEnd)));
  let end = Math.max(0, Math.min(totalLength, Math.max(selectionStart, selectionEnd)));
  if (start === end) return { start, end };

  let cursor = 0;
  for (const segment of source) {
    const segmentStart = cursor;
    const segmentEnd = cursor + segment.content.length;
    cursor = segmentEnd;
    if (segment.type === 'variable' && start < segmentEnd && end > segmentStart) {
      start = Math.min(start, segmentStart);
      end = Math.max(end, segmentEnd);
    }
  }
  return { start, end };
}

/**
 * Applies formatting to [start, end). Text fragments can split; if the range
 * touches any part of a variable atom, its entire segment receives the style.
 */
export function applyPdfTextStyle(
  segments: readonly PdfRichTextSegment[],
  selectionStart: number,
  selectionEnd: number,
  stylePatch: PdfTextStylePatch
): PdfRichTextSegment[] {
  const source = normalizePdfTextSegments(segments);
  const totalLength = source.reduce((length, segment) => length + segment.content.length, 0);
  if (!Number.isFinite(selectionStart) || !Number.isFinite(selectionEnd) || Object.keys(stylePatch).length === 0) {
    return source;
  }
  const start = Math.max(0, Math.min(totalLength, Math.min(selectionStart, selectionEnd)));
  const end = Math.max(0, Math.min(totalLength, Math.max(selectionStart, selectionEnd)));
  if (start === end) return source;

  const result: PdfRichTextSegment[] = [];
  let cursor = 0;
  for (const segment of source) {
    const segmentStart = cursor;
    const segmentEnd = cursor + segment.content.length;
    cursor = segmentEnd;
    const overlapStart = Math.max(start, segmentStart);
    const overlapEnd = Math.min(end, segmentEnd);
    if (overlapStart >= overlapEnd) {
      result.push(segment.type === 'variable'
        ? createPdfVariableTextSegment(segment.variableId, segment.content, segment.style)
        : createPdfTextSegment(segment.content, segment.style));
      continue;
    }

    const selectedStyle = applyStylePatch(segment.style, stylePatch);
    if (segment.type === 'variable') {
      result.push(createPdfVariableTextSegment(segment.variableId, segment.content, selectedStyle));
      continue;
    }

    const localStart = overlapStart - segmentStart;
    const localEnd = overlapEnd - segmentStart;
    if (localStart > 0) result.push(createPdfTextSegment(segment.content.slice(0, localStart), segment.style));
    result.push(createPdfTextSegment(segment.content.slice(localStart, localEnd), selectedStyle));
    if (localEnd < segment.content.length) result.push(createPdfTextSegment(segment.content.slice(localEnd), segment.style));
  }
  return normalizePdfTextSegments(result);
}

export function removePdfTextStyle(
  segments: readonly PdfRichTextSegment[],
  selectionStart: number,
  selectionEnd: number,
  ...properties: string[]
): PdfRichTextSegment[] {
  return applyPdfTextStyle(
    segments,
    selectionStart,
    selectionEnd,
    Object.fromEntries(properties.map((property) => [property, null]))
  );
}
