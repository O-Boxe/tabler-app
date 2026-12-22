<script lang="ts">
  import * as Dialog from '#lib/components/ui/dialog/index.js';
  import { Button } from '#lib/components/ui/button/index.js';
  import { Input } from '#lib/components/ui/input/index.js';
  import * as Select from '#lib/components/ui/select/index.js';
  import { dashboardApi } from '../dashboard-api';
  import type { DashboardWidget } from '../dashboard-types';
  import DashboardSearchesEditor from './dashboard-searches-editor.svelte';
  import DashboardCalculationsEditor from './dashboard-calculations-editor.svelte';

  let { open = $bindable(false), rowId, widget = null, position = 0, onSaved = () => {} }: {
    open?: boolean; rowId: string; widget?: DashboardWidget|null; position?: number; onSaved?: (widget: DashboardWidget) => void;
  } = $props();

  let name = $state('');
  let type = $state('kpi');
  let frequency = $state('month');
  let scope = $state('period');
  let busy = $state(false);
  let activeWidgetId = $state<string | null>(null);
  let error = $state('');

  $effect(() => {
    if (open) {
      activeWidgetId = widget?.uuid ?? null;
      name = widget?.name ?? '';
      type = widget?.widget_type ?? 'kpi';
      frequency = widget?.frequency ?? 'month';
      scope = widget?.calculation_scope ?? 'period';
      error = '';
    }
  });

  async function save() {
    if (!name.trim()) { error = 'Le nom est obligatoire.'; return; }
    busy = true;
    error = '';
    try {
      const data = {
        name: name.trim(),
        widget_type: type as 'kpi'|'chart',
        frequency: frequency as 'day'|'month'|'year',
        calculation_scope: scope as 'period'|'global',
        position: widget?.position ?? position
      };
      const saved = widget
        ? await dashboardApi.updateWidget(widget.uuid, data)
        : await dashboardApi.createWidget(rowId, data);
      activeWidgetId = saved.uuid;
      onSaved(saved);
    } catch { error = 'Impossible d’enregistrer ce widget.'; }
    finally { busy = false; }
  }
</script>

<Dialog.Root bind:open>
  <Dialog.Content class="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
    <Dialog.Header>
      <Dialog.Title>{widget ? 'Configurer le widget' : 'Ajouter un widget'}</Dialog.Title>
      <Dialog.Description>Définissez l’affichage, les recherches sources et les calculs du widget.</Dialog.Description>
    </Dialog.Header>

    <form onsubmit={(event) => { event.preventDefault(); void save(); }} class="space-y-4">
      <div class="space-y-2">
        <label class="text-sm font-medium">Nom</label>
        <Input bind:value={name} placeholder="Chiffre d’affaires" disabled={busy}/>
      </div>
      <div class="grid grid-cols-2 gap-3">
        <div class="space-y-2">
          <label class="text-sm font-medium">Type</label>
          <Select.Root type="single" bind:value={type}>
            <Select.Trigger class="w-full"><Select.Value placeholder="Type"/></Select.Trigger>
            <Select.Content><Select.Item value="kpi">Indicateur (KPI)</Select.Item><Select.Item value="chart">Graphique</Select.Item></Select.Content>
          </Select.Root>
        </div>
        <div class="space-y-2">
          <label class="text-sm font-medium">Fréquence</label>
          <Select.Root type="single" bind:value={frequency}>
            <Select.Trigger class="w-full"><Select.Value placeholder="Fréquence"/></Select.Trigger>
            <Select.Content><Select.Item value="day">Jour</Select.Item><Select.Item value="month">Mois</Select.Item><Select.Item value="year">Année</Select.Item></Select.Content>
          </Select.Root>
        </div>
      </div>
      <div class="space-y-2">
        <label class="text-sm font-medium">Périmètre de calcul</label>
        <Select.Root type="single" bind:value={scope}>
          <Select.Trigger class="w-full"><Select.Value placeholder="Mode de calcul"/></Select.Trigger>
          <Select.Content><Select.Item value="period">Par période</Select.Item><Select.Item value="global">Valeur globale</Select.Item></Select.Content>
        </Select.Root>
      </div>
      {#if error}<p class="text-sm text-destructive" role="alert">{error}</p>{/if}
      <Dialog.Footer><Button type="submit" disabled={busy}>{busy ? 'Enregistrement…' : 'Enregistrer le widget'}</Button></Dialog.Footer>
    </form>

    {#if activeWidgetId}
      <div class="mt-3 grid gap-6 border-t pt-5">
        <DashboardSearchesEditor widgetId={activeWidgetId}/>
        <DashboardCalculationsEditor widgetId={activeWidgetId}/>
      </div>
    {:else}
      <p class="border-t pt-4 text-xs text-muted-foreground">Enregistrez le widget pour débloquer immédiatement la configuration de ses recherches et de ses calculs.</p>
    {/if}
  </Dialog.Content>
</Dialog.Root>
