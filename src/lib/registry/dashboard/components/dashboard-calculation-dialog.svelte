<script lang="ts">
  import * as Dialog from '#lib/components/ui/dialog/index.js';
  import { Button } from '#lib/components/ui/button/index.js';
  import { Input } from '#lib/components/ui/input/index.js';
  import * as Select from '#lib/components/ui/select/index.js';
  import { dashboardApi } from '../dashboard-api';
  import type { DashboardCalculation, DashboardSearch } from '../dashboard-types';

  let { open = $bindable(false), widgetId, calculation = null, onSaved = () => {} }: {
    open?: boolean; widgetId: string; calculation?: DashboardCalculation | null; onSaved?: (item: DashboardCalculation) => void;
  } = $props();

  let searches = $state<DashboardSearch[]>([]);
  let calculations = $state<DashboardCalculation[]>([]);
  let name = $state('');
  let operation = $state('sum');
  let searchUuid = $state('');
  let fieldUuid = $state('');
  let leftUuid = $state('');
  let rightUuid = $state('');
  let busy = $state(false);
  let loading = $state(false);
  let error = $state('');

  const sourceOperation = $derived(operation === 'sum' || operation === 'average');

  $effect(() => {
    if (open) {
      name = calculation?.name ?? '';
      operation = calculation?.operation ?? 'sum';
      searchUuid = calculation?.search_uuid ?? '';
      fieldUuid = calculation?.field_uuid ?? '';
      leftUuid = calculation?.left_calculation_uuid ?? '';
      rightUuid = calculation?.right_calculation_uuid ?? '';
      error = '';
      void loadOptions();
    }
  });

  async function loadOptions() {
    loading = true;
    try {
      const [s, c] = await Promise.all([dashboardApi.searches(widgetId), dashboardApi.calculations(widgetId)]);
      searches = s;
      calculations = c;
    } catch { error = 'Impossible de charger les recherches et calculs existants.'; }
    finally { loading = false; }
  }

  async function save() {
    if (!name.trim()) { error = 'Le nom du calcul est obligatoire.'; return; }
    if (sourceOperation && (!searchUuid || !fieldUuid.trim())) {
      error = 'Sélectionnez une recherche et renseignez le champ à agréger.';
      return;
    }
    if (!sourceOperation && (!leftUuid || !rightUuid)) {
      error = 'Sélectionnez les deux calculs à combiner.';
      return;
    }
    busy = true;
    error = '';
    try {
      const payload = {
        name: name.trim(),
        operation,
        search_uuid: sourceOperation ? searchUuid : null,
        field_uuid: sourceOperation ? fieldUuid.trim() : null,
        left_calculation_uuid: sourceOperation ? null : leftUuid,
        right_calculation_uuid: sourceOperation ? null : rightUuid
      };
      const saved = calculation
        ? await dashboardApi.updateCalculation(widgetId, calculation.uuid, payload)
        : await dashboardApi.createCalculation(widgetId, payload);
      open = false;
      onSaved(saved);
    } catch { error = 'Impossible d’enregistrer le calcul. Vérifiez les éléments sélectionnés.'; }
    finally { busy = false; }
  }
</script>

<Dialog.Root bind:open>
  <Dialog.Content class="sm:max-w-xl">
    <Dialog.Header>
      <Dialog.Title>{calculation ? 'Modifier le calcul' : 'Ajouter un calcul'}</Dialog.Title>
      <Dialog.Description>Créez une agrégation depuis une recherche ou combinez deux calculs déjà définis dans ce widget.</Dialog.Description>
    </Dialog.Header>
    <form class="space-y-4" onsubmit={(event) => { event.preventDefault(); void save(); }}>
      <div class="space-y-2">
        <label class="text-sm font-medium">Nom du calcul</label>
        <Input bind:value={name} placeholder="Total des ventes"/>
      </div>
      <div class="space-y-2">
        <label class="text-sm font-medium">Opération</label>
        <Select.Root type="single" bind:value={operation} disabled={!!calculation}>
          <Select.Trigger class="w-full"><Select.Value placeholder="Choisir une opération"/></Select.Trigger>
          <Select.Content>
            <Select.Item value="sum">Somme</Select.Item>
            <Select.Item value="average">Moyenne</Select.Item>
            <Select.Item value="add">Addition</Select.Item>
            <Select.Item value="subtract">Soustraction</Select.Item>
            <Select.Item value="multiply">Multiplication</Select.Item>
            <Select.Item value="divide">Division</Select.Item>
          </Select.Content>
        </Select.Root>
      </div>
      {#if sourceOperation}
        <div class="space-y-2">
          <label class="text-sm font-medium">Recherche source</label>
          <Select.Root type="single" bind:value={searchUuid}>
            <Select.Trigger class="w-full"><Select.Value placeholder="Sélectionner une recherche"/></Select.Trigger>
            <Select.Content>
              {#each searches as search (search.uuid)}
                <Select.Item value={search.uuid}>{search.name}</Select.Item>
              {/each}
            </Select.Content>
          </Select.Root>
          {#if searches.length === 0 && !loading}<p class="text-xs text-muted-foreground">Créez d’abord une recherche pour ce widget.</p>{/if}
        </div>
        <div class="space-y-2">
          <label class="text-sm font-medium">UUID du champ numérique</label>
          <Input bind:value={fieldUuid} placeholder="UUID du champ à agréger"/>
        </div>
      {:else}
        <div class="grid gap-3 sm:grid-cols-2">
          <div class="space-y-2">
            <label class="text-sm font-medium">Premier calcul</label>
            <Select.Root type="single" bind:value={leftUuid}>
              <Select.Trigger class="w-full"><Select.Value placeholder="Calcul gauche"/></Select.Trigger>
              <Select.Content>
                {#each calculations as calculation (calculation.uuid)}
                  <Select.Item value={calculation.uuid}>{calculation.name}</Select.Item>
                {/each}
              </Select.Content>
            </Select.Root>
          </div>
          <div class="space-y-2">
            <label class="text-sm font-medium">Second calcul</label>
            <Select.Root type="single" bind:value={rightUuid}>
              <Select.Trigger class="w-full"><Select.Value placeholder="Calcul droit"/></Select.Trigger>
              <Select.Content>
                {#each calculations as calculation (calculation.uuid)}
                  <Select.Item value={calculation.uuid}>{calculation.name}</Select.Item>
                {/each}
              </Select.Content>
            </Select.Root>
          </div>
        </div>
        {#if calculations.length === 0 && !loading}<p class="text-xs text-muted-foreground">Créez d’abord un calcul de somme ou de moyenne.</p>{/if}
      {/if}
      {#if loading}<p class="text-xs text-muted-foreground">Chargement des options…</p>{/if}
      {#if error}<p class="text-sm text-destructive">{error}</p>{/if}
      <Dialog.Footer>
        <Button type="submit" disabled={busy || loading}>{busy ? 'Enregistrement…' : calculation ? 'Enregistrer le calcul' : 'Créer le calcul'}</Button>
      </Dialog.Footer>
    </form>
  </Dialog.Content>
</Dialog.Root>
