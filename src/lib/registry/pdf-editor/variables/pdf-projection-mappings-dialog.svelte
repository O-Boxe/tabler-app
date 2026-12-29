<script lang="ts">
  import { toast } from 'svelte-sonner';
  import { del, get } from '#lib/api.js';
  import * as Dialog from '#lib/components/ui/dialog';
  import { Button } from '#lib/components/ui/button/index.js';
  import {
    FileText, LoaderCircle, Plus, Pencil, Trash2, RefreshCw, CalendarClock
  } from '@lucide/svelte';
  import PdfProjectionMappingDialog from './pdf-projection-mapping-dialog.svelte';

  type PdfDocumentSummary = {
    uuid: string;
    name: string;
  };

  type ProjectionMapping = {
    uuid: string;
    table_uuid: string;
    pdf_uuid: string;
    mapping: Record<string, unknown>;
    created_at: string;
    updated_at: string;
  };

  let {
    table_uuid,
    mode = 'normalized_name',
    open = $bindable(false),
    allowConstants = false
  }: {
    table_uuid: string;
    allowConstants?: boolean;
    mode?: 'uuid' | 'normalized_name';
    open?: boolean;
  } = $props();

  let mappings = $state<ProjectionMapping[]>([]);
  let documents = $state<PdfDocumentSummary[]>([]);
  let loading = $state(false);
  let deleting_uuid = $state<string | null>(null);
  let editor_open = $state(false);
  let editing_uuid = $state<string | null>(null);

  const document_names = $derived(
    new Map(documents.map((document) => [document.uuid, document.name]))
  );

  function getErrorMessage(error: unknown): string {
    const value = error as {
      response?: { data?: { error?: string; message?: string } };
      message?: string;
    };
    return value?.response?.data?.error
      ?? value?.response?.data?.message
      ?? value?.message
      ?? 'Une erreur est survenue.';
  }

  async function loadMappings() {
    loading = true;
    try {
      const [mapping_rows, pdf_documents] = await Promise.all([
        get(`/pdf/projection-mappings?table_uuid=${encodeURIComponent(table_uuid)}`) as Promise<ProjectionMapping[]>,
        get('/pdf/documents') as Promise<PdfDocumentSummary[]>
      ]);
      mappings = mapping_rows;
      documents = pdf_documents;
    } catch (error) {
      toast.error('Impossible de charger les profils de mapping.', {
        description: getErrorMessage(error)
      });
    } finally {
      loading = false;
    }
  }

  function createMapping() {
    editing_uuid = null;
    open = false;
    editor_open = true;
  }

  function editMapping(uuid: string) {
    editing_uuid = uuid;
    open = false;
    editor_open = true;
  }

  async function deleteMapping(mapping: ProjectionMapping) {
    const pdf_name = document_names.get(mapping.pdf_uuid) ?? 'ce modèle PDF';
    if (!window.confirm(`Supprimer le profil associé à « ${pdf_name} » ? Cette action est définitive.`)) {
      return;
    }

    deleting_uuid = mapping.uuid;
    try {
      await del(`/pdf/projection-mappings/${mapping.uuid}`);
      mappings = mappings.filter((item) => item.uuid !== mapping.uuid);
      toast.success('Profil de mapping supprimé.');
    } catch (error) {
      toast.error('Impossible de supprimer ce profil.', {
        description: getErrorMessage(error)
      });
    } finally {
      deleting_uuid = null;
    }
  }

  function handleEditorSaved() {
    void loadMappings();
    open = true;
  }

  $effect(() => {
    if (open) void loadMappings();
  });
</script>

<Dialog.Root bind:open>
  <Dialog.Content class="flex max-h-[85vh] w-[min(96vw,760px)] max-w-3xl flex-col overflow-hidden">
    <Dialog.Header>
      <Dialog.Title class="flex items-center gap-2">
        <FileText class="size-5" />
        Profils de mapping PDF
      </Dialog.Title>
      <Dialog.Description>
        Gérez les associations entre les modèles PDF et les champs de cette table. Plusieurs profils peuvent utiliser le même modèle.
      </Dialog.Description>
    </Dialog.Header>

    <div class="flex items-center justify-between gap-3 border-b pb-4">
      <p class="text-sm text-muted-foreground">
        {mappings.length} profil{mappings.length > 1 ? 's' : ''} enregistré{mappings.length > 1 ? 's' : ''}
      </p>
      <div class="flex items-center gap-2">
        <Button variant="outline" size="sm" onclick={() => loadMappings()} disabled={loading}>
          {#if loading}<LoaderCircle class="mr-2 size-4 animate-spin" />{:else}<RefreshCw class="mr-2 size-4" />{/if}
          Actualiser
        </Button>
        <Button size="sm" onclick={createMapping}>
          <Plus class="mr-2 size-4" />Nouveau profil
        </Button>
      </div>
    </div>

    <div class="min-h-0 flex-1 space-y-3 overflow-y-auto py-4">
      {#if loading && mappings.length === 0}
        <div class="flex items-center justify-center gap-2 rounded-lg border border-dashed p-12 text-sm text-muted-foreground">
          <LoaderCircle class="size-4 animate-spin" />Chargement des profils…
        </div>
      {:else if mappings.length === 0}
        <div class="rounded-xl border border-dashed px-6 py-12 text-center">
          <div class="mx-auto mb-3 flex size-11 items-center justify-center rounded-xl bg-muted">
            <FileText class="size-5 text-muted-foreground" />
          </div>
          <p class="text-sm font-medium">Aucun profil de mapping</p>
          <p class="mx-auto mt-1 max-w-sm text-xs text-muted-foreground">
            Créez un profil pour associer un modèle PDF aux champs de cette table.
          </p>
          <Button class="mt-4" size="sm" onclick={createMapping}>
            <Plus class="mr-2 size-4" />Créer un profil
          </Button>
        </div>
      {:else}
        {#each mappings as mapping (mapping.uuid)}
          <div class="flex flex-col gap-3 rounded-xl border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
            <div class="flex min-w-0 items-start gap-3">
              <div class="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <FileText class="size-5" />
              </div>
              <div class="min-w-0">
                <p class="truncate text-sm font-semibold">
                  {document_names.get(mapping.pdf_uuid) ?? 'Modèle PDF indisponible'}
                </p>
                <p class="mt-1 text-xs text-muted-foreground">
                  {Object.keys(mapping.mapping ?? {}).length} élément{Object.keys(mapping.mapping ?? {}).length > 1 ? 's' : ''} configuré{Object.keys(mapping.mapping ?? {}).length > 1 ? 's' : ''}
                </p>
                <p class="mt-1 flex items-center gap-1 text-[11px] text-muted-foreground">
                  <CalendarClock class="size-3" />
                  Modifié le {new Date(mapping.updated_at).toLocaleDateString()}
                </p>
              </div>
            </div>
            <div class="flex shrink-0 items-center gap-2 self-end sm:self-center">
              <Button variant="outline" size="sm" onclick={() => editMapping(mapping.uuid)}>
                <Pencil class="mr-2 size-3.5" />Modifier
              </Button>
              <Button
                variant="ghost"
                size="icon"
                class="text-destructive hover:text-destructive"
                aria-label="Supprimer le profil"
                title="Supprimer le profil"
                onclick={() => deleteMapping(mapping)}
                disabled={deleting_uuid !== null}
              >
                {#if deleting_uuid === mapping.uuid}
                  <LoaderCircle class="size-4 animate-spin" />
                {:else}
                  <Trash2 class="size-4" />
                {/if}
              </Button>
            </div>
          </div>
        {/each}
      {/if}
    </div>

    <Dialog.Footer class="border-t pt-4">
      <Dialog.Close><Button variant="outline">Fermer</Button></Dialog.Close>
    </Dialog.Footer>
  </Dialog.Content>
</Dialog.Root>

<PdfProjectionMappingDialog
  table_uuid={table_uuid}
  {mode}
  {allowConstants}
  mapping_uuid={editing_uuid}
  bind:open={editor_open}
  onSaved={handleEditorSaved}
/>
