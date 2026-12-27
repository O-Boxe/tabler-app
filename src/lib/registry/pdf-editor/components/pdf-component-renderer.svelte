<script lang="ts">
	import { pdfComponentTypeRegistry } from '../pdf-component-type-registry';
	import PdfComponentRenderer from './pdf-component-renderer.svelte';
	import type { PdfEditorRepository } from '../pdf-editor-repository.svelte';

	let {
		componentId,
		selectedId = null,
		onSelect,
		onMove,
		repository
	}: {
		componentId: number;
		selectedId?: number | null;
		onSelect?: (id: number) => void;
		onMove?: (
			componentId: number,
			targetId: number,
			position: 'inside' | 'before' | 'after'
		) => void;
		repository: PdfEditorRepository;
	} = $props();

	const componentStore = repository.select(componentId);
	const dragEnabled = $derived(repository.isDragEnabled(componentId));
	let dropPosition = $state<'inside' | 'before' | 'after' | null>(null);
	let dropAxis = $state<'vertical' | 'horizontal'>('vertical');

	const canAcceptChildren = $derived(
		!!pdfComponentTypeRegistry.get($componentStore?.type ?? '')?.canHaveChildren
	);
	const isRepeating = $derived(
		$componentStore?.type === 'box' &&
			!!$componentStore?.props.repetition &&
			typeof $componentStore.props.repetition === 'object'
	);

	function handleClick(event: MouseEvent) {
		event.stopPropagation();

		if (event.ctrlKey) {
			const parentId = repository.findParentId(componentId);
			onSelect?.(parentId ?? componentId);
			return;
		}

		onSelect?.(componentId);
	}

	function handleKeydown(event: KeyboardEvent) {
		if (event.key !== 'Enter' && event.key !== ' ') return;
		event.preventDefault();
		event.stopPropagation();
		onSelect?.(componentId);
	}

	function handleDoubleClick(event: MouseEvent) {
		if ($componentStore?.type !== 'text') return;
		event.stopPropagation();
		repository.disableDrag(componentId);

		const target = event.currentTarget as HTMLElement;
		requestAnimationFrame(() => {
			target.focus();
			const position = document.caretPositionFromPoint?.(event.clientX, event.clientY);
			if (position) {
				const range = document.createRange();
				range.setStart(position.offsetNode, position.offset);
				range.collapse(true);
				const selection = window.getSelection();
				selection?.removeAllRanges();
				selection?.addRange(range);
				return;
			}

			const range = document.caretRangeFromPoint?.(event.clientX, event.clientY);
			if (range) {
				const selection = window.getSelection();
				selection?.removeAllRanges();
				selection?.addRange(range);
			}
		});
	}

	function handleDragStart(event: DragEvent) {
		event.stopPropagation();
		if (!dragEnabled || (event.target as HTMLElement).closest('[contenteditable="true"]')) {
			event.preventDefault();
			return;
		}
		if (!event.dataTransfer) return;
		event.dataTransfer.setData('text/plain', String(componentId));
		event.dataTransfer.effectAllowed = 'move';
	}

	function getDropPosition(event: DragEvent): {
		position: 'inside' | 'before' | 'after';
		axis: 'vertical' | 'horizontal';
	} {
		const bounds = (event.currentTarget as HTMLElement).getBoundingClientRect();
		const parentId = repository.findParentId(componentId);
		const parent = parentId === undefined ? undefined : repository.get(parentId);
		const direction = String(parent?.props.direction ?? 'column');
		const axis = direction === 'row' ? 'horizontal' : 'vertical';

		if (!canAcceptChildren) {
			const isBefore =
				axis === 'vertical'
					? event.clientY < bounds.top + bounds.height / 2
					: event.clientX < bounds.left + bounds.width / 2;
			return { position: isBefore ? 'before' : 'after', axis };
		}

		const size = axis === 'vertical' ? bounds.height : bounds.width;
		const coordinate = axis === 'vertical' ? event.clientY : event.clientX;
		const start = axis === 'vertical' ? bounds.top : bounds.left;
		const end = axis === 'vertical' ? bounds.bottom : bounds.right;
		const edgeSize = Math.min(24, size * 0.2);

		if (coordinate <= start + edgeSize) return { position: 'before', axis };
		if (coordinate >= end - edgeSize) return { position: 'after', axis };
		return { position: 'inside', axis };
	}

	function handleDragOver(event: DragEvent) {
		event.preventDefault();
		event.stopPropagation();
		const drop = getDropPosition(event);
		dropPosition = drop.position;
		dropAxis = drop.axis;
		if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
	}

	function handleDragLeave(event: DragEvent) {
		event.stopPropagation();
		dropPosition = null;
	}

	function handleDrop(event: DragEvent) {
		event.preventDefault();
		event.stopPropagation();

		const drop = getDropPosition(event);
		dropPosition = drop.position;
		dropAxis = drop.axis;
		const sourceId = Number(event.dataTransfer?.getData('text/plain'));

		if (Number.isSafeInteger(sourceId) && sourceId > 0 && sourceId !== componentId) {
			onMove?.(sourceId, componentId, drop.position);
		}
		dropPosition = null;
	}

	function handleDragEnd() {
		dropPosition = null;
	}

	const componentClass = $derived.by(() => {
		switch ($componentStore?.type) {
			case 'page':
				return 'pdf-page relative mx-auto bg-white text-black';
			case 'box':
				return 'pdf-box min-w-0';
			case 'text':
				return 'pdf-text whitespace-pre-wrap';
			default:
				return '';
		}
	});

	const restProps = $derived({
		style:
			repository.paddingPreviewId === componentId
				? [
						`--pdf-padding-preview-block-start: calc(${Number($componentStore?.props.paddingBlockStart ?? $componentStore?.props.padding ?? 0)} * var(--px) * 1px)`,
						`--pdf-padding-preview-block-end: calc(${Number($componentStore?.props.paddingBlockEnd ?? $componentStore?.props.padding ?? 0)} * var(--px) * 1px)`,
						`--pdf-padding-preview-inline-start: calc(${Number($componentStore?.props.paddingInlineStart ?? $componentStore?.props.padding ?? 0)} * var(--px) * 1px)`,
						`--pdf-padding-preview-inline-end: calc(${Number($componentStore?.props.paddingInlineEnd ?? $componentStore?.props.padding ?? 0)} * var(--px) * 1px)`
					].join('; ')
				: undefined,
		class: [
			repository.paddingPreviewId === componentId ? 'pdf-padding-preview' : '',
			'pdf-component-node',
			componentClass,
			isRepeating ? 'pdf-editor-node-repeating' : '',
			selectedId === componentId ? 'pdf-editor-node-selected' : '',
			dropPosition === 'inside' ? 'pdf-editor-node-drop-inside' : '',
			dropPosition === 'before' ? 'pdf-editor-node-drop-before' : '',
			dropPosition === 'after' ? 'pdf-editor-node-drop-after' : '',
			dropAxis === 'horizontal' ? 'pdf-editor-node-drop-horizontal' : ''
		]
			.filter(Boolean)
			.join(' '),
		onclick: handleClick,
		ondblclick: handleDoubleClick,
		'data-pdf-component-id': componentId,
		onkeydown: handleKeydown,
		ondragstart: handleDragStart,
		ondragover: handleDragOver,
		ondragleave: handleDragLeave,
		ondrop: handleDrop,
		ondragend: handleDragEnd,
		draggable: $dragEnabled,
		tabindex: 0,
		role: 'group',
		'aria-label': 'Sélectionner le composant'
	});
</script>

{#if $componentStore}
	{@const definition = pdfComponentTypeRegistry.get($componentStore.type)}
	{#if definition}
		{@const View = definition.component}
		<View id={componentId} {repository} {restProps}>
			{#snippet children()}
				{#if $componentStore}
					{#each $componentStore.children as childId (childId)}
						<PdfComponentRenderer
							componentId={childId}
							{selectedId}
							{onSelect}
							{onMove}
							{repository}
						/>
					{/each}
				{/if}
			{/snippet}
		</View>
	{/if}
{/if}

<style>
	:global(.pdf-component-node) {
		position: relative;
	}

	:global(.pdf-component-node.pdf-padding-preview) {
		overflow: clip;
	}

	:global(.pdf-component-node.pdf-padding-preview::before) {
		position: absolute;
		z-index: 5;
		inset: 0;
		box-sizing: border-box;
		border-block-start: var(--pdf-padding-preview-block-start) solid var(--primary);
		border-block-end: var(--pdf-padding-preview-block-end) solid var(--primary);
		border-inline-start: var(--pdf-padding-preview-inline-start) solid var(--primary);
		border-inline-end: var(--pdf-padding-preview-inline-end) solid var(--primary);
		opacity: 0.2;
		content: '';
		pointer-events: none;
	}

	:global(.pdf-component-node.pdf-editor-node-selected) {
		outline: 1.5px solid var(--primary);
		z-index: 1;
	}

	:global(.pdf-component-node.pdf-editor-node-repeating) {
		outline: 1px solid #ec489a63;
		outline-offset: 1px;
	}

	:global(
		.pdf-component-node.pdf-editor-node-selected.pdf-component-node.pdf-editor-node-repeating
	) {
		outline: 1px solid var(--primary);
		outline-offset: 0;
		box-shadow: 0 0 0 2px #ec489a63;
		z-index: 1;
	}

	:global(.pdf-component-node.pdf-editor-node-drop-inside) {
		outline: 1px solid var(--primary);
		outline-offset: -2px;
		z-index: 2;
	}

	:global(.pdf-component-node.pdf-editor-node-drop-before::before),
	:global(.pdf-component-node.pdf-editor-node-drop-after::after) {
		position: absolute;
		z-index: 10;
		inset-inline: 0;
		height: 3px;
		border-radius: 999px;
		background: var(--primary);
		content: '';
		pointer-events: none;
	}

	:global(.pdf-component-node.pdf-editor-node-drop-before::before) {
		top: -2px;
	}

	:global(.pdf-component-node.pdf-editor-node-drop-after::after) {
		bottom: -2px;
	}

	:global(.pdf-component-node.pdf-editor-node-drop-horizontal.pdf-editor-node-drop-before::before),
	:global(.pdf-component-node.pdf-editor-node-drop-horizontal.pdf-editor-node-drop-after::after) {
		inset-block: 0;
		width: 3px;
		height: auto;
	}

	:global(.pdf-component-node.pdf-editor-node-drop-horizontal.pdf-editor-node-drop-before::before) {
		inset-inline: auto;
		left: -2px;
	}

	:global(.pdf-component-node.pdf-editor-node-drop-horizontal.pdf-editor-node-drop-after::after) {
		inset-inline: auto;
		right: -2px;
	}

	:global(
		.pdf-component-node:hover:not(.pdf-editor-node-selected):not(.pdf-editor-node-repeating):not(
				:has(.pdf-component-node:hover)
			)
	) {
		outline: 1px dashed var(--primary);
	}
    :global(
		.pdf-component-node:hover:not(.pdf-editor-node-selected).pdf-editor-node-repeating:not(
				:has(.pdf-component-node:hover)
			)
	) {
		outline: 1px dashed var(--primary);
		outline-offset: 0;
		box-shadow: 0 0 0 2px #ec489a63;
		z-index: 1;
	}
</style>
