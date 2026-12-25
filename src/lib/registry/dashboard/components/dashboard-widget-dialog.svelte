<script lang="ts">
  import * as Dialog from '#lib/components/ui/dialog/index.js';
  import { Button } from '#lib/components/ui/button/index.js';
  import { Input } from '#lib/components/ui/input/index.js';
  import * as Select from '#lib/components/ui/select/index.js';
  import * as Checkbox from '#lib/components/ui/checkbox/index.js';
  import { dashboardApi } from '../dashboard-api';
  import type { DashboardCalculation, DashboardSearch, DashboardWidget, DashboardWidgetDetails, DashboardWidgetPayload } from '../dashboard-types';
  import { customTables } from '../../custom-tables/custom-tables-registry';
  import AdvancedFilter from '../../custom-tables/components/advanced-filter.svelte';
  import Plus from '@lucide/svelte/icons/plus';
  import Trash2 from '@lucide/svelte/icons/trash-2';
  import { dashboardWidgetRegistry, dashboardWidgetTypes, getDashboardWidgetType, type DashboardWidgetType } from '../widget-type-registry';

  let { open = $bindable(false), rowId, widget = null, position = 0, onSaved = () => {} }: {
    open?: boolean; rowId: string; widget?: DashboardWidget|null; position?: number; onSaved?: (widget: DashboardWidget) => void;
  } = $props();

  const tables = customTables.selectAll();
  let name = $state('');
  let type = $state<DashboardWidgetType>('kpi');
  const selectedWidgetType = $derived(dashboardWidgetRegistry[type]);
  const ConfigurationComponent = $derived(selectedWidgetType.component_configuration);
  let frequency = $state('month');
  let searches = $state<DashboardSearch[]>([]);
  let calculations = $state<DashboardCalculation[]>([]);
  let busy = $state(false);
  let testing = $state(false);
  let loading = $state(false);
  let error = $state('');
  let initialized = $state(false);

  const selectedTables = $derived($tables);
  function fieldsFor(tableUuid: string) {
    return selectedTables.find((table) => table.uuid === tableUuid)?.custom_fields ?? [];
  }
  function dateFieldsFor(tableUuid: string) {
    return fieldsFor(tableUuid).filter((field) =>
      ['date', 'date_time', 'created_at', 'updated_at'].includes(field.field_type)
    );
  }
  function numericFieldsFor(tableUuid: string) {
    return fieldsFor(tableUuid).filter((field) => ['number', 'decimal', 'calculation'].includes(field.field_type));
  }

  $effect(() => {
    if (!open) { initialized = false; return; }
    if (initialized) return;
    initialized = true;
    error = '';
    name = widget?.name ?? '';
    type = (widget?.widget_type ?? 'kpi') as DashboardWidgetType;
    frequency = widget?.frequency ?? 'month';
    searches = [];
    calculations = [];
    if (widget) void loadWidget(widget.uuid);
  });

  async function loadWidget(id: string) {
    loading = true;
    try {
      const details: DashboardWidgetDetails = await dashboardApi.widget(id);
      searches = details.searches.map((item) => ({ ...item, filter: item.filter ?? {} }));
      calculations = details.calculations;
    } catch {
      error = 'Impossible de charger la configuration complète du widget.';
    } finally { loading = false; }
  }

  function addSearch() {
    searches = [...searches, {
      uuid: crypto.randomUUID(), widget_uuid: widget?.uuid ?? '', name: '', table_uuid: '',
      filter: {}, date_field_uuid: '', position: searches.length
    }];
  }
  function updateSearch(index: number, patch: Partial<DashboardSearch>) {
    searches = searches.map((item, i) => i === index ? { ...item, ...patch } : item);
  }
  function removeSearch(index: number) {
    const removed = searches[index];
    searches = searches.filter((_, i) => i !== index).map((item, i) => ({ ...item, position: i }));
    calculations = calculations.map((item) =>
      item.search_uuid === removed.uuid
        ? { ...item, search_uuid: null, field_uuid: null }
        : item
    );
  }

  function addCalculation() {
    calculations = [...calculations, {
      uuid: crypto.randomUUID(), widget_uuid: widget?.uuid ?? '', name: '', operation: 'sum',
      search_uuid: null, field_uuid: null, left_calculation_uuid: null, right_calculation_uuid: null, hidden: false
    }];
  }
  function updateCalculation(index: number, patch: Partial<DashboardCalculation>) {
    calculations = calculations.map((item, i) => i === index ? { ...item, ...patch } : item);
  }
  function removeCalculation(index: number) {
    const removed = calculations[index];
    calculations = calculations.filter((_, i) => i !== index);
    calculations = calculations.map((item) => ({
      ...item,
      left_calculation_uuid: item.left_calculation_uuid === removed.uuid ? null : item.left_calculation_uuid,
      right_calculation_uuid: item.right_calculation_uuid === removed.uuid ? null : item.right_calculation_uuid
    }));
  }

  function orderedCalculations(items: DashboardCalculation[]) {
    const byId = new Map(items.map((item) => [item.uuid, item]));
    const visited = new Set<string>();
    const visiting = new Set<string>();
    const ordered: DashboardCalculation[] = [];

    function visit(item: DashboardCalculation) {
      if (visited.has(item.uuid)) return;
      if (visiting.has(item.uuid)) throw new Error('Une dépendance circulaire existe entre les calculs.');
      visiting.add(item.uuid);
      for (const dependencyId of [item.left_calculation_uuid, item.right_calculation_uuid]) {
        if (!dependencyId) continue;
        const dependency = byId.get(dependencyId);
        if (dependency) visit(dependency);
      }
      visiting.delete(item.uuid);
      visited.add(item.uuid);
      ordered.push(item);
    }

    items.forEach(visit);
    return ordered;
  }

  async function testWidget() {
    if (!widget || testing || busy) return;
    testing = true;
    error = '';
    try {
      await dashboardApi.testWidget(widget.uuid);
    } catch {
      error = 'Impossible de tester le widget. Vérifiez la requête et la configuration.';
    } finally {
      testing = false;
    }
  }

  async function save() {
    if (!name.trim()) { error = 'Le nom est obligatoire.'; return; }
    for (const [index, search] of searches.entries()) {
      if (!search.name.trim() || !search.table_uuid || !search.date_field_uuid || !dateFieldsFor(search.table_uuid).some((field) => field.uuid === search.date_field_uuid)) {
        error = `Complétez le nom, la table et le champ de date de la recherche ${index + 1}.`;
        return;
      }
    }
    for (const [index, calculation] of calculations.entries()) {
      const source = ['sum', 'average', 'count'].includes(calculation.operation);
      const requiresField = calculation.operation === 'sum' || calculation.operation === 'average';
      if (!calculation.name.trim()) { error = `Le calcul ${index + 1} doit avoir un nom.`; return; }
      if (source && !calculation.search_uuid) {
        error = `Sélectionnez la recherche source du calcul ${index + 1}.`; return;
      }
      if (requiresField && (!calculation.field_uuid || !numericFieldsFor(searches.find((item) => item.uuid === calculation.search_uuid)?.table_uuid ?? '').some((field) => field.uuid === calculation.field_uuid))) {
        error = `Sélectionnez le champ numérique du calcul ${index + 1}.`; return;
      }
      if (!source && (!calculation.left_calculation_uuid || !calculation.right_calculation_uuid)) {
        error = `Sélectionnez les deux calculs du calcul ${index + 1}.`; return;
      }
    }

    let calculationOrder: DashboardCalculation[];
        try { calculationOrder = orderedCalculations(calculations); }
        catch (cause) { error = cause instanceof Error ? cause.message : 'Dépendance circulaire entre les calculs.'; return; }
    
        const payload: DashboardWidgetPayload = {
      widget: {
        name: name.trim(), widget_type: type,
        frequency: frequency as 'day'|'month'|'year',
        position: widget?.position ?? position
      },
      searches: searches.map((item, index) => ({
        uuid: item.uuid, name: item.name.trim(), table_uuid: item.table_uuid,
        date_field_uuid: item.date_field_uuid, filter: item.filter ?? {}, position: index
      })),
      calculations: calculationOrder.map((item) => ({
        uuid: item.uuid, name: item.name.trim(), operation: item.operation,
        search_uuid: item.search_uuid, field_uuid: item.field_uuid,
        left_calculation_uuid: item.left_calculation_uuid,
        right_calculation_uuid: item.right_calculation_uuid, hidden: item.hidden ?? false
      }))
    };

    busy = true;
    error = '';
    try {
      const saved = widget
        ? await dashboardApi.updateWidget(widget.uuid, payload)
        : await dashboardApi.createWidget(rowId, payload);
      onSaved(saved.widget);
      open = false;
    } catch {
      error = 'Impossible d’enregistrer le widget et sa configuration. Vérifiez les champs et les dépendances entre calculs.';
    } finally { busy = false; }
  }
</script>

<Dialog.Root bind:open>
  <Dialog.Content class="max-h-[92vh] overflow-y-auto sm:max-w-4xl">
    <Dialog.Header>
      <Dialog.Title>{widget ? 'Configurer le widget' : 'Ajouter un widget'}</Dialog.Title>
      <Dialog.Description>Configurez le widget, ses recherches et ses calculs. Toute la configuration sera enregistrée en une seule requête.</Dialog.Description>
    </Dialog.Header>

    {#if loading}
      <p class="py-8 text-center text-sm text-muted-foreground">Chargement de la configuration…</p>
    {:else}
      <form onsubmit={(event) => { event.preventDefault(); void save(); }} class="space-y-6">
        <section class="space-y-3">
          <h3 class="text-sm font-semibold">Affichage</h3>
          <div class="space-y-2">
            <label class="text-sm font-medium">Nom</label>
            <Input bind:value={name} placeholder="Chiffre d’affaires" disabled={busy}/>
          </div>
          <div class="grid gap-3 sm:grid-cols-2">
            <div class="space-y-2">
              <label class="text-sm font-medium">Type</label>
              <Select.Root type="single" items={dashboardWidgetTypes.map((item) => ({ value: item.type, label: item.name }))} value={type} onValueChange={(value) => { if (getDashboardWidgetType(value)) type = value as DashboardWidgetType; }} disabled={busy}>
                <Select.Trigger class="w-full"><Select.Value placeholder="Type"/></Select.Trigger>
                <Select.Content>
                  {#each dashboardWidgetTypes as definition (definition.type)}
                    <Select.Item value={definition.type} label={definition.name}>{definition.name}</Select.Item>
                  {/each}
                </Select.Content>
              </Select.Root>
              <p class="text-xs text-muted-foreground">{selectedWidgetType.description}</p>
            </div>
            <div class="space-y-2">
              <ConfigurationComponent frequency={frequency} onFrequencyChange={(value) => frequency = value} disabled={busy}/>
            </div>

          </div>
        </section>

        <section class="space-y-3 border-t pt-5">
          <div class="flex items-center justify-between gap-3">
            <div><h3 class="text-sm font-semibold">Recherches sources</h3><p class="text-xs text-muted-foreground">Choisissez une table, son champ temporel et définissez les conditions avec les filtres avancés.</p></div>
            <Button type="button" size="sm" variant="outline" onclick={addSearch} disabled={busy}><Plus class="mr-1 size-4"/>Ajouter</Button>
          </div>
          {#if searches.length === 0}
            <p class="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">Aucune recherche. Ajoutez une source pour pouvoir créer des agrégations.</p>
          {/if}
          {#each searches as search, index (search.uuid)}
            <div class="space-y-4 rounded-lg border p-4">
              <div class="flex items-center justify-between gap-3">
                <div class="flex items-center gap-3">
                  <h4 class="text-sm font-medium">Recherche {index + 1}</h4>

                </div>
                <Button type="button" size="icon" variant="ghost" aria-label="Supprimer la recherche" onclick={() => removeSearch(index)}><Trash2 class="size-4"/></Button>
              </div>
              <div class="grid gap-3 sm:grid-cols-2">
                <div class="space-y-2">
                  <label class="text-sm font-medium">Nom</label>
                  <Input value={search.name} oninput={(event) => updateSearch(index, { name: event.currentTarget.value })} placeholder="Factures validées" disabled={busy}/>
                </div>
                <div class="space-y-2">
                  <label class="text-sm font-medium">Table</label>
                  <Select.Root type="single" items={selectedTables.map((table) => ({ value: table.uuid, label: table.plural_name }))} value={search.table_uuid} onValueChange={(value) => updateSearch(index, { table_uuid: value, date_field_uuid: '', filter: {} })} disabled={busy}>
                    <Select.Trigger class="w-full"><Select.Value placeholder="Sélectionner une table"/></Select.Trigger>
                    <Select.Content>
                      {#each selectedTables as table (table.uuid)}
                        <Select.Item value={table.uuid} label={table.plural_name}>{table.plural_name}</Select.Item>
                      {/each}
                    </Select.Content>
                  </Select.Root>
                </div>
              </div>
              <div class="space-y-2">
                <label class="text-sm font-medium">Champ de date</label>
                <Select.Root type="single" items={dateFieldsFor(search.table_uuid).map((field) => ({ value: field.uuid, label: `${field.name} · ${field.field_type}` }))} value={search.date_field_uuid} onValueChange={(value) => updateSearch(index, { date_field_uuid: value })} disabled={busy || !search.table_uuid}>
                  <Select.Trigger class="w-full"><Select.Value placeholder="Sélectionner un champ temporel"/></Select.Trigger>
                  <Select.Content>
                    {#each dateFieldsFor(search.table_uuid) as field (field.uuid)}
                      <Select.Item value={field.uuid} label={`${field.name} · ${field.field_type}`}>{field.name} · {field.field_type}</Select.Item>
                    {/each}
                  </Select.Content>
                </Select.Root>
                {#if search.table_uuid && dateFieldsFor(search.table_uuid).length === 0}
                  <p class="text-xs text-muted-foreground">Aucun champ de date compatible avec la fréquence sélectionnée ({frequency}).</p>
                {/if}
              </div>
              {#if search.table_uuid}
                <div class="space-y-2">
                  <label class="text-sm font-medium">Filtres</label>
                  <AdvancedFilter tableUuid={search.table_uuid} filter={search.filter} onChange={(filter) => updateSearch(index, { filter: filter ?? {} })}/>
                </div>
              {/if}
            </div>
          {/each}
        </section>

        <section class="space-y-3 border-t pt-5">
          <div class="flex items-center justify-between gap-3">
            <div><h3 class="text-sm font-semibold">Calculs</h3><p class="text-xs text-muted-foreground">Agrégations de recherche et formules combinant des calculs précédents.</p></div>
            <Button type="button" size="sm" variant="outline" onclick={addCalculation} disabled={busy}><Plus class="mr-1 size-4"/>Ajouter</Button>
          </div>
          {#if calculations.length === 0}
            <p class="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">Aucun calcul configuré.</p>
          {/if}
          {#each calculations as calculation, index (calculation.uuid)}
            <div class="space-y-3 rounded-lg border p-4">
              <div class="flex items-center justify-between">
                <div class="flex items-center gap-3">
                  <h4 class="text-sm font-medium">Calcul {index + 1}</h4>
                  <label class="flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
                    <Checkbox.Root checked={calculation.hidden ?? false} onCheckedChange={(checked) => updateCalculation(index, { hidden: checked === true })} disabled={busy}/>
                    Masquer dans l’affichage
                  </label>
                </div>
                <Button type="button" size="icon" variant="ghost" aria-label="Supprimer le calcul" onclick={() => removeCalculation(index)}><Trash2 class="size-4"/></Button>
              </div>
              <div class="grid gap-3 sm:grid-cols-2">
                <div class="space-y-2">
                  <label class="text-sm font-medium">Nom</label>
                  <Input value={calculation.name} oninput={(event) => updateCalculation(index, { name: event.currentTarget.value })} placeholder="Total des ventes" disabled={busy}/>
                </div>
                <div class="space-y-2">
                  <label class="text-sm font-medium">Opération</label>
                  <Select.Root type="single" items={[{ value: "sum", label: "Somme" }, { value: "average", label: "Moyenne" }, { value: "count", label: "Compter les entrées" }, { value: "add", label: "Addition" }, { value: "subtract", label: "Soustraction" }, { value: "multiply", label: "Multiplication" }, { value: "divide", label: "Division" }]} value={calculation.operation} onValueChange={(value) => updateCalculation(index, {
                    operation: value, search_uuid: null, field_uuid: null, left_calculation_uuid: null, right_calculation_uuid: null
                  })} disabled={busy}>
                    <Select.Trigger class="w-full"><Select.Value placeholder="Opération"/></Select.Trigger>
                    <Select.Content>
                      <Select.Item value="sum" label="Somme">Somme</Select.Item><Select.Item value="average" label="Moyenne">Moyenne</Select.Item><Select.Item value="count" label="Compter les entrées">Compter les entrées</Select.Item>
                      <Select.Item value="add" label="Addition">Addition</Select.Item><Select.Item value="subtract" label="Soustraction">Soustraction</Select.Item>
                      <Select.Item value="multiply" label="Multiplication">Multiplication</Select.Item><Select.Item value="divide" label="Division">Division</Select.Item>
                    </Select.Content>
                  </Select.Root>
                </div>
              </div>
              {#if calculation.operation === 'sum' || calculation.operation === 'average' || calculation.operation === 'count'}
                <div class="grid gap-3 sm:grid-cols-2">
                  <div class="space-y-2">
                    <label class="text-sm font-medium">Recherche source</label>
                    <Select.Root type="single" items={searches.map((search) => ({ value: search.uuid, label: search.name || "Recherche sans nom" }))} value={calculation.search_uuid ?? ''} onValueChange={(value) => updateCalculation(index, { search_uuid: value, field_uuid: null })} disabled={busy}>
                      <Select.Trigger class="w-full"><Select.Value placeholder="Sélectionner une recherche"/></Select.Trigger>
                      <Select.Content>
                        {#each searches as search (search.uuid)}<Select.Item value={search.uuid} label={search.name || 'Recherche sans nom'}>{search.name || 'Recherche sans nom'}</Select.Item>{/each}
                      </Select.Content>
                    </Select.Root>
                  </div>
                  {#if calculation.operation === 'sum' || calculation.operation === 'average'}
                  <div class="space-y-2">
                    <label class="text-sm font-medium">Champ numérique</label>
                    <Select.Root type="single" items={numericFieldsFor(searches.find((item) => item.uuid === calculation.search_uuid)?.table_uuid ?? "").map((field) => ({ value: field.uuid, label: field.name }))} value={calculation.field_uuid ?? ''} onValueChange={(value) => updateCalculation(index, { field_uuid: value })} disabled={busy || !calculation.search_uuid}>
                      <Select.Trigger class="w-full"><Select.Value placeholder="Sélectionner un champ"/></Select.Trigger>
                      <Select.Content>
                        {#each numericFieldsFor(searches.find((item) => item.uuid === calculation.search_uuid)?.table_uuid ?? '') as field (field.uuid)}
                          <Select.Item value={field.uuid} label={field.name}>{field.name}</Select.Item>
                        {/each}
                      </Select.Content>
                    </Select.Root>
                  </div>
                  {/if}
                </div>
              {:else}
                <div class="grid gap-3 sm:grid-cols-2">
                  {#each [0, 1] as side}
                    <div class="space-y-2">
                      <label class="text-sm font-medium">{side === 0 ? 'Premier calcul' : 'Second calcul'}</label>
                      <Select.Root type="single" items={calculations.slice(0, index).map((previous) => ({ value: previous.uuid, label: previous.name || `Calcul ${calculations.indexOf(previous) + 1}` }))} value={(side === 0 ? calculation.left_calculation_uuid : calculation.right_calculation_uuid) ?? ''} onValueChange={(value) => updateCalculation(index, side === 0 ? { left_calculation_uuid: value } : { right_calculation_uuid: value })} disabled={busy}>
                        <Select.Trigger class="w-full"><Select.Value placeholder="Choisir un calcul précédent"/></Select.Trigger>
                        <Select.Content>
                          {#each calculations.slice(0, index) as previous (previous.uuid)}
                            <Select.Item value={previous.uuid} label={previous.name || `Calcul ${calculations.indexOf(previous) + 1}`}>{previous.name || `Calcul ${calculations.indexOf(previous) + 1}`}</Select.Item>
                          {/each}
                        </Select.Content>
                      </Select.Root>
                    </div>
                  {/each}
                </div>
                {#if index === 0}<p class="text-xs text-muted-foreground">Une formule doit référencer des calculs créés avant elle.</p>{/if}
              {/if}
            </div>
          {/each}
        </section>

        {#if error}<p class="text-sm text-destructive" role="alert">{error}</p>{/if}
        <Dialog.Footer>
          {#if widget}
            <Button type="button" variant="outline" onclick={() => void testWidget()} disabled={busy || testing}>
              {testing ? 'Test en cours…' : 'Tester le widget'}
            </Button>
          {/if}
          <Button type="submit" disabled={busy || testing}>{busy ? 'Enregistrement…' : 'Enregistrer le widget complet'}</Button>
        </Dialog.Footer>
      </form>
    {/if}
  </Dialog.Content>
</Dialog.Root>
