<script lang="ts">
  import * as Dialog from '#lib/components/ui/dialog/index.js';
  import { Button } from '#lib/components/ui/button/index.js';
  import { Input } from '#lib/components/ui/input/index.js';
  import { Textarea } from '#lib/components/ui/textarea/index.js';
  import { dashboardApi } from '../dashboard-api';
  import type { DashboardSearch } from '../dashboard-types';

  let { open = $bindable(false), widgetId, search = null, position = 0, onSaved = () => {} }: {
    open?: boolean; widgetId: string; search?: DashboardSearch | null; position?: number; onSaved?: (item: DashboardSearch) => void;
  } = $props();

  let name = $state('');
  let tableUuid = $state('');
  let dateFieldUuid = $state('');
  let filterText = $state('{}');
  let busy = $state(false);
  let error = $state('');

  $effect(() => {
    if (open) {
      name = search?.name ?? '';
      tableUuid = search?.table_uuid ?? '';
      dateFieldUuid = search?.date_field_uuid ?? '';
      filterText = JSON.stringify(search?.filter ?? {}, null, 2);
      error = '';
    }
  });

  async function save() {
    if (!name.trim() || !tableUuid.trim() || !dateFieldUuid.trim()) {
      error = 'Le nom, la table et le champ de date sont obligatoires.';
      return;
    }
    let filter: unknown;
    try { filter = JSON.parse(filterText); }
    catch { error = 'Le filtre doit être un JSON valide.'; return; }
    busy = true;
    error = '';
    try {
      const payload = { name: name.trim(), table_uuid: tableUuid.trim(), date_field_uuid: dateFieldUuid.trim(), filter, position: search?.position ?? position };
      const saved = search
        ? await dashboardApi.updateSearch(widgetId, search.uuid, payload)
        : await dashboardApi.createSearch(widgetId, payload);
      open = false;
      onSaved(saved);
    } catch {
      error = 'Impossible d’enregistrer la recherche. Vérifiez les UUID et le type du champ de date.';
    } finally { busy = false; }
  }
</script>

<Dialog.Root bind:open>
  <Dialog.Content class="sm:max-w-2xl">
    <Dialog.Header>
      <Dialog.Title>{search ? 'Modifier la recherche' : 'Ajouter une recherche'}</Dialog.Title>
      <Dialog.Description>Définissez la table interrogée, le champ temporel utilisé pour regrouper les données et le filtre appliqué avant le calcul.</Dialog.Description>
    </Dialog.Header>
    <form class="space-y-4" onsubmit={(event) => { event.preventDefault(); void save(); }}>
      <div class="space-y-2">
        <label class="text-sm font-medium">Nom de la recherche</label>
        <Input bind:value={name} placeholder="Factures validées" disabled={busy}/>
      </div>
      <div class="grid gap-3 sm:grid-cols-2">
        <div class="space-y-2">
          <label class="text-sm font-medium">UUID de la table</label>
          <Input bind:value={tableUuid} placeholder="UUID de la table personnalisée" disabled={busy}/>
        </div>
        <div class="space-y-2">
          <label class="text-sm font-medium">UUID du champ de date</label>
          <Input bind:value={dateFieldUuid} placeholder="UUID du champ date/date_time" disabled={busy}/>
        </div>
      </div>
      <div class="space-y-2">
        <label class="text-sm font-medium">Filtre JSON</label>
        <Textarea bind:value={filterText} rows={9} class="font-mono text-xs" disabled={busy}/>
        <p class="text-xs text-muted-foreground">Le filtre est transmis tel quel au moteur de filtres de Tabler. Utilisez {`{}`} pour ne pas ajouter de restriction.</p>
      </div>
      {#if error}<p class="text-sm text-destructive">{error}</p>{/if}
      <Dialog.Footer>
        <Button type="submit" disabled={busy}>{busy ? 'Enregistrement…' : 'Enregistrer la recherche'}</Button>
      </Dialog.Footer>
    </form>
  </Dialog.Content>
</Dialog.Root>
