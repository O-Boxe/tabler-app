<script lang="ts">
  import { onDestroy } from "svelte";
  import RichTextEditor from "./rich-text-editor.svelte";
  import { RichTextEditorRegistry } from "./editor-registry";
  import type { EditorOptions, TextSegment, TextSegmentInput, TextLine, CursorState, SelectionState } from "./types";

  interface Props {
    content?: TextSegmentInput[];
    options?: Partial<EditorOptions>;
    class?: string;
    style?: string;
    disabled?: boolean;
    placeholder?: string;
    ariaLabel?: string;
    onCursorChange?: (cursor: CursorState | null) => void;
    onSelectionChange?: (selection: SelectionState | null) => void;
  }

  let {
    content = [{ text: "" }],
    options = {},
    class: className = "",
    style = "",
    disabled = false,
    placeholder,
    ariaLabel = "Éditeur de texte",
    onCursorChange = () => {},
    onSelectionChange = () => {}
  }: Props = $props();

  const editor = new RichTextEditorRegistry(options);
  type RenderRow = { line: TextLine; segments: TextSegment[] };
  let rows = $state<RenderRow[]>([]);
  let revision = $state(0);
  let initialized = false;
  let editorComponent: { focus: () => void } | undefined;

  function refresh() {
    rows = editor.lines.all().map((line) => ({
      line,
      segments: line.segmentIds.map((id) => editor.segments.get(id)).filter((item): item is TextSegment => !!item)
    }));
    revision += 1;
    onCursorChange(editor.cursor.get());
    onSelectionChange(editor.selection.get());
  }

  function replaceContent(items: TextSegmentInput[]) {
    editor.segments.clear();
    const existingLines = editor.lines.all();
    const firstLine = existingLines[0] ?? editor.lines.createLine();
    for (const line of existingLines.slice(1)) editor.lines.remove(line.id);
    editor.lines.setSegments(firstLine.id, []);

    for (const item of items.length ? items : [{ text: "" }]) {
      const segment = editor.segments.create(item);
      editor.lines.addSegment(firstLine.id, segment.id);
    }
    editor.cursor.clear();
    editor.selection.clear();
    refresh();
  }

  $effect(() => {
    if (initialized) return;
    initialized = true;
    replaceContent(content);
  });

  $effect(() => {
    revision;
    for (const row of rows) {
      editor.lines.setElement(row.line.id, row.line.element);
      for (const segment of row.segments) {
        editor.segments.bindElement(segment.id, segment.element);
      }
    }
  });

  function handleReady(element: HTMLDivElement) {
    editor.setRootElement(element);
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (disabled) return;
    if (editor.handleKeyDown(event)) refresh();
  }

  function handlePointerDown(event: PointerEvent) {
    if (disabled) return;
    if (editor.handlePointerDown(event)) refresh();
  }

  function handlePointerMove(event: PointerEvent) {
    if (disabled) return;
    if (editor.handlePointerMove(event)) refresh();
  }

  function handlePointerUp() {
    editor.handlePointerUp();
  }

  function handlePointerCancel() {
    editor.handlePointerUp();
  }

  function isSegmentSelected(segmentId: string) {
    revision;
    const range = editor.selection.getOrderedRange();
    if (!range) return false;
    const startLine = editor.lines.indexOf(range.start.lineId);
    const endLine = editor.lines.indexOf(range.end.lineId);
    for (let lineIndex = startLine; lineIndex <= endLine; lineIndex += 1) {
      const line = editor.lines.all()[lineIndex];
      const segmentIndex = line?.segmentIds.indexOf(segmentId) ?? -1;
      if (segmentIndex < 0 || !line) continue;
      if (startLine === endLine) {
        const startIndex = line.segmentIds.indexOf(range.start.segmentId);
        const endIndex = line.segmentIds.indexOf(range.end.segmentId);
        if (segmentIndex > startIndex && segmentIndex < endIndex) return true;
        if (segmentId === range.start.segmentId && range.start.offset < (editor.segments.get(segmentId)?.text.length ?? 0)) return true;
        if (segmentId === range.end.segmentId && range.end.offset > 0) return true;
      } else {
        if (lineIndex > startLine && lineIndex < endLine) return true;
        if (lineIndex === startLine && segmentIndex >= line.segmentIds.indexOf(range.start.segmentId)) return true;
        if (lineIndex === endLine && segmentIndex <= line.segmentIds.indexOf(range.end.segmentId)) return true;
      }
    }
    return false;
  }

  export function getEditor() {
    return editor;
  }

  export function setContent(items: TextSegmentInput[]) {
    replaceContent(items);
  }

  export function focus() {
    if (!disabled) editorComponent?.focus();
  }

  onDestroy(() => editor.destroy());
</script>

<RichTextEditor
  bind:this={editorComponent}
  class={className}
  style="{style}; --rich-text-line-height: {editor.getLineHeight()}px"
  {disabled}
  {placeholder}
  {ariaLabel}
  onReady={handleReady}
  onKeyDown={handleKeyDown}
  onPointerDown={handlePointerDown}
  onPointerMove={handlePointerMove}
  onPointerUp={handlePointerUp}
  onPointerCancel={handlePointerCancel}
>
  {#each rows as row (row.line.id)}
    <div class="rich-text-line" bind:this={row.line.element} data-line-id={row.line.id}>
      {#each row.segments as segment (segment.id)}
        <span
          class="rich-text-segment"
          class:selected={isSegmentSelected(segment.id)}
          bind:this={segment.element}
          data-segment-id={segment.id}
          data-atomic={segment.atomic ? "true" : undefined}
          style={Object.entries(segment.style).map(([key, value]) => {
            const cssKey = key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
            return `${cssKey}:${value}`;
          }).join(";")}
        >{segment.text}{#if editor.cursor.get()?.segmentId === segment.id && editor.cursor.get()?.visible}
          <span class="rich-text-caret" aria-hidden="true" style="left:{editor.cursor.get()?.left ?? 0}px;height:{editor.cursor.get()?.height ?? editor.getLineHeight()}px"></span>
        {/if}</span>
      {/each}
    </div>
  {/each}
</RichTextEditor>

<style>
  :global(.rich-text-editor) {
    min-height: 1.5em;
    user-select: text;
  }

  .rich-text-line {
    position: relative;
    min-height: var(--rich-text-line-height, 24px);
    line-height: var(--rich-text-line-height, 24px);
    white-space: pre;
  }

  .rich-text-segment {
    position: relative;
    white-space: pre;
  }

  .rich-text-segment.selected {
    background: color-mix(in srgb, var(--primary, #16a34a) 18%, transparent);
  }

  .rich-text-caret {
    position: absolute;
    z-index: 2;
    top: 0;
    width: 1px;
    background: currentColor;
    pointer-events: none;
    animation: rich-text-blink 1s steps(2, start) infinite;
  }

  @keyframes rich-text-blink {
    to { visibility: hidden; }
  }
</style>
