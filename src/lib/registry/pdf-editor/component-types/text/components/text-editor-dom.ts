import {
  createPdfTextSegment,
  createPdfVariableTextSegment,
  normalizePdfTextSegments,
  type PdfRichTextSegment,
  type PdfTextStyle
} from '../text-content';

function escapeHtml(value: string): string {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
}

function styleToCss(style: PdfTextStyle, scaleMultiplier: string | number = 1): string {
  const entries: string[] = [];
  if (style.fontWeight) entries.push(`font-weight:${style.fontWeight === 'bold' ? '700' : style.fontWeight}`);
  if (style.fontStyle) entries.push(`font-style:${style.fontStyle}`);
  if (style.textDecoration) entries.push(`text-decoration:${style.textDecoration}`);
  if (style.fontSize) entries.push(`font-size:calc(${style.fontSize} * ${scaleMultiplier} * 1px)`);
  const lineHeight = style.lineHeight ?? style.fontSize ?? 14;
  entries.push(`line-height:calc(${lineHeight} * ${scaleMultiplier} * 1px)`);
  if (style.fontFamily) entries.push(`font-family:${style.fontFamily}`);
  if (style.color) entries.push(`color:${style.color}`);
  if (style.backgroundColor) entries.push(`background-color:${style.backgroundColor}`);
  return entries.join(';');
}

export function renderPdfTextEditorHtml(segments: readonly PdfRichTextSegment[], scaleMultiplier: string | number = 1): string {
  const normalized = normalizePdfTextSegments(segments);
  const html = normalized.map((segment) => {
    const style = escapeHtml(JSON.stringify(segment.style));
    const css = styleToCss(segment.style, scaleMultiplier);
    if (segment.type === 'variable') {
      return `<span data-pdf-variable-id="${escapeHtml(segment.variableId)}" data-pdf-style="${style}" contenteditable="false" class="pdf-variable-token" style="${escapeHtml(css)}">${escapeHtml(segment.content)}</span>`;
    }
    return `<span data-pdf-style="${style}" style="${escapeHtml(css)}">${escapeHtml(segment.content).replaceAll('\n', '<br>')}</span>`;
  }).join('');
  return html + (normalized.at(-1)?.type === 'variable' ? '<span data-pdf-caret-tail><br></span>' : '');
}

export function collectPdfTextEditorSegments(root: Node): PdfRichTextSegment[] {
  const result: PdfRichTextSegment[] = [];
  const walk = (node: Node, inherited: PdfTextStyle = {}) => {
    if (node.nodeType === Node.TEXT_NODE) {
      const text = node.textContent ?? '';
      if (text) result.push(createPdfTextSegment(text, inherited));
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    const element = node as HTMLElement;
    if (element.hasAttribute('data-pdf-caret-tail')) {
      const editableText = element.textContent?.replaceAll('\\u200b', '') ?? '';
      if (editableText) result.push(createPdfTextSegment(editableText));
      return;
    }
    if (element.tagName === 'BR') {
      result.push(createPdfTextSegment('\n', inherited));
      return;
    }
    let style = inherited;
    const rawStyle = element.dataset.pdfStyle;
    if (rawStyle) {
      try { style = { ...inherited, ...JSON.parse(rawStyle) as PdfTextStyle }; } catch { /* ignore malformed editor metadata */ }
    }
    const variableId = element.dataset.pdfVariableId;
    if (variableId) {
      result.push(createPdfVariableTextSegment(variableId, element.textContent ?? '', style));
      return;
    }
    element.childNodes.forEach((child) => walk(child, style));
  };
  root.childNodes.forEach((node, index) => {
    if (index > 0 && node instanceof HTMLElement && ['DIV', 'P'].includes(node.tagName)) {
      result.push(createPdfTextSegment('\n'));
    }
    walk(node);
  });
  return normalizePdfTextSegments(result);
}
