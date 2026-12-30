<script lang="ts">
  import { onMount } from 'svelte';
  import * as Select from '#lib/components/ui/select';
  import * as Button from '#lib/components/ui/button';
  import { Input } from '#lib/components/ui/input';
  import ColorPicker from '../../../components/color-picker/color-picker.svelte';
  import RichTextEditor from './rich-text-editor.svelte';
  import RichTextToolbar from '#lib/registry/rich-text-engine/rich-text-toolbar.svelte';
  import type { RichTextToolbarProps } from '#lib/registry/rich-text-engine';
  import { getPdfTextEditorToolbar } from './text-editor-bridge';
  import { Plus, Trash2 } from '@lucide/svelte';
  import { getAncestorRepetitionContexts } from '../../../variables/variable-context';
  import { createPdfTextSegment, createPdfVariableTextSegment, createPdfTextSegmentsFromContent, getPdfTextContent, normalizePdfTextSegments, resolvePdfVariablePreview, type PdfRichTextSegment } from '../text-content';
  import type { PdfComponentVariable, PdfEditorMenuRuntimeProps } from '../../../pdf-editor-types';

  let { componentId, repository, onUpdate }: PdfEditorMenuRuntimeProps = $props();
  let activeToolbar = $state<RichTextToolbarProps | null>(null);

  function handleToolbarChange(event: Event) {
    const detail = (event as CustomEvent<{ componentId: number; props: RichTextToolbarProps | null }>).detail;
    if (detail?.componentId === componentId) activeToolbar = detail.props;
  }

  onMount(() => {
    activeToolbar = getPdfTextEditorToolbar(componentId);
    window.addEventListener('pdf-text-editor-toolbar-change', handleToolbarChange);
    return () => window.removeEventListener('pdf-text-editor-toolbar-change', handleToolbarChange);
  });

  const componentStore = repository.select(componentId);
  const component = $derived($componentStore);
  const color = $derived(String(component?.props.color ?? '#111827'));
  const variables = $derived(component?.variables ?? []);
  const contexts = $derived(getAncestorRepetitionContexts(repository, componentId));
  const textSegments = $derived.by(() => {
    const stored = component?.props.textSegments;
    const segments = Array.isArray(stored)
      ? normalizePdfTextSegments(stored as PdfRichTextSegment[])
      : createPdfTextSegmentsFromContent(String(component?.props.content ?? ''), variables);
    return resolvePdfVariablePreview(segments, variables);
  });

  const alignmentItems = [
    { value: 'left', label: 'Gauche' },
    { value: 'center', label: 'Centre' },
    { value: 'right', label: 'Droite' },
    { value: 'justify', label: 'Justifié' }
  ];

  function saveTextSegments(next: PdfRichTextSegment[]) {
    const normalized = normalizePdfTextSegments(next);
    onUpdate({ textSegments: normalized, content: getPdfTextContent(normalized) });
  }

  function updateVariable(variableId: string, patch: Partial<PdfComponentVariable>) {
    const updatedVariables = variables.map((variable) =>
      variable.id === variableId ? { ...variable, ...patch } : variable
    );
    if (patch.name !== undefined) {
      const updatedSegments = textSegments.map((segment) =>
        segment.type === 'variable' && segment.variableId === variableId
          ? createPdfVariableTextSegment(variableId, `{{${patch.name}}}`, segment.style)
          : segment
      );
      repository.updateVariables(componentId, updatedVariables);
      saveTextSegments(updatedSegments);
      return;
    }
    repository.updateVariables(componentId, updatedVariables);
  }

  function addVariable() {
    const variable: PdfComponentVariable = {
      id: crypto.randomUUID(),
      name: `variable_${variables.length + 1}`,
      contextId: null,
      type: 'value'
    };
    repository.updateVariables(componentId, [...variables, variable]);
    const next = [...textSegments];
    const last = next.at(-1);
    if (last?.type === 'text' && last.content.length > 0) {
      next[next.length - 1] = createPdfTextSegment(`${last.content} `, last.style);
    } else if (last?.type === 'variable') {
      next.push(createPdfTextSegment(' '));
    }
    next.push(createPdfVariableTextSegment(variable.id, `{{${variable.name}}}`));
    saveTextSegments(next);
  }

  function deleteVariable(variableId: string) {
    // Explicit deletion removes both the declaration and every occurrence in the text.
    repository.updateVariables(componentId, variables.filter((variable) => variable.id !== variableId));
    saveTextSegments(textSegments.filter((segment) => segment.type !== 'variable' || segment.variableId !== variableId));
  }

  function reinsertVariable(variable: PdfComponentVariable) {
    const next = [...textSegments];
    const last = next.at(-1);
    if (last?.type === 'variable') {
      next.push(createPdfTextSegment(' '));
    } else if (last?.type === 'text' && last.content.length > 0 && !/\s$/.test(last.content)) {
      next[next.length - 1] = createPdfTextSegment(last.content + ' ', last.style);
    }
    next.push(createPdfVariableTextSegment(variable.id, `{{${variable.name}}}`));
    saveTextSegments(next);
  }

  function updateVariableContext(variableId: string, value: string) {
    updateVariable(variableId, { contextId: value === '__global__' ? null : value || null });
  }
</script>

<section>
  <div class="sticky top-[32px] z-10 border-b bg-muted px-4 py-3">
    <h3 class="text-xs font-semibold">Typographie</h3>
    <p class="mt-0.5 text-[11px] text-muted-foreground">Contenu enrichi, variables et apparence du texte.</p>
  </div>
  <div class="space-y-4 p-3">
    <div class="space-y-1.5">
      <span class="text-xs font-medium">Mise en forme</span>
      {#if activeToolbar}
        <div class="max-w-full overflow-x-auto rounded-md bg-muted/40 p-1" data-rich-text-toolbar>
          <RichTextToolbar {...activeToolbar} />
        </div>
      {/if}
      <RichTextEditor componentId={componentId} value={textSegments} onChange={saveTextSegments} />
      <p class="text-[10px] text-muted-foreground">Sélectionne le texte directement dans l’aperçu PDF. Sans sélection, le formatage s’applique à tout le bloc.</p>
    </div>

    <section class="space-y-2 border-t pt-3">
      <div class="flex items-center justify-between gap-2">
        <div>
          <h4 class="text-xs font-semibold">Variables de cet élément</h4>
          <p class="mt-0.5 text-[10px] text-muted-foreground">Une variable supprimée depuis le texte enrichi peut être réinsérée ici. Supprimer avec la corbeille efface définitivement sa déclaration.</p>
        </div>
        <Button.Root type="button" size="sm" variant="outline" class="h-7 gap-1 px-2 text-[11px]" onclick={addVariable}>
          <Plus class="size-3.5" /> Ajouter
        </Button.Root>
      </div>
      {#if variables.length > 0}
        <div class="space-y-2">
          {#each variables as variable (variable.id)}
            <div class="space-y-2 rounded-md border bg-muted/20 p-2">
              <div class="flex items-center gap-2">
                <Input class="h-7 min-w-0 flex-1 px-2 text-xs" value={variable.name} aria-label="Nom de la variable" oninput={(event) => updateVariable(variable.id, { name: event.currentTarget.value })} />
                {#if !textSegments.some((segment) => segment.type === 'variable' && segment.variableId === variable.id)}
                  <Button.Root type="button" variant="ghost" size="icon" class="size-7 shrink-0 text-primary" aria-label="Réinsérer la variable" title="Réinsérer cette variable dans le texte" onclick={() => reinsertVariable(variable)}>
                    <Plus class="size-3.5" />
                  </Button.Root>
                {/if}
                <Button.Root type="button" variant="ghost" size="icon" class="size-7 shrink-0 text-muted-foreground hover:text-destructive" aria-label="Supprimer définitivement la variable" title="Supprimer définitivement la variable" onclick={() => deleteVariable(variable.id)}>
                  <Trash2 class="size-3.5" />
                </Button.Root>
              </div>
              <label class="block space-y-1">
                <span class="text-[10px] font-medium text-muted-foreground">Contexte de la variable</span>
                <Select.Root type="single" value={variable.contextId ?? '__global__'} onValueChange={(next) => updateVariableContext(variable.id, next ?? '')}>
                  <Select.Trigger size="sm" class="h-7 w-full text-xs"><Select.Value placeholder="Contexte global" /></Select.Trigger>
                  <Select.Content>
                    {#each contexts as context (context.id ?? 'global')}
                      <Select.Item value={context.id ?? '__global__'} label={context.name} class="text-xs">{context.name}</Select.Item>
                    {/each}
                  </Select.Content>
                </Select.Root>
                {#if variable.contextId && !contexts.some((context) => context.id === variable.contextId)}
                  <span class="block text-[10px] text-destructive">Ce contexte n'est plus accessible depuis cet emplacement. La référence est conservée.</span>
                {/if}
              </label>
              <p class="text-[10px] text-muted-foreground">Type : {variable.type}</p>
            </div>
          {/each}
        </div>
      {:else}
        <p class="rounded-md border border-dashed px-3 py-4 text-center text-[11px] text-muted-foreground">Aucune variable déclarée sur cet élément.</p>
      {/if}
    </section>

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
      <span class="text-xs font-medium">Couleur par défaut</span>
      <ColorPicker value={color} onValueChange={(next) => onUpdate({ color: next })} />
    </div>
  </div>
</section>
