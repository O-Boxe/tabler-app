<script lang="ts">
  import { onDestroy, tick, type Snippet } from "svelte";
  import RichTextEditor from "./rich-text-editor.svelte";
  import RichTextToolbar from "./rich-text-toolbar.svelte";
  import { RichTextEditorRegistry } from "./editor-registry";
  import type { EditorOptions, TextSegment, TextSegmentInput, TextLine, CursorState, SelectionState, TextPoint } from "./types";

  export interface RichTextFormattingState { bold: boolean | null; italic: boolean | null; underline: boolean | null; strikethrough: boolean | null; fontSize: string | number | null; lineHeight: string | number | null; fontFamily: string | null; color: string | null; }

  export interface RichTextToolbarProps { formatting: RichTextFormattingState | null; disabled: boolean; onToggleStyle: (style: "bold" | "italic" | "underline" | "strikethrough") => void; onClearFormatting: () => void; onFontSizeChange: (size: string | number) => void; onLineHeightChange: (height: string | number) => void; onFontFamilyChange: (family: string) => void; onTextColorChange: (color: string) => void; }

  export interface RichTextSelectionRetention {
    capture: () => void;
    restore: () => void;
    clear: () => void;
  }

  interface Props {
    content?: TextSegmentInput[];
    selectionRetention?: RichTextSelectionRetention;
    options?: Partial<EditorOptions>;
    class?: string;
    style?: string;
    scaleMultiplier?: string | number;
    defaultFontSize?: number;
    disabled?: boolean;
    placeholder?: string;
    ariaLabel?: string;
    showToolbar?: boolean;
    toolbar?: Snippet<[RichTextToolbarProps]>;
    onToolbarPropsChange?: (props: RichTextToolbarProps | null) => void;
    onCursorChange?: (cursor: CursorState | null) => void;
    onSelectionChange?: (selection: SelectionState | null) => void;
    onChange?: (content: TextSegmentInput[], text: string) => void;
  }

  let {
    content = [{ text: "" }],
    selectionRetention,
    options = {},
    class: className = "",
    style = "",
    scaleMultiplier = 1,
    defaultFontSize = 16,
    disabled = false,
    placeholder,
    ariaLabel = "Éditeur de texte",
    showToolbar = true,
    toolbar,
    onToolbarPropsChange = () => {},
    onCursorChange = () => {},
    onSelectionChange = () => {},
    onChange = () => {}
  }: Props = $props();

  const editor = new RichTextEditorRegistry(options);
  type RenderRow = { line: TextLine; segments: TextSegment[] };
  let rows = $state<RenderRow[]>([]);
  let revision = $state(0);
  let initialized = false;
  let lastContent = content;
  let editorComponent: { focus: (options?: FocusOptions) => void; getElement: () => HTMLDivElement | undefined } | undefined;
  let composing = false;
  let caretPosition = $state<{ left: number; top: number; height: number; color: string } | null>(null);
  let formatting = $state<RichTextFormattingState | null>(null);
  // Keep the logical range while focus moves from the editor to an external toolbar.
  let preservedToolbarSelection: SelectionState | null = null;
  let surfaceElement: HTMLDivElement;
  let toolbarElement: HTMLDivElement;
  let toolbarPosition = $state<{ top: number; left: number } | null>(null);
  let toolbarVisible = $state(false);
  const toolbarProps = $derived({ formatting, disabled, onToggleStyle, onClearFormatting, onFontSizeChange, onLineHeightChange, onFontFamilyChange, onTextColorChange });

  // Allows consumers to render the same editor-bound toolbar anywhere in
  // their own layout instead of using the built-in floating selection bar.
  $effect(() => {
    // The PDF options panel owns a persistent toolbar: it must remain available
    // even when the caret is collapsed and no text range is selected.
    onToolbarPropsChange(toolbarProps);
  });
  const undoStack: TextSegmentInput[][] = [];
  const redoStack: TextSegmentInput[][] = [];
  const HISTORY_LIMIT = 100;

  function cloneContent(items: TextSegmentInput[]) {
    return items.map((item) => ({
      ...item,
      style: { ...(item.style ?? {}) },
      classes: [...(item.classes ?? [])],
      attributes: { ...(item.attributes ?? {}) },
      marks: (item.marks ?? []).map((mark) => ({ ...mark, attrs: mark.attrs ? { ...mark.attrs } : undefined })),
      metadata: { ...(item.metadata ?? {}) }
    }));
  }

  function commitHistory(before: TextSegmentInput[]) {
    const after = snapshot();
    if (JSON.stringify(before) === JSON.stringify(after)) return;
    undoStack.push(cloneContent(before));
    if (undoStack.length > HISTORY_LIMIT) undoStack.shift();
    redoStack.length = 0;
  }

  async function restoreHistory(items: TextSegmentInput[]) {
    await replaceContent(cloneContent(items));
    refresh(false);
    onChange(snapshot(), editor.getText());
    await tick();
    bindRenderedElements();
    syncNativeSelection();
  }

  async function undo() {
    const previous = undoStack.pop();
    if (!previous) return;
    redoStack.push(cloneContent(snapshot()));
    await restoreHistory(previous);
  }

  async function redo() {
    const next = redoStack.pop();
    if (!next) return;
    undoStack.push(cloneContent(snapshot()));
    await restoreHistory(next);
  }

  function snapshot(): TextSegmentInput[] {
    const lines = editor.lines.all();
    return lines.flatMap((line, lineIndex) =>
      line.segmentIds.map((id, segmentIndex) => {
        const segment = editor.segments.get(id)!;
        const isLastSegment = segmentIndex === line.segmentIds.length - 1;
        return {
          id: segment.id,
          text: segment.text + (isLastSegment && lineIndex < lines.length - 1 ? "\n" : ""),
          style: { ...segment.style },
          classes: [...segment.classes],
          attributes: { ...segment.attributes },
          marks: [...(segment.marks ?? [])],
          metadata: { ...segment.metadata },
          atomic: segment.atomic,
          selectable: segment.selectable
        };
      })
    );
  }

  function getLogicalDimension(value: unknown, fallback: number): number {
    if (typeof value === "number" && Number.isFinite(value) && value > 0) return value;
    if (typeof value === "string") {
      const match = value.trim().match(/^([0-9]*\.?[0-9]+)(px|pt)?$/i);
      if (match) {
        const amount = Number(match[1]);
        return match[2]?.toLowerCase() === "pt" ? amount * (96 / 72) : amount;
      }
    }
    return fallback;
  }

  function getSegmentFontSize(segment: TextSegment): number {
    const value = segment.style.fontSize;
    if (typeof value === "number" && Number.isFinite(value) && value > 0) return value;
    if (typeof value === "string") {
      const match = value.trim().match(/^([0-9]*\.?[0-9]+)(px|pt)?$/i);
      if (match) {
        const amount = Number(match[1]);
        return match[2]?.toLowerCase() === "pt" ? amount * (96 / 72) : amount;
      }
    }
    // Use the component's logical default, not computed style: computed
    // values already include the CSS scale multiplier.
    return defaultFontSize;
  }

  const unitlessCssProperties = new Set([
    "animationIterationCount", "borderImageOutset", "borderImageSlice", "borderImageWidth",
    "boxFlex", "columnCount", "fillOpacity", "flex", "flexGrow", "flexShrink",
    "floodOpacity", "fontWeight", "gridArea", "gridColumn", "gridColumnEnd",
    "gridColumnSpan", "gridColumnStart", "gridRow", "gridRowEnd", "gridRowSpan",
    "gridRowStart", "lineHeight", "opacity", "order", "orphans", "scale",
    "stopOpacity", "strokeDasharray", "strokeDashoffset", "strokeMiterlimit",
    "strokeOpacity", "strokeWidth", "tabSize", "widows", "zIndex", "zoom"
  ]);

  function scaledPx(value: number): string {
    return `calc(${value} * var(--rich-text-scale, 1) * 1px)`;
  }

  function scaleCssValue(value: string): string {
    return value.replace(/(-?(?:\d+\.?\d*|\.\d+))px\b/gi, (_match, amount: string) => scaledPx(Number(amount)));
  }

  function getSegmentStyle(segment: TextSegment): string {
    const entries = Object.entries(segment.style).flatMap(([key, value]) => {
      if (value === null || value === undefined || value === false || value === "") return [];
      const cssKey = key.startsWith("--")
        ? key
        : key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
      let cssValue: string;
      if (key === "lineHeight") {
        cssValue = typeof value === "number" ? scaledPx(value) : scaleCssValue(String(value));
      } else if (key.startsWith("--") || unitlessCssProperties.has(key)) {
        // Unitless line-height values are ratios, but explicit pixel dimensions
        // must still follow the editor scale.
        cssValue = typeof value === "string" && /-?(?:\d+\.?\d*|\.\d+)px\b/i.test(value)
          ? scaleCssValue(value)
          : String(value);
      } else if (typeof value === "number" && value !== 0) {
        cssValue = scaledPx(value);
      } else {
        cssValue = typeof value === "string" ? scaleCssValue(value) : String(value);
      }
      return [`${cssKey}:${cssValue}`];
    });

    // Every segment receives an explicit rendered font size. This keeps the
    // default size in logical px and applies the scale exactly once.
    const hasFontSize = segment.style.fontSize !== null
      && segment.style.fontSize !== undefined
      && segment.style.fontSize !== "";
    if (!hasFontSize) entries.push(`font-size:${scaledPx(defaultFontSize)}`);

    return entries.join(";");
  }

  async function updateToolbarPosition() {
    await tick();
    if (!formatting || !editor.selection.isActive() || !surfaceElement || !toolbarElement) {
      toolbarPosition = null;
      return;
    }

    const selection = surfaceElement.ownerDocument.getSelection();
    if (!selection || selection.rangeCount === 0 || selection.isCollapsed) {
      toolbarPosition = null;
      return;
    }

    const rangeRects = Array.from(selection.getRangeAt(0).getClientRects())
      .filter((rect) => rect.width > 0 || rect.height > 0);
    if (!rangeRects.length) {
      toolbarPosition = null;
      return;
    }

    // Center over the selected text on its visually highest line. Do not use
    // the full-width line element: its width is unrelated to the selection.
    const highestTop = Math.min(...rangeRects.map((rect) => rect.top));
    const highestLineRects = rangeRects.filter((rect) => Math.abs(rect.top - highestTop) <= 2);
    const selectionLeft = Math.min(...highestLineRects.map((rect) => rect.left));
    const selectionRight = Math.max(...highestLineRects.map((rect) => rect.right));
    const surfaceRect = surfaceElement.getBoundingClientRect();
    const toolbarRect = toolbarElement.getBoundingClientRect();

    const left = Math.max(8, Math.min(
      (selectionLeft + selectionRight) / 2 - surfaceRect.left - toolbarRect.width / 2,
      surfaceRect.width - toolbarRect.width - 8
    ));
    // Keep the toolbar above the selected line, even when this means it
    // extends above the surface's top edge.
    const top = highestTop - surfaceRect.top - toolbarRect.height - 8;
    toolbarPosition = { top, left };
  }

  $effect(() => {
    if (formatting && toolbarVisible) void updateToolbarPosition();
    else toolbarPosition = null;
  });

  function refresh(emit = true) {
    rows = editor.lines.all().map((line) => {
      const segments = line.segmentIds.map((id) => editor.segments.get(id)).filter((item): item is TextSegment => !!item);
      const maxLineHeight = segments.reduce((max, segment) => {
        const fontSize = getSegmentFontSize(segment);
        return Math.max(max, getLogicalDimension(segment.style.lineHeight, fontSize));
      }, 0);
      // Keep line height in logical px; scaledPx() applies the multiplier once.
      editor.lines.setHeight(line.id, maxLineHeight > 0 ? maxLineHeight : defaultFontSize);
      return { line, segments };
    });
    revision += 1;
    onCursorChange(editor.cursor.get());
    onSelectionChange(editor.selection.get());
    const currentSelection = editor.selection.get();
    if (currentSelection && !currentSelection.collapsed) {
      preservedToolbarSelection = currentSelection;
    }
    formatting = editor.getSelectionFormatting();
    if (emit) onChange(snapshot(), editor.getText());
  }

  async function replaceContent(items: TextSegmentInput[]) {
    editor.segments.clear();
    const existingLines = editor.lines.all();
    const firstLine = existingLines[0] ?? editor.lines.createLine();
    for (const line of existingLines.slice(1)) editor.lines.remove(line.id);
    editor.lines.setSegments(firstLine.id, []);
    let activeLine = firstLine;
    for (const item of items.length ? items : [{ text: "" }]) {
      const chunks = item.text.replace(/\r\n?/g, "\n").split("\n");
      for (let index = 0; index < chunks.length; index += 1) {
        const segment = editor.segments.create({ ...item, id: index === 0 ? item.id : undefined, text: chunks[index] });
        editor.lines.addSegment(activeLine.id, segment.id);
        if (index < chunks.length - 1) activeLine = editor.lines.createLine();
      }
    }
    for (const line of editor.lines.all()) {
      if (line.segmentIds.length === 0) {
        const empty = editor.segments.create({ text: "" });
        editor.lines.addSegment(line.id, empty.id);
      }
    }
    editor.cursor.clear();
    editor.selection.clear();
    refresh(false);
    await tick();
    bindRenderedElements();
    const first = editor.lines.first();
    const firstSegment = editor.segments.get(first.segmentIds[0] ?? "");
    if (firstSegment) editor.setCursor({ lineId: first.id, segmentId: firstSegment.id, offset: 0, affinity: "forward" });
    refresh(false);
    await tick();
    syncNativeSelection();
  }

  $effect(() => {
    const incoming = content;
    if (!initialized || incoming !== lastContent) {
      initialized = true;
      lastContent = incoming;
      void replaceContent(incoming);
    }
  });

  function updateCaretPosition() {
    const root = editorComponent?.getElement();
    const cursor = editor.cursor.get();
    if (!root || !cursor?.visible) { caretPosition = null; return; }
    const measured = editor.geometry.measureCaret(cursor.segmentId, cursor.offset);
    if (!measured) { caretPosition = null; return; }
    const bounds = root.getBoundingClientRect();
    const segment = editor.segments.get(cursor.segmentId);
    const color = segment?.style.color
      ? String(segment.style.color)
      : segment?.element
        ? getComputedStyle(segment.element).color
        : getComputedStyle(root).color;
    const nextPosition = {
      left: measured.left - bounds.left - root.clientLeft + root.scrollLeft,
      top: measured.top - bounds.top - root.clientTop + root.scrollTop,
      // Range geometry is already measured in rendered CSS pixels, so it
      // must not be multiplied by the scale a second time.
      height: measured.height || cursor.height || 16,
      color
    };
    caretPosition = nextPosition;
  }

  function bindRenderedElements() {
    for (const row of rows) {
      editor.lines.setElement(row.line.id, row.line.element);
      for (const segment of row.segments) editor.segments.bindElement(segment.id, segment.element);
    }
    const cursor = editor.cursor.get();
    if (cursor) editor.cursor.set(toPoint(cursor), cursor.preferredX);
    updateCaretPosition();
  }

  function textNode(element: HTMLElement): Text | null {
    const walker = element.ownerDocument.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    return walker.nextNode() as Text | null;
  }

  function domPoint(point: TextPoint): { node: Node; offset: number } | null {
    const element = editor.segments.get(point.segmentId)?.element;
    if (!element) return null;
    const text = textNode(element);
    return text
      ? { node: text, offset: Math.min(point.offset, text.length) }
      : { node: element, offset: 0 };
  }

  function syncNativeSelection() {
    const root = editorComponent?.getElement();
    if (!root) return;
    const range = editor.selection.getOrderedRange();
    const selection = root.ownerDocument.getSelection();
    if (!selection) return;
    if (!range || editor.selection.get()?.collapsed) {
      selection.removeAllRanges();
      return;
    }
    const start = domPoint(range.start);
    const end = domPoint(range.end);
    if (!start || !end) return;
    try {
      const domRange = root.ownerDocument.createRange();
      domRange.setStart(start.node, start.offset);
      domRange.setEnd(end.node, end.offset);
      selection.removeAllRanges();
      selection.addRange(domRange);
    } catch {
      selection.removeAllRanges();
    }
  }

  $effect(() => {
    revision;
    bindRenderedElements();
    syncNativeSelection();
  });

  function toPoint(cursor: CursorState): TextPoint {
    return { lineId: cursor.lineId, segmentId: cursor.segmentId, offset: cursor.offset, affinity: cursor.affinity };
  }

  function getFormattingRange() {
    if (editor.selection.isActive()) return editor.selection.getOrderedRange();

    // Prefer the last logical selection retained by the editor registry. The
    // browser's native Selection may have collapsed when a toolbar control
    // received the pointer, but that must not turn a selection edit into a
    // whole-document edit.
    if (preservedToolbarSelection) {
      const { anchor, focus } = preservedToolbarSelection;
      if (editor.segments.get(anchor.segmentId) && editor.segments.get(focus.segmentId)) {
        editor.selection.set(anchor, focus);
        editor.cursor.set(focus);
        return editor.selection.getOrderedRange();
      }
      preservedToolbarSelection = null;
    }

    // No range means global mode: select the complete text component.
    const lines = editor.lines.all();
    const firstLine = lines[0];
    const lastLine = lines.at(-1);
    if (!firstLine || !lastLine) return null;
    const firstSegment = editor.segments.get(firstLine.segmentIds[0] ?? "");
    const lastSegment = editor.segments.get(lastLine.segmentIds.at(-1) ?? "");
    if (!firstSegment || !lastSegment) return null;
    const start: TextPoint = { lineId: firstLine.id, segmentId: firstSegment.id, offset: 0, affinity: "forward" };
    const end: TextPoint = { lineId: lastLine.id, segmentId: lastSegment.id, offset: lastSegment.text.length, affinity: "backward" };
    editor.selection.set(start, end);
    editor.cursor.set(end);
    return editor.selection.getOrderedRange();
  }

  async function applyFormatting(
    patch: Record<string, string | number | boolean | null | undefined>,
    restoreEditorFocus = true
  ) {
    if (disabled) return;
    const range = getFormattingRange();
    if (!range) return;
    const before = snapshot();
    if (!editor.formatSelection(patch)) return;
    commitHistory(before);
    refresh();
    await tick();
    bindRenderedElements();
    syncNativeSelection();
    if (restoreEditorFocus) editorComponent?.focus({ preventScroll: true });
  }

  function onToggleStyle(style: "bold" | "italic" | "underline" | "strikethrough") {
    const active = formatting?.[style] === true;
    if (style === "bold") void applyFormatting({ fontWeight: active ? undefined : 700 });
    else if (style === "italic") void applyFormatting({ fontStyle: active ? undefined : "italic" });
    else {
      const decorations = new Set(String(formatting?.underline ? "underline" : "").split(" ").filter(Boolean));
      if (formatting?.strikethrough) decorations.add("line-through");
      const target = style === "underline" ? "underline" : "line-through";
      if (active) decorations.delete(target);
      else decorations.add(target);
      void applyFormatting({ textDecoration: decorations.size ? [...decorations].join(" ") : undefined });
    }
  }

  function onClearFormatting() {
    const range = getFormattingRange();
    if (!range) return;
    const lines = editor.lines.all();
    const firstLine = editor.lines.indexOf(range.start.lineId);
    const lastLine = editor.lines.indexOf(range.end.lineId);
    const styleKeys = new Set<string>();
    for (let lineIndex = firstLine; lineIndex <= lastLine; lineIndex += 1) {
      const line = lines[lineIndex];
      if (!line) continue;
      const from = lineIndex === firstLine ? line.segmentIds.indexOf(range.start.segmentId) : 0;
      const to = lineIndex === lastLine ? line.segmentIds.indexOf(range.end.segmentId) : line.segmentIds.length - 1;
      for (let index = from; index <= to; index += 1) {
        const segment = editor.segments.get(line.segmentIds[index] ?? "");
        if (!segment || segment.atomic) continue;
        const start = lineIndex === firstLine && index === from ? range.start.offset : 0;
        const end = lineIndex === lastLine && index === to ? range.end.offset : segment.text.length;
        if (end <= start) continue;
        Object.keys(segment.style).forEach((key) => styleKeys.add(key));
      }
    }
    const patch = Object.fromEntries([...styleKeys].map((key) => [key, undefined]));
    if (styleKeys.size) void applyFormatting(patch);
  }

  function onFontSizeChange(size: string | number) {
    const value = typeof size === "string" ? Number(size) : size;
    if (!Number.isFinite(value) || value <= 0) return;
    void applyFormatting({ fontSize: value });
  }

  function onLineHeightChange(height: string | number) {
    const value = typeof height === "string" ? Number(height) : height;
    if (!Number.isFinite(value) || value <= 0 || value > 200) return;
    void applyFormatting({ lineHeight: value });
  }

  function onFontFamilyChange(family: string) {
    if (!family.trim()) return;
    void applyFormatting({ fontFamily: family });
  }

  function onTextColorChange(color: string) {
    if (!/^#[0-9a-fA-F]{6}([0-9a-fA-F]{2})?$/.test(color)) return;
    // Keep focus on the active color control so native range sliders can continue dragging.
    void applyFormatting({ color }, false);
  }

  function handleReady(element: HTMLDivElement) {
    editor.setRootElement(element);
  }

  async function handleKeyDown(event: KeyboardEvent) {
    if (disabled || composing || event.isComposing) return;
    const modifier = event.ctrlKey || event.metaKey;
    if (modifier && event.key.toLowerCase() === "z") {
      event.preventDefault();
      if (event.shiftKey) await redo();
      else await undo();
      return;
    }
    if (modifier && event.key.toLowerCase() === "y") {
      event.preventDefault();
      await redo();
      return;
    }
    const before = snapshot();
    const isPrintable = Array.from(event.key).length === 1
      && !event.ctrlKey && !event.metaKey && !event.altKey;
    if (isPrintable) {
      event.preventDefault();
      editor.insertText(event.key);
      commitHistory(before);
      refresh();
      await tick();
      bindRenderedElements();
      syncNativeSelection();
      return;
    }
    const previousText = editor.getText();
    if (editor.handleKeyDown(event)) {
      if (editor.getText() !== previousText) commitHistory(before);
      refresh(editor.getText() !== previousText);
      // Keyboard selection (Shift + arrows, Ctrl/Cmd + A, word/document
      // selection, etc.) should reveal the floating toolbar just like pointer selection.
      toolbarVisible = editor.selection.isActive();
      await tick();
      bindRenderedElements();
      syncNativeSelection();
      if (toolbarVisible) await updateToolbarPosition();
      else toolbarPosition = null;
    }
  }

  async function handleBeforeInput(event: InputEvent) {
    if (disabled || composing) return;
    const before = snapshot();
    const previousText = editor.getText();
    if (editor.handleBeforeInput(event)) {
      if (editor.getText() !== previousText) commitHistory(before);
      refresh(editor.getText() !== previousText);
      await tick();
      bindRenderedElements();
      syncNativeSelection();
    }
  }

  async function handlePaste(event: ClipboardEvent) {
    if (disabled) return;
    const text = event.clipboardData?.getData("text/plain");
    if (text === undefined) return;
    event.preventDefault();
    const before = snapshot();
    editor.insertText(text);
    commitHistory(before);
    refresh();
    await tick();
    bindRenderedElements();
    syncNativeSelection();
  }

  function handleCopy(event: ClipboardEvent) {
    const range = editor.selection.getOrderedRange();
    if (!range || !event.clipboardData) return;
    const selected = getSelectedText(range.start, range.end);
    event.clipboardData.setData("text/plain", selected);
    event.preventDefault();
  }

  async function handleCut(event: ClipboardEvent) {
    handleCopy(event);
    if (!editor.selection.isActive()) return;
    const before = snapshot();
    editor.deleteSelection();
    commitHistory(before);
    refresh();
    await tick();
    bindRenderedElements();
    syncNativeSelection();
  }

  function getSelectedText(start: TextPoint, end: TextPoint) {
    const lines = editor.lines.all();
    const firstLine = editor.lines.indexOf(start.lineId);
    const lastLine = editor.lines.indexOf(end.lineId);
    const chunks: string[] = [];
    for (let lineIndex = firstLine; lineIndex <= lastLine; lineIndex += 1) {
      const line = lines[lineIndex];
      if (!line) continue;
      const from = lineIndex === firstLine ? line.segmentIds.indexOf(start.segmentId) : 0;
      const to = lineIndex === lastLine ? line.segmentIds.indexOf(end.segmentId) : line.segmentIds.length - 1;
      let value = "";
      for (let index = from; index <= to; index += 1) {
        const segment = editor.segments.get(line.segmentIds[index]);
        if (!segment) continue;
        const left = lineIndex === firstLine && index === from ? start.offset : 0;
        const right = lineIndex === lastLine && index === to ? end.offset : segment.text.length;
        value += segment.text.slice(left, right);
      }
      chunks.push(value);
    }
    return chunks.join("\n");
  }

  async function handlePointerDown(event: PointerEvent) {
    if (disabled || event.button !== 0) return;
    // A fresh pointer interaction in the editor supersedes any range retained
    // by the owning PDF component.
    selectionRetention?.clear();
    preservedToolbarSelection = null;
    toolbarVisible = false;
    if (editor.handlePointerDown(event)) {
      event.preventDefault();
      refresh(false);
      await tick();
      bindRenderedElements();
      syncNativeSelection();
    }
  }

  async function handlePointerMove(event: PointerEvent) {
    if (disabled) return;
    if (editor.handlePointerMove(event)) {
      refresh(false);
      await tick();
      bindRenderedElements();
      syncNativeSelection();
    }
  }

  async function handleCompositionEnd(event: CompositionEvent) {
    composing = false;
    if (event.data) {
      const before = snapshot();
      editor.insertText(event.data);
      commitHistory(before);
      refresh();
      await tick();
      bindRenderedElements();
      syncNativeSelection();
    }
  }

  async function handlePointerUp() {
    editor.handlePointerUp();
    toolbarVisible = editor.selection.isActive();
    if (toolbarVisible) await updateToolbarPosition();
  }

  function handlePointerCancel() {
    editor.handlePointerUp();
    toolbarVisible = false;
    toolbarPosition = null;
  }

  export function getEditor() { return editor; }
  export function setContent(items: TextSegmentInput[]) {
    lastContent = items;
    void replaceContent(items);
  }
  export function focus() { if (!disabled) editorComponent?.focus(); }

  onDestroy(() => {
    onToolbarPropsChange(null);
    editor.destroy();
  });
</script>

<div class="rich-text-surface" bind:this={surfaceElement} style={`--rich-text-scale: ${scaleMultiplier}; --rich-text-default-font-size: ${defaultFontSize}; ${style}`}>{#if showToolbar && formatting && toolbarVisible}<div class="rich-text-floating-toolbar" bind:this={toolbarElement} style="top: {toolbarPosition?.top ?? 0}px; left: {toolbarPosition?.left ?? 0}px" onpointerdown={(event) => event.stopPropagation()}>{#if toolbar}{@render toolbar(toolbarProps)}{:else}<RichTextToolbar {...toolbarProps} scaleMultiplier={scaleMultiplier} />{/if}</div>{/if}<RichTextEditor bind:this={editorComponent} class={className} style={style} {disabled} {placeholder} {ariaLabel} onReady={handleReady} onKeyDown={handleKeyDown} onBeforeInput={handleBeforeInput} onPointerDown={handlePointerDown} onPointerMove={handlePointerMove} onPointerUp={handlePointerUp} onPointerCancel={handlePointerCancel} onPaste={handlePaste} onCopy={handleCopy} onCut={handleCut} onCompositionStart={() => { composing = true; }} onCompositionEnd={handleCompositionEnd}>{#each rows as row (row.line.id)}<div class="rich-text-line" bind:this={row.line.element} data-line-id={row.line.id} style={`min-height: ${scaledPx(row.line.height)}; line-height: ${scaledPx(row.line.height)}`}>{#each row.segments as segment (segment.id)}<span class={["rich-text-segment", ...segment.classes].join(" ")} {...segment.attributes} bind:this={segment.element} data-segment-id={segment.id} data-atomic={segment.atomic ? "true" : undefined} contenteditable={segment.atomic ? "false" : undefined} style={getSegmentStyle(segment)}>{segment.text}</span>{/each}</div>{/each}{#if caretPosition}<span class="rich-text-caret" aria-hidden="true" style={`left:${caretPosition.left}px;top:${caretPosition.top}px;height:${caretPosition.height}px;background-color:${caretPosition.color}`}></span>{/if}</RichTextEditor></div>

<style>
  .rich-text-surface { position: relative; min-width: 0; }
  .rich-text-floating-toolbar { position: absolute; z-index: 20; max-width: calc(100% - 16px); }
  :global(.rich-text-editor) { min-height: 1.5em; user-select: text; }
  .rich-text-line {
    position: relative;
    display: block;
    min-height: 0;
    line-height: inherit;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
  .rich-text-segment {
    position: relative;
    display: inline;

    line-height: inherit;
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
  .rich-text-caret {
    position: absolute;
    z-index: 2;
    width: 1px;
    background: currentColor;
    pointer-events: none;
    opacity: 1;
  }
</style>
