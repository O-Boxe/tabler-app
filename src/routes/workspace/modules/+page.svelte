<script lang="ts">
	import { onMount } from 'svelte';
	import { AlertCircle, Eye, History, LoaderCircle, Package, RefreshCw, Upload } from '@lucide/svelte';
	import { get } from '#lib/api.js';
	import Button from '#lib/components/ui/button/button.svelte';
	import ModuleImportDialog from '#lib/registry/custom-tables/components/module-import-dialog.svelte';
	import ModuleImportHistoryDialog from '#lib/registry/custom-tables/components/module-import-history-dialog.svelte';

	type ImportSummary = { uuid: string; module_uuid: string; created_at: string };

	let importOpen = $state(false);
	let historyOpen = $state(false);
	let selectedImportUuid = $state('');
	let imports = $state<ImportSummary[]>([]);
	let loading = $state(false);
	let error = $state('');

	async function loadImports() {
		if (loading) return;
		loading = true;
		error = '';
		try {
			imports = await get('/modules/imports') as ImportSummary[];
		} catch (requestError) {
			error = requestError instanceof Error ? requestError.message : 'Impossible de charger les imports.';
		} finally {
			loading = false;
		}
	}

	onMount(loadImports);

	let wasImportOpen = false;
	$effect(() => {
		if (wasImportOpen && !importOpen) void loadImports();
		wasImportOpen = importOpen;
	});
</script>

<ModuleImportDialog bind:open={importOpen} />
<ModuleImportHistoryDialog bind:open={historyOpen} initialImportUuid={selectedImportUuid} />

<div class="flex w-full items-center justify-center p-3 pt-30">
	<div class="flex w-full max-w-4xl flex-col gap-6">
		<div class="flex flex-wrap items-center justify-between gap-4">
			<div class="flex items-center gap-2">
				<Package class="size-5" />
				<h1 class="text-xl font-semibold">Modules</h1>
			</div>
			<div class="flex items-center gap-2">
				<Button variant="outline" onclick={() => (historyOpen = true)}>
					<History class="mr-2 size-4" />
					Historique des imports
				</Button>
				<Button onclick={() => (importOpen = true)}>
					<Upload class="mr-2 size-4" />
					Importer un module
				</Button>
			</div>
		</div>

		<section class="space-y-3">
			<div class="flex items-center justify-between gap-3">
				<div>
					<h2 class="text-sm font-semibold">Imports récents</h2>
					<p class="text-xs text-muted-foreground">Consultez les derniers imports et leurs résultats.</p>
				</div>
				<Button variant="ghost" size="icon" disabled={loading} onclick={loadImports} aria-label="Actualiser les imports">
					{#if loading}<LoaderCircle class="size-4 animate-spin" />{:else}<RefreshCw class="size-4" />{/if}
				</Button>
			</div>

			{#if error}
				<div class="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
					<AlertCircle class="mt-0.5 size-4 shrink-0" />{error}
				</div>
			{:else if loading && imports.length === 0}
				<div class="flex items-center justify-center gap-2 rounded-xl border border-dashed p-8 text-sm text-muted-foreground">
					<LoaderCircle class="size-4 animate-spin" /> Chargement des imports…
				</div>
			{:else if imports.length === 0}
				<div class="rounded-xl border border-dashed p-8 text-center">
					<History class="mx-auto mb-2 size-6 text-muted-foreground" />
					<p class="text-sm font-medium">Aucun import enregistré</p>
					<p class="mt-1 text-xs text-muted-foreground">Les imports effectués apparaîtront ici.</p>
				</div>
			{:else}
				<div class="divide-y rounded-xl border">
					{#each imports as item (item.uuid)}
						<div class="flex flex-wrap items-center justify-between gap-3 p-3">
							<div class="min-w-0">
								<p class="truncate text-sm font-medium">Module {item.module_uuid}</p>
								<p class="mt-1 text-xs text-muted-foreground">{new Date(item.created_at).toLocaleString()}</p>
								<p class="mt-1 truncate font-mono text-[10px] text-muted-foreground">{item.uuid}</p>
							</div>
							<Button size="sm" variant="outline" onclick={() => { selectedImportUuid = item.uuid; historyOpen = true; }}>
								<Eye class="mr-2 size-3.5" />Voir les résultats
							</Button>
						</div>
					{/each}
				</div>
			{/if}
		</section>
	</div>
</div>
