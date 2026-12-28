<script lang="ts">
  import { api, get, post } from '#lib/api.js';
  import { Button } from '#lib/components/ui/button/index.js';
  import * as Select from '#lib/components/ui/select';
  import { FileText, LoaderCircle, Printer } from '@lucide/svelte';
  import { toast } from 'svelte-sonner';
  import { createPdfEditorRepository } from '../../../pdf-editor/pdf-editor-repository.svelte';
  import type { RecordViewTypeProps } from '../record-view-type-registry';

  type PdfDocumentSummary = {
    uuid: string;
    name: string;
  };

  type PdfDocument = PdfDocumentSummary & {
    content: {
      type: string;
      props?: Record<string, unknown>;
      variables?: unknown[];
      children?: PdfDocument['content'][];
    };
  };

  type ProjectionMapping = {
    uuid: string;
    table_uuid: string;
    pdf_uuid: string;
    mapping: Record<string, unknown> | unknown[];
    updated_at: string;
  };

  let { tableUuid, recordId }: RecordViewTypeProps = $props();

  let mappings = $state<ProjectionMapping[]>([]);
  let documents = $state<PdfDocumentSummary[]>([]);
  let selectedMappingUuid = $state('');
  let loading = $state(false);
  let generating = $state(false);

  const documentByUuid = $derived(new Map(documents.map((document) => [document.uuid, document])));
  const selectedMapping = $derived(mappings.find((mapping) => mapping.uuid === selectedMappingUuid));
  const selectedDocument = $derived(
    selectedMapping ? documentByUuid.get(selectedMapping.pdf_uuid) : undefined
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

  $effect(() => {
    const currentTableUuid = tableUuid;
    let cancelled = false;

    loading = true;
    mappings = [];
    documents = [];
    selectedMappingUuid = '';

    Promise.all([
      get(`/pdf/projection-mappings?table_uuid=${encodeURIComponent(currentTableUuid)}`) as Promise<ProjectionMapping[]>,
      get('/pdf/documents') as Promise<PdfDocumentSummary[]>
    ])
      .then(([mappingRows, pdfDocuments]) => {
        if (cancelled) return;
        mappings = mappingRows.filter((mapping) => mapping.table_uuid === currentTableUuid);
        documents = pdfDocuments;
        if (mappings.length === 1) selectedMappingUuid = mappings[0].uuid;
      })
      .catch((error) => {
        if (!cancelled) {
          toast.error('Impossible de charger les profils PDF.', {
            description: getErrorMessage(error)
          });
        }
      })
      .finally(() => {
        if (!cancelled) loading = false;
      });

    return () => {
      cancelled = true;
    };
  });

  async function generatePdf() {
    if (!selectedMapping || !selectedDocument || generating) return;

    // Ouvrir la fenêtre pendant le clic utilisateur évite le blocage des popups.
    const previewWindow = window.open('about:blank', '_blank');
    if (!previewWindow) {
      toast.error('Le navigateur a bloqué la fenêtre d’aperçu PDF.');
      return;
    }
    previewWindow.opener = null;

    generating = true;
    try {
      const document = await get(`/pdf/documents/${encodeURIComponent(selectedMapping.pdf_uuid)}`) as PdfDocument;
      if (!document?.content) throw new Error('Le modèle PDF associé est vide ou introuvable.');

      const projection = await post(
        `/custom-tables/${encodeURIComponent(tableUuid)}/records/${encodeURIComponent(String(recordId))}/projection`,
        { configuration: selectedMapping.mapping }
      ) as Record<string, unknown>;

      const repository = createPdfEditorRepository();
      repository.loadDocument(document.content);
      const payload = repository.createPdfPayload(projection);
      const response = await api.post('/pdf', payload, { responseType: 'blob' });
      const blob = response.data instanceof Blob
        ? response.data
        : new Blob([response.data], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      previewWindow.location.href = url;
      window.setTimeout(() => URL.revokeObjectURL(url), 5 * 60_000);
    } catch (error) {
      previewWindow.close();
      toast.error('Impossible de générer le PDF.', {
        description: getErrorMessage(error)
      });
    } finally {
      generating = false;
    }
  }
</script>

<div class="space-y-4">
  <div class="flex items-start gap-3 rounded-lg border bg-card p-4">
    <div class="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
      <FileText class="size-5" />
    </div>
    <div class="min-w-0">
      <p class="text-sm font-medium">Générer un document PDF</p>
      <p class="mt-1 text-xs text-muted-foreground">
        Sélectionnez un profil de mapping enregistré pour remplir le modèle avec les données de cet enregistrement.
      </p>
    </div>
  </div>

  {#if loading}
    <div class="flex items-center justify-center gap-2 rounded-lg border border-dashed p-10 text-sm text-muted-foreground">
      <LoaderCircle class="size-4 animate-spin" />Chargement des profils PDF…
    </div>
  {:else if mappings.length === 0}
    <div class="rounded-lg border border-dashed p-8 text-center">
      <FileText class="mx-auto mb-2 size-7 text-muted-foreground" />
      <p class="text-sm font-medium">Aucun profil de mapping disponible</p>
      <p class="mt-1 text-xs text-muted-foreground">
        Créez d’abord un profil dans la gestion des mappings PDF de cette table.
      </p>
    </div>
  {:else}
    <div class="max-w-xl space-y-2">
      <label for="record-pdf-mapping" class="text-sm font-medium">Profil de mapping</label>
      <Select.Root
        type="single"
        value={selectedMappingUuid}
        items={mappings.map((mapping, index) => {
          const pdfName = documentByUuid.get(mapping.pdf_uuid)?.name ?? 'Modèle PDF indisponible';
          const sameDocumentCount = mappings.filter((item) => item.pdf_uuid === mapping.pdf_uuid).length;
          return {
            value: mapping.uuid,
            label: sameDocumentCount > 1 ? `${pdfName} · Profil ${index + 1}` : pdfName
          };
        })}
        onValueChange={(value) => selectedMappingUuid = value ?? ''}
      >
        <Select.Trigger id="record-pdf-mapping" class="w-full">
          <Select.Value placeholder="Sélectionner un profil PDF" />
        </Select.Trigger>
        <Select.Content>
          {#each mappings as mapping, index (mapping.uuid)}
            {@const pdfName = documentByUuid.get(mapping.pdf_uuid)?.name ?? 'Modèle PDF indisponible'}
            {@const sameDocumentCount = mappings.filter((item) => item.pdf_uuid === mapping.pdf_uuid).length}
            <Select.Item value={mapping.uuid} label={sameDocumentCount > 1 ? `${pdfName} · Profil ${index + 1}` : pdfName}>
              <span class="flex flex-col">
                <span>{pdfName}</span>
                {#if sameDocumentCount > 1}
                  <span class="text-xs text-muted-foreground">Profil {index + 1}</span>
                {/if}
              </span>
            </Select.Item>
          {/each}
        </Select.Content>
      </Select.Root>
      {#if selectedMapping && !selectedDocument}
        <p class="text-xs text-destructive">Le modèle PDF associé à ce profil n’existe plus.</p>
      {/if}
    </div>

    <div class="flex justify-end border-t pt-4">
      <Button onclick={generatePdf} disabled={!selectedMapping || !selectedDocument || generating}>
        {#if generating}
          <LoaderCircle class="mr-2 size-4 animate-spin" />
          Génération…
        {:else}
          <Printer class="mr-2 size-4" />
          Générer le PDF
        {/if}
      </Button>
    </div>
  {/if}
</div>
