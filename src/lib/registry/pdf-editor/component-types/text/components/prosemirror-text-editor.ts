import { Schema, type Node as ProseMirrorNode, type Mark } from 'prosemirror-model';
import { EditorState, TextSelection } from 'prosemirror-state';
import { EditorView } from 'prosemirror-view';
import type { PdfRichTextSegment, PdfTextStyle, PdfTextStylePatch } from '../text-content';
import { normalizePdfTextSegments } from '../text-content';

const styleMark = {
  attrs: { style: { default: {} } },
  inclusive: true,
  parseDOM: [{ tag: 'span[data-pdf-style]' }],
  toDOM(mark: Mark) {
    const style = mark.attrs.style as PdfTextStyle;
    return ['span', { 'data-pdf-style': JSON.stringify(style), style: styleToCss(style) }, 0] as const;
  }
};

export const pdfTextSchema = new Schema({
  nodes: {
    doc: { content: 'paragraph' },
    paragraph: {
      content: 'inline*',
      toDOM: () => ['p', { class: 'pdf-text-paragraph' }, 0]
    },
    text: { group: 'inline' },
    variable: {
      inline: true,
      group: 'inline',
      atom: true,
      selectable: true,
      attrs: {
        variableId: {},
        content: { default: '' }
      },
      toDOM(node) {
        return ['span', {
          class: 'pdf-variable-token',
          'data-pdf-variable-id': node.attrs.variableId,
          contenteditable: 'false'
        }, node.attrs.content];
      },
      parseDOM: [{
        tag: 'span[data-pdf-variable-id]',
        getAttrs(dom) {
          const element = dom as HTMLElement;
          return {
            variableId: element.dataset.pdfVariableId,
            content: element.textContent ?? ''
          };
        }
      }]
    }
  },
  marks: { style: styleMark }
});

function styleToCss(style: PdfTextStyle): string {
  const css: string[] = [];
  if (style.fontWeight != null) css.push(`font-weight:${style.fontWeight === 'bold' ? '700' : style.fontWeight}`);
  if (style.fontStyle != null) css.push(`font-style:${style.fontStyle}`);
  if (style.textDecoration != null) css.push(`text-decoration:${style.textDecoration}`);
  if (style.fontSize != null) css.push(`font-size:${style.fontSize}px`);
  if (style.fontFamily != null) css.push(`font-family:${style.fontFamily}`);
  if (style.color != null) css.push(`color:${style.color}`);
  if (style.backgroundColor != null) css.push(`background-color:${style.backgroundColor}`);
  return css.join(';');
}

function getStyle(node: ProseMirrorNode): PdfTextStyle {
  const mark = node.marks.find((item) => item.type.name === 'style');
  return { ...((mark?.attrs.style ?? {}) as PdfTextStyle) };
}

export function pdfSegmentsToDocument(segments: readonly PdfRichTextSegment[]): ProseMirrorNode {
  const content = normalizePdfTextSegments(segments).map((segment) => {
    const marks = Object.keys(segment.style).length
      ? [pdfTextSchema.mark('style', { style: { ...segment.style } })]
      : [];
    if (segment.type === 'variable') {
      return pdfTextSchema.node('variable', {
        variableId: segment.variableId,
        content: segment.content
      }, null, marks);
    }
    return pdfTextSchema.text(segment.content, marks);
  });
  return pdfTextSchema.node('doc', null, [pdfTextSchema.node('paragraph', null, content)]);
}

export function pdfDocumentToSegments(doc: ProseMirrorNode): PdfRichTextSegment[] {
  const result: PdfRichTextSegment[] = [];
  doc.firstChild?.forEach((node) => {
    const style = getStyle(node);
    if (node.type.name === 'variable') {
      result.push({
        type: 'variable',
        variableId: String(node.attrs.variableId),
        content: String(node.attrs.content ?? ''),
        style
      });
    } else if (node.isText) {
      result.push({ type: 'text', content: node.text ?? '', style });
    }
  });
  return normalizePdfTextSegments(result);
}

export function createPdfTextEditorState(segments: readonly PdfRichTextSegment[]) {
  return EditorState.create({ schema: pdfTextSchema, doc: pdfSegmentsToDocument(segments) });
}

export function applyPdfEditorStyle(view: EditorView, patch: PdfTextStylePatch) {
  const { from, to } = view.state.selection;
  const range = from === to ? { from: 1, to: view.state.doc.content.size - 1 } : { from, to };
  if (range.from >= range.to || !Object.keys(patch).length) return;
  const tr = view.state.tr;
  view.state.doc.nodesBetween(range.from, range.to, (node, pos) => {
    if (!node.isInline) return;
    const current = getStyle(node);
    const next = { ...current };
    for (const [key, value] of Object.entries(patch)) {
      if (value == null) delete next[key];
      else next[key] = value;
    }
    const mark = next && Object.keys(next).length
      ? pdfTextSchema.mark('style', { style: next })
      : null;
    const start = Math.max(range.from, pos);
    const end = Math.min(range.to, pos + node.nodeSize);
    tr.removeMark(start, end, pdfTextSchema.marks.style);
    if (mark && start < end) tr.addMark(start, end, mark);
  });
  if (tr.docChanged || tr.steps.length) view.dispatch(tr);
}

export function togglePdfEditorStyle(view: EditorView, property: string, value: string) {
  const segments = pdfDocumentToSegments(view.state.doc);
  const { from, to } = view.state.selection;
  const allActive = segments.length > 0 && segments.every((segment) => segment.style[property] === value);
  applyPdfEditorStyle(view, { [property]: allActive ? null : value });
}

export function focusPdfTextEditor(view: EditorView) {
  view.focus();
}

export { EditorView, EditorState, TextSelection };
