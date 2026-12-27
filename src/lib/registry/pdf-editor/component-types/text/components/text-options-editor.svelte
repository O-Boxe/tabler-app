<script lang="ts">
  import NumericExpressionInput from '../../../components/numeric-expression-input.svelte';
  import * as Select from '#lib/components/ui/select';
  import ColorPicker from '../../../components/color-picker/color-picker.svelte';
  import type { PdfEditorMenuRuntimeProps } from '../../../pdf-editor-types';

  let { componentId, repository, onUpdate }: PdfEditorMenuRuntimeProps = $props();
  const componentStore = repository.select(componentId);
  const component = $derived($componentStore);
  const color = $derived(String(component?.props.color ?? '#111827'));

  const alignmentItems = [
    { value: 'left', label: 'Gauche' },
    { value: 'center', label: 'Centre' },
    { value: 'right', label: 'Droite' },
    { value: 'justify', label: 'Justifié' }
  ];
</script>

<section>
  <div class="sticky top-[33px] z-10 border-b bg-muted px-4 py-3">
    <h3 class="text-xs font-semibold">Typographie</h3>
    <p class="mt-0.5 text-[11px] text-muted-foreground">Contenu, taille et apparence du texte.</p>
  </div>
  <div class="space-y-3 p-3">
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
    <Select.Root type="single" value={String(component?.props.textAlign ?? 'left')} items={alignmentItems} onValueChange={(textAlign) => onUpdate({ textAlign })}>
      <Select.Trigger size="sm" class="w-full text-xs"><Select.Value placeholder="Choisir un alignement" /></Select.Trigger>
      <Select.Content class="p-1">
        <Select.Group>
          <Select.Label class="text-[10px]">Alignement du texte</Select.Label>
          {#each alignmentItems as item}
            <Select.Item value={item.value} label={item.label} class="py-1 text-xs">{item.label}</Select.Item>
          {/each}
        </Select.Group>
      </Select.Content>
    </Select.Root>
  </label>
  <div class="space-y-1.5">
    <span class="text-xs font-medium">Couleur du texte</span>
    <ColorPicker value={color} onValueChange={(next) => onUpdate({ color: next })} />
  </div>
  </div>
</section>
