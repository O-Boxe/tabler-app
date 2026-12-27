<script lang="ts">
  import { getAncestorRepetitionContexts } from '../../variables/variable-context';
  import * as Button from '#lib/components/ui/button';
  import * as Select from '#lib/components/ui/select';
  import { Input } from '#lib/components/ui/input';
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
    updateRepetition({ parentContextId: value === '__global__' ? null : value || null });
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
      <Button.Root type="button" variant="outline" size="sm" class="h-7 px-2 text-[11px]" onclick={() => onUpdate({ repetition: undefined })}>
        Désactiver
      </Button.Root>
    </div>

    <label class="block space-y-1.5">
      <span class="text-xs font-medium">Nom du contexte</span>
      <Input
        class="h-8 w-full px-2 text-xs"
        value={repetition.contextName}
        placeholder="Ex. Ligne de facture"
        oninput={(event) => updateRepetition({ contextName: event.currentTarget.value })}
      />
    </label>

    <label class="block space-y-1.5">
      <span class="text-xs font-medium">Contexte parent</span>
      <Select.Root type="single" value={repetition.parentContextId ?? '__global__'} onValueChange={(next) => setParentContext(next ?? '')}>
        <Select.Trigger size="sm" class="h-8 w-full text-xs"><Select.Value placeholder="Contexte global" /></Select.Trigger>
        <Select.Content>
          {#if repetition.parentContextId && !contexts.some((context) => context.id === repetition.parentContextId)}
            <Select.Item value={repetition.parentContextId} label="Contexte indisponible" disabled>Contexte indisponible</Select.Item>
          {/if}
          {#each contexts as context (context.id ?? 'global')}
            <Select.Item value={context.id ?? '__global__'} label={context.name} class="text-xs">{context.name}</Select.Item>
          {/each}
        </Select.Content>
      </Select.Root>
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
      <Button.Root type="button" variant="outline" class="h-8 w-full border-dashed text-xs" onclick={createRepetition}>
        Activer la répétition
      </Button.Root>
    </div>
  {/if}
</section>
