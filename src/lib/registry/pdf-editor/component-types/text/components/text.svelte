<script lang="ts">
  import { onMount } from 'svelte';
  import type { PdfComponentRuntimeProps, PdfComponentVariable } from '../../../pdf-editor-types';
  import { createPdfTextSegmentsFromContent, getPdfTextContent, normalizePdfTextSegments, resolvePdfVariablePreview, type PdfRichTextSegment } from '../text-content';
  import { registerPdfTextEditor, notifyPdfTextEditorSelectionChange } from './text-editor-bridge';
  import { EditorView, createPdfTextEditorState, pdfDocumentToSegments } from './prosemirror-text-editor';

  let { id, repository, restProps }: PdfComponentRuntimeProps = $props();
  let host = $state<HTMLDivElement>();
  let view: EditorView | null = null;
  let isEditing = $state(false);
  let interactionsDisabled = false;

  const componentStore = repository.select(id);
  const component = $derived($componentStore);
  const variables = $derived((component?.variables ?? []) as PdfComponentVariable[]);
  const textSegments = $derived.by(() => {
    const stored = component?.props.textSegments;
    const segments = Array.isArray(stored) ? normalizePdfTextSegments(stored as PdfRichTextSegment[]) : createPdfTextSegmentsFromContent(String(component?.props.content ?? 'Texte'), variables);
    return resolvePdfVariablePreview(segments, variables);
  });
  const fontSize = $derived.by(() => {
    const sizes = textSegments.map((segment) => Number(segment.style.fontSize)).filter((size) => Number.isFinite(size) && size > 0);
    return sizes.length ? Math.max(...sizes) : 14;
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

  function px(value: number) { return `calc(${value} * var(--px) * 1px)`; }
  function setEditable(editable: boolean) {
    if (!view) return;
    view.setProps({ editable: () => editable });
  }
  function stopEditing() {
    if (!isEditing) return;
    isEditing = false;
    setEditable(false);
    if (interactionsDisabled) {
      repository.enableInteractions();
      interactionsDisabled = false;
    }
    view?.dom.blur();
    window.getSelection()?.removeAllRanges();
    notifyPdfTextEditorSelectionChange(id);
  }
  function handleDoubleClick(event: MouseEvent) {
    event.preventDefault();
    event.stopPropagation();
    if (isEditing || !view) return;
    repository.disableInteractions();
    interactionsDisabled = true;
    isEditing = true;
    setEditable(true);
    requestAnimationFrame(() => {
      view?.focus();
      const pos = view?.posAtCoords({ left: event.clientX, top: event.clientY });
      if (pos && view) view.dispatch(view.state.tr.setSelection(view.state.selection.constructor.near(view.state.doc.resolve(pos.pos))));
      notifyPdfTextEditorSelectionChange(id);
    });
  }
  function handleKeydown(event: KeyboardEvent) {
    if (!isEditing) return;
    event.stopPropagation();
    if (event.key === 'Escape') { event.preventDefault(); stopEditing(); }
  }
  function handleOutsidePointerDown(event: PointerEvent) {
    if (!isEditing || !host || host.contains(event.target as Node)) return;
    const canvas = document.querySelector('main[data-pdf-editor-canvas]');
    if (!(event.target instanceof Node) || !canvas?.contains(event.target)) return;
    stopEditing();
  }

  onMount(() => {
    if (!host) return;
    view = new EditorView(host, {
      state: createPdfTextEditorState(textSegments),
      editable: () => false,
      attributes: { class: 'pdf-prosemirror-content', role: 'textbox', 'aria-label': 'Texte du document', 'aria-multiline': 'true' },
      dispatchTransaction(transaction) {
        if (!view) return;
        view.updateState(view.state.apply(transaction));
        if (transaction.docChanged) {
          const next = pdfDocumentToSegments(view.state.doc);
          repository.updateProps(id, { textSegments: next, content: getPdfTextContent(next) });
        }
        notifyPdfTextEditorSelectionChange(id);
      }
    });
    const unregister = registerPdfTextEditor(id, view);
    document.addEventListener('pointerdown', handleOutsidePointerDown, true);
    return () => {
      document.removeEventListener('pointerdown', handleOutsidePointerDown, true);
      unregister();
      view?.destroy();
      view = null;
      if (interactionsDisabled) repository.enableInteractions();
    };
  });

  $effect(() => {
    const next = textSegments;
    if (!view || isEditing) return;
    const nextDoc = createPdfTextEditorState(next).doc;
    if (!view.state.doc.eq(nextDoc)) view.updateState(view.state.reconfigure({}).apply(view.state.tr.replaceWith(0, view.state.doc.content.size, nextDoc.content)));
  });
</script>

{#if component}
  <div
    {...(isEditing ? {} : restProps)}
    class={['rich-text-input m-0', restProps?.class].filter(Boolean).join(' ')}
    bind:this={host}
    ondblclick={handleDoubleClick}
    onkeydown={handleKeydown}
    style:font-family="Arial, Helvetica, sans-serif"
    style:font-size={px(fontSize)}
    style:font-weight="400"
    style:font-style="normal"
    style:line-height="1.2"
    style:letter-spacing="0px"
    style:font-kerning="normal"
    style:text-align={textAlign}
    style:color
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
  :global(.pdf-prosemirror-content) { outline: none; min-height: 1em; white-space: pre-wrap; }
  :global(.pdf-prosemirror-content p) { margin: 0; white-space: pre-wrap; }
  :global(.pdf-variable-token) { display: inline-block; border: 1px solid var(--primary); border-radius: 4px; background: var(--primary); padding: 0 3px; cursor: default; user-select: all; }
</style>
