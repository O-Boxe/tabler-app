<script lang="ts">
  import { Bold, Italic, Underline, Strikethrough, Highlighter, Link2, RemoveFormatting } from '@lucide/svelte';
  import * as Button from '#lib/components/ui/button';
  import * as Select from '#lib/components/ui/select';
  import { Input } from '#lib/components/ui/input';
  import { onMount } from 'svelte';
  import type { PdfRichTextSegment } from '../text-content';
  import { getPdfTextEditor } from './text-editor-bridge';
  import { applyPdfEditorStyle, pdfDocumentToSegments, togglePdfEditorStyle } from './prosemirror-text-editor';

  let { componentId }: { componentId: number; value: PdfRichTextSegment[]; onChange: (value: PdfRichTextSegment[]) => void } = $props();
  let selection = $state(false);
  let fontSize = $state('24');
  let fontFamily = $state('Arial, Helvetica, sans-serif');
  let textColor = $state('#111827');
  let highlightColor = $state('#fff2a8');
  let active = $state({ bold: false, italic: false, underline: false, strike: false });

  const families = [
    { label: 'Arial', value: 'Arial, Helvetica, sans-serif' },
    { label: 'Inter', value: 'Inter, Arial, sans-serif' },
    { label: 'Georgia', value: 'Georgia, serif' },
    { label: 'Times New Roman', value: '"Times New Roman", serif' },
    { label: 'Courier New', value: '"Courier New", monospace' },
    { label: 'Verdana', value: 'Verdana, sans-serif' }
  ];

  function refresh() {
    const view = getPdfTextEditor(componentId);
    if (!view) return;
    const { from, to } = view.state.selection;
    selection = from !== to;
    const segments = pdfDocumentToSegments(view.state.doc);
    const selected = segments.filter((segment) => segment.content.length > 0);
    const style = selected[0]?.style ?? {};
    active = {
      bold: style.fontWeight === 'bold' || style.fontWeight === '700',
      italic: style.fontStyle === 'italic',
      underline: String(style.textDecoration ?? '').includes('underline'),
      strike: String(style.textDecoration ?? '').includes('line-through')
    };
    if (style.fontSize != null) fontSize = String(style.fontSize);
    if (style.fontFamily != null) fontFamily = String(style.fontFamily);
    if (style.color != null) textColor = String(style.color);
    if (style.backgroundColor != null) highlightColor = String(style.backgroundColor);
  }

  onMount(() => {
    const listener = (event: Event) => {
      if ((event as CustomEvent<{ componentId: number }>).detail?.componentId === componentId) refresh();
    };
    window.addEventListener('pdf-text-editor-selection-change', listener);
    refresh();
    return () => window.removeEventListener('pdf-text-editor-selection-change', listener);
  });

  function style(patch: Record<string, string | number | null>) {
    const view = getPdfTextEditor(componentId);
    if (!view) return;
    applyPdfEditorStyle(view, patch);
    refresh();
  }
  function toggle(property: string, value: string) {
    const view = getPdfTextEditor(componentId);
    if (!view) return;
    togglePdfEditorStyle(view, property, value);
    refresh();
  }
  function link() {
    const url = window.prompt('Adresse du lien (https://…)');
    if (!url) return;
    if (!/^(https?:|mailto:)/.test(url)) return;
    style({ link: url, color: '#2563eb', textDecoration: 'underline' });
  }
  function clear() {
    style({ fontWeight: null, fontStyle: null, textDecoration: null, fontSize: null, fontFamily: null, color: null, backgroundColor: null, link: null });
  }
</script>

<div class="overflow-hidden rounded-md border bg-background">
  <div role="toolbar" aria-label="Mise en forme du texte" class="flex flex-wrap items-center gap-1 border-b bg-muted/40 p-1.5">
    <Button.Root type="button" variant={active.bold ? 'secondary' : 'ghost'} size="icon" class="size-7" aria-label="Gras" onclick={() => toggle('fontWeight', 'bold')}><Bold size={15} /></Button.Root>
    <Button.Root type="button" variant={active.italic ? 'secondary' : 'ghost'} size="icon" class="size-7" aria-label="Italique" onclick={() => toggle('fontStyle', 'italic')}><Italic size={15} /></Button.Root>
    <Button.Root type="button" variant={active.underline ? 'secondary' : 'ghost'} size="icon" class="size-7" aria-label="Souligné" onclick={() => toggle('textDecoration', 'underline')}><Underline size={15} /></Button.Root>
    <Button.Root type="button" variant={active.strike ? 'secondary' : 'ghost'} size="icon" class="size-7" aria-label="Barré" onclick={() => toggle('textDecoration', 'line-through')}><Strikethrough size={15} /></Button.Root>
    <span class="mx-1 h-5 w-px bg-border"></span>
    <Select.Root type="single" value={fontSize} onValueChange={(next) => next && (fontSize = next, style({ fontSize: Number(next) }))}>
      <Select.Trigger size="sm" class="h-7 w-[76px] text-xs"><Select.Value /></Select.Trigger>
      <Select.Content>{#each ['8','9','10','11','12','13','14','16','18','20','24','28','32','36','48','64'] as size}<Select.Item value={size} label={size + ' px'} class="text-xs">{size} px</Select.Item>{/each}</Select.Content>
    </Select.Root>
    <Select.Root type="single" value={fontFamily} onValueChange={(next) => next && (fontFamily = next, style({ fontFamily: next }))}>
      <Select.Trigger size="sm" class="h-7 min-w-0 flex-1 text-xs"><Select.Value /></Select.Trigger>
      <Select.Content>{#each families as font}<Select.Item value={font.value} label={font.label} class="text-xs">{font.label}</Select.Item>{/each}</Select.Content>
    </Select.Root>
    <label class="relative inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-md border bg-background" title="Couleur du texte"><span class="text-xs font-bold">A</span><Input type="color" value={textColor} class="absolute inset-0 h-full w-full cursor-pointer opacity-0" onchange={(event) => (textColor = event.currentTarget.value, style({ color: textColor }))} /><span class="absolute bottom-1 left-1 right-1 h-1 rounded" style:background={textColor}></span></label>
    <label class="relative inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-md border bg-background" title="Surlignage"><Highlighter size={15} /><Input type="color" value={highlightColor} class="absolute inset-0 h-full w-full cursor-pointer opacity-0" onchange={(event) => (highlightColor = event.currentTarget.value, style({ backgroundColor: highlightColor }))} /></label>
    <span class="mx-1 h-5 w-px bg-border"></span>
    <Button.Root type="button" variant="ghost" size="icon" class="size-7" aria-label="Lien" title="Ajouter un lien" onclick={link}><Link2 size={15} /></Button.Root>
    <Button.Root type="button" variant="ghost" size="icon" class="size-7" aria-label="Effacer le formatage" title="Effacer le formatage" onclick={clear}><RemoveFormatting size={15} /></Button.Root>
  </div>
  <p class="px-2 py-1 text-[10px] text-muted-foreground">{selection ? 'Formatage appliqué à la sélection dans l’aperçu.' : 'Sélectionne du texte dans l’aperçu PDF pour le formater.'}</p>
</div>
