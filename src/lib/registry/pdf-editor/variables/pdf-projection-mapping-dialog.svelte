<script lang="ts">
  import { toast } from 'svelte-sonner';
  import { get, post, put } from '#lib/api.js';
  import * as Dialog from '#lib/components/ui/dialog';
  import * as Select from '#lib/components/ui/select';
  import { Button } from '#lib/components/ui/button/index.js';
  import { ArrowLeft, ArrowRight, Check, FileText, LoaderCircle, Save } from '@lucide/svelte';
  import { createPdfEditorRepository } from '../pdf-editor-repository.svelte';
  import RecordProjectionMapper from '#lib/registry/custom-tables/components/record-projection-mapper.svelte';

  type PdfDocumentSummary = {
    uuid: string;
    name: string;
    updated_at: string;
  };

  type PdfDocument = PdfDocumentSummary & {
    content: {
      type: string;
      props?: Record<string, unknown>;
      variables?: unknown[];
      children?: PdfDocument['content'][];
    };
  };

  type ProjectionConfig = Record<string, unknown> | unknown[];

  let {
    table_uuid,
    mode = 'normalized_name',
    allowConstants = false,
    mapping_uuid = null,
    onSaved,
    open = $bindable(false)
  }: {
    table_uuid: string;
    allowConstants?: boolean;
    mode?: 'uuid' | 'normalized_name';
    mapping_uuid?: string | null;
    onSaved?: () => void;
    open?: boolean;
  } = $props();

  let documents = $state<PdfDocumentSummary[]>([]);
  let selected_pdf_uuid = $state('');
  let selected_document = $state<PdfDocument | null>(null);
  let mapping = $state<ProjectionConfig>({});
  let stage = $state<1 | 2>(1);
  let loading_documents = $state(false);
  let loading_document = $state(false);
  let saving = $state(false);

  const busy = $derived(loading_documents || loading_document || saving);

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

  async function loadDocuments() {
    loading_documents = true;
    try {
      documents = await get('/pdf/documents') as PdfDocumentSummary[];
    } catch (error) {
      toast.error('Impossible de charger les modèles PDF.', {
        description: getErrorMessage(error)
      });
    } finally {
      loading_documents = false;
    }
  }

  async function loadExistingMapping() {
    if (!mapping_uuid) return;
    loading_document = true;
    try {
      const existing = await get(`/pdf/projection-mappings/${mapping_uuid}`) as {
        table_uuid: string; pdf_uuid: string; mapping: ProjectionConfig;
      };
      if (existing.table_uuid !== table_uuid) throw new Error('Ce mapping n’appartient pas à cette table.');
      const document = await get(`/pdf/documents/${existing.pdf_uuid}`) as PdfDocument;
      if (!document?.content) throw new Error('Le modèle PDF associé est introuvable ou vide.');
      selected_pdf_uuid = existing.pdf_uuid;
      selected_document = document;
      mapping = existing.mapping;
      stage = 2;
    } catch (error) {
      toast.error('Impossible de charger le mapping.', { description: getErrorMessage(error) });
      open = false;
    } finally {
      loading_document = false;
    }
  }

  async function choosePdf() {
    if (!selected_pdf_uuid) return;

    loading_document = true;
    selected_document = null;

    try {
      const document = await get(`/pdf/documents/${selected_pdf_uuid}`) as PdfDocument;
      if (!document?.content) {
        throw new Error('Le modèle PDF ne contient aucun document.');
      }

      const repository = createPdfEditorRepository();
      repository.loadDocument(document.content);
      mapping = repository.getExpectedProjection();
      selected_document = document;
      stage = 2;
    } catch (error) {
      toast.error('Impossible de préparer le mapping.', {
        description: getErrorMessage(error)
      });
    } finally {
      loading_document = false;
    }
  }

  function handleMappingChange(configuration: ProjectionConfig) {
    mapping = configuration;
  }

  async function saveMapping() {
    if (!selected_document) return;

    saving = true;
    try {
      const payload = { table_uuid, pdf_uuid: selected_document.uuid, mapping };
      if (mapping_uuid) {
        await put(`/pdf/projection-mappings/${mapping_uuid}`, payload);
        toast.success('Mapping PDF modifié.');
      } else {
        await post('/pdf/projection-mappings', payload);
        toast.success('Mapping PDF créé.');
      }
      onSaved?.();
      open = false;
    } catch (error) {
      toast.error('Impossible d’enregistrer le mapping.', {
        description: getErrorMessage(error)
      });
    } finally {
      saving = false;
    }
  }

  function reset() {
    stage = 1;
    selected_pdf_uuid = '';
    selected_document = null;
    mapping = {};
  }

  function goBack() {
    if (stage === 2) {
      selected_document = null;
      mapping = {};
      stage = 1;
    }
  }

  $effect(() => {
    if (open) {
      void loadDocuments();
      if (mapping_uuid) void loadExistingMapping();
    } else {
      reset();
    }
  });
</script>

<Dialog.Root bind:open>
  <Dialog.Content class="flex max-h-[90vh] w-[95vw] max-w-[1600px] flex-col overflow-hidden sm:max-w-[1600px]">
    <Dialog.Header>
      <Dialog.Title class="flex items-center gap-2">
        <FileText class="size-5" />
        {mapping_uuid ? 'Modifier un mapping PDF' : 'Configurer un mapping PDF'}
      </Dialog.Title>
      <Dialog.Description>
        {mapping_uuid ? 'Modifiez le modèle et les associations de champs de ce profil.' : 'Associez un modèle PDF à cette table et définissez les champs qui alimenteront ses variables.'}
      </Dialog.Description>
    </Dialog.Header>

    <div class="flex items-center gap-2 border-b pb-4">
      {#each [{ id: 1, label: 'Sélection du PDF' }, { id: 2, label: 'Mapping des champs' }] as item}
        <div class="flex min-w-0 flex-1 items-center gap-2">
          <div
            class={`flex size-7 shrink-0 items-center justify-center rounded-full border text-xs font-semibold ${stage === item.id ? 'border-primary bg-primary text-primary-foreground' : stage > item.id ? 'border-primary/30 bg-primary/10 text-primary' : ''}`}>
            {#if stage > item.id}<Check class="size-3.5" />{:else}{item.id}{/if}
          </div>
          <span class="truncate text-xs" class:font-semibold={stage === item.id} class:text-muted-foreground={stage !== item.id}>
            {item.label}
          </span>
        </div>
      {/each}
    </div>

    <div class="min-h-0 flex-1 overflow-y-auto py-4">
      {#if loading_document && mapping_uuid}
        <div class="flex items-center justify-center gap-2 p-12 text-sm text-muted-foreground">
          <LoaderCircle class="size-4 animate-spin" />Chargement du profil…
        </div>
      {:else if stage === 1}
        <div class="mx-auto max-w-2xl space-y-4">
          <div class="space-y-1.5">
            <label for="pdf-projection-mapping-document" class="text-sm font-medium">Modèle PDF</label>
            <Select.Root
              type="single"
              value={selected_pdf_uuid}
              items={documents.map((document) => ({ value: document.uuid, label: document.name }))}
              onValueChange={(value) => selected_pdf_uuid = value ?? ''}
            >
              <Select.Trigger id="pdf-projection-mapping-document" class="w-full">
                <Select.Value placeholder="Sélectionner un document PDF" />
              </Select.Trigger>
              <Select.Content>
                {#each documents as document (document.uuid)}
                  <Select.Item value={document.uuid} label={document.name}>{document.name}</Select.Item>
                {/each}
              </Select.Content>
            </Select.Root>
          </div>

          {#if loading_documents}
            <div class="flex items-center justify-center gap-2 rounded-lg border border-dashed p-8 text-sm text-muted-foreground">
              <LoaderCircle class="size-4 animate-spin" />Chargement des modèles…
            </div>
          {:else if documents.length === 0}
            <div class="rounded-lg border border-dashed p-8 text-center">
              <FileText class="mx-auto mb-2 size-7 text-muted-foreground" />
              <p class="text-sm font-medium">Aucun modèle PDF disponible</p>
              <p class="mt-1 text-xs text-muted-foreground">Créez d’abord un modèle dans la section Documents PDF.</p>
            </div>
          {/if}
        </div>
      {:else}
        <div class="space-y-4">
          <div class="rounded-lg bg-muted/50 px-3 py-2">
            <p class="text-sm font-medium">{selected_document?.name}</p>
            <p class="text-xs text-muted-foreground">Associez chaque variable PDF à un champ de la table et sélectionnez les relations multiples pour les listes imbriquées.</p>
          </div>
          <RecordProjectionMapper
            tableUuid={table_uuid}
            {mode}
            {allowConstants}
            configuration={mapping}
            onChange={handleMappingChange}
          />
        </div>
      {/if}
    </div>

    <Dialog.Footer class="flex-row items-center justify-between gap-2 border-t pt-4">
      <div>
        {#if stage === 2}
          <Button variant="outline" onclick={goBack} disabled={busy}>
            <ArrowLeft class="mr-2 size-4" />Retour
          </Button>
        {:else}
          <Dialog.Close><Button variant="outline">Annuler</Button></Dialog.Close>
        {/if}
      </div>
      <div class="flex items-center gap-2">
        {#if stage === 1}
          <Button onclick={choosePdf} disabled={!selected_pdf_uuid || busy}>
            {#if loading_document}<LoaderCircle class="mr-2 size-4 animate-spin" />{:else}<ArrowRight class="mr-2 size-4" />{/if}
            Continuer
          </Button>
        {:else}
          <Button onclick={saveMapping} disabled={busy}>
            {#if saving}<LoaderCircle class="mr-2 size-4 animate-spin" />{:else}<Save class="mr-2 size-4" />{/if}
            {mapping_uuid ? 'Enregistrer les modifications' : 'Créer le mapping'}
          </Button>
        {/if}
      </div>
    </Dialog.Footer>
  </Dialog.Content>
</Dialog.Root>
