<script lang="ts">
	import { AlertCircle, CheckCircle2, CircleX, LoaderCircle } from '@lucide/svelte';
	import { get } from '#lib/api.js';
	import Button from '#lib/components/ui/button/button.svelte';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import ModuleImportTablePreviewCard from './module-import-table-preview-card.svelte';

	type ImportSummary = { uuid: string; module_uuid: string; created_at: string };
	type ImportOperation = {
		operation_index: number;
		operation: string;
		action: 'create' | 'update' | 'unchanged' | 'ignored';
		success: boolean;
		error: string | null;
	};
	type ImportResult = {
		import_uuid?: string;
		success: boolean;
		preview: {
			module_uuid: string;
			tables: {
				original_table_uuid: string;
				target_table_uuid: string | null;
				plural_name: string;
				action: 'create' | 'update' | 'unchanged' | 'ignored';
				fields: { original_field_uuid: string; target_field_uuid: string | null; name: string; action: 'create' | 'update' | 'unchanged' | 'ignored' }[];
				records: { create: number; update: number; unchanged: number; ignored: number };
			}[];
		};
		operations: ImportOperation[];
	};
	type ImportDetail = ImportSummary & { result: ImportResult };

	let { open = $bindable(false), initialImportUuid = '' }: { open?: boolean; initialImportUuid?: string } = $props();
	let imports = $state<ImportSummary[]>([]);
	let selectedUuid = $state('');
	let detail = $state<ImportDetail | null>(null);
	let loadingList = $state(false);
	let loadingDetail = $state(false);
	let error = $state('');

	const actionLabel = { create: 'Création', update: 'Modification', unchanged: 'Identique', ignored: 'Ignoré' };

	async function loadImports() {
		loadingList = true;
		error = '';
		try {
			imports = await get('/modules/imports') as ImportSummary[];
		} catch (requestError) {
			error = requestError instanceof Error ? requestError.message : 'Impossible de charger les imports.';
		} finally {
			loadingList = false;
		}
	}

	async function openImport(item: ImportSummary) {
		selectedUuid = item.uuid;
		detail = null;
		loadingDetail = true;
		error = '';
		try {
			detail = await get(`/modules/imports/${item.uuid}`) as ImportDetail;
		} catch (requestError) {
			error = requestError instanceof Error ? requestError.message : 'Impossible de charger le résultat de cet import.';
		} finally {
			loadingDetail = false;
		}
	}

	function close() {
		open = false;
		selectedUuid = '';
		detail = null;
		error = '';
	}

	$effect(() => {
		if (open) {
			void (async () => {
				await loadImports();
				if (initialImportUuid) {
					const item = imports.find((entry) => entry.uuid === initialImportUuid);
					if (item) await openImport(item);
				}
			})();
		} else {
			selectedUuid = '';
			detail = null;
			error = '';
		}
	});
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="flex max-h-[88vh] w-full flex-col overflow-hidden sm:max-w-4xl">
		<Dialog.Header>
			<Dialog.Title>Historique des imports</Dialog.Title>
			<Dialog.Description>Consultez les imports enregistrés et le détail des opérations exécutées.</Dialog.Description>
		</Dialog.Header>

		<div class="min-h-0 flex-1 overflow-y-auto py-2">
			{#if selectedUuid}
				<div class="mb-3 flex items-center justify-between gap-2">
					<Button size="sm" variant="outline" onclick={() => { selectedUuid = ''; detail = null; error = ''; }}>Retour à la liste</Button>
					{#if detail}<span class="truncate font-mono text-[10px] text-muted-foreground">{detail.uuid}</span>{/if}
				</div>
				{#if loadingDetail}
					<div class="flex items-center justify-center gap-2 p-10 text-sm text-muted-foreground"><LoaderCircle class="size-4 animate-spin" />Chargement du résultat…</div>
				{:else if error}
					<div class="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"><AlertCircle class="size-4 shrink-0" />{error}</div>
				{:else if detail}
					<div class="mb-4 rounded-lg border p-3">
						<p class="text-sm font-semibold">Module {detail.module_uuid}</p>
						<p class="mt-1 text-xs text-muted-foreground">Importé le {new Date(detail.created_at).toLocaleString()}</p>
						<div class="mt-3 flex flex-wrap gap-2 text-xs">
							<span class="rounded-md bg-muted px-2 py-1">{detail.result.preview.tables.length} tables</span>
							<span class="rounded-md bg-muted px-2 py-1">{detail.result.operations.length} opérations</span>
							<span class="rounded-md px-2 py-1 {detail.result.success ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400' : 'bg-destructive/10 text-destructive'}">{detail.result.success ? 'Import réussi' : 'Import avec erreurs'}</span>
						</div>
					</div>

					<div class="space-y-3">
						<h3 class="text-sm font-semibold">Résultat par table</h3>
						{#each detail.result.preview.tables as table (table.original_table_uuid)}
							<ModuleImportTablePreviewCard {table} />
						{/each}
					</div>

					<div class="mt-5 space-y-2">
						<h3 class="text-sm font-semibold">Détail des opérations</h3>
						{#each detail.result.operations as operation (operation.operation_index)}
							<div class="rounded-lg border p-3">
								<div class="flex flex-wrap items-center gap-2">
									<span class="text-xs font-semibold">#{operation.operation_index}</span>
									<span class="min-w-0 flex-1 text-xs">{operation.operation.replaceAll('_', ' ')}</span>
									<span class="rounded-md bg-muted px-2 py-1 text-[10px]">{actionLabel[operation.action]}</span>
									{#if operation.success}<CheckCircle2 class="size-4 text-emerald-600" />{:else}<CircleX class="size-4 text-destructive" />{/if}
								</div>
								{#if operation.error}<p class="mt-2 text-xs text-destructive">{operation.error}</p>{/if}
							</div>
						{/each}
					</div>
				{/if}
			{:else}
				{#if error}
					<div class="mb-3 flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"><AlertCircle class="size-4 shrink-0" />{error}</div>
				{/if}
				{#if loadingList}
					<div class="flex items-center justify-center gap-2 p-10 text-sm text-muted-foreground"><LoaderCircle class="size-4 animate-spin" />Chargement des imports…</div>
				{:else if imports.length === 0}
					<p class="rounded-lg border border-dashed p-8 text-center text-sm text-muted-foreground">Aucun import enregistré.</p>
				{:else}
					<div class="divide-y rounded-lg border">
						{#each imports as item (item.uuid)}
							<button type="button" class="flex w-full items-center justify-between gap-3 p-3 text-left transition-colors hover:bg-muted/50" onclick={() => openImport(item)}>
								<span class="min-w-0">
									<span class="block truncate text-sm font-medium">Module {item.module_uuid}</span>
									<span class="mt-1 block text-xs text-muted-foreground">{new Date(item.created_at).toLocaleString()}</span>
									<span class="mt-1 block truncate font-mono text-[10px] text-muted-foreground">{item.uuid}</span>
								</span>
								<span class="shrink-0 text-xs font-medium text-primary">Voir le résultat →</span>
							</button>
						{/each}
					</div>
				{/if}
			{/if}
		</div>

		<Dialog.Footer>
			<Button variant="outline" onclick={close}>Fermer</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>
