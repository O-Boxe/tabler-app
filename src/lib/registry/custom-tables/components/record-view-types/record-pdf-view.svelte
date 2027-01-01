<script lang="ts">
  import { api, get, post } from '#lib/api.js';
  import { Button } from '#lib/components/ui/button/index.js';
  import { FileText, LoaderCircle, Printer } from '@lucide/svelte';
  import { toast } from 'svelte-sonner';
  import { onDestroy } from 'svelte';
  import { createPdfEditorRepository } from '../../../pdf-editor/pdf-editor-repository.svelte';
  import type { RecordViewTabProps } from '../record-view-type-registry';

  type PdfDocument = {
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
  };

  let { tableUuid, recordId, mapping, pdfUuid, pdfName }: RecordViewTabProps = $props();
  let generating = $state(false);
  let pdfUrl = $state<string | null>(null);
  const selectedMapping = $derived(mapping as ProjectionMapping | undefined);

  function getErrorMessage(error: unknown): string {
    const value = error as { response?: { data?: { error?: string; message?: string } }; message?: string };
    return value?.response?.data?.error ?? value?.response?.data?.message ?? value?.message ?? 'Une erreur est survenue.';
  }

  onDestroy(() => {
    if (pdfUrl) URL.revokeObjectURL(pdfUrl);
  });

  function downloadPdf() {
    if (!pdfUrl) return;
    const anchor = document.createElement('a');
    anchor.href = pdfUrl;
    const safeName = (pdfName ?? 'document').replace(/[\\/:*?\"<>|]+/g, '-').trim() || 'document';
    anchor.download = `${safeName}.pdf`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  }

  async function generatePdf() {
    if (!selectedMapping || !pdfUuid || generating) return;
    generating = true;
    try {
      const document = await get(`/pdf/documents/${encodeURIComponent(pdfUuid)}`) as PdfDocument;
      if (!document?.content) throw new Error('Le modèle PDF associé est vide ou introuvable.');
      const projection = await post(
        `/custom-tables/${encodeURIComponent(tableUuid)}/records/${encodeURIComponent(String(recordId))}/projection`,
        { configuration: selectedMapping.mapping }
      ) as Record<string, unknown>;
      const repository = createPdfEditorRepository();
      repository.loadDocument(document.content);
      const payload = repository.createPdfPayload(projection);
      const response = await api.post('/pdf', payload, { responseType: 'blob' });
      const blob = response.data instanceof Blob ? response.data : new Blob([response.data], { type: 'application/pdf' });
      const nextUrl = URL.createObjectURL(blob);
      if (pdfUrl) URL.revokeObjectURL(pdfUrl);
      pdfUrl = nextUrl;
    } catch (error) {
      toast.error('Impossible de générer le PDF.', { description: getErrorMessage(error) });
    } finally { generating = false; }
  }
</script>

<div class="space-y-4">
  <div class="flex items-start gap-3 rounded-lg border bg-card p-4">
    <div class="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"><FileText class="size-5" /></div>
    <div class="min-w-0">
      <p class="text-sm font-medium">Générer un document PDF</p>
      <p class="mt-1 text-xs text-muted-foreground">Le modèle et son profil de mapping sont associés à cet onglet.</p>
    </div>
  </div>
  {#if !selectedMapping || !pdfUuid}
    <div class="rounded-lg border border-dashed p-8 text-center">
      <FileText class="mx-auto mb-2 size-7 text-muted-foreground" />
      <p class="text-sm font-medium">Profil PDF indisponible</p>
      <p class="mt-1 text-xs text-muted-foreground">Le mapping ou le modèle associé n’est plus disponible.</p>
    </div>
  {:else}
    <div class="flex items-center justify-between gap-3 rounded-lg border p-3">
      <div class="min-w-0"><p class="text-sm font-medium">{pdfName ?? 'Document PDF'}</p><p class="text-xs text-muted-foreground">Profil de mapping associé à cet onglet</p></div>
      <div class="flex shrink-0 items-center gap-2">
        {#if pdfUrl}
          <Button variant="outline" onclick={downloadPdf}><FileText class="mr-2 size-4" />Télécharger</Button>
        {/if}
        <Button onclick={generatePdf} disabled={generating}>
          {#if generating}<LoaderCircle class="mr-2 size-4 animate-spin" />Génération…{:else}<Printer class="mr-2 size-4" />{pdfUrl ? 'Régénérer' : 'Générer le PDF'}{/if}
        </Button>
      </div>
    </div>
    {#if pdfUrl}
      <div class="min-h-[32rem] flex-1 overflow-hidden rounded-lg border bg-muted/30">
        <iframe src={pdfUrl} title={`Aperçu PDF — ${pdfName ?? 'Document'}`} class="h-[min(75vh,60rem)] min-h-[32rem] w-full" />
      </div>
    {:else}
      <div class="flex min-h-64 flex-col items-center justify-center rounded-lg border border-dashed p-8 text-center">
        <FileText class="mb-2 size-8 text-muted-foreground" />
        <p class="text-sm font-medium">Aucun aperçu disponible</p>
        <p class="mt-1 text-xs text-muted-foreground">Générez le document pour afficher son aperçu ici.</p>
      </div>
    {/if}
  {/if}
</div>
