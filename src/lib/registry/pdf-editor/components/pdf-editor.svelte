<script lang="ts">
  import { createPdfEditorRepository } from '../pdf-editor-repository';
  import PdfComponentRenderer from './pdf-component-renderer.svelte';

  const editor = createPdfEditorRepository();
  const pageId = editor.create('page', {
    format: 'A4',
    orientation: 'portrait'
  });

  function addBox(direction: 'column' | 'row') {
    const boxId = editor.create('box', {
      direction,
      gap: 8
    });

    editor.addChild(pageId, boxId);
  }

  function addText() {
    const textId = editor.create('text', {
      content: 'Nouveau texte',
      fontSize: 14,
      textAlign: 'left'
    });

    editor.addChild(pageId, textId);
  }
</script>

<div class="flex min-h-screen flex-col bg-muted/30">
  <div class="flex flex-wrap items-center gap-2 border-b bg-background px-4 py-3">
    <span class="mr-2 text-sm font-semibold">Composants</span>

    <button
      type="button"
      class="rounded-md border bg-background px-3 py-2 text-sm hover:bg-accent"
      onclick={() => addBox('column')}
    >
      Box colonne
    </button>

    <button
      type="button"
      class="rounded-md border bg-background px-3 py-2 text-sm hover:bg-accent"
      onclick={() => addBox('row')}
    >
      Box ligne
    </button>

    <button
      type="button"
      class="rounded-md border bg-background px-3 py-2 text-sm hover:bg-accent"
      onclick={addText}
    >
      Texte
    </button>
  </div>

  <main class="flex flex-1 justify-center overflow-auto p-6">
    <div class="w-full max-w-[794px]">
      <PdfComponentRenderer componentId={pageId} />
    </div>
  </main>
</div>
