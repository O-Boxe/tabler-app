<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import {
		FileText,
		Plus,
		Search,
		Trash2,
		Pencil,
		LoaderCircle,
		RefreshCw,
		FileTextSparkles
	} from '@lucide/svelte';
	import { toast } from 'svelte-sonner';
	import { del, get } from '#lib/api.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import * as AlertDialog from '#lib/components/ui/alert-dialog/index.js';

	type PdfDocument = {
		uuid: string;
		name: string;
		content: unknown;
		created_at: string;
		updated_at: string;
	};

	let documents = $state<PdfDocument[]>([]);
	let loading = $state(true);
	let search = $state('');
	let deleting = $state<PdfDocument | null>(null);
	let deleteOpen = $state(false);
	let deletingDocument = $state(false);

	const filteredDocuments = $derived(
		documents.filter((document) =>
			document.name.toLowerCase().includes(search.trim().toLowerCase())
		)
	);

	function errorMessage(error: any) {
		return error?.response?.data?.error ?? error?.message ?? 'Une erreur est survenue.';
	}

	async function loadDocuments() {
		loading = true;
		try {
			documents = (await get('/pdf/documents')) as PdfDocument[];
		} catch (error) {
			toast.error('Impossible de charger les documents PDF.', { description: errorMessage(error) });
		} finally {
			loading = false;
		}
	}

	onMount(loadDocuments);

	function requestDelete(document: PdfDocument) {
		deleting = document;
		deleteOpen = true;
	}

	async function deleteDocument() {
		if (!deleting) return;
		deletingDocument = true;
		try {
			await del(`/pdf/documents/${deleting.uuid}`);
			documents = documents.filter((item) => item.uuid !== deleting?.uuid);
			toast.success('Document supprimé');
			deleteOpen = false;
			deleting = null;
		} catch (error) {
			toast.error('Impossible de supprimer le document.', { description: errorMessage(error) });
		} finally {
			deletingDocument = false;
		}
	}

	function formatDate(value: string) {
		return new Date(value).toLocaleDateString(undefined, {
			day: '2-digit',
			month: 'short',
			year: 'numeric',
			hour: '2-digit',
			minute: '2-digit'
		});
	}
</script>

<AlertDialog.Root bind:open={deleteOpen}>
	<AlertDialog.Content>
		<AlertDialog.Header>
			<AlertDialog.Title>Supprimer ce document ?</AlertDialog.Title>
			<AlertDialog.Description>
				Le document « {deleting?.name ?? ''} » sera définitivement supprimé.
			</AlertDialog.Description>
		</AlertDialog.Header>
		<AlertDialog.Footer>
			<AlertDialog.Cancel disabled={deletingDocument}>Annuler</AlertDialog.Cancel>
			<AlertDialog.Action
				onclick={(event) => {
					event.preventDefault();
					void deleteDocument();
				}}
				disabled={deletingDocument}
			>
				{deletingDocument ? 'Suppression…' : 'Supprimer'}
			</AlertDialog.Action>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>

<div class="mx-auto flex w-full max-w-6xl flex-col gap-6 px-6 pt-20 sm:pt-30 lg:px-10">
	<div class="flex flex-wrap items-center justify-between gap-4">
		<div class="flex items-center gap-3">
			<div>
				<div class="flex items-center gap-2">
					<FileTextSparkles class="size-5 text-teal-500" />
					<h1 class="text-2xl font-semibold tracking-tight">Documents PDF</h1>
				</div>
				<p class="text-sm text-muted-foreground">Créez et gérez vos modèles de documents.</p>
			</div>
		</div>
		<Button onclick={() => goto('/workspace/pdf/new')}>
			<Plus class="mr-2 size-4" />Nouveau document
		</Button>
	</div>

	<div class="flex flex-wrap items-center gap-2">
		<div class="relative min-w-[220px] flex-1">
			<Search class="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
			<Input class="pl-9" bind:value={search} placeholder="Rechercher un document…" />
		</div>
		<Button
			variant="outline"
			size="icon"
			onclick={loadDocuments}
			disabled={loading}
			aria-label="Actualiser"
		>
			{#if loading}<LoaderCircle class="size-4 animate-spin" />{:else}<RefreshCw
					class="size-4"
				/>{/if}
		</Button>
	</div>

	{#if loading && documents.length === 0}
		<div
			class="flex items-center justify-center gap-2 rounded-xl border border-dashed p-12 text-sm text-muted-foreground"
		>
			<LoaderCircle class="size-4 animate-spin" />Chargement des documents…
		</div>
	{:else if filteredDocuments.length === 0}
		<div class="rounded-xl border border-dashed px-6 py-14 text-center">
			<FileText class="mx-auto mb-3 size-8 text-muted-foreground" />
			<p class="font-medium">{search ? 'Aucun résultat' : 'Aucun document PDF'}</p>
			<p class="mt-1 text-sm text-muted-foreground">
				{search
					? 'Essayez avec un autre terme.'
					: 'Commencez par créer votre premier modèle de document.'}
			</p>
			{#if !search}
				<Button class="mt-4" variant="outline" onclick={() => goto('/workspace/pdf/new')}>
					<Plus class="mr-2 size-4" />Créer un document
				</Button>
			{/if}
		</div>
	{:else}
		<div class="flex flex-col w-full gap-y-2">
			{#each filteredDocuments as document (document.uuid)}
				<Card.Root class="group w-full p-1 rounded-lg">
					<Card.Header class="p-0!">
						<div class="flex items-center justify-between gap-3">
							<div class="flex items-center gap-x-3">
								<div class="flex size-9 items-center justify-center rounded-md bg-muted">
									<FileText class="size-5 text-muted-foreground" />
								</div>
								<p>{document.name}</p>
							</div>
                            <p>Modifié le {formatDate(document.updated_at)}</p>
							<div
								class="flex items-center gap-1 opacity-70 transition-opacity group-hover:opacity-100"
							>
								<Button
									size="icon"
									variant="ghost"
									onclick={() => goto(`/workspace/pdf/${document.uuid}`)}
									aria-label="Modifier"
								>
									<Pencil class="size-4" />
								</Button>
								<Button
									size="icon"
									variant="ghost"
									class="text-destructive hover:text-destructive"
									onclick={() => requestDelete(document)}
									aria-label="Supprimer"
								>
									<Trash2 class="size-4" />
								</Button>
							</div>
						</div>
					</Card.Header>
				</Card.Root>
			{/each}
		</div>
	{/if}
</div>
