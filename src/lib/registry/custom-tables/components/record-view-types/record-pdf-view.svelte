<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { api, get, post } from '#lib/api.js';
  import { Button } from '#lib/components/ui/button/index.js';
  import { Download, LoaderCircle, Minus, Plus, ChevronLeft, ChevronRight, FileText, RefreshCw } from '@lucide/svelte';
  import { toast } from 'svelte-sonner';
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
  let pdfDocument = $state<any>(null);
  let pageNumber = $state(1);
  let pageCount = $state(0);
  let zoom = $state(1);
  let canvasElement: HTMLCanvasElement;
  let viewerElement: HTMLDivElement;
  let rendering = false;
  let renderTask: any = null;
  let resizeObserver: ResizeObserver | undefined;
  const selectedMapping = $derived(mapping as ProjectionMapping | undefined);

  function getErrorMessage(error: unknown): string {
    const value = error as { response?: { data?: { error?: string; message?: string } }; message?: string };
    return value?.response?.data?.error ?? value?.response?.data?.message ?? value?.message ?? 'Une erreur est survenue.';
  }

  async function loadPdfJs() {
    const moduleUrl = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/pdf.min.mjs';
    const pdfjs = await import(/* @vite-ignore */ moduleUrl) as any;
    pdfjs.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.10.38/pdf.worker.min.mjs';
    return pdfjs;
  }

  async function renderPage() {
    if (!pdfDocument || !canvasElement || !viewerElement || rendering) return;
    rendering = true;
    try {
      if (renderTask) {
        try { renderTask.cancel(); } catch { /* previous render already finished */ }
      }
      const page = await pdfDocument.getPage(pageNumber);
      const baseViewport = page.getViewport({ scale: 1 });
      const availableWidth = Math.max(240, viewerElement.clientWidth - 32);
      const fitScale = availableWidth / baseViewport.width;
      const viewport = page.getViewport({ scale: Math.min(4, Math.max(0.1, fitScale * zoom)) });
      const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
      const canvas = canvasElement;
      canvas.width = Math.floor(viewport.width * pixelRatio);
      canvas.height = Math.floor(viewport.height * pixelRatio);
      canvas.style.width = `${viewport.width}px`;
      canvas.style.height = `${viewport.height}px`;
      const context = canvas.getContext('2d');
      if (!context) return;
      renderTask = page.render({ canvasContext: context, viewport, transform: pixelRatio === 1 ? null : [pixelRatio, 0, 0, pixelRatio, 0, 0] });
      await renderTask.promise;
    } catch (error) {
      if ((error as Error)?.name !== 'RenderingCancelledException') {
        toast.error('Impossible d’afficher cette page PDF.', { description: getErrorMessage(error) });
      }
    } finally {
      rendering = false;
      renderTask = null;
    }
  }

  async function generatePdf() {
    if (!selectedMapping || !pdfUuid || generating) return;
    generating = true;
    pdfDocument = null;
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
      const pdfjs = await loadPdfJs();
      pdfDocument = await pdfjs.getDocument({ url: nextUrl }).promise;
      pageCount = pdfDocument.numPages;
      pageNumber = 1;
      await renderPage();
    } catch (error) {
      toast.error('Impossible de générer le PDF.', { description: getErrorMessage(error) });
    } finally {
      generating = false;
    }
  }

  function downloadPdf() {
    if (!pdfUrl) return;
    const anchor = document.createElement('a');
    anchor.href = pdfUrl;
    const safeName = (pdfName ?? 'document').replace(/[\\/:*?"<>|]+/g, '-').trim() || 'document';
    anchor.download = `${safeName}.pdf`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  }

  function changePage(next: number) {
    if (next < 1 || next > pageCount) return;
    pageNumber = next;
    void renderPage();
  }

  function changeZoom(delta: number) {
    zoom = Math.min(2.5, Math.max(0.6, Number((zoom + delta).toFixed(2))));
    void renderPage();
  }

  onMount(() => {
    if (viewerElement) {
      resizeObserver = new ResizeObserver(() => void renderPage());
      resizeObserver.observe(viewerElement);
    }
    void generatePdf();
  });

  onDestroy(() => {
    resizeObserver?.disconnect();
    try { renderTask?.cancel(); } catch { /* no active render */ }
    pdfDocument?.destroy?.();
    if (pdfUrl) URL.revokeObjectURL(pdfUrl);
  });
</script>

<div class="flex h-full min-h-0 flex-col gap-3">
  <div class="sticky top-0 z-20 flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-lg border bg-card p-3 shadow-sm">
    <div class="flex min-w-0 items-center gap-2">
      <div class="flex size-9 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary"><FileText class="size-4" /></div>
      <div class="min-w-0">
        <p class="truncate text-sm font-medium">{pdfName ?? 'Document PDF'}</p>
        <p class="text-xs text-muted-foreground">{generating ? 'Génération du document…' : pageCount ? `Page ${pageNumber} sur ${pageCount}` : 'Aperçu du document'}</p>
      </div>
    </div>
    <div class="flex shrink-0 flex-wrap items-center justify-end gap-1">
      <Button variant="outline" size="icon-sm" aria-label="Page précédente" disabled={!pdfDocument || pageNumber <= 1} onclick={() => changePage(pageNumber - 1)}><ChevronLeft class="size-4" /></Button>
      <span class="min-w-14 text-center text-xs tabular-nums text-muted-foreground">{pageCount ? `${pageNumber} / ${pageCount}` : '—'}</span>
      <Button variant="outline" size="icon-sm" aria-label="Page suivante" disabled={!pdfDocument || pageNumber >= pageCount} onclick={() => changePage(pageNumber + 1)}><ChevronRight class="size-4" /></Button>
      <div class="mx-1 h-6 w-px bg-border"></div>
      <Button variant="outline" size="icon-sm" aria-label="Diminuer le zoom" disabled={!pdfDocument || zoom <= 0.6} onclick={() => changeZoom(-0.2)}><Minus class="size-4" /></Button>
      <span class="w-12 text-center text-xs tabular-nums text-muted-foreground">{Math.round(zoom * 100)}%</span>
      <Button variant="outline" size="icon-sm" aria-label="Augmenter le zoom" disabled={!pdfDocument || zoom >= 2.5} onclick={() => changeZoom(0.2)}><Plus class="size-4" /></Button>
      <Button variant="outline" size="icon-sm" aria-label="Télécharger le PDF" disabled={!pdfUrl} onclick={downloadPdf}><Download class="size-4" /></Button>
      <Button variant="outline" size="icon-sm" aria-label="Régénérer le PDF" disabled={generating} onclick={generatePdf}><RefreshCw class="size-4 {generating ? "animate-spin" : ""}" /></Button>
    </div>
  </div>

  <div bind:this={viewerElement} class="min-h-0 flex-1 overflow-auto rounded-lg border bg-muted/50 p-3 sm:p-5">
    {#if generating && !pdfDocument}
      <div class="flex min-h-64 flex-col items-center justify-center gap-3 text-sm text-muted-foreground">
        <LoaderCircle class="size-6 animate-spin" />
        Préparation de l’aperçu PDF…
      </div>
    {:else if pdfDocument}
      <div class="flex min-w-full w-max justify-center">
        <canvas bind:this={canvasElement} class="block max-w-none shrink-0 rounded-sm bg-white shadow-md" />
      </div>
    {:else}
      <div class="flex min-h-64 flex-col items-center justify-center gap-2 text-center">
        <FileText class="size-8 text-muted-foreground" />
        <p class="text-sm font-medium">Aperçu indisponible</p>
        <p class="text-xs text-muted-foreground">Le document n’a pas pu être généré.</p>
        <Button size="sm" variant="outline" onclick={generatePdf} disabled={generating}>Réessayer</Button>
      </div>
    {/if}
  </div>

</div>
