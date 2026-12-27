<script lang="ts">
  import type { PdfComponentRuntimeProps, PdfComponentVariable } from '../../../pdf-editor-types';
  import { createPdfTextSegmentsFromContent, normalizePdfTextSegments, resolvePdfVariablePreview, type PdfRichTextSegment } from '../text-content';

  let { id, repository, restProps }: PdfComponentRuntimeProps = $props();
  const componentStore = repository.select(id);
  const component = $derived($componentStore);
  const variables = $derived((component?.variables ?? []) as PdfComponentVariable[]);
  const textSegments = $derived.by(() => {
    const stored = component?.props.textSegments;
    const segments = Array.isArray(stored)
      ? normalizePdfTextSegments(stored as PdfRichTextSegment[])
      : createPdfTextSegmentsFromContent(String(component?.props.content ?? 'Texte'), variables);
    return resolvePdfVariablePreview(segments, variables);
  });
  const isSelected = $derived(String(restProps.class ?? '').split(' ').includes('pdf-editor-node-selected'));

  function collectSegments(root: HTMLElement): PdfRichTextSegment[] {
    const result: PdfRichTextSegment[] = [];
    const walk = (node: Node, inherited: PdfRichTextSegment['style'] = {}) => {
      if (node.nodeType === Node.TEXT_NODE) {
        const content = node.textContent ?? '';
        if (content) result.push({ type: 'text', content, style: { ...inherited } });
        return;
      }
      if (node.nodeType !== Node.ELEMENT_NODE) return;
      const element = node as HTMLElement;
      if (element.tagName === 'BR') { result.push({ type: 'text', content: '\\n', style: { ...inherited } }); return; }
      let style = inherited;
      if (element.dataset.pdfStyle) {
        try { style = { ...inherited, ...JSON.parse(element.dataset.pdfStyle) }; } catch { /* ignore invalid metadata */ }
      }
      if (element.dataset.pdfVariableId) {
        result.push({ type: 'variable', variableId: element.dataset.pdfVariableId, content: element.textContent ?? '', style: { ...style } });
        return;
      }
      element.childNodes.forEach((child) => walk(child, style));
    };
    root.childNodes.forEach((node, index) => {
      if (index > 0 && node instanceof HTMLElement && ['DIV', 'P'].includes(node.tagName)) {
        result.push({ type: 'text', content: '\\n', style: {} });
      }
      walk(node);
    });
    return normalizePdfTextSegments(result);
  }

  function handleTextInput(event: Event) {
    const element = event.currentTarget as HTMLElement;
    const next = collectSegments(element);
    repository.updateProps(id, { textSegments: next, content: next.map((segment) => segment.content).join('') });
  }

  function announceEditor(event: FocusEvent) {
    const element = event.currentTarget as HTMLElement;
    window.dispatchEvent(new CustomEvent('pdf-text-editor-ready', { detail: { componentId: id, element } }));
  }

  function announceSelection() {
    window.dispatchEvent(new CustomEvent('pdf-text-selection', { detail: { componentId: id } }));
  }

  const fontSize = $derived.by(() => {
    const segmentSizes = textSegments
      .map((segment) => Number(segment.style.fontSize))
      .filter((size) => Number.isFinite(size) && size > 0);
    return segmentSizes.length > 0 ? Math.max(...segmentSizes) : 14;
  });
  const textAlign = $derived(String(component?.props.textAlign ?? 'left'));
  const color = $derived(String(component?.props.color ?? '#111827'));
  const paddingBlockStart = $derived(Number(component?.props.paddingBlockStart ?? component?.props.padding ?? 0));
  const paddingBlockEnd = $derived(Number(component?.props.paddingBlockEnd ?? component?.props.padding ?? 0));
  const paddingInlineStart = $derived(Number(component?.props.paddingInlineStart ?? component?.props.padding ?? 0));
  const paddingInlineEnd = $derived(Number(component?.props.paddingInlineEnd ?? component?.props.padding ?? 0));
  const background = $derived(String(component?.props.background ?? 'transparent'));
  const borderBlockStartWidth = $derived(Number(component?.props.borderBlockStartWidth ?? component?.props.borderWidth ?? 0));
  const borderBlockEndWidth = $derived(Number(component?.props.borderBlockEndWidth ?? component?.props.borderWidth ?? 0));
  const borderInlineStartWidth = $derived(Number(component?.props.borderInlineStartWidth ?? component?.props.borderWidth ?? 0));
  const borderInlineEndWidth = $derived(Number(component?.props.borderInlineEndWidth ?? component?.props.borderWidth ?? 0));
  const borderStyle = $derived(String(component?.props.borderStyle ?? 'solid'));
  const borderColor = $derived(String(component?.props.borderColor ?? '#d1d5db'));
  const borderStartStartRadius = $derived(Number(component?.props.borderStartStartRadius ?? component?.props.borderRadius ?? 0));
  const borderStartEndRadius = $derived(Number(component?.props.borderStartEndRadius ?? component?.props.borderRadius ?? 0));
  const borderEndStartRadius = $derived(Number(component?.props.borderEndStartRadius ?? component?.props.borderRadius ?? 0));
  const borderEndEndRadius = $derived(Number(component?.props.borderEndEndRadius ?? component?.props.borderRadius ?? 0));

  function px(value: number): string {
    return 'calc(' + value + ' * var(--px) * 1px)';
  }

  function inlineStyle(style: PdfRichTextSegment['style']): string {
    const declarations: string[] = [];
    if (style.fontWeight) declarations.push('font-weight: ' + (style.fontWeight === 'bold' ? '700' : style.fontWeight));
    if (style.fontStyle) declarations.push('font-style: ' + style.fontStyle);
    if (style.textDecoration) declarations.push('text-decoration: ' + style.textDecoration);
    if (style.fontSize) declarations.push('font-size: ' + px(Number(style.fontSize)));
    if (style.fontFamily) declarations.push('font-family: ' + style.fontFamily);
    if (style.color) declarations.push('color: ' + style.color);
    if (style.backgroundColor) declarations.push('background-color: ' + style.backgroundColor);
    return declarations.join('; ');
  }
</script>

{#if component}
  <p
    {...restProps}
    contenteditable={isSelected ? 'true' : 'false'}
    role={isSelected ? 'textbox' : undefined}
    aria-label={isSelected ? 'Modifier le texte directement dans l’aperçu' : undefined}
    oninput={handleTextInput}
    onfocus={announceEditor}
    onmouseup={announceSelection}
    onkeyup={announceSelection}
    onkeydown={(event) => event.stopPropagation()}
    style:font-family="Arial, Helvetica, sans-serif"
    style:font-size={px(fontSize)}
    style:font-weight="400"
    style:font-style="normal"
    style:line-height="1.2"
    style:letter-spacing="0px"
    style:font-kerning="normal"
    style:text-align={textAlign}
    style:color={color}
    style:font-synthesis="none"
    style:white-space="pre-wrap"
    style:padding-block-start={px(paddingBlockStart)}
    style:padding-block-end={px(paddingBlockEnd)}
    style:padding-inline-start={px(paddingInlineStart)}
    style:padding-inline-end={px(paddingInlineEnd)}
    style:background-color={background}
    style:border-block-start-width={px(borderBlockStartWidth)}
    style:border-block-end-width={px(borderBlockEndWidth)}
    style:border-inline-start-width={px(borderInlineStartWidth)}
    style:border-inline-end-width={px(borderInlineEndWidth)}
    style:border-style={borderStyle}
    style:border-color={borderColor}
    style:border-start-start-radius={px(borderStartStartRadius)}
    style:border-start-end-radius={px(borderStartEndRadius)}
    style:border-end-start-radius={px(borderEndStartRadius)}
    style:border-end-end-radius={px(borderEndEndRadius)}
  >
    {#each textSegments as segment, index (index)}
      {#if segment.type === 'variable'}
        <span data-pdf-variable-id={segment.variableId} data-pdf-style={JSON.stringify(segment.style)} class="pdf-variable-token" contenteditable="false" style={inlineStyle(segment.style)}>{segment.content}</span>
      {:else if segment.style.link}
        <a href={String(segment.style.link)} data-pdf-style={JSON.stringify(segment.style)} style={inlineStyle(segment.style)} contenteditable="false">{segment.content}</a>
      {:else if Object.keys(segment.style).length > 0}
        <span data-pdf-style={JSON.stringify(segment.style)} style={inlineStyle(segment.style)}>{segment.content}</span>
      {:else}
        <span data-pdf-style="{}">{segment.content}</span>
      {/if}
    {/each}
  </p>
{/if}

<style>
  :global(.pdf-text[contenteditable="true"]) { cursor: text; user-select: text; }
  :global(.pdf-text[contenteditable="true"]:focus) { outline: none; }
  :global(.pdf-text .pdf-variable-token) { display: inline-block; border: 1px solid hsl(var(--primary) / .35); border-radius: 4px; background: hsl(var(--primary) / .08); padding: 0 3px; user-select: all; }
</style>
