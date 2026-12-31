import { DEFAULT_EDITOR_OPTIONS, type EditorOptions, type PointerPosition, type TextPoint, type TextSegment } from "./types";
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
    this.lines = new TextLineRegistry(this.segments, 16);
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

  setCursor(point: TextPoint) {
    this.selection.clear();
    this.cursor.set(point);
  }

  setSelection(anchor: TextPoint, focus: TextPoint) {
    this.selection.set(anchor, focus);
    this.cursor.set(focus);
  }

  selectAll() {
    const value = this.selection.selectAll();
    if (value) this.cursor.set(value.focus);
  }

  insertText(value: string) {
    if (!value) return false;
    const parts = value.replace(/\r\n?/g, "\n").split("\n");
    this.deleteSelection();
    let point = this.cursor.get();
    if (!point) point = this.firstPoint();
    if (!point) return false;
    this.cursor.set(point);

    for (let index = 0; index < parts.length; index += 1) {
      const text = parts[index];
      if (text) {
        const segment = this.segments.get(point.segmentId);
        if (!segment || segment.atomic) {
          const created = this.createAdjacentSegment(point, text, !!segment?.atomic && point.offset === 0);
          point = { ...point, segmentId: created.id, offset: text.length };
        } else {
          this.segments.insertText(segment.id, point.offset, text);
          point = { ...point, offset: point.offset + text.length };
        }
        this.cursor.set(point);
      }
      if (index < parts.length - 1) point = this.splitLineAt(point);
    }
    this.cursor.set(point);
    this.selection.clear();
    return true;
  }

  insertLineBreak() {
    this.deleteSelection();
    const point = this.cursor.get() ?? this.firstPoint();
    if (!point) return false;
    const next = this.splitLineAt(point);
    this.cursor.set(next);
    this.selection.clear();
    return true;
  }

  deleteBackward() {
    if (this.selection.isActive()) return this.deleteSelection();
    const point = this.cursor.get();
    if (!point) return false;
    const segment = this.segments.get(point.segmentId);
    if (!segment) return false;

    if (!segment.atomic && point.offset > 0) {
      const start = this.previousCodePointOffset(segment.text, point.offset);
      this.segments.deleteText(segment.id, start, point.offset);
      this.cursor.set({ ...point, offset: start });
      return true;
    }

    if (segment.atomic && point.offset > 0) {
      const line = this.lines.get(point.lineId)!;
      const index = line.segmentIds.indexOf(segment.id);
      const previousId = line.segmentIds[index - 1];
      const nextId = line.segmentIds[index + 1];
      this.segments.remove(segment.id);
      this.lines.removeSegment(line.id, segment.id);
      const target = this.segments.get(previousId ?? nextId ?? "");
      if (target) {
        const targetLine = this.lines.all().find((item) => item.segmentIds.includes(target.id))!;
        this.cursor.set({ ...point, lineId: targetLine.id, segmentId: target.id, offset: previousId ? target.text.length : 0 });
      } else {
        const empty = this.segments.create({ text: "" });
        this.lines.addSegment(line.id, empty.id);
        this.cursor.set({ ...point, segmentId: empty.id, offset: 0 });
      }
      return true;
    }

    const line = this.lines.get(point.lineId)!;
    const segmentIndex = line.segmentIds.indexOf(segment.id);
    const previous = this.segments.get(line.segmentIds[segmentIndex - 1] ?? "");
    if (previous) {
      if (previous.atomic) {
        this.segments.remove(previous.id);
        this.lines.removeSegment(line.id, previous.id);
        this.cursor.set({ ...point, segmentId: segment.id, offset: 0 });
        return true;
      }
      if (previous.text.length > 0) {
        const end = previous.text.length;
        const start = this.previousCodePointOffset(previous.text, end);
        this.segments.deleteText(previous.id, start, end);
        this.cursor.set({ ...point, segmentId: previous.id, offset: start });
        return true;
      }
      this.segments.remove(previous.id);
      this.lines.removeSegment(line.id, previous.id);
      this.cursor.set({ ...point, segmentId: segment.id, offset: 0 });
      return true;
    }

    const previousLine = this.lines.all()[this.lines.indexOf(line.id) - 1];
    if (!previousLine) return false;
    const previousSegment = this.segments.get(previousLine.segmentIds.at(-1) ?? "");
    if (!previousSegment) return false;
    this.lines.mergeWithNext(previousLine.id);
    this.cursor.set({
      ...point,
      lineId: previousLine.id,
      segmentId: previousSegment.id,
      offset: previousSegment.text.length,
      affinity: "backward"
    });
    return true;
  }

  deleteForward() {
    if (this.selection.isActive()) return this.deleteSelection();
    const point = this.cursor.get();
    if (!point) return false;
    const segment = this.segments.get(point.segmentId);
    if (!segment) return false;

    if (segment.atomic && point.offset === 0) {
      const line = this.lines.get(point.lineId)!;
      const index = line.segmentIds.indexOf(segment.id);
      this.segments.remove(segment.id);
      this.lines.removeSegment(line.id, segment.id);
      if (line.segmentIds.length === 0) {
        const empty = this.segments.create({ text: "" });
        this.lines.addSegment(line.id, empty.id);
        this.cursor.set({ ...point, segmentId: empty.id, offset: 0 });
      } else {
        const nextId = line.segmentIds[index];
        const target = this.segments.get(nextId ?? line.segmentIds[index - 1]);
        if (target) this.cursor.set({ ...point, segmentId: target.id, offset: nextId ? 0 : target.text.length });
      }
      return true;
    }

    if (point.offset < segment.text.length) {
      const end = this.nextCodePointOffset(segment.text, point.offset);
      this.segments.deleteText(segment.id, point.offset, end);
      return true;
    }

    const line = this.lines.get(point.lineId)!;
    const index = line.segmentIds.indexOf(segment.id);
    const next = this.segments.get(line.segmentIds[index + 1] ?? "");
    if (next) {
      if (next.atomic) {
        this.segments.remove(next.id);
        this.lines.removeSegment(line.id, next.id);
      } else if (next.text.length > 0) {
        this.segments.deleteText(next.id, 0, this.nextCodePointOffset(next.text, 0));
      } else {
        this.segments.remove(next.id);
        this.lines.removeSegment(line.id, next.id);
      }
      return true;
    }

    const nextLine = this.lines.all()[this.lines.indexOf(line.id) + 1];
    if (!nextLine) return false;
    this.lines.mergeWithNext(line.id);
    return true;
  }

  deleteSelection() {
    const range = this.selection.getOrderedRange();
    if (!range || this.selection.get()?.collapsed) return false;
    const { start, end } = range;
    const startLineIndex = this.lines.indexOf(start.lineId);
    const endLineIndex = this.lines.indexOf(end.lineId);
    const startLine = this.lines.get(start.lineId);
    const endLine = this.lines.get(end.lineId);
    const startSegment = this.segments.get(start.segmentId);
    const endSegment = this.segments.get(end.segmentId);
    if (!startLine || !endLine || !startSegment || !endSegment) return false;

    const startIndex = startLine.segmentIds.indexOf(start.segmentId);
    const endIndex = endLine.segmentIds.indexOf(end.segmentId);
    const prefix = startSegment.atomic
      ? (start.offset >= startSegment.text.length ? startSegment.text : "")
      : startSegment.text.slice(0, start.offset);
    const suffix = endSegment.atomic
      ? (end.offset === 0 ? endSegment.text : "")
      : endSegment.text.slice(end.offset);

    let target: TextPoint | null = null;
    if (start.lineId === end.lineId) {
      if (start.segmentId === end.segmentId) {
        if (startSegment.atomic) {
          const before = startLine.segmentIds.slice(0, startIndex);
          const after = startLine.segmentIds.slice(startIndex + 1);
          this.segments.remove(startSegment.id);
          startLine.segmentIds = [...before, ...after];
          const previous = this.segments.get(before.at(-1) ?? "");
          const next = this.segments.get(after[0] ?? "");
          target = previous
            ? { lineId: startLine.id, segmentId: previous.id, offset: previous.text.length, affinity: "backward" }
            : next
              ? { lineId: startLine.id, segmentId: next.id, offset: 0, affinity: "forward" }
              : null;
        } else {
          startSegment.text = prefix + suffix;
          target = { ...start, offset: prefix.length, affinity: "forward" };
        }
      } else {
        const before = startLine.segmentIds.slice(0, startIndex);
        const after = startLine.segmentIds.slice(endIndex + 1);
        const keepStart = !startSegment.atomic || start.offset >= startSegment.text.length;
        const keepEnd = !endSegment.atomic || end.offset === 0;
        if (keepStart) startSegment.text = prefix;
        else this.segments.remove(startSegment.id);
        if (keepEnd) endSegment.text = suffix;
        else this.segments.remove(endSegment.id);
        for (const id of startLine.segmentIds.slice(startIndex + 1, endIndex)) this.segments.remove(id);
        startLine.segmentIds = [
          ...before,
          ...(keepStart ? [startSegment.id] : []),
          ...(keepEnd ? [endSegment.id] : []),
          ...after
        ];
        const next = keepStart ? startSegment : keepEnd ? endSegment : this.segments.get(after[0] ?? "");
        const previous = this.segments.get(before.at(-1) ?? "");
        target = next
          ? { lineId: startLine.id, segmentId: next.id, offset: keepStart ? prefix.length : 0, affinity: "forward" }
          : previous
            ? { lineId: startLine.id, segmentId: previous.id, offset: previous.text.length, affinity: "backward" }
            : null;
      }
    } else {
      const before = startLine.segmentIds.slice(0, startIndex);
      const after = endLine.segmentIds.slice(endIndex + 1);
      const keepStart = !startSegment.atomic || start.offset >= startSegment.text.length;
      const keepEnd = !endSegment.atomic || end.offset === 0;
      if (keepStart) startSegment.text = prefix;
      else this.segments.remove(startSegment.id);
      if (keepEnd) endSegment.text = suffix;
      else this.segments.remove(endSegment.id);
      for (const id of startLine.segmentIds.slice(startIndex + 1)) this.segments.remove(id);
      for (const id of endLine.segmentIds.slice(0, endIndex)) this.segments.remove(id);
      startLine.segmentIds = [...before, ...(keepStart ? [startSegment.id] : []), ...(keepEnd ? [endSegment.id] : []), ...after];

      const allLines = this.lines.all();
      for (let index = startLineIndex + 1; index <= endLineIndex; index += 1) {
        const line = allLines[index];
        if (line) this.lines.remove(line.id);
      }
      const next = keepStart ? startSegment : keepEnd ? endSegment : this.segments.get(after[0] ?? "");
      const previous = this.segments.get(before.at(-1) ?? "");
      target = next
        ? { lineId: startLine.id, segmentId: next.id, offset: keepStart ? prefix.length : 0, affinity: "forward" }
        : previous
          ? { lineId: startLine.id, segmentId: previous.id, offset: previous.text.length, affinity: "backward" }
          : null;
    }

    if (!target) {
      const line = this.lines.get(start.lineId) ?? this.lines.all()[Math.max(0, startLineIndex)];
      if (line) {
        let empty = this.segments.get(line.segmentIds[0] ?? "");
        if (!empty) {
          empty = this.segments.create({ text: "" });
          this.lines.addSegment(line.id, empty.id);
        }
        target = { lineId: line.id, segmentId: empty.id, offset: 0, affinity: "forward" };
      }
    }
    if (target) this.cursor.set(target);
    this.selection.clear();
    return true;
  }

  getSelectionFormatting() {
    const range = this.selection.getOrderedRange();
    if (!range || this.selection.get()?.collapsed) return null;
    const selected: TextSegment[] = [];
    const firstLine = this.lines.indexOf(range.start.lineId);
    const lastLine = this.lines.indexOf(range.end.lineId);
    const lines = this.lines.all();
    for (let lineIndex = firstLine; lineIndex <= lastLine; lineIndex += 1) {
      const line = lines[lineIndex];
      if (!line) continue;
      const from = lineIndex === firstLine ? line.segmentIds.indexOf(range.start.segmentId) : 0;
      const to = lineIndex === lastLine ? line.segmentIds.indexOf(range.end.segmentId) : line.segmentIds.length - 1;
      for (let index = from; index <= to; index += 1) {
        const segment = this.segments.get(line.segmentIds[index] ?? "");
        if (!segment || segment.atomic) continue;
        const start = lineIndex === firstLine && index === from ? range.start.offset : 0;
        const end = lineIndex === lastLine && index === to ? range.end.offset : segment.text.length;
        if (end > start) selected.push(segment);
      }
    }
    if (!selected.length) return null;
    const all = (predicate: (segment: TextSegment) => boolean) => selected.every(predicate);
    const any = (predicate: (segment: TextSegment) => boolean) => selected.some(predicate);
    const isBold = (segment: TextSegment) => segment.style.fontWeight === "bold" || Number(segment.style.fontWeight ?? 400) >= 600;
    const values = selected.map((segment) => segment.style.fontSize ?? null);
    const fontFamilies = selected.map((segment) => segment.style.fontFamily ?? "Arial");
    return {
      bold: all(isBold) ? true : any(isBold) ? null : false,
      italic: all((segment) => segment.style.fontStyle === "italic") ? true : any((segment) => segment.style.fontStyle === "italic") ? null : false,
      underline: all((segment) => String(segment.style.textDecoration ?? "").includes("underline")) ? true : any((segment) => String(segment.style.textDecoration ?? "").includes("underline")) ? null : false,
      strikethrough: all((segment) => String(segment.style.textDecoration ?? "").includes("line-through")) ? true : any((segment) => String(segment.style.textDecoration ?? "").includes("line-through")) ? null : false,
      fontSize: values.every((value) => value === values[0]) ? values[0] : null,
      fontFamily: fontFamilies.every((value) => value === fontFamilies[0]) ? fontFamilies[0] : null,
      color: (() => {
        const colors = selected.map((segment) => segment.style.color ?? "#000000");
        return colors.every((value) => value === colors[0]) ? colors[0] : null;
      })()
    };
  }

  private lineOffset(point: TextPoint, lineId: string) {
    const line = this.lines.get(lineId);
    if (!line) return 0;
    let offset = 0;
    for (const id of line.segmentIds) {
      const segment = this.segments.get(id);
      if (!segment) continue;
      if (id === point.segmentId) return offset + point.offset;
      offset += segment.text.length;
    }
    return offset;
  }

  private pointAtLineOffset(lineId: string, targetOffset: number, affinity: "forward" | "backward"): TextPoint | null {
    const line = this.lines.get(lineId);
    if (!line) return null;
    let offset = 0;
    for (let index = 0; index < line.segmentIds.length; index += 1) {
      const segment = this.segments.get(line.segmentIds[index]);
      if (!segment) continue;
      const end = offset + segment.text.length;
      if (targetOffset < end || (targetOffset === end && (affinity === "backward" || index === line.segmentIds.length - 1))) {
        return { lineId, segmentId: segment.id, offset: Math.max(0, Math.min(segment.text.length, targetOffset - offset)), affinity };
      }
      offset = end;
    }
    const last = this.segments.get(line.segmentIds.at(-1) ?? "");
    return last ? { lineId, segmentId: last.id, offset: last.text.length, affinity } : null;
  }

  private sameProperties(left: Record<string, unknown>, right: Record<string, unknown>) {
    const leftKeys = Object.keys(left).sort();
    const rightKeys = Object.keys(right).sort();
    return leftKeys.length === rightKeys.length &&
      leftKeys.every((key, index) =>
        key === rightKeys[index] && JSON.stringify(left[key]) === JSON.stringify(right[key])
      );
  }

  private mergeAdjacentSegments(lineId: string) {
    const line = this.lines.get(lineId);
    if (!line) return;
    const merged: string[] = [];
    for (const id of line.segmentIds) {
      const current = this.segments.get(id);
      const previous = this.segments.get(merged.at(-1) ?? "");
      if (!current || current.atomic || !previous || previous.atomic) {
        merged.push(id);
        continue;
      }
      const sameProperties =
        this.sameProperties(previous.style, current.style) &&
        JSON.stringify(previous.classes) === JSON.stringify(current.classes) &&
        this.sameProperties(previous.attributes, current.attributes) &&
        JSON.stringify(previous.marks) === JSON.stringify(current.marks) &&
        this.sameProperties(previous.metadata, current.metadata) &&
        previous.atomic === current.atomic &&
        previous.selectable === current.selectable;
      if (sameProperties) {
        previous.text += current.text;
        this.segments.remove(current.id);
      } else {
        merged.push(id);
      }
    }
    line.segmentIds = merged;
  }

  formatSelection(stylePatch: Record<string, string | number | boolean | null | undefined>) {
    const range = this.selection.getOrderedRange();
    if (!range || this.selection.get()?.collapsed) return false;
    const firstLineIndex = this.lines.indexOf(range.start.lineId);
    const lastLineIndex = this.lines.indexOf(range.end.lineId);
    const lines = this.lines.all();
    const startOffset = this.lineOffset(range.start, range.start.lineId);
    const endOffset = this.lineOffset(range.end, range.end.lineId);
    let changed = false;

    for (let lineIndex = firstLineIndex; lineIndex <= lastLineIndex; lineIndex += 1) {
      const line = lines[lineIndex];
      if (!line) continue;
      const from = lineIndex === firstLineIndex ? line.segmentIds.indexOf(range.start.segmentId) : 0;
      const to = lineIndex === lastLineIndex ? line.segmentIds.indexOf(range.end.segmentId) : line.segmentIds.length - 1;
      const replacement: string[] = [];
      for (let index = 0; index < line.segmentIds.length; index += 1) {
        const id = line.segmentIds[index];
        const segment = this.segments.get(id);
        if (!segment || index < from || index > to) {
          replacement.push(id);
          continue;
        }
        const start = lineIndex === firstLineIndex && index === from ? range.start.offset : 0;
        const end = lineIndex === lastLineIndex && index === to ? range.end.offset : segment.text.length;
        if (segment.atomic) {
          // Atomic content cannot be split or edited, but its visual style
          // must respond to the same formatting commands as regular text.
          if (start === 0 && end >= segment.text.length) {
            for (const [key, value] of Object.entries(stylePatch)) {
              if (value === undefined) delete segment.style[key];
              else segment.style[key] = value;
            }
            changed = true;
          }
          replacement.push(id);
          continue;
        }
        if (end <= start) {
          replacement.push(id);
          continue;
        }
        changed = true;
        const parts: TextSegment[] = [];
        const createPart = (text: string, style: Record<string, string | number | boolean | null | undefined> = segment.style) =>
          this.segments.create({ ...this.copySegment(segment), id: undefined, text, style: { ...style } });
        if (start > 0) parts.push(createPart(segment.text.slice(0, start)));
        const selectedStyle = { ...segment.style, ...stylePatch };
        for (const [key, value] of Object.entries(stylePatch)) {
          if (value === undefined) delete selectedStyle[key];
        }
        parts.push(createPart(segment.text.slice(start, end), selectedStyle));
        if (end < segment.text.length) parts.push(createPart(segment.text.slice(end)));
        this.segments.remove(segment.id);
        replacement.push(...parts.map((part) => part.id));
      }
      line.segmentIds = replacement;
      this.mergeAdjacentSegments(line.id);
    }

    if (!changed) return false;
    const startPoint = this.pointAtLineOffset(range.start.lineId, startOffset, "forward");
    const endPoint = this.pointAtLineOffset(range.end.lineId, endOffset, "backward");
    if (!startPoint || !endPoint) return false;
    this.selection.set(startPoint, endPoint);
    this.cursor.set(endPoint);
    return true;
  }

  handleBeforeInput(event: InputEvent) {
    switch (event.inputType) {
      case "insertText":
      case "insertReplacementText":
        if (event.data !== null) { event.preventDefault(); return this.insertText(event.data); }
        return false;
      case "insertParagraph":
      case "insertLineBreak":
        event.preventDefault(); return this.insertLineBreak();
      case "deleteContentBackward":
      case "deleteWordBackward":
        event.preventDefault();
        if (event.inputType === "deleteWordBackward") return this.deleteWordBackward();
        return this.deleteBackward();
      case "deleteContentForward":
      case "deleteWordForward":
        event.preventDefault();
        return event.inputType === "deleteWordForward" ? this.deleteWordForward() : this.deleteForward();
      case "insertFromPaste":
        return false;
      default:
        return false;
    }
  }

  handleKeyDown(event: KeyboardEvent) {
    const previous = this.cursor.get();
    if (!previous) return false;
    const modifier = event.ctrlKey || event.metaKey;
    const shift = event.shiftKey;
    const key = event.key;

    if (modifier && key.toLowerCase() === "a") {
      event.preventDefault(); this.selectAll(); return true;
    }
    if (modifier && key.toLowerCase() === "z") return false;
    if (key === "Backspace" || key === "Delete" || key === "Enter") {
      event.preventDefault();
      if (key === "Backspace") return modifier ? this.deleteWordBackward() : event.shiftKey ? this.deleteLineBackward() : this.deleteBackward();
      if (key === "Delete") return modifier ? this.deleteWordForward() : this.deleteForward();
      return this.insertLineBreak();
    }

    let handled = true;
    switch (key) {
      case "ArrowLeft":
      case "ArrowRight":
        if (this.selection.isActive() && !shift && !modifier) {
          const range = this.selection.getOrderedRange()!;
          this.cursor.set(key === "ArrowLeft" ? range.start : range.end);
        } else if (modifier) {
          key === "ArrowLeft" ? this.cursor.moveWordLeft() : this.cursor.moveWordRight();
        } else {
          key === "ArrowLeft" ? this.cursor.moveLeft() : this.cursor.moveRight();
        }
        break;
      case "ArrowUp":
      case "ArrowDown":
        this.cursor.moveVertical(key === "ArrowUp" ? -1 : 1); break;
      case "Home":
      case "End":
        if (modifier) this.moveDocumentBoundary(key === "End");
        else this.cursor.moveToLineBoundary(key === "End");
        break;
      case "Escape":
        this.selection.clear(); return true;
      default:
        handled = false;
    }
    if (!handled) return false;
    event.preventDefault();
    const current = this.cursor.get();
    if (!current) return true;
    if (shift) {
      if (this.selection.get()) this.selection.extend(this.toPoint(current));
      else this.selection.set(this.toPoint(previous), this.toPoint(current));
    } else this.selection.clear();
    return true;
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

  handlePointerUp() { this.dragging = false; }

  pointFromPointer(position: PointerPosition): TextPoint | null {
    const lines = this.lines.all();
    let chosen = lines[0];
    let bestDistance = Infinity;
    for (const line of lines) {
      const rect = line.element?.getBoundingClientRect();
      const top = rect?.top ?? line.top;
      const height = rect?.height ?? line.height;
      const distance = position.y < top ? top - position.y : position.y > top + height ? position.y - top - height : 0;
      if (distance < bestDistance) { bestDistance = distance; chosen = line; }
    }
    if (!chosen) return null;
    const segments = chosen.segmentIds.map((id) => this.segments.get(id)).filter((item): item is TextSegment => !!item);
    return this.geometry.pointFromPointer(chosen, position, segments);
  }

  getText() { return this.lines.all().map((line) => line.segmentIds.map((id) => this.segments.get(id)?.text ?? "").join("")).join("\n"); }

  private splitLineAt(point: TextPoint): TextPoint {
    const line = this.lines.get(point.lineId)!;
    const index = line.segmentIds.indexOf(point.segmentId);
    const current = this.segments.get(point.segmentId)!;
    let rightSegments: string[] = [];
    if (current.atomic) {
      rightSegments = line.segmentIds.slice(index);
    } else {
      const right = this.segments.create({ ...this.copySegment(current), text: current.text.slice(point.offset) });
      current.text = current.text.slice(0, point.offset);
      rightSegments = [right.id, ...line.segmentIds.slice(index + 1)];
    }
    const nextLine = this.lines.createLine(rightSegments, this.lines.indexOf(line.id) + 1);
    line.segmentIds = line.segmentIds.slice(0, current.atomic ? (point.offset === 0 ? index : index + 1) : index + 1);
    const first = this.segments.get(nextLine.segmentIds[0] ?? "");
    if (!first) {
      const empty = this.segments.create({ text: "" });
      this.lines.addSegment(nextLine.id, empty.id);
      return { lineId: nextLine.id, segmentId: empty.id, offset: 0, affinity: "forward" };
    }
    return { lineId: nextLine.id, segmentId: first.id, offset: 0, affinity: "forward" };
  }

  private createAdjacentSegment(point: TextPoint, text: string, before = false) {
    const line = this.lines.get(point.lineId)!;
    const index = line.segmentIds.indexOf(point.segmentId);
    const segment = this.segments.create({ text });
    this.lines.addSegment(line.id, segment.id, index + (before ? 0 : 1));
    return segment;
  }

  private copySegment(segment: TextSegment) {
    return { text: segment.text, style: { ...segment.style }, classes: [...segment.classes], attributes: { ...segment.attributes }, marks: [...(segment.marks ?? [])], metadata: { ...segment.metadata }, atomic: segment.atomic, selectable: segment.selectable };
  }

  private removeAtomic(segment: TextSegment, point: TextPoint) {
    this.segments.remove(segment.id);
    this.lines.removeSegment(point.lineId, segment.id);
    const line = this.lines.get(point.lineId)!;
    const target = this.segments.get(line.segmentIds[Math.max(0, line.segmentIds.indexOf(point.segmentId))] ?? line.segmentIds[0] ?? "");
    if (target) this.cursor.set({ ...point, segmentId: target.id, offset: 0 });
    return true;
  }

  private firstPoint(): TextPoint | null {
    const line = this.lines.first();
    const segment = this.segments.get(line.segmentIds[0] ?? "");
    return segment ? { lineId: line.id, segmentId: segment.id, offset: 0, affinity: "forward" } : null;
  }

  private toPoint(cursor: NonNullable<ReturnType<CursorRegistry["get"]>>): TextPoint {
    return { lineId: cursor.lineId, segmentId: cursor.segmentId, offset: cursor.offset, affinity: cursor.affinity };
  }

  private previousCodePointOffset(text: string, offset: number) {
    const previous = text.charCodeAt(offset - 1);
    return previous >= 0xdc00 && previous <= 0xdfff && offset > 1 ? offset - 2 : offset - 1;
  }

  private nextCodePointOffset(text: string, offset: number) {
    const current = text.charCodeAt(offset);
    return current >= 0xd800 && current <= 0xdbff && offset + 1 < text.length ? offset + 2 : offset + 1;
  }

  private deleteWordBackward() {
    const cursor = this.cursor.get();
    if (!cursor) return false;
    if (this.selection.isActive()) return this.deleteSelection();
    this.cursor.moveWordLeft();
    const start = this.cursor.get();
    if (!start) return false;
    this.selection.set(this.toPoint(start), this.toPoint(cursor));
    return this.deleteSelection();
  }

  private deleteWordForward() {
    const cursor = this.cursor.get();
    if (!cursor) return false;
    if (this.selection.isActive()) return this.deleteSelection();
    this.cursor.moveWordRight();
    const end = this.cursor.get();
    if (!end) return false;
    this.selection.set(this.toPoint(cursor), this.toPoint(end));
    return this.deleteSelection();
  }

  private deleteLineBackward() {
    const cursor = this.cursor.get();
    if (!cursor) return false;
    const line = this.lines.get(cursor.lineId)!;
    const first = this.segments.get(line.segmentIds[0] ?? "");
    if (!first) return false;
    this.selection.set({ lineId: line.id, segmentId: first.id, offset: 0, affinity: "forward" }, this.toPoint(cursor));
    return this.deleteSelection();
  }

  private moveDocumentBoundary(end: boolean) {
    const line = end ? this.lines.last() : this.lines.first();
    const segment = this.segments.get(end ? line.segmentIds.at(-1) ?? "" : line.segmentIds[0] ?? "");
    if (segment) this.cursor.set({ lineId: line.id, segmentId: segment.id, offset: end ? segment.text.length : 0, affinity: end ? "backward" : "forward" });
  }
}
