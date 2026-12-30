import { DEFAULT_EDITOR_OPTIONS, type EditorOptions, type PointerPosition, type TextPoint } from "./types";
import { TextSegmentRegistry } from "./text-segment-registry";
import { TextLineRegistry } from "./line-registry";
import { TextGeometry } from "./geometry";
import { CursorRegistry } from "./cursor-registry";
import { TextSelectionRegistry } from "./selection-registry";

export class RichTextEditorRegistry {
  readonly segments = new TextSegmentRegistry();
  readonly lines: TextLineRegistry;
  readonly geometry: TextGeometry;
  readonly cursor: CursorRegistry;
  readonly selection: TextSelectionRegistry;
  readonly options: EditorOptions;

  private root: HTMLElement | null = null;
  private dragging = false;

  private keyHandler = (event: KeyboardEvent) => this.handleKeyDown(event);
  private downHandler = (event: PointerEvent) => this.handlePointerDown(event);
  private moveHandler = (event: PointerEvent) => this.handlePointerMove(event);
  private upHandler = () => this.handlePointerUp();

  constructor(options: Partial<EditorOptions> = {}) {
    this.options = { ...DEFAULT_EDITOR_OPTIONS, ...options };
    this.lines = new TextLineRegistry(this.segments, this.options.lineHeight);
    this.geometry = new TextGeometry((id) => this.segments.get(id));
    this.cursor = new CursorRegistry(this.segments, this.lines, this.geometry);
    this.selection = new TextSelectionRegistry(this.segments, this.lines);
  }

  mount(root: HTMLElement) {
    this.unmount();
    this.setRootElement(root);
    root.addEventListener("keydown", this.keyHandler);
    root.addEventListener("pointerdown", this.downHandler);
    root.ownerDocument.addEventListener("pointermove", this.moveHandler);
    root.ownerDocument.addEventListener("pointerup", this.upHandler);
    root.ownerDocument.addEventListener("pointercancel", this.upHandler);
    if (root.tabIndex < 0) root.tabIndex = 0;
  }

  /** Sets the DOM root without installing listeners; useful when a component owns event forwarding. */
  setRootElement(root: HTMLElement | null) {
    this.root = root;
    if (!root) this.dragging = false;
  }

  unmount() {
    if (!this.root) return;
    this.root.removeEventListener("keydown", this.keyHandler);
    this.root.removeEventListener("pointerdown", this.downHandler);
    this.root.ownerDocument.removeEventListener("pointermove", this.moveHandler);
    this.root.ownerDocument.removeEventListener("pointerup", this.upHandler);
    this.root.ownerDocument.removeEventListener("pointercancel", this.upHandler);
    this.root = null;
    this.dragging = false;
  }

  destroy() {
    this.unmount();
    this.cursor.clear();
    this.selection.clear();
  }

  setLineHeight(height: number) {
    this.lines.setLineHeight(height);
    this.options.lineHeight = height;
  }

  getLineHeight() {
    return this.lines.getLineHeight();
  }

  setCursor(point: TextPoint) {
    this.selection.clear();
    this.cursor.set(point);
  }

  setSelection(anchor: TextPoint, focus: TextPoint) {
    this.selection.set(anchor, focus);
    this.cursor.set(focus);
  }

  selectAll() {
    const selection = this.selection.selectAll();
    if (selection) this.cursor.set(selection.focus);
  }

  handleKeyDown(event: KeyboardEvent) {
    const previous = this.cursor.get();
    if (!previous) return false;

    const modifier = event.ctrlKey || event.metaKey;
    const extend = event.shiftKey;
    let handled = true;

    if (modifier && event.key.toLowerCase() === "a") {
      event.preventDefault();
      this.selectAll();
      return true;
    }

    switch (event.key) {
      case "ArrowLeft":
      case "ArrowRight":
        event.preventDefault();
        if (modifier) {
          event.key === "ArrowLeft" ? this.cursor.moveWordLeft() : this.cursor.moveWordRight();
        } else {
          event.key === "ArrowLeft" ? this.cursor.moveLeft() : this.cursor.moveRight();
        }
        break;
      case "ArrowUp":
      case "ArrowDown":
        event.preventDefault();
        this.cursor.moveVertical(event.key === "ArrowUp" ? -1 : 1);
        break;
      case "Home":
      case "End":
        event.preventDefault();
        this.cursor.moveToLineBoundary(event.key === "End");
        break;
      case "Escape":
        this.selection.clear();
        return true;
      default:
        handled = false;
    }

    if (handled) {
      const cursor = this.cursor.get();
      if (cursor) {
        const point: TextPoint = {
          lineId: cursor.lineId,
          segmentId: cursor.segmentId,
          offset: cursor.offset,
          affinity: cursor.affinity
        };
        if (extend) {
          this.selection.extend(point);
          if (!this.selection.get()) this.selection.set(previous, point);
        } else {
          this.selection.clear();
        }
      }
    }
    return handled;
  }

  handlePointerDown(event: PointerEvent) {
    if (!this.root || !(event.target instanceof Node) || !this.root.contains(event.target)) return false;
    const point = this.pointFromPointer({ x: event.clientX, y: event.clientY });
    if (!point) return false;
    this.root.focus({ preventScroll: true });
    this.cursor.set(point);
    this.selection.collapse(point);
    this.dragging = true;
    return true;
  }

  handlePointerMove(event: PointerEvent) {
    if (!this.dragging) return false;
    const point = this.pointFromPointer({ x: event.clientX, y: event.clientY });
    if (!point) return false;
    this.cursor.set(point);
    this.selection.extend(point);
    return true;
  }

  handlePointerUp() {
    this.dragging = false;
  }

  pointFromPointer(position: PointerPosition): TextPoint | null {
    const lines = this.lines.all();
    let chosen = lines[0];
    let bestDistance = Infinity;

    for (const line of lines) {
      const rect = line.element?.getBoundingClientRect();
      const top = rect?.top ?? line.top;
      const height = rect?.height ?? line.height;
      const distance =
        position.y < top ? top - position.y : position.y > top + height ? position.y - top - height : 0;
      if (distance < bestDistance) {
        bestDistance = distance;
        chosen = line;
      }
    }

    if (!chosen) return null;
    const segments = chosen.segmentIds
      .map((id) => this.segments.get(id))
      .filter((segment) => !!segment);
    return this.geometry.pointFromPointer(chosen, position, segments);
  }
}
