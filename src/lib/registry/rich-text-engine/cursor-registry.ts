import type { CursorState, TextPoint } from "./types";
import type { TextSegmentRegistry } from "./text-segment-registry";
import type { TextLineRegistry } from "./line-registry";
import type { TextGeometry } from "./geometry";

export class CursorRegistry {
  private cursor: CursorState | null = null;

  constructor(
    private segments: TextSegmentRegistry,
    private lines: TextLineRegistry,
    private geometry: TextGeometry
  ) {}

  get() { return this.cursor ? { ...this.cursor } : null; }
  clear() { this.cursor = null; }
  setVisible(visible: boolean) { if (this.cursor) this.cursor.visible = visible; }

  set(point: TextPoint, preferredX: number | null = null) {
    const segment = this.segments.get(point.segmentId);
    const line = this.lines.get(point.lineId);
    if (!segment || !line || !line.segmentIds.includes(segment.id)) {
      throw new Error("Invalid cursor position");
    }
    const clampedOffset = Math.max(0, Math.min(point.offset, segment.text.length));
    const offset = segment.atomic ? (clampedOffset >= segment.text.length ? segment.text.length : 0) : clampedOffset;
    const geometry = this.geometry.measureCaret(segment.id, offset);
    this.cursor = {
      ...point,
      offset,
      left: geometry ? geometry.left - (segment.element?.getBoundingClientRect().left ?? 0) : 0,
      top: geometry?.top ?? line.top,
      height: geometry?.height ?? line.height,
      preferredX,
      visible: true
    };
    return this.get()!;
  }

  moveLeft() { return this.horizontal(-1); }
  moveRight() { return this.horizontal(1); }
  moveWordLeft() { return this.word(-1); }
  moveWordRight() { return this.word(1); }

  moveVertical(direction: -1 | 1) {
    if (!this.cursor) return null;
    const current = this.cursor;
    const currentGeometry = this.geometry.measureCaret(
      current.segmentId,
      current.offset,
      current.affinity
    );
    if (!currentGeometry) return this.get();

    const preferredX = current.preferredX ?? currentGeometry.left;
    const rows: Array<{ top: number; points: Array<{ point: TextPoint; left: number }> }> = [];

    // A single logical line may occupy multiple visual rows. Enumerate real
    // caret stops and group them by their rendered vertical position.
    for (const line of this.lines.all()) {
      for (const id of line.segmentIds) {
        const segment = this.segments.get(id);
        if (!segment) continue;

        const consider = (offset: number, affinity: "forward" | "backward") => {
          const measured = this.geometry.measureCaret(id, offset, affinity);
          if (!measured) return;
          let row = rows.find((candidate) => Math.abs(candidate.top - measured.top) <= 2);
          if (!row) {
            row = { top: measured.top, points: [] };
            rows.push(row);
          }
          row.points.push({
            point: { lineId: line.id, segmentId: id, offset, affinity },
            left: measured.left
          });
        };

        if (segment.atomic) {
          consider(0, "forward");
          if (segment.text.length > 0) consider(segment.text.length, "backward");
          continue;
        }

        let offset = 0;
        while (true) {
          consider(offset, offset === 0 ? "forward" : "backward");
          // At a soft-wrap boundary, the same character offset can represent
          // the end of the previous visual row or the start of the next one.
          if (offset > 0 && offset < segment.text.length) consider(offset, "forward");
          if (offset >= segment.text.length) break;
          const next = this.nextOffset(segment.text, offset);
          if (next <= offset) break;
          offset = next;
        }
      }
    }

    rows.sort((a, b) => a.top - b.top);
    const currentRowIndex = rows.findIndex((row) =>
      row.points.some(({ point }) =>
        point.lineId === current.lineId &&
        point.segmentId === current.segmentId &&
        point.offset === current.offset &&
        point.affinity === current.affinity
      )
    );
    const targetRow = rows[currentRowIndex + direction];
    if (!targetRow) return this.get();

    let best: TextPoint | null = null;
    let distance = Infinity;
    for (const candidate of targetRow.points) {
      const nextDistance = Math.abs(candidate.left - preferredX);
      if (nextDistance < distance) {
        distance = nextDistance;
        best = candidate.point;
      }
    }
    return best ? this.set(best, preferredX) : this.get();
  }

  moveToLineBoundary(end = false) {
    if (!this.cursor) return null;
    const line = this.lines.get(this.cursor.lineId);
    if (!line) return null;
    const segment = this.segments.get(end ? line.segmentIds.at(-1) ?? "" : line.segmentIds[0] ?? "");
    return segment
      ? this.set({
          lineId: line.id,
          segmentId: segment.id,
          offset: end ? segment.text.length : 0,
          affinity: end ? "backward" : "forward"
        })
      : null;
  }

  private horizontal(direction: -1 | 1) {
    if (!this.cursor) return null;
    const current = this.cursor;
    const segment = this.segments.get(current.segmentId);
    const line = this.lines.get(current.lineId);
    if (!segment || !line) return null;

    // Move inside the current text segment first.
    if (!segment.atomic && direction < 0 && current.offset > 0) {
      return this.set({ ...current, offset: this.previousOffset(segment.text, current.offset), affinity: "backward" });
    }
    if (!segment.atomic && direction > 0 && current.offset < segment.text.length) {
      return this.set({ ...current, offset: this.nextOffset(segment.text, current.offset), affinity: "forward" });
    }
    if (segment.atomic && direction > 0 && current.offset === 0 && segment.text.length > 0) {
      return this.set({ ...current, offset: segment.text.length, affinity: "backward" });
    }
    if (segment.atomic && direction < 0 && current.offset === segment.text.length && segment.text.length > 0) {
      return this.set({ ...current, offset: 0, affinity: "forward" });
    }

    // Segment boundaries are not cursor positions: skip empty segments and
    // land directly on the character-side offset of the next text segment.
    const lines = this.lines.all();
    let lineIndex = this.lines.indexOf(line.id);
    let segmentIndex = line.segmentIds.indexOf(segment.id);

    while (lineIndex >= 0 && lineIndex < lines.length) {
      const activeLine = lines[lineIndex];
      segmentIndex += direction;

      while (segmentIndex >= 0 && segmentIndex < activeLine.segmentIds.length) {
        const adjacent = this.segments.get(activeLine.segmentIds[segmentIndex]);
        if (!adjacent) {
          segmentIndex += direction;
          continue;
        }

        if (adjacent.atomic) {
          return this.set({
            ...current,
            lineId: activeLine.id,
            segmentId: adjacent.id,
            offset: direction > 0 ? 0 : adjacent.text.length,
            affinity: direction > 0 ? "forward" : "backward"
          });
        }

        if (activeLine.id !== current.lineId) {
          // A line break is a character of its own: cross exactly one line
          // boundary and land at the destination edge, including empty lines.
          return this.set({
            ...current,
            lineId: activeLine.id,
            segmentId: adjacent.id,
            offset: direction > 0 ? 0 : adjacent.text.length,
            affinity: direction > 0 ? "forward" : "backward"
          });
        }

        if (adjacent.text.length > 0) {
          // Segment boundaries are not separate cursor stops. Consume the
          // adjacent character in this same movement.
          return this.set({
            ...current,
            lineId: activeLine.id,
            segmentId: adjacent.id,
            offset: direction > 0
              ? this.nextOffset(adjacent.text, 0)
              : this.previousOffset(adjacent.text, adjacent.text.length),
            affinity: direction > 0 ? "forward" : "backward"
          });
        }

        // Empty segments within the same line are structural only.
        segmentIndex += direction;
      }

      lineIndex += direction;
      if (lineIndex < 0 || lineIndex >= lines.length) break;
      const nextLine = lines[lineIndex];
      segmentIndex = direction > 0 ? -1 : nextLine.segmentIds.length;
    }

    return this.get();
  }

  private word(direction: -1 | 1) {
    if (!this.cursor) return null;
    const isWord = (value: string) => /[\\p{L}\\p{N}_]/u.test(value);
    const readAdjacent = () => direction < 0 ? this.characterBefore() : this.characterAfter();
    const move = () => {
      const before = this.cursor;
      const moved = this.horizontal(direction);
      const after = this.cursor;
      return !!moved && !!after && !!before && (
        before.lineId !== after.lineId ||
        before.segmentId !== after.segmentId ||
        before.offset !== after.offset
      );
    };

    // Atomic segments are indivisible tokens, not separators. Consume one
    // token at a time and stop so word navigation cannot loop on its edges.
    let value = readAdjacent();
    if (value === "\\uFFFC") {
      move();
      return this.get();
    }

    // Ctrl/Cmd + Left skips separators, then the preceding word.
    // Ctrl/Cmd + Right skips the current word, then following separators.
    while (value !== null && !isWord(value)) {
      if (!move()) break;
      value = readAdjacent();
      if (value === "\\uFFFC") {
        move();
        return this.get();
      }
    }
    while (value !== null && isWord(value)) {
      if (!move()) break;
      value = readAdjacent();
      if (value === "\\uFFFC") {
        move();
        break;
      }
    }

    const current = this.cursor;
    return current ? this.set({
      lineId: current.lineId,
      segmentId: current.segmentId,
      offset: current.offset,
      affinity: current.affinity
    }) : null;
  }

  private characterBefore(): string | null {
    if (!this.cursor) return null;
    const segment = this.segments.get(this.cursor.segmentId);
    const line = this.lines.get(this.cursor.lineId);
    if (!segment || !line) return null;
    if (segment.atomic) return "\uFFFC";
    if (this.cursor.offset > 0) {
      const start = this.previousOffset(segment.text, this.cursor.offset);
      return segment.text.slice(start, this.cursor.offset);
    }
    const index = line.segmentIds.indexOf(segment.id);
    const previous = this.segments.get(line.segmentIds[index - 1] ?? "");
    if (previous) return previous.atomic ? "\uFFFC" : previous.text.slice(this.previousOffset(previous.text, previous.text.length));
    const previousLine = this.lines.all()[this.lines.indexOf(line.id) - 1];
    const last = previousLine && this.segments.get(previousLine.segmentIds.at(-1) ?? "");
    return last ? (last.atomic ? "\uFFFC" : last.text.slice(this.previousOffset(last.text, last.text.length))) : null;
  }

  private characterAfter(): string | null {
    if (!this.cursor) return null;
    const segment = this.segments.get(this.cursor.segmentId);
    const line = this.lines.get(this.cursor.lineId);
    if (!segment || !line) return null;
    if (segment.atomic) return "\uFFFC";
    if (this.cursor.offset < segment.text.length) {
      return segment.text.slice(this.cursor.offset, this.nextOffset(segment.text, this.cursor.offset));
    }
    const index = line.segmentIds.indexOf(segment.id);
    const next = this.segments.get(line.segmentIds[index + 1] ?? "");
    if (next) return next.atomic ? "\uFFFC" : next.text.slice(0, this.nextOffset(next.text, 0));
    const nextLine = this.lines.all()[this.lines.indexOf(line.id) + 1];
    const first = nextLine && this.segments.get(nextLine.segmentIds[0] ?? "");
    return first ? (first.atomic ? "\uFFFC" : first.text.slice(0, this.nextOffset(first.text, 0))) : null;
  }

  private previousOffset(text: string, offset: number) {
    if (offset <= 0) return 0;
    const previous = text.charCodeAt(offset - 1);
    return previous >= 0xdc00 && previous <= 0xdfff && offset > 1 ? offset - 2 : offset - 1;
  }

  private nextOffset(text: string, offset: number) {
    if (offset >= text.length) return text.length;
    const current = text.charCodeAt(offset);
    return current >= 0xd800 && current <= 0xdbff && offset + 1 < text.length ? offset + 2 : offset + 1;
  }
}
