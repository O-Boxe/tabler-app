<script lang="ts">
  import { getAncestorRepetitionContexts } from '../../variables/variable-context';
  import type { PdfEditorMenuRuntimeProps, PdfIteration } from '../../pdf-editor-types';

  let { componentId, repository, onUpdate }: PdfEditorMenuRuntimeProps = $props();
  const componentStore = repository.select(componentId);
  const component = $derived($componentStore);
  const repetition = $derived(component?.props.repetition as PdfIteration | undefined);
  const contexts = $derived(getAncestorRepetitionContexts(repository, componentId));

  function createRepetition() {
    onUpdate({
      repetition: {
        id: crypto.randomUUID(),
        contextName: 'Élément',
        parentContextId: null
      } satisfies PdfIteration
    });
  }

  function updateRepetition(patch: Partial<PdfIteration>) {
    if (!repetition) return;
    onUpdate({ repetition: { ...repetition, ...patch } });
  }

  function setParentContext(value: string) {
    updateRepetition({ parentContextId: value || null });
  }
</script>

<section class="space-y-3 p-3">
  {#if repetition}
    <div class="flex items-start justify-between gap-3">
      <div class="min-w-0">
        <p class="text-xs font-medium">Répétition activée</p>
        <p class="mt-0.5 text-[11px] text-muted-foreground">
          Ce Box crée un contexte logique pour chaque élément répété.
        </p>
      </div>
      <button
        type="button"
        class="rounded-md border px-2 py-1 text-[11px] text-muted-foreground hover:bg-muted hover:text-foreground"
        onclick={() => onUpdate({ repetition: undefined })}
      >
        Désactiver
      </button>
    </div>

    <label class="block space-y-1.5">
      <span class="text-xs font-medium">Nom du contexte</span>
      <input
        class="h-8 w-full rounded-md border bg-background px-2 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring"
        value={repetition.contextName}
        placeholder="Ex. Ligne de facture"
        oninput={(event) => updateRepetition({ contextName: event.currentTarget.value })}
      />
    </label>

    <label class="block space-y-1.5">
      <span class="text-xs font-medium">Contexte parent</span>
      <select
        class="h-8 w-full rounded-md border bg-background px-2 text-xs outline-none focus-visible:ring-2 focus-visible:ring-ring"
        value={repetition.parentContextId ?? ''}
        onchange={(event) => setParentContext(event.currentTarget.value)}
      >
        {#if repetition.parentContextId && !contexts.some((context) => context.id === repetition.parentContextId)}
          <option value={repetition.parentContextId} disabled>Contexte indisponible</option>
        {/if}
        {#each contexts as context (context.id ?? 'global')}
          <option value={context.id ?? ''}>{context.name}</option>
        {/each}
      </select>
      {#if repetition.parentContextId && !contexts.some((context) => context.id === repetition.parentContextId)}
        <span class="block text-[10px] text-destructive">Le contexte parent n'est plus accessible depuis cet emplacement. La référence est conservée.</span>
      {/if}
      <span class="block text-[10px] leading-relaxed text-muted-foreground">
        Définit à quel contexte logique cette répétition est rattachée. Aucune source de données ni aucun chemin de tableau n'est défini ici.
      </span>
    </label>
  {:else}
    <div class="space-y-2">
      <p class="text-xs text-muted-foreground">
        Ce conteneur est actuellement statique. Active la répétition pour déclarer un nouveau contexte.
      </p>
      <button
        type="button"
        class="flex h-8 w-full items-center justify-center rounded-md border border-dashed text-xs font-medium hover:bg-muted"
        onclick={createRepetition}
      >
        Activer la répétition
      </button>
    </div>
  {/if}
</section>
