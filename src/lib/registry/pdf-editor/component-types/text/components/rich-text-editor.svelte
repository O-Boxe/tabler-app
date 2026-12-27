<script lang="ts">
  import {
    Bold, Italic, Underline, Strikethrough, Highlighter, Link2, RemoveFormatting
  } from '@lucide/svelte';
  import * as Button from '#lib/components/ui/button';
  import * as Select from '#lib/components/ui/select';
  import { Input } from '#lib/components/ui/input';
  import { textEditorElements } from '../text-editor-bridge.svelte';
  import {
    applyPdfTextStyle,
    expandPdfTextSelectionToVariables,
    createPdfTextSegment,
    createPdfVariableTextSegment,
    getPdfTextContent,
    normalizePdfTextSegments,
    type PdfRichTextSegment,
    type PdfTextStyle,
    type PdfTextStylePatch
  } from '../text-content';

  interface Props {
    componentId: string;
    value: PdfRichTextSegment[];
    onChange: (value: PdfRichTextSegment[]) => void;
  }

  let { componentId, value, onChange }: Props = $props();
  let editor: HTMLDivElement = $state() as HTMLDivElement;

  $effect(() => {
    const unsubscribe = textEditorElements.subscribe((elements) => {
      editor = elements.get(componentId)!;
    });
    return unsubscribe;
  });

  $effect(() => {
    if (!editor) return;
    editor.addEventListener('input', handleInput);
    editor.addEventListener('keyup', updateSelectionState);
    editor.addEventListener('mouseup', updateSelectionState);
    editor.addEventListener('focus', updateSelectionState);
    return () => {
      editor.removeEventListener('input', handleInput);
      editor.removeEventListener('keyup', updateSelectionState);
      editor.removeEventListener('mouseup', updateSelectionState);
      editor.removeEventListener('focus', updateSelectionState);
    };
  });
  let selection: { start: number; end: number } | null = $state(null);
  let fontSize = $state('24');
  let fontFamily = $state('Arial, Helvetica, sans-serif');
  let textColor = $state('#111827');
  let highlightColor = $state('#fff2a8');
  let hasSelection = $state(false);
  let toolbarStyles = $state<{
    fontWeight: string | null;
    fontStyle: string | null;
    textDecoration: string | null;
    fontSize: string | null;
    fontFamily: string | null;
    color: string | null;
    backgroundColor: string | null;
  }>({
    fontWeight: null, fontStyle: null, textDecoration: null,
    fontSize: '24', fontFamily: 'Arial, Helvetica, sans-serif',
    color: '#111827', backgroundColor: '#fff2a8'
  });
  let skipNextExternalSync = false;

  const fontFamilies = [
    { label: 'Arial', value: 'Arial, Helvetica, sans-serif' },
    { label: 'Inter', value: 'Inter, Arial, sans-serif' },
    { label: 'Georgia', value: 'Georgia, serif' },
    { label: 'Times New Roman', value: '"Times New Roman", serif' },
    { label: 'Courier New', value: '"Courier New", monospace' },
    { label: 'Verdana', value: 'Verdana, sans-serif' }
  ];

  function escapeHtml(value: string): string {
    return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
  }

  function styleToCss(style: PdfTextStyle): string {
    const entries: string[] = [];
    if (style.fontWeight) entries.push(`font-weight:${style.fontWeight === 'bold' ? '700' : style.fontWeight}`);
    if (style.fontStyle) entries.push(`font-style:${style.fontStyle}`);
    if (style.textDecoration) entries.push(`text-decoration:${style.textDecoration}`);
    if (style.fontSize) entries.push(`font-size:${style.fontSize}px`);
    if (style.fontFamily) entries.push(`font-family:${style.fontFamily}`);
    if (style.color) entries.push(`color:${style.color}`);
    if (style.backgroundColor) entries.push(`background-color:${style.backgroundColor}`);
    return entries.join(';');
  }

  function renderHtml(segments: readonly PdfRichTextSegment[]): string {
    const html = normalizePdfTextSegments(segments).map((segment) => {
      const style = escapeHtml(JSON.stringify(segment.style));
      const css = styleToCss(segment.style);
      if (segment.type === 'variable') {
        return `<span data-pdf-variable-id="${escapeHtml(segment.variableId)}" data-pdf-style="${style}" contenteditable="false" class="pdf-variable-token" style="${escapeHtml(css)}">${escapeHtml(segment.content)}</span>`;
      }
      return `<span data-pdf-style="${style}" style="${escapeHtml(css)}">${escapeHtml(segment.content).replaceAll('\n', '<br>')}</span>`;
    }).join('');
    const last = normalizePdfTextSegments(segments).at(-1);
    return html + (last?.type === 'variable' ? '<span data-pdf-caret-tail><br></span>' : '');
  }

  function collectSegments(root: Node): PdfRichTextSegment[] {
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

  function getSelectionOffsets(): { start: number; end: number } | null {
    if (!editor) return null;
    const active = window.getSelection();
    if (!active || active.rangeCount === 0 || !editor.contains(active.anchorNode)) return null;
    const range = active.getRangeAt(0);
    const before = range.cloneRange();
    before.selectNodeContents(editor);
    before.setEnd(range.startContainer, range.startOffset);
    const selected = range.toString();
    const start = before.toString().length;
    return { start, end: start + selected.length };
  }

  function restoreSelection(start: number, end: number) {
    if (!editor) return;
    const walker = document.createTreeWalker(editor, NodeFilter.SHOW_TEXT);
    let node: Node | null;
    let cursor = 0;
    let startNode: Node | null = null;
    let endNode: Node | null = null;
    let startOffset = 0;
    let endOffset = 0;

    while ((node = walker.nextNode())) {
      const length = node.textContent?.length ?? 0;
      if (!startNode && start <= cursor + length) {
        startNode = node;
        startOffset = Math.max(0, start - cursor);
      }
      if (end <= cursor + length) {
        endNode = node;
        endOffset = Math.max(0, end - cursor);
        break;
      }
      cursor += length;
    }

    if (!startNode || !endNode) return;
    const range = document.createRange();
    range.setStart(startNode, Math.min(startOffset, startNode.textContent?.length ?? 0));
    range.setEnd(endNode, Math.min(endOffset, endNode.textContent?.length ?? 0));
    const active = window.getSelection();
    active?.removeAllRanges();
    active?.addRange(range);
    updateSelectionState();
  }

  function updateSelectionState() {
    selection = getSelectionOffsets();
    hasSelection = !!selection && selection.start !== selection.end;
    if (!hasSelection) {
      toolbarStyles = {
        fontWeight: null, fontStyle: null, textDecoration: null,
        fontSize: '24', fontFamily: 'Arial, Helvetica, sans-serif',
        color: '#111827', backgroundColor: '#fff2a8'
      };
      fontSize = '24';
      fontFamily = 'Arial, Helvetica, sans-serif';
      textColor = '#111827';
      highlightColor = '#fff2a8';
      return;
    }

    const segments = collectSegments(editor);
    const selected: PdfRichTextSegment[] = [];
    let offset = 0;
    for (const segment of segments) {
      const start = offset;
      const end = start + segment.content.length;
      if (end > selection!.start && start < selection!.end) selected.push(segment);
      offset = end;
    }

    const commonValue = (property: keyof PdfTextStyle, fallback: string): string | null => {
      if (selected.length === 0) return fallback;
      const values = selected.map((segment) => segment.style[property] == null ? fallback : String(segment.style[property]));
      return values.every((value) => value === values[0]) ? values[0] : null;
    };

    const next = {
      fontWeight: commonValue('fontWeight', 'normal'),
      fontStyle: commonValue('fontStyle', 'normal'),
      textDecoration: commonValue('textDecoration', 'none'),
      fontSize: commonValue('fontSize', '24'),
      fontFamily: commonValue('fontFamily', 'Arial, Helvetica, sans-serif'),
      color: commonValue('color', '#111827'),
      backgroundColor: commonValue('backgroundColor', '#fff2a8')
    };
    toolbarStyles = next;
    fontSize = next.fontSize ?? '24';
    fontFamily = next.fontFamily ?? 'Arial, Helvetica, sans-serif';
    textColor = next.color ?? '#111827';
    highlightColor = next.backgroundColor ?? '#fff2a8';
  }

  function syncExternalValue(segments: readonly PdfRichTextSegment[]) {
    if (!editor) return;
    const html = renderHtml(segments);
    if (editor.innerHTML !== html) editor.innerHTML = html;
  }

  $effect(() => {
    const next = value;
    if (!editor) return;
    // A local contenteditable input has already updated the DOM. Replacing innerHTML
    // with the parent's echo would destroy the native caret/selection after each key.
    if (skipNextExternalSync) {
      skipNextExternalSync = false;
      return;
    }
    syncExternalValue(next);
  });

  function handleInput() {
    if (!editor) return;
    const next = collectSegments(editor);
    // Keep the browser's live DOM and caret for this local edit; the parent only
    // echoes the serialized value back and must not re-render the contenteditable.
    skipNextExternalSync = true;
    onChange(next);
    updateSelectionState();
  }

  function applyStyle(patch: PdfTextStylePatch) {
    const rawRange = getSelectionOffsets() ?? selection;
    if (!rawRange || rawRange.start === rawRange.end) return;
    const current = collectSegments(editor);
    const range = expandPdfTextSelectionToVariables(current, rawRange.start, rawRange.end);
    const next = applyPdfTextStyle(current, range.start, range.end, patch);
    onChange(next);
    editor.innerHTML = renderHtml(next);
    requestAnimationFrame(() => restoreSelection(range.start, range.end));
  }

  function toggleMark(property: string, value: string, defaultValue?: string) {
    const range = getSelectionOffsets() ?? selection;
    if (!range || range.start === range.end) return;
    const segments = collectSegments(editor);
    const allActive = segments.every((segment, index, array) => {
      const segmentStart = array.slice(0, index).reduce((sum, item) => sum + item.content.length, 0);
      const segmentEnd = segmentStart + segment.content.length;
      return segmentEnd <= range.start || segmentStart >= range.end || segment.style[property] === value;
    });
    applyStyle({ [property]: allActive ? null : (defaultValue ?? value) });
  }

  function applyLink() {
    const url = window.prompt('Adresse du lien (https://…)');
    if (!url) return;
    if (!(url.startsWith('https://') || url.startsWith('http://') || url.startsWith('mailto:'))) {
      window.alert('Utilise une adresse http, https ou mailto.');
      return;
    }
    applyStyle({ link: url, color: '#2563eb', textDecoration: 'underline' });
  }

  function clearFormatting() {
    const rawRange = getSelectionOffsets() ?? selection;
    if (!rawRange || rawRange.start === rawRange.end) return;
    const segments = collectSegments(editor);
    const range = expandPdfTextSelectionToVariables(segments, rawRange.start, rawRange.end);
    const next = applyPdfTextStyle(segments, range.start, range.end, {
      fontWeight: null, fontStyle: null, textDecoration: null, fontSize: null,
      fontFamily: null, color: null, backgroundColor: null, link: null
    });
    onChange(next);
    editor.innerHTML = renderHtml(next);
    requestAnimationFrame(() => restoreSelection(range.start, range.end));
  }

  function onToolbarMouseDown(event: MouseEvent) {
    updateSelectionState();
    if ((event.target as HTMLElement).closest('button')) event.preventDefault();
  }

  function setFontSize(value: string) {
    fontSize = value;
    applyStyle({ fontSize: Number(value) });
  }

  function setFontFamily(value: string) {
    fontFamily = value;
    applyStyle({ fontFamily: value });
  }

  function setTextColor(value: string) {
    textColor = value;
    applyStyle({ color: value });
  }

  function setHighlight(value: string) {
    highlightColor = value;
    applyStyle({ backgroundColor: value });
  }
</script>

<div class="overflow-hidden rounded-md border bg-background">
  <div role="toolbar" aria-label="Mise en forme du texte" class="flex flex-wrap items-center gap-1 border-b bg-muted/40 p-1.5" onmousedown={onToolbarMouseDown}>
    <Button.Root type="button" variant={toolbarStyles.fontWeight === 'bold' || toolbarStyles.fontWeight === '700' ? 'secondary' : 'ghost'} size="icon" class="size-7" aria-pressed={toolbarStyles.fontWeight === 'bold' || toolbarStyles.fontWeight === '700'} aria-label="Gras" title="Gras" onclick={() => toggleMark('fontWeight', 'bold')}><Bold size={15} /></Button.Root>
    <Button.Root type="button" variant={toolbarStyles.fontStyle === 'italic' ? 'secondary' : 'ghost'} size="icon" class="size-7" aria-pressed={toolbarStyles.fontStyle === 'italic'} aria-label="Italique" title="Italique" onclick={() => toggleMark('fontStyle', 'italic')}><Italic size={15} /></Button.Root>
    <Button.Root type="button" variant={toolbarStyles.textDecoration?.includes('underline') ? 'secondary' : 'ghost'} size="icon" class="size-7" aria-pressed={!!toolbarStyles.textDecoration?.includes('underline')} aria-label="Souligné" title="Souligné" onclick={() => toggleMark('textDecoration', 'underline')}><Underline size={15} /></Button.Root>
    <Button.Root type="button" variant={toolbarStyles.textDecoration?.includes('line-through') ? 'secondary' : 'ghost'} size="icon" class="size-7" aria-pressed={!!toolbarStyles.textDecoration?.includes('line-through')} aria-label="Barré" title="Barré" onclick={() => toggleMark('textDecoration', 'line-through')}><Strikethrough size={15} /></Button.Root>
    <span class="mx-1 h-5 w-px bg-border"></span>
    <Select.Root type="single" value={fontSize} onValueChange={(next) => next && setFontSize(next)}>
      <Select.Trigger size="sm" class="h-7 w-[76px] text-xs" disabled={!hasSelection}><Select.Value /></Select.Trigger>
      <Select.Content>
        {#each ['8','9','10','11','12','13','14','16','18','20','24','28','32','36','48','64'] as size}
          <Select.Item value={size} label={size + ' px'} class="text-xs">{size} px</Select.Item>
        {/each}
      </Select.Content>
    </Select.Root>
    <Select.Root type="single" value={fontFamily} onValueChange={(next) => next && setFontFamily(next)}>
      <Select.Trigger size="sm" class="h-7 min-w-0 flex-1 text-xs" disabled={!hasSelection}><Select.Value /></Select.Trigger>
      <Select.Content>
        {#each fontFamilies as font}
          <Select.Item value={font.value} label={font.label} class="text-xs">{font.label}</Select.Item>
        {/each}
      </Select.Content>
    </Select.Root>
    <label class="relative inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-md border bg-background" title="Couleur du texte" aria-label="Couleur du texte">
      <span class="text-xs font-bold">A</span>
      <Input type="color" value={textColor} disabled={!hasSelection} class="hidden absolute inset-0 h-full w-full cursor-pointer opacity-0" onchange={(event) => setTextColor(event.currentTarget.value)} />
      <span class="absolute bottom-1 left-1 right-1 h-1 rounded" style:background={textColor}></span>
    </label>
    <label class="relative inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-md border bg-background" title="Surlignage" aria-label="Surlignage">
      <Highlighter size={15} />
      <Input type="color" value={highlightColor} disabled={!hasSelection} class="hidden absolute inset-0 h-full w-full cursor-pointer opacity-0" onchange={(event) => setHighlight(event.currentTarget.value)} />
    </label>
    <span class="mx-1 h-5 w-px bg-border"></span>
    <Button.Root type="button" variant="ghost" size="icon" class="size-7" disabled={!hasSelection} aria-label="Lien" title="Ajouter un lien" onclick={applyLink}><Link2 size={15} /></Button.Root>
    <Button.Root type="button" variant="ghost" size="icon" class="size-7" disabled={!hasSelection} aria-label="Effacer le formatage" title="Effacer le formatage" onclick={clearFormatting}><RemoveFormatting size={15} /></Button.Root>
  </div>

  <div class="flex items-center justify-between border-t bg-muted/30 px-2 py-1 text-[10px] text-muted-foreground">
    <span>Sélectionne un passage pour appliquer un style.</span>
    <span>{getPdfTextContent(value).length} caractères</span>
  </div>
</div>

<style>
  .rich-text-input :global(span) { white-space: pre-wrap; }
  .rich-text-input :global([data-pdf-caret-tail]) { display: inline-block; min-width: 0.5em; }
  .rich-text-input :global(.pdf-variable-token) {
    display: inline-block;
    border: 1px solid hsl(var(--primary) / .35);
    border-radius: 4px;
    background: hsl(var(--primary) / .08);
    padding: 0 3px;
    cursor: default;
    user-select: all;
  }
</style>
