<script lang="ts">
  import type { PdfComponentRuntimeProps, PdfComponentVariable } from '../../../pdf-editor-types';
  import { createPdfTextSegmentsFromContent, getPdfTextContent, normalizePdfTextSegments, resolvePdfVariablePreview, type PdfRichTextSegment } from '../text-content';
  import { registerPdfTextEditor, notifyPdfTextEditorSelectionChange } from './text-editor-bridge';
  import { collectPdfTextEditorSegments, renderPdfTextEditorHtml } from './text-editor-dom';

  let { id, repository, restProps }: PdfComponentRuntimeProps = $props();
  let editor = $state<HTMLDivElement>();
  let skipNextExternalSync = false;
  const dragEnabled = $derived(repository.isDragEnabled(id));

  $effect(() => {
    const target = editor;
    if (!target) return;
    return registerPdfTextEditor(id, target);
  });

  function handleInput() {
    if (!editor) return;
    const next = collectPdfTextEditorSegments(editor);
    skipNextExternalSync = true;
    repository.updateProps(id, {
      textSegments: next,
      content: getPdfTextContent(next)
    });
  }

  function handleSelectionChange() {
    notifyPdfTextEditorSelectionChange(id);
  }

  function handleKeydown(event: KeyboardEvent) {
    event.stopPropagation();
    if (event.key === 'Escape') {
      repository.enableDrag(id);
      editor?.blur();
    }
  }

  function handleBlur() {
    repository.enableDrag(id);
  }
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
  $effect(() => {
    const target = editor;
    const segments = textSegments;
    if (!target) return;
    if (skipNextExternalSync) {
      skipNextExternalSync = false;
      return;
    }
    const html = renderPdfTextEditorHtml(segments);
    if (target.innerHTML !== html) target.innerHTML = html;
  });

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

</script>

{#if component}
  <div
    {...restProps}
    class="rich-text-input m-0 outline-none"
    bind:this={editor}
    contenteditable={!dragEnabled}
    role="textbox"
    aria-label="Texte du document"
    aria-multiline="true"
    oninput={handleInput}
    onkeydown={handleKeydown}
    onkeyup={handleSelectionChange}
    onmouseup={handleSelectionChange}
    onfocus={handleSelectionChange}
    onblur={handleBlur}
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
  ></div>
{/if}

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
