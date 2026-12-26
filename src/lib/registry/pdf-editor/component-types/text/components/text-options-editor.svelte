<script lang="ts">
  import NumericExpressionInput from '../../../components/numeric-expression-input.svelte';
  import type { PdfEditorMenuRuntimeProps } from '../../../pdf-editor-types';

  let { componentId, repository, onUpdate }: PdfEditorMenuRuntimeProps = $props();
  const componentStore = repository.select(componentId);
  const component = $derived($componentStore);
  const color = $derived(String(component?.props.color ?? '#111827'));
</script>

<section class="space-y-3">
  <div>
    <h3 class="text-xs font-semibold">Typographie</h3>
    <p class="mt-0.5 text-[11px] text-muted-foreground">Contenu, taille et apparence du texte.</p>
  </div>
  <label class="block space-y-1.5">
    <span class="text-xs font-medium">Contenu</span>
    <textarea class="min-h-20 w-full resize-y rounded-md border bg-background px-2 py-2 text-sm" value={String(component?.props.content ?? '')} oninput={(event) => onUpdate({ content: event.currentTarget.value })}></textarea>
  </label>
  <label class="block space-y-1.5">
    <span class="text-xs font-medium">Taille du texte</span>
    <NumericExpressionInput value={Number(component?.props.fontSize ?? 14)} min={6} max={180} onValueChange={(fontSize) => onUpdate({ fontSize })} />
  </label>
  <label class="block space-y-1.5">
    <span class="text-xs font-medium">Alignement</span>
    <select class="h-9 w-full rounded-md border bg-background px-2 text-sm" value={String(component?.props.textAlign ?? 'left')} onchange={(event) => onUpdate({ textAlign: event.currentTarget.value })}>
      <option value="left">Gauche</option>
      <option value="center">Centre</option>
      <option value="right">Droite</option>
      <option value="justify">Justifié</option>
    </select>
  </label>
  <label class="block space-y-1.5">
    <span class="text-xs font-medium">Couleur du texte</span>
    <div class="flex h-9 items-center gap-2 rounded-md border px-2">
      <input type="color" class="size-6 cursor-pointer border-0 bg-transparent p-0" value={color} oninput={(event) => onUpdate({ color: event.currentTarget.value })} />
      <span class="text-xs text-muted-foreground">{color}</span>
    </div>
  </label>
</section>
