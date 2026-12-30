<script lang="ts">
	import { onDestroy } from 'svelte';
	import type { PdfComponentRuntimeProps, PdfComponentVariable } from '../../../pdf-editor-types';
	import {
		createPdfTextSegmentsFromContent,
		getPdfTextContent,
		normalizePdfTextSegments,
		resolvePdfVariablePreview,
		type PdfRichTextSegment
	} from '../text-content';
	import { registerPdfTextEditor, notifyPdfTextEditorSelectionChange, notifyPdfTextEditorToolbarChange } from './text-editor-bridge';
	import PdfRichTextEditingView from './pdf-rich-text-editing-view.svelte';
	import { collectPdfTextEditorSegments, renderPdfTextEditorHtml } from './text-editor-dom';

	let { id, repository, restProps }: PdfComponentRuntimeProps = $props();
	let editor = $state<HTMLDivElement>();
	let host = $state<HTMLDivElement>();
	let skipNextExternalSync = false;
	let isEditing = $state(false);
	let interactionsDisabled = false;
	let preservedNativeRange: Range | null = null;
	let pendingPdfText: PdfRichTextSegment[] | null = null;
	let pdfTextUpdateTimeout: ReturnType<typeof setTimeout> | undefined;
	const PDF_TEXT_UPDATE_DEBOUNCE_MS = 180;

	// Selection retention is owned by the PDF text component. The rich-text
	// engine only receives this controller and notifies it when the user starts
	// a new selection gesture inside the editor.
	const selectionRetention = {
		capture() {
			const selection = window.getSelection();
			if (!selection || selection.isCollapsed || selection.rangeCount === 0) return;
			const range = selection.getRangeAt(0);
			if (!host?.contains(range.startContainer) || !host.contains(range.endContainer)) return;
			preservedNativeRange = range.cloneRange();
		},
		restore() {
			const range = preservedNativeRange;
			if (!range || !isEditing || !host?.isConnected) return;
			if (!host.contains(range.startContainer) || !host.contains(range.endContainer)) {
				preservedNativeRange = null;
				return;
			}
			const selection = window.getSelection();
			if (!selection) return;
			try {
				selection.removeAllRanges();
				selection.addRange(range);
			} catch {
				preservedNativeRange = null;
			}
		},
		clear() {
			preservedNativeRange = null;
		}
	};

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

	function flushPendingPdfTextUpdate() {
		if (pdfTextUpdateTimeout) clearTimeout(pdfTextUpdateTimeout);
		pdfTextUpdateTimeout = undefined;
		const pending = pendingPdfText;
		pendingPdfText = null;
		if (!pending) return;
		skipNextExternalSync = true;
		repository.updateProps(id, {
			textSegments: pending,
			content: getPdfTextContent(pending)
		});
	}

	onDestroy(() => {
		flushPendingPdfTextUpdate();
		notifyPdfTextEditorToolbarChange(id, null);
	});

	function stopEditing() {
		flushPendingPdfTextUpdate();
		notifyPdfTextEditorToolbarChange(id, null);
		isEditing = false;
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
		pendingPdfText = next;
		if (pdfTextUpdateTimeout) clearTimeout(pdfTextUpdateTimeout);
		pdfTextUpdateTimeout = setTimeout(flushPendingPdfTextUpdate, PDF_TEXT_UPDATE_DEBOUNCE_MS);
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
		if (!host || host.contains(event.target as Node)) return;

		const target = event.target;
		const canvas = document.querySelector('main[data-pdf-editor-canvas]');
		const clickedInsideCanvas = target instanceof Node && !!canvas?.contains(target);

		// Clicking another PDF element ends inline editing. Clicking a property
		// control (or any other panel outside the canvas) must not end editing:
		// preserve the DOM range before the browser moves focus.
		if (clickedInsideCanvas) {
			selectionRetention.clear();
			stopEditing();
			event.stopPropagation();
			return;
		}

		selectionRetention.capture();
	}

	function handleOutsidePointerUp() {
		if (!preservedNativeRange) return;
		// Restore after the browser's default focus/selection handling has run.
		requestAnimationFrame(() => selectionRetention.restore());
	}

	function handleOutsideMouseDown(event: MouseEvent) {
		if (!preservedNativeRange || !host || host.contains(event.target as Node)) return;

		const target = event.target;
		if (!(target instanceof Element)) return;

		// Keep the editor focused while pressing ordinary property-menu actions.
		// Preventing the mousedown focus transfer keeps the browser's native
		// selection painted continuously; the subsequent click still activates
		// buttons and menu triggers. Inputs need their native focus behavior.
		const editableControl = target.closest(
			'input, textarea, select, [contenteditable="true"], [role="textbox"], [data-preserve-native-focus]'
		);
		if (editableControl) return;

		const action = target.closest(
			'button, [role="button"], [role="combobox"], [data-state], [data-radix-collection-item]'
		);
		if (action) event.preventDefault();
	}

	$effect(() => {
		if (!isEditing) return;
		document.addEventListener('pointerdown', handleOutsidePointerDown, true);
		document.addEventListener('mousedown', handleOutsideMouseDown, true);
		document.addEventListener('pointerup', handleOutsidePointerUp, true);
		return () => {
			document.removeEventListener('pointerdown', handleOutsidePointerDown, true);
			document.removeEventListener('mousedown', handleOutsideMouseDown, true);
			document.removeEventListener('pointerup', handleOutsidePointerUp, true);
		};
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
		const html = renderPdfTextEditorHtml(segments, "var(--px)");
		if (target.innerHTML !== html) target.innerHTML = html;
	});

	const fontSize = $derived.by(() => {
		const segmentSizes = textSegments
			.map((segment) => Number(segment.style.fontSize))
			.filter((size) => Number.isFinite(size) && size > 0);
		return segmentSizes.length > 0 ? Math.max(...segmentSizes) : 14;
	});
	const lineHeight = $derived.by(() => {
		const segmentLineHeights = textSegments
			.map((segment) => Number(segment.style.lineHeight ?? segment.style.fontSize))
			.filter((height) => Number.isFinite(height) && height > 0);
		return segmentLineHeights.length > 0 ? Math.max(...segmentLineHeights) : fontSize;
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
	<div bind:this={host} class="pdf-rich-text-host" style="position: relative; width: 100%;">
		<div {...restProps} class={['rich-text-input m-0', restProps?.class].filter(Boolean).join(' ')} bind:this={editor} contenteditable={false} role="textbox" aria-label="Texte du document" aria-multiline="true" ondblclick={handleDoubleClick} style:display={isEditing ? 'none' : undefined} style:font-family="Arial, Helvetica, sans-serif" style:font-size={px(fontSize)} style:font-weight="400" style:font-style="normal" style:line-height={px(lineHeight)} style:letter-spacing="0px" style:font-kerning="normal" style:text-align={textAlign} style:color style:font-synthesis="none" style:white-space="pre-wrap" style:position="relative" style:padding-block-start={px(paddingBlockStart)} style:padding-block-end={px(paddingBlockEnd)} style:padding-inline-start={px(paddingInlineStart)} style:padding-inline-end={px(paddingInlineEnd)} style:background-color={background} style:border-block-start-width={px(borderBlockStartWidth)} style:border-block-end-width={px(borderBlockEndWidth)} style:border-inline-start-width={px(borderInlineStartWidth)} style:border-inline-end-width={px(borderInlineEndWidth)} style:border-style={borderStyle} style:border-color={borderColor} style:border-start-start-radius={px(borderStartStartRadius)} style:border-start-end-radius={px(borderStartEndRadius)} style:border-end-start-radius={px(borderEndStartRadius)} style:border-end-end-radius={px(borderEndEndRadius)}>{@html renderPdfTextEditorHtml(textSegments, "var(--px)")}</div>
		{#if isEditing}<PdfRichTextEditingView value={textSegments} scaleMultiplier="var(--px)" {selectionRetention} onChange={updatePdfText} onToolbarPropsChange={(props) => notifyPdfTextEditorToolbarChange(id, props)} onExit={stopEditing} />{/if}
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
		border-radius: 4px;
		background: rgba(34, 197, 94, 0.50);
		padding: 0 3px;
		cursor: default;
		user-select: all;
	}
</style>
