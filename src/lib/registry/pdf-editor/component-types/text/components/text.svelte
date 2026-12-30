<script lang="ts">
	import type { PdfComponentRuntimeProps, PdfComponentVariable } from '../../../pdf-editor-types';
	import {
		createPdfTextSegmentsFromContent,
		getPdfTextContent,
		normalizePdfTextSegments,
		resolvePdfVariablePreview,
		type PdfRichTextSegment
	} from '../text-content';
	import { registerPdfTextEditor, notifyPdfTextEditorSelectionChange } from './text-editor-bridge';
	import PdfRichTextEditingView from './pdf-rich-text-editing-view.svelte';
	import { collectPdfTextEditorSegments, renderPdfTextEditorHtml } from './text-editor-dom';

	let { id, repository, restProps }: PdfComponentRuntimeProps = $props();
	let editor = $state<HTMLDivElement>();
	let host = $state<HTMLDivElement>();
	let skipNextExternalSync = false;
	let isEditing = $state(false);
	let previewHeight = $state(0);
	let interactionsDisabled = false;

	function disableEditorInteractions() {
		if (interactionsDisabled) return;
		repository.disableInteractions();
		interactionsDisabled = true;
	}

	function enableEditorInteractions() {
		if (!interactionsDisabled) return;
		repository.enableInteractions();
		interactionsDisabled = false;
	}

	function stopEditing() {
		isEditing = false;
		previewHeight = 0;
		enableEditorInteractions();

		window.getSelection()?.removeAllRanges();
		handleSelectionChange();
	}

	function handleNativeDragStart(event: DragEvent) {
		event.preventDefault();
		event.stopPropagation();
	}

	$effect(() => {
		const target = editor;
		if (!target) return;
		return registerPdfTextEditor(id, target);
	});

	function handleInput() {
		if (!editor) return;
		updatePdfText(collectPdfTextEditorSegments(editor));
	}

	function updatePdfText(next: PdfRichTextSegment[]) {
		skipNextExternalSync = true;
		repository.updateProps(id, {
			textSegments: next,
			content: getPdfTextContent(next)
		});
	}

	function handleSelectionChange() {
		notifyPdfTextEditorSelectionChange(id);
	}

	function placeCaretAtPoint(event: MouseEvent) {
		const position = document.caretPositionFromPoint?.(event.clientX, event.clientY);
		if (position && editor?.contains(position.offsetNode)) {
			const range = document.createRange();
			range.setStart(position.offsetNode, position.offset);
			range.collapse(true);
			const selection = window.getSelection();
			selection?.removeAllRanges();
			selection?.addRange(range);
			return;
		}

		const range = document.caretRangeFromPoint?.(event.clientX, event.clientY);
		if (range && editor?.contains(range.startContainer)) {
			const selection = window.getSelection();
			selection?.removeAllRanges();
			selection?.addRange(range);
		}
	}

	function handleDoubleClick(event: MouseEvent) {
		event.preventDefault();
		event.stopPropagation();
        if (isEditing) {
            return
        }
		previewHeight = editor?.getBoundingClientRect().height ?? 0;
		disableEditorInteractions();
		isEditing = true;

		requestAnimationFrame(() => {
			editor?.focus();
			handleSelectionChange();
		});
	}

	function handleEditingClick(event: MouseEvent) {
		if (isEditing) {
            event.stopPropagation();
        }
	}

	function handleKeydown(event: KeyboardEvent) {
		event.stopPropagation();
		if (event.key === 'Escape') {
			event.preventDefault();
			stopEditing();
			editor?.blur();
		}
	}

	function handleOutsidePointerDown(event: PointerEvent) {
		const path = event.composedPath();
		if (path.some((target) => target instanceof Element &&
			(target.hasAttribute('data-rich-text-toolbar') || target.hasAttribute('data-rich-text-toolbar-overlay')))) return;
		if (!host || host.contains(event.target as Node)) return;

		const target = event.target;
		const canvas = document.querySelector('main[data-pdf-editor-canvas]');
		const clickedInsideCanvas = target instanceof Node && canvas?.contains(target);

		// Les interactions dans les panneaux et les options restent natives.
		if (!clickedInsideCanvas) return;

		// Si le texte a encore le focus, le clic dans le canvas termine l'édition.
		if (document.activeElement === editor) {
			stopEditing();
			event.stopPropagation();
			return;
		}

		// Si le focus a été déplacé (par exemple vers une option), un clic dans
		// le canvas le replace sur le texte sans quitter le mode édition.
		event.preventDefault();
		requestAnimationFrame(() => {
			editor?.focus();
			handleSelectionChange();
    		event.stopPropagation();
		});
	}

	$effect(() => {
		if (!isEditing) return;
		document.addEventListener('pointerdown', handleOutsidePointerDown, true);
		return () => document.removeEventListener('pointerdown', handleOutsidePointerDown, true);
	});

	const normalInteractionProps = $derived(isEditing ? {} : restProps);
	const editingInteractionProps = $derived(
		isEditing
			? {
					onclick: handleEditingClick,
					ondragstart: handleNativeDragStart,
					onkeydown: handleKeydown,
					onkeyup: handleSelectionChange,
					onmouseup: handleSelectionChange,
					onfocus: handleSelectionChange,
					oninput: handleInput
				}
			: {}
	);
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
	const paddingBlockStart = $derived(
		Number(component?.props.paddingBlockStart ?? component?.props.padding ?? 0)
	);
	const paddingBlockEnd = $derived(
		Number(component?.props.paddingBlockEnd ?? component?.props.padding ?? 0)
	);
	const paddingInlineStart = $derived(
		Number(component?.props.paddingInlineStart ?? component?.props.padding ?? 0)
	);
	const paddingInlineEnd = $derived(
		Number(component?.props.paddingInlineEnd ?? component?.props.padding ?? 0)
	);
	const background = $derived(String(component?.props.background ?? 'transparent'));
	const borderBlockStartWidth = $derived(
		Number(component?.props.borderBlockStartWidth ?? component?.props.borderWidth ?? 0)
	);
	const borderBlockEndWidth = $derived(
		Number(component?.props.borderBlockEndWidth ?? component?.props.borderWidth ?? 0)
	);
	const borderInlineStartWidth = $derived(
		Number(component?.props.borderInlineStartWidth ?? component?.props.borderWidth ?? 0)
	);
	const borderInlineEndWidth = $derived(
		Number(component?.props.borderInlineEndWidth ?? component?.props.borderWidth ?? 0)
	);
	const borderStyle = $derived(String(component?.props.borderStyle ?? 'solid'));
	const borderColor = $derived(String(component?.props.borderColor ?? '#d1d5db'));
	const borderStartStartRadius = $derived(
		Number(component?.props.borderStartStartRadius ?? component?.props.borderRadius ?? 0)
	);
	const borderStartEndRadius = $derived(
		Number(component?.props.borderStartEndRadius ?? component?.props.borderRadius ?? 0)
	);
	const borderEndStartRadius = $derived(
		Number(component?.props.borderEndStartRadius ?? component?.props.borderRadius ?? 0)
	);
	const borderEndEndRadius = $derived(
		Number(component?.props.borderEndEndRadius ?? component?.props.borderRadius ?? 0)
	);

	function px(value: number): string {
		return 'calc(' + value + ' * var(--px) * 1px)';
	}
</script>

{#if component}
	<div bind:this={host} class="pdf-rich-text-host" style="position: relative; width: 100%;" style:height={isEditing && previewHeight > 0 ? `${previewHeight}px` : undefined}>
	<div
		{...normalInteractionProps}
		{...editingInteractionProps}
		class={['rich-text-input m-0', restProps?.class].filter(Boolean).join(' ')}
		bind:this={editor}
		contenteditable={false}
		role="textbox"
		aria-label="Texte du document"
		aria-multiline="true"
		ondblclick={handleDoubleClick}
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
		style:position="relative"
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
		style:display={isEditing ? 'none' : undefined}
	></div>
	{#if isEditing}
		<PdfRichTextEditingView
			value={textSegments}
			onChange={updatePdfText}
			onExit={stopEditing}
		/>
	{/if}
	</div>
{/if}

<style>
	.rich-text-input :global(span) {
		white-space: pre-wrap;
	}
	.rich-text-input :global([data-pdf-caret-tail]) {
		display: inline-block;
		min-width: 0.5em;
	}
	.rich-text-input :global(.pdf-variable-token) {
		display: inline-block;
		border: 1px solid var(--primary);
		border-radius: 4px;
		background: var(--primary);
		padding: 0 3px;
		cursor: default;
		user-select: all;
	}
</style>
