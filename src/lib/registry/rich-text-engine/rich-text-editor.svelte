<script lang="ts">
	import type { Snippet } from 'svelte';

	type EventHandler<E extends Event = Event> = (event: E, element: HTMLDivElement) => void;

	interface Props {
		children?: Snippet;
		class?: string;
		style?: string;
		tabIndex?: number;
		disabled?: boolean;
		ariaLabel?: string;
		placeholder?: string;
		/** Called when the root element becomes available. */
		onReady?: (element: HTMLDivElement) => void;
		onDestroy?: (element: HTMLDivElement) => void;
		onKeyDown?: EventHandler<KeyboardEvent>;
		onKeyUp?: EventHandler<KeyboardEvent>;
		onKeyPress?: EventHandler<KeyboardEvent>;
		onBeforeInput?: EventHandler<InputEvent>;
		onInput?: EventHandler<InputEvent>;
		onChange?: EventHandler<Event>;
		onPointerDown?: EventHandler<PointerEvent>;
		onPointerMove?: EventHandler<PointerEvent>;
		onPointerUp?: EventHandler<PointerEvent>;
		onPointerCancel?: EventHandler<PointerEvent>;
		onClick?: EventHandler<MouseEvent>;
		onDoubleClick?: EventHandler<MouseEvent>;
		onMouseDown?: EventHandler<MouseEvent>;
		onMouseUp?: EventHandler<MouseEvent>;
		onMouseMove?: EventHandler<MouseEvent>;
		onMouseLeave?: EventHandler<MouseEvent>;
		onFocus?: EventHandler<FocusEvent>;
		onBlur?: EventHandler<FocusEvent>;
		onCompositionStart?: EventHandler<CompositionEvent>;
		onCompositionUpdate?: EventHandler<CompositionEvent>;
		onCompositionEnd?: EventHandler<CompositionEvent>;
		onPaste?: EventHandler<ClipboardEvent>;
		onCopy?: EventHandler<ClipboardEvent>;
		onCut?: EventHandler<ClipboardEvent>;
		onContextMenu?: EventHandler<MouseEvent>;
		onDragStart?: EventHandler<DragEvent>;
		onDragOver?: EventHandler<DragEvent>;
		onDrop?: EventHandler<DragEvent>;
		onWheel?: EventHandler<WheelEvent>;
		onScroll?: EventHandler<Event>;
	}

	let {
		children,
		class: className = '',
		style = '',
		tabIndex = 0,
		disabled = false,
		ariaLabel = 'Éditeur de texte',
		placeholder,
		onReady = () => {},
		onDestroy = () => {},
		onKeyDown = () => {},
		onKeyUp = () => {},
		onKeyPress = () => {},
		onBeforeInput = () => {},
		onInput = () => {},
		onChange = () => {},
		onPointerDown = () => {},
		onPointerMove = () => {},
		onPointerUp = () => {},
		onPointerCancel = () => {},
		onClick = () => {},
		onDoubleClick = () => {},
		onMouseDown = () => {},
		onMouseUp = () => {},
		onMouseMove = () => {},
		onMouseLeave = () => {},
		onFocus = () => {},
		onBlur = () => {},
		onCompositionStart = () => {},
		onCompositionUpdate = () => {},
		onCompositionEnd = () => {},
		onPaste = () => {},
		onCopy = () => {},
		onCut = () => {},
		onContextMenu = () => {},
		onDragStart = () => {},
		onDragOver = () => {},
		onDrop = () => {},
		onWheel = () => {},
		onScroll = () => {}
	}: Props = $props();

	let root = $state<HTMLDivElement | undefined>();

	function dispatch<E extends Event>(handler: EventHandler<E>, event: E) {
		if (!root || disabled) return;
		handler(event, root);
	}

	$effect(() => {
		const element = root;
		if (!element) return;
		onReady(element);
		return () => onDestroy(element);
	});

	export function focus(options?: FocusOptions) {
		if (!disabled) root?.focus(options);
	}

	export function blur() {
		root?.blur();
	}

	export function getElement() {
		return root;
	}
</script>

<div
	bind:this={root}
	class="rich-text-editor {className}"
	style={style}
	role="textbox"
	aria-label={ariaLabel}
	aria-multiline="true"
	aria-disabled={disabled}
	aria-placeholder={placeholder}
	contenteditable={disabled ? "false" : "true"}
	spellcheck="false"
	tabindex={disabled ? -1 : tabIndex}
	data-rich-text-editor
	data-disabled={disabled ? 'true' : undefined}
	onkeydown={(event) => dispatch(onKeyDown, event)}
	onkeyup={(event) => dispatch(onKeyUp, event)}
	onkeypress={(event) => dispatch(onKeyPress, event)}
	onbeforeinput={(event) => dispatch(onBeforeInput, event)}
	oninput={(event) => dispatch(onInput, event)}
	onchange={(event) => dispatch(onChange, event)}
	onpointerdown={(event) => dispatch(onPointerDown, event)}
	onpointermove={(event) => dispatch(onPointerMove, event)}
	onpointerup={(event) => dispatch(onPointerUp, event)}
	onpointercancel={(event) => dispatch(onPointerCancel, event)}
	onclick={(event) => dispatch(onClick, event)}
	ondblclick={(event) => dispatch(onDoubleClick, event)}
	onmousedown={(event) => dispatch(onMouseDown, event)}
	onmouseup={(event) => dispatch(onMouseUp, event)}
	onmousemove={(event) => dispatch(onMouseMove, event)}
	onmouseleave={(event) => dispatch(onMouseLeave, event)}
	onfocus={(event) => dispatch(onFocus, event)}
	onblur={(event) => dispatch(onBlur, event)}
	oncompositionstart={(event) => dispatch(onCompositionStart, event)}
	oncompositionupdate={(event) => dispatch(onCompositionUpdate, event)}
	oncompositionend={(event) => dispatch(onCompositionEnd, event)}
	onpaste={(event) => dispatch(onPaste, event)}
	oncopy={(event) => dispatch(onCopy, event)}
	oncut={(event) => dispatch(onCut, event)}
	oncontextmenu={(event) => dispatch(onContextMenu, event)}
	ondragstart={(event) => dispatch(onDragStart, event)}
	ondragover={(event) => dispatch(onDragOver, event)}
	ondrop={(event) => dispatch(onDrop, event)}
	onwheel={(event) => dispatch(onWheel, event)}
	onscroll={(event) => dispatch(onScroll, event)}
>
	{#if children}
		{@render children()}
	{/if}
</div>

<style>
	.rich-text-editor {
		position: relative;
		min-width: 0;
		outline: none;
		white-space: pre-wrap;
		overflow-wrap: anywhere;
		caret-color: transparent;
		cursor: text;
	}

	.rich-text-editor:focus-visible {
		outline: none;
	}

	.rich-text-editor[data-disabled='true'] {
		cursor: not-allowed;
		user-select: none;
	}
</style>
