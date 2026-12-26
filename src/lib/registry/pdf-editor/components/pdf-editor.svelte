<script lang="ts">
  import { pdfComponentTypeRegistry } from '../pdf-component-type-registry';
  import { pdfEditorMenuRegistry } from '../pdf-editor-menu-registry';
  import { createPdfEditorRepository } from '../pdf-editor-repository';
  import type { PdfEditorComponent } from '../pdf-editor-types';
  import PdfComponentRenderer from './pdf-component-renderer.svelte';
  import NumericExpressionInput from './numeric-expression-input.svelte';

  const editor = createPdfEditorRepository();
  const pageId = editor.create('page', { format: 'A4', orientation: 'portrait', padding: 40 });

  let selectedId = $state<number>(pageId);
  let selectedComponent = $state<PdfEditorComponent | undefined>(editor.get(pageId));
  let treeVersion = $state(0);

  const definitions = pdfComponentTypeRegistry.selectAll();
  const selectedDefinition = $derived(
    selectedComponent ? pdfComponentTypeRegistry.get(selectedComponent.type) : undefined
  );
  const treeItems = $derived.by(() => {
    treeVersion;
    const result: { id: number; depth: number; type: string; name: string }[] = [];
    const visit = (id: number, depth: number) => {
      const component = editor.get(id);
      if (!component) return;
      const definition = pdfComponentTypeRegistry.get(component.type);
      result.push({ id, depth, type: component.type, name: definition?.name ?? component.type });
      component.children.forEach(childId => visit(childId, depth + 1));
    };
    visit(pageId, 0);
    return result;
  });

  function refresh(id = selectedId) {
    selectedComponent = editor.get(id);
    treeVersion += 1;
  }

  function selectComponent(id: number) {
    selectedId = id;
    refresh(id);
  }

  function addPreset(type: string, props: Record<string, unknown>) {
    const id = editor.create(type, { ...props });
    const target = selectedComponent && pdfComponentTypeRegistry.get(selectedComponent.type)?.canHaveChildren
      ? selectedComponent.id
      : pageId;
    editor.addChild(target, id);
    selectComponent(id);
  }

  function updateProperty(key: string, value: unknown) {
    updateProperties({ [key]: value });
  }

  function updateProperties(props: Record<string, unknown>) {
    if (!selectedComponent) return;
    editor.updateProps(selectedComponent.id, props);
    refresh(selectedComponent.id);
  }

  function removeSelected() {
    if (selectedId === pageId) return;
    const parentId = editor.findParentId(selectedId);
    if (parentId !== undefined) editor.removeChild(parentId, selectedId);
    editor.removeTree(selectedId);
    selectComponent(parentId ?? pageId);
  }

  function duplicateSelected() {
    if (selectedId === pageId) return;
    const parentId = editor.findParentId(selectedId);
    if (parentId === undefined) return;
    const duplicateId = editor.duplicateTree(selectedId);
    if (duplicateId !== undefined) {
      const parent = editor.get(parentId);
      const index = parent?.children.indexOf(selectedId) ?? -1;
      editor.addChild(parentId, duplicateId, index + 1);
      selectComponent(duplicateId);
    }
  }

  function moveComponent(componentId: number, targetParentId: number) {
    if (componentId === pageId) return;
    editor.moveComponent(componentId, targetParentId);
    selectComponent(componentId);
  }

  function moveSelected(offset: number) {
    if (selectedId === pageId) return;
    const parentId = editor.findParentId(selectedId);
    if (parentId === undefined) return;
    const parent = editor.get(parentId);
    const index = parent?.children.indexOf(selectedId) ?? -1;
    if (index < 0) return;
    editor.moveChild(parentId, selectedId, index + offset);
    refresh();
  }

  function propertyValue(key: string, fallback = '') {
    return String(selectedComponent?.props[key] ?? fallback);
  }
</script>

<div class="flex h-[calc(100vh-4rem)] min-h-[620px] flex-col overflow-hidden rounded-lg border bg-background text-foreground">
  <header class="flex min-h-14 items-center justify-between gap-3 border-b px-4">
    <div class="flex items-center gap-2">
      <div class="flex size-8 items-center justify-center rounded-md bg-primary/10 text-primary">PDF</div>
      <div>
        <div class="text-sm font-semibold">Éditeur PDF</div>
        <div class="text-xs text-muted-foreground">Document sans titre</div>
      </div>
    </div>
    <div class="flex items-center gap-2">
      <button class="rounded-md border px-3 py-1.5 text-xs hover:bg-muted" onclick={() => moveSelected(-1)} disabled={selectedId === pageId}>Monter</button>
      <button class="rounded-md border px-3 py-1.5 text-xs hover:bg-muted" onclick={() => moveSelected(1)} disabled={selectedId === pageId}>Descendre</button>
      <button class="rounded-md border px-3 py-1.5 text-xs hover:bg-muted" onclick={duplicateSelected} disabled={selectedId === pageId}>Dupliquer</button>
      <button class="rounded-md border px-3 py-1.5 text-xs text-destructive hover:bg-destructive/10" onclick={removeSelected} disabled={selectedId === pageId}>Supprimer</button>
    </div>
  </header>

  <div class="grid min-h-0 flex-1 grid-cols-[220px_minmax(0,1fr)_260px]">
    <aside class="min-h-0 overflow-y-auto border-r bg-muted/20 p-3">
      <section class="mb-5">
        <h2 class="mb-2 px-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Ajouter</h2>
        <div class="space-y-3">
          {#each $definitions.filter(definition => definition.presets.length > 0) as definition (definition.type)}
            <div>
              <div class="mb-1 px-1 text-xs font-medium">{definition.name}</div>
              <div class="grid gap-1">
                {#each definition.presets as preset, index}
                  <button
                    class="flex flex-col rounded-md border bg-background px-2.5 py-2 text-left hover:border-primary hover:bg-accent"
                    onclick={() => addPreset(definition.type, preset.props)}
                  >
                    <span class="text-xs font-medium">{preset.name}</span>
                    <span class="text-[11px] text-muted-foreground">{preset.description}</span>
                  </button>
                {/each}
              </div>
            </div>
          {/each}
        </div>
      </section>

      <section>
        <h2 class="mb-2 px-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Structure</h2>
        <div class="space-y-0.5">
          {#each treeItems as item (item.id)}
            <button
              class="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs hover:bg-accent"
              class:bg-accent={selectedId === item.id}
              style:padding-left={`${8 + item.depth * 14}px`}
              onclick={() => selectComponent(item.id)}
            >
              <span class="w-3 text-center text-muted-foreground">{item.type === 'page' ? '▤' : item.type === 'box' ? '□' : 'T'}</span>
              <span class="truncate">{item.name}</span>
              <span class="ml-auto text-[10px] text-muted-foreground">#{item.id}</span>
            </button>
          {/each}
        </div>
      </section>
    </aside>

    <main class="min-h-0 overflow-auto bg-muted/50 p-8">
      <div class="mx-auto w-full max-w-[794px]">
        <div class="mb-3 flex items-center justify-between text-xs text-muted-foreground">
          <span>Page A4 · Aperçu</span>
          <span>Sélection : {selectedDefinition?.name ?? '—'}</span>
        </div>
        <div class="mx-auto w-full bg-white shadow-xl">
          <PdfComponentRenderer componentId={pageId} {selectedId} onSelect={selectComponent} onMove={moveComponent} repository={editor} />
        </div>
      </div>
    </main>

    <aside class="min-h-0 overflow-y-auto border-l bg-background p-4">
      <h2 class="mb-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Propriétés</h2>
      {#if selectedComponent && selectedDefinition}
        <div class="mb-4 border-b pb-3">
          <div class="text-sm font-semibold">{selectedDefinition.name}</div>
          <div class="text-xs text-muted-foreground">Identifiant #{selectedComponent.id}</div>
        </div>

        {#each selectedDefinition.menus as menuType (menuType)}
          {@const menuDefinition = pdfEditorMenuRegistry.get(menuType)}
          {#if menuDefinition}
            <section class="mb-5 border-b pb-4 last:border-0">
              <div class="mb-3">
                <h3 class="text-xs font-semibold">{menuDefinition.label}</h3>
                <p class="mt-0.5 text-[11px] text-muted-foreground">{menuDefinition.description}</p>
              </div>
              <svelte:component this={menuDefinition.component} componentId={selectedComponent.id} repository={editor} onUpdate={updateProperties} />
            </section>
          {/if}
        {/each}

        {#if selectedDefinition.properties.length > 0}
          <section class="space-y-4">
            <h3 class="text-xs font-semibold">Options spécifiques</h3>
            {#each selectedDefinition.properties as property (property.key)}
              <label class="block space-y-1.5">
                <span class="text-xs font-medium">{property.label}</span>
                {#if property.type === 'select'}
                  <select
                    class="h-9 w-full rounded-md border bg-background px-2 text-sm"
                    value={propertyValue(property.key, String(property.options?.[0]?.value ?? ''))}
                    onchange={(event) => updateProperty(property.key, event.currentTarget.value)}
                  >
                    {#each property.options ?? [] as option}
                      <option value={option.value}>{option.label}</option>
                    {/each}
                  </select>
                {:else if property.type === 'number'}
                  <NumericExpressionInput
                    value={Number(selectedComponent.props[property.key] ?? 0)}
                    min={property.min}
                    max={property.max}
                    step={property.step ?? 1}
                    onValueChange={(value) => updateProperty(property.key, value)}
                  />
                {:else if property.type === 'color'}
                  <div class="flex h-9 items-center gap-2 rounded-md border px-2">
                    <input
                      type="color"
                      class="size-6 cursor-pointer border-0 bg-transparent p-0"
                      value={propertyValue(property.key, '#ffffff')}
                      oninput={(event) => updateProperty(property.key, event.currentTarget.value)}
                    />
                    <span class="text-xs text-muted-foreground">{propertyValue(property.key, '#ffffff')}</span>
                  </div>
                {:else}
                  <textarea
                    class="min-h-20 w-full resize-y rounded-md border bg-background px-2 py-2 text-sm"
                    value={propertyValue(property.key)}
                    oninput={(event) => updateProperty(property.key, event.currentTarget.value)}
                  ></textarea>
                {/if}
              </label>
            {/each}
          </section>
        {/if}
      {:else}
        <p class="text-xs text-muted-foreground">Sélectionnez un composant dans la page ou l’arborescence.</p>
      {/if}
    </aside>
  </div>
</div>
