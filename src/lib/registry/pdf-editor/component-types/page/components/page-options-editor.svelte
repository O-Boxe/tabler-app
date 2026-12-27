<script lang="ts">
  import * as Select from '#lib/components/ui/select';
	import NumericExpressionInput from '#lib/registry/pdf-editor/components/numeric-expression-input.svelte';
  import type { PdfEditorMenuRuntimeProps } from '../../../pdf-editor-types';

  let { componentId, repository, onUpdate }: PdfEditorMenuRuntimeProps = $props();
  const componentStore = repository.select(componentId);
  const component = $derived($componentStore);

  const formatItems = [
    { value: 'A4', label: 'A4' },
    { value: 'A5', label: 'A5' },
    { value: 'Letter', label: 'Letter' }
  ];
  const orientationItems = [
    { value: 'portrait', label: 'Portrait' },
    { value: 'landscape', label: 'Paysage' }
  ];

  function value(key: string, fallback: string) {
    return String(component?.props[key] ?? fallback);
  }
</script>

<section>
  <div class="sticky top-[32px] z-10 border-b bg-muted px-4 py-3">
    <h3 class="text-xs font-semibold">Format de page</h3>
    <p class="mt-0.5 text-[11px] text-muted-foreground">Dimensions et orientation du document.</p>
  </div>
  <div class="space-y-3 p-3">
  <label class="block space-y-1.5">
    <span class="text-xs font-medium">Format</span>
    <Select.Root type="single" value={value('format', 'A4')} items={formatItems} onValueChange={(format) => onUpdate({ format })}>
      <Select.Trigger size="sm" class="w-full text-xs"><Select.Value placeholder="Choisir un format" /></Select.Trigger>
      <Select.Content class="p-1">
        <Select.Group>
          <Select.Label class="text-[10px]">Format de page</Select.Label>
          {#each formatItems as item}
            <Select.Item value={item.value} label={item.label} class="py-1 text-xs">{item.label}</Select.Item>
          {/each}
        </Select.Group>
      </Select.Content>
    </Select.Root>
  </label>
  <label class="block space-y-1.5">
    <span class="text-xs font-medium">Orientation</span>
    <Select.Root type="single" value={value('orientation', 'portrait')} items={orientationItems} onValueChange={(orientation) => onUpdate({ orientation })}>
      <Select.Trigger size="sm" class="w-full text-xs"><Select.Value placeholder="Choisir une orientation" /></Select.Trigger>
      <Select.Content class="p-1">
        <Select.Group>
          <Select.Label class="text-[10px]">Orientation</Select.Label>
          {#each orientationItems as item}
            <Select.Item value={item.value} label={item.label} class="py-1 text-xs">{item.label}</Select.Item>
          {/each}
        </Select.Group>
      </Select.Content>
    </Select.Root>
  </label>
  <label class="block space-y-1.5">
    <span class="text-xs font-medium">Marge de page</span>
    <NumericExpressionInput value={Number(component?.props.padding ?? 40)} min={0} max={200} onValueChange={(padding) => onUpdate({ padding })} onFocusChange={(focused) => repository.setPaddingPreview(focused ? componentId : null)} />
  </label>
  </div>
</section>
