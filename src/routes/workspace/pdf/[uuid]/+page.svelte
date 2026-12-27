<script lang="ts">
	import { onMount } from 'svelte';
	import { get } from '#lib/api.js';
	import { toast } from 'svelte-sonner';
	import { LoaderCircle } from '@lucide/svelte';
	import { PdfEditor } from '#lib/registry/pdf-editor/components';

	type PdfDocument = {
		uuid: string;
		name: string;
		content: { type: string; props?: Record<string, unknown>; variables?: unknown[]; children?: unknown[] };
	};

	let { params } = $props<{ params: { uuid: string } }>();
	let document = $state<PdfDocument | null>(null);
	let loading = $state(true);

	onMount(async () => {
		try {
			document = await get(`/pdf/documents/${params.uuid}`) as PdfDocument;
		} catch (error: any) {
			toast.error('Impossible de charger le document.', {
				description: error?.response?.data?.error ?? error?.message ?? 'Une erreur est survenue.'
			});
		} finally {
			loading = false;
		}
	});
</script>

{#if loading}
	<div class="flex min-h-[60vh] items-center justify-center gap-2 text-sm text-muted-foreground">
		<LoaderCircle class="size-4 animate-spin" />Chargement du document…
	</div>
{:else if document}
	<PdfEditor documentId={document.uuid} initialName={document.name} initialDocument={document.content} />
{:else}
	<div class="flex min-h-[60vh] flex-col items-center justify-center gap-3">
		<p class="text-sm text-muted-foreground">Ce document est introuvable.</p>
		<a class="text-sm underline" href="/workspace/pdf">Retour aux documents</a>
	</div>
{/if}
