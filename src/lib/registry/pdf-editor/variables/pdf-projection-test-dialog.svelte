<script lang="ts">
  import { toast } from 'svelte-sonner';
  import { api, get, post } from '#lib/api.js';
  import * as Dialog from '#lib/components/ui/dialog';
  import * as Select from '#lib/components/ui/select';
  import { Button } from '#lib/components/ui/button/index.js';
  import { LoaderCircle, FileText, ArrowLeft, ArrowRight, Eye, Check } from '@lucide/svelte';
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
    tableUuid,
    recordId,
    open = $bindable(false)
  }: {
    tableUuid: string;
    recordId: string | number;
    open?: boolean;
  } = $props();

  let documents = $state<PdfDocumentSummary[]>([]);
  let selectedDocumentUuid = $state('');
  let selectedDocument = $state<PdfDocument | null>(null);
  let projectionConfiguration = $state<ProjectionConfig>({});
  let resolvedProjection = $state<Record<string, unknown> | null>(null);
  let stage = $state<1 | 2 | 3>(1);
  let loadingDocuments = $state(false);
  let loadingDocument = $state(false);
  let resolvingProjection = $state(false);
  let generatingPdf = $state(false);

  const busy = $derived(
    loadingDocuments || loadingDocument || resolvingProjection || generatingPdf
  );

  function errorMessage(error: unknown): string {
    const value = error as {
      response?: { data?: { error?: string } };
      message?: string;
    };
    return value?.response?.data?.error ?? value?.message ?? 'Une erreur est survenue.';
  }

  async function loadDocuments() {
    loadingDocuments = true;
    try {
      documents = await get('/pdf/documents') as PdfDocumentSummary[];
    } catch (error) {
      toast.error('Impossible de charger les modèles PDF.', {
        description: errorMessage(error)
      });
    } finally {
      loadingDocuments = false;
    }
  }

  async function selectDocument() {
    if (!selectedDocumentUuid) return;
    loadingDocument = true;
    selectedDocument = null;
    resolvedProjection = null;

    try {
      const document = await get(`/pdf/documents/${selectedDocumentUuid}`) as PdfDocument;
      if (!document?.content) throw new Error('Le modèle PDF ne contient aucun document.');

      const repository = createPdfEditorRepository();
      repository.loadDocument(document.content);
      const expected = repository.getExpectedProjection();

      selectedDocument = document;
      projectionConfiguration = expected;
      stage = 2;
    } catch (error) {
      toast.error('Impossible de préparer ce modèle PDF.', {
        description: errorMessage(error)
      });
    } finally {
      loadingDocument = false;
    }
  }

  function handleConfigurationChange(configuration: ProjectionConfig) {
    projectionConfiguration = configuration;
  }

  async function resolveProjection() {
    if (!selectedDocument) return;
    resolvingProjection = true;
    try {
      resolvedProjection = await post(
        `/custom-tables/${tableUuid}/records/${recordId}/projection`,
        { configuration: projectionConfiguration }
      ) as Record<string, unknown>;
      stage = 3;
    } catch (error) {
      toast.error('Impossible de résoudre la projection.', {
        description: errorMessage(error)
      });
    } finally {
      resolvingProjection = false;
    }
  }

  async function generatePdf() {
    if (!selectedDocument || !resolvedProjection) return;

    // Ouvre la fenêtre pendant le geste utilisateur pour éviter le blocage des popups.
    const previewWindow = window.open('about:blank', '_blank');
    if (!previewWindow) {
      toast.error('Le navigateur a bloqué la fenêtre d’aperçu PDF.');
      return;
    }
    previewWindow.opener = null;

    generatingPdf = true;
    try {
      const repository = createPdfEditorRepository();
      repository.loadDocument(selectedDocument.content);
      const payload = repository.createPdfPayload(resolvedProjection);

      const response = await api.post('/pdf', payload, { responseType: 'blob' });
      const pdfBlob = response.data instanceof Blob
        ? response.data
        : new Blob([response.data], { type: 'application/pdf' });
      const url = URL.createObjectURL(pdfBlob);
      previewWindow.location.href = url;
      window.setTimeout(() => URL.revokeObjectURL(url), 5 * 60_000);
      open = false;
    } catch (error) {
      previewWindow.close();
      toast.error('Impossible de générer le PDF.', {
        description: errorMessage(error)
      });
    } finally {
      generatingPdf = false;
    }
  }

  function reset() {
    stage = 1;
    selectedDocumentUuid = '';
    selectedDocument = null;
    projectionConfiguration = {};
    resolvedProjection = null;
  }

  function goBack() {
    if (stage === 3) {
      resolvedProjection = null;
      stage = 2;
    } else if (stage === 2) {
      selectedDocument = null;
      projectionConfiguration = {};
      stage = 1;
    }
  }

  $effect(() => {
    if (open) {
      void loadDocuments();
    } else {
      reset();
    }
  });
</script>

<Dialog.Root bind:open>
  <Dialog.Content class="flex max-h-[90vh] w-[min(96vw,1000px)] max-w-5xl flex-col overflow-hidden">
    <Dialog.Header>
      <Dialog.Title class="flex items-center gap-2">
        <FileText class="size-5" />
        Tester une projection PDF
      </Dialog.Title>
      <Dialog.Description>
        Sélectionnez un modèle, associez ses variables aux champs de la table, puis générez le PDF pour cet enregistrement.
      </Dialog.Description>
    </Dialog.Header>

    <div class="flex items-center gap-2 border-b pb-4">
      {#each [{ id: 1, label: 'Choisir un PDF' }, { id: 2, label: 'Associer les champs' }, { id: 3, label: 'Résultat' }] as item}
        <div class="flex min-w-0 flex-1 items-center gap-2">
          <div class="flex size-7 shrink-0 items-center justify-center rounded-full border text-xs font-semibold"
            class:bg-primary={stage === item.id}
            class:text-primary-foreground={stage === item.id}
            class:border-primary={stage === item.id}
            class:bg-primary/10={stage > item.id}
            class:text-primary={stage > item.id}>
            {#if stage > item.id}<Check class="size-3.5" />{:else}{item.id}{/if}
          </div>
          <span class="truncate text-xs" class:font-semibold={stage === item.id} class:text-muted-foreground={stage !== item.id}>
            {item.label}
          </span>
        </div>
      {/each}
    </div>

    <div class="min-h-0 flex-1 overflow-y-auto py-4">
      {#if stage === 1}
        <div class="mx-auto max-w-2xl space-y-4">
          <div class="space-y-1.5">
            <label for="pdf-projection-document" class="text-sm font-medium">Modèle PDF</label>
            <Select.Root
              type="single"
              value={selectedDocumentUuid}
              items={documents.map((document) => ({ value: document.uuid, label: document.name }))}
              onValueChange={(value) => selectedDocumentUuid = value ?? ''}
            >
              <Select.Trigger id="pdf-projection-document" class="w-full">
                <Select.Value placeholder="Sélectionner un document PDF" />
              </Select.Trigger>
              <Select.Content>
                {#each documents as document (document.uuid)}
                  <Select.Item value={document.uuid} label={document.name}>{document.name}</Select.Item>
                {/each}
              </Select.Content>
            </Select.Root>
          </div>

          {#if loadingDocuments}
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
      {:else if stage === 2}
        <div class="space-y-4">
          <div class="rounded-lg bg-muted/50 px-3 py-2">
            <p class="text-sm font-medium">{selectedDocument?.name}</p>
            <p class="text-xs text-muted-foreground">Structure attendue par le modèle PDF</p>
          </div>
          <RecordProjectionMapper
            {tableUuid}
            configuration={projectionConfiguration}
            onChange={handleConfigurationChange}
          />
        </div>
      {:else}
        <div class="space-y-4">
          <div class="rounded-lg border bg-muted/30 p-4">
            <div class="flex items-center gap-2 text-sm font-medium">
              <Check class="size-4 text-emerald-600" />
              Projection résolue
            </div>
            <p class="mt-1 text-xs text-muted-foreground">
              Les données de l’enregistrement ont été récupérées et correspondent à la structure du modèle « {selectedDocument?.name} ».
            </p>
          </div>
          <div class="overflow-hidden rounded-lg border">
            <div class="border-b bg-muted/50 px-3 py-2 text-xs font-medium">Données retournées</div>
            <pre class="max-h-[40vh] overflow-auto p-3 text-xs">{JSON.stringify(resolvedProjection, null, 2)}</pre>
          </div>
        </div>
      {/if}
    </div>

    <Dialog.Footer class="flex-row items-center justify-between gap-2 border-t pt-4">
      <div>
        {#if stage > 1}
          <Button variant="outline" onclick={goBack} disabled={busy}>
            <ArrowLeft class="mr-2 size-4" />Retour
          </Button>
        {:else}
          <Dialog.Close><Button variant="outline">Annuler</Button></Dialog.Close>
        {/if}
      </div>
      <div class="flex items-center gap-2">
        {#if stage === 1}
          <Button onclick={selectDocument} disabled={!selectedDocumentUuid || busy}>
            {#if loadingDocument}<LoaderCircle class="mr-2 size-4 animate-spin" />{:else}<ArrowRight class="mr-2 size-4" />{/if}
            Continuer
          </Button>
        {:else if stage === 2}
          <Button onclick={resolveProjection} disabled={busy}>
            {#if resolvingProjection}<LoaderCircle class="mr-2 size-4 animate-spin" />{:else}<ArrowRight class="mr-2 size-4" />{/if}
            Résoudre la projection
          </Button>
        {:else}
          <Button onclick={generatePdf} disabled={busy}>
            {#if generatingPdf}<LoaderCircle class="mr-2 size-4 animate-spin" />{:else}<Eye class="mr-2 size-4" />{/if}
            Générer le PDF
          </Button>
        {/if}
      </div>
    </Dialog.Footer>
  </Dialog.Content>
</Dialog.Root>
