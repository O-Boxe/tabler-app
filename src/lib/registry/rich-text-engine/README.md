# Rich Text Engine

Standalone editing engine foundation. It is intentionally isolated from the PDF editor and does not alter its current data model.

## Registries

- `TextSegmentRegistry`: ordered text runs with stable IDs, text, styles, classes, attributes, marks, metadata, atomic/selectable flags, element binding and text mutation helpers.
- `TextLineRegistry`: ordered lines, segment membership, DOM binding, split/merge helpers and configurable fixed line height.
- `CursorRegistry`: one actual caret represented by a line ID, segment ID and UTF-16 character offset. It exposes segment-relative `left`, geometry, horizontal/word/vertical navigation and Home/End.
- `TextSelectionRegistry`: anchor and focus points (the anchor is not registered as a real cursor), direction, ordered range, containment, extension and select-all.
- `TextGeometry`: DOM Range measurements for caret and character rectangles, plus pointer-to-text-position resolution.
- `RichTextEditorRegistry`: central keyboard/pointer event handling, lifecycle and configuration.

## Basic setup

```ts
const editor = new RichTextEditorRegistry({ lineHeight: 26 });
const line = editor.lines.first();
const segment = editor.segments.create({
  text: "Hello Tabler",
  style: { fontSize: 16, fontWeight: 500 },
  classes: ["text-run", "font-medium"]
});
editor.lines.addSegment(line.id, segment.id);

// In the renderer, bind the actual elements after rendering:
editor.segments.bindElement(segment.id, segmentElement);
editor.lines.setElement(line.id, lineElement);
editor.mount(editorElement);
editor.setCursor({ lineId: line.id, segmentId: segment.id, offset: 0, affinity: "forward" });
```

The consuming component owns rendering and re-rendering. Bind the rendered elements after each render. Put the caret overlay inside a relatively positioned segment wrapper and use `cursor.left` as its absolute X position.

## Input

Implemented: ArrowLeft/ArrowRight, Ctrl/Cmd+ArrowLeft/ArrowRight word navigation, ArrowUp/ArrowDown using measured caret X coordinates, Home/End, Shift+Arrow selection, Ctrl/Cmd+A, pointer caret placement and pointer-drag selection.

Vertical movement does not infer a position from character counts: it measures candidate caret coordinates in the destination line and chooses the closest horizontal position. The preferred X coordinate is retained across consecutive vertical moves.

## Line height

Pass `lineHeight` to the constructor or call `editor.setLineHeight(number)`. The value is validated and applied to every registered line.

## Scope

This is the modular foundation, not yet a complete text renderer or replacement for the current PDF editor. IME/composition, full editing commands (insert/delete/replace), undo/redo, bidi navigation, multi-node segment geometry, browser fallbacks and automated interaction tests remain follow-up layers. The DOM is a measurement/rendering surface; registries remain the source of truth.
