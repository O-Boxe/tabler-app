<script lang="ts">
  import { onMount } from "svelte";
  import { RichTextEditorSurface } from "#lib/registry/rich-text-engine";
  import type { RichTextToolbarProps, TextSegmentInput } from "#lib/registry/rich-text-engine";
  import {
    normalizePdfTextSegments,
    type PdfRichTextSegment
  } from "../text-content";

  interface Props {
    value: PdfRichTextSegment[];
    style?: string;
    scaleMultiplier?: string | number;
    class?: string;
    onChange: (value: PdfRichTextSegment[]) => void;
    selectionRetention: {
      capture: () => void;
      restore: () => void;
      clear: () => void;
    };
    onToolbarPropsChange: (props: RichTextToolbarProps | null) => void;
    onExit: () => void;
    disabled?: boolean;
  }

  let { value, style = "", scaleMultiplier = 1, class: className = "", selectionRetention, onChange, onToolbarPropsChange, onExit, disabled = false }: Props = $props();
  let root: HTMLDivElement;
  let skipNextIncomingSync = false;
  let engineContent = $state.raw<TextSegmentInput[]>(toEngineSegments(value));

  function toEngineSegments(segments: PdfRichTextSegment[]): TextSegmentInput[] {
    return segments.map((segment) => ({
      text: segment.content,
      style: { ...segment.style },
      atomic: segment.type === "variable",
      className: segment.type === "variable" ? "pdf-variable-token" : undefined,
      selectable: true,
      metadata: segment.type === "variable" ? { pdfVariableId: segment.variableId } : {}
    }));
  }

  function fromEngineSegments(segments: TextSegmentInput[]): PdfRichTextSegment[] {
    return normalizePdfTextSegments(segments.map((segment) => {
      const variableId = typeof segment.metadata?.pdfVariableId === "string"
        ? segment.metadata.pdfVariableId
        : null;
      if (segment.atomic && variableId) {
        return { type: "variable" as const, variableId, content: segment.text, style: { ...(segment.style ?? {}) } };
      }
      return { type: "text" as const, content: segment.text, style: { ...(segment.style ?? {}) } };
    }));
  }

  function handleChange(segments: TextSegmentInput[]) {
    skipNextIncomingSync = true;
    onChange(fromEngineSegments(segments));
  }

  $effect(() => {
    const incoming = value;
    if (skipNextIncomingSync) {
      skipNextIncomingSync = false;
      return;
    }
    engineContent = toEngineSegments(incoming);
  });

  function handleKeyDown(event: KeyboardEvent) {
    if (event.key !== "Escape") return;
    event.preventDefault();
    event.stopPropagation();
    onExit();
  }

  onMount(() => {
    if (disabled) return;
    const frame = requestAnimationFrame(() => {
      root.querySelector<HTMLElement>(".rich-text-editor")?.focus();
    });
    return () => cancelAnimationFrame(frame);
  });
</script>

<div bind:this={root} class={["pdf-rich-text-editing-view", className].filter(Boolean).join(" ")} style={style} onkeydown={handleKeyDown}>
  <RichTextEditorSurface
    content={engineContent}
    class="pdf-rich-text-engine"
    style="width: 100%; min-height: 100%;"
    {scaleMultiplier}
    defaultFontSize={14}
    ariaLabel="Texte du document"
    showToolbar={false}
    {disabled}
    {selectionRetention}
    onToolbarPropsChange={onToolbarPropsChange}
    onChange={handleChange}
  />
</div>

<style>
  .pdf-rich-text-editing-view {
    position: relative;
    width: 100%;
    min-width: 0;
    min-height: 0;
    overflow: visible;
    white-space: pre-wrap;
    font-family: Arial, Helvetica, sans-serif;
  }
  .pdf-rich-text-engine {
    min-width: 100%;
    min-height: 100%;
    outline: none;
    white-space: pre-wrap;
  }
  .pdf-rich-text-editing-view :global(.rich-text-line),
  .pdf-rich-text-editing-view :global(.rich-text-segment) {
    white-space: pre-wrap;
  }
  .pdf-rich-text-editing-view :global(.rich-text-line) {
    min-height: 0;
    line-height: inherit;
  }
  .pdf-rich-text-editing-view :global(.pdf-variable-token) {
    display: inline-block;
    border-radius: 4px;
    background: rgba(34, 197, 94, 0.50);
    padding: 0 3px;
    cursor: default;
    user-select: all;
  }
</style>
