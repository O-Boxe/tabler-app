<script lang="ts">
	import { Download, FileSpreadsheet, Filter, ListFilter, LoaderCircle } from '@lucide/svelte';
	import Button from '#lib/components/ui/button/button.svelte';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import { get } from '#lib/api.js';
	import AdvancedFilter from './advanced-filter.svelte';
	import { constants } from '#lib/registry/constants/constant-registry.ts';
	import { serializeApiFilter } from './advanced-filter-types';

	type ExportMode = 'all' | 'current' | 'custom';

	let {
		open = $bindable(false),
		table_uuid,
		table_name = 'export',
		current_filter = null
	}: {
		open?: boolean;
		table_uuid: string;
		table_name?: string;
		current_filter?: unknown;
	} = $props();

	let mode = $state<ExportMode>('all');
	let customFilter = $state<unknown>(null);
	let loading = $state(false);
	let error = $state('');

	const allConstants = constants.selectAll();
	const bindableValues = $derived(
		($allConstants ?? []).map((constant) => ({
			field_type: constant.field_type,
			bind_type: 'constant',
			name: constant.name,
			uuid: constant.uuid
		}))
	);

	const hasCurrentFilter = $derived(
		current_filter !== null &&
			current_filter !== undefined &&
			JSON.stringify(current_filter) !== JSON.stringify({ kind: 'group', mode: 'and', children: [] })
	);

	function chooseMode(next: ExportMode) {
		mode = next;
		error = '';
	}

	function safeFilename(value: string) {
		return value.normalize('NFD').replace(/[\\u0300-\\u036f]/g, '')
			.replace(/[^a-zA-Z0-9_-]+/g, '-').replace(/^-+|-+$/g, '') || 'export';
	}

	async function exportCsv() {
		if (loading) return;
		loading = true;
		error = '';

		try {
			let filter: unknown = null;
			if (mode === 'current') filter = current_filter;
			if (mode === 'custom') filter = customFilter;

			const params: Record<string, string> = {};
			if (filter) params['$filters'] = JSON.stringify(filter);

			const blob = (await get(
				'/custom-tables/' + encodeURIComponent(table_uuid) + '/export.csv',
				{ params, responseType: 'blob' }
			)) as Blob;

			if (!(blob instanceof Blob)) throw new Error('Le serveur n’a pas renvoyé un fichier CSV.');

			const url = URL.createObjectURL(blob);
			const anchor = document.createElement('a');
			anchor.href = url;
			anchor.download = safeFilename(table_name) + '.csv';
			document.body.appendChild(anchor);
			anchor.click();
			anchor.remove();
			URL.revokeObjectURL(url);
			open = false;
		} catch (requestError) {
			if (requestError instanceof Error) error = requestError.message;
			else error = 'Impossible d’exporter les données de cette table.';
		} finally {
			loading = false;
		}
	}

	$effect(() => {
		if (!open) {
			mode = 'all';
			customFilter = null;
			error = '';
		}
	});
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
		<Dialog.Header>
			<Dialog.Title>Exporter la table</Dialog.Title>
			<Dialog.Description>
				Choisissez les enregistrements à inclure dans le fichier CSV.
			</Dialog.Description>
		</Dialog.Header>

		<div class="space-y-2">
			<button
				type="button"
				class="flex w-full items-start gap-3 rounded-lg border p-3 text-left transition-colors {mode === 'all' ? 'border-primary bg-primary/5' : 'border-border hover:bg-muted/50'}"
				aria-pressed={mode === 'all'}
				onclick={() => chooseMode('all')}
			>
				<div class="mt-0.5 rounded-md bg-muted p-2"><FileSpreadsheet class="size-4" /></div>
				<div class="min-w-0 flex-1">
					<p class="text-sm font-medium">Toute la table</p>
					<p class="mt-0.5 text-xs text-muted-foreground">
						Exporter tous les enregistrements, sans appliquer de filtre.
					</p>
				</div>
				<span class="mt-1 size-4 rounded-full border {mode === 'all' ? 'border-primary bg-primary ring-2 ring-primary/20' : 'border-muted-foreground/40'}"></span>
			</button>

			<button
				type="button"
				class="flex w-full items-start gap-3 rounded-lg border p-3 text-left transition-colors {mode === 'current' ? 'border-primary bg-primary/5' : 'border-border hover:bg-muted/50'}"
				aria-pressed={mode === 'current'}
				disabled={!hasCurrentFilter}
				onclick={() => chooseMode('current')}
			>
				<div class="mt-0.5 rounded-md bg-muted p-2"><ListFilter class="size-4" /></div>
				<div class="min-w-0 flex-1">
					<p class="text-sm font-medium">Utiliser les filtres actuels</p>
					<p class="mt-0.5 text-xs text-muted-foreground">
						Reprendre les filtres simples ou avancés actuellement appliqués à la table.
					</p>
					{#if !hasCurrentFilter}
						<p class="mt-1 text-xs text-muted-foreground">Aucun filtre n’est actuellement appliqué.</p>
					{/if}
				</div>
				<span class="mt-1 size-4 rounded-full border {mode === 'current' ? 'border-primary bg-primary ring-2 ring-primary/20' : 'border-muted-foreground/40'}"></span>
			</button>

			<button
				type="button"
				class="flex w-full items-start gap-3 rounded-lg border p-3 text-left transition-colors {mode === 'custom' ? 'border-primary bg-primary/5' : 'border-border hover:bg-muted/50'}"
				aria-pressed={mode === 'custom'}
				onclick={() => chooseMode('custom')}
			>
				<div class="mt-0.5 rounded-md bg-muted p-2"><Filter class="size-4" /></div>
				<div class="min-w-0 flex-1">
					<p class="text-sm font-medium">Configurer un filtre</p>
					<p class="mt-0.5 text-xs text-muted-foreground">
						Définir des conditions dédiées à cet export, sans modifier les filtres de la table.
					</p>
				</div>
				<span class="mt-1 size-4 rounded-full border {mode === 'custom' ? 'border-primary bg-primary ring-2 ring-primary/20' : 'border-muted-foreground/40'}"></span>
			</button>
		</div>

		{#if mode === 'custom'}
			<div class="max-h-[42vh] overflow-y-auto rounded-lg border border-border p-3">
				<AdvancedFilter
					tableUuid={table_uuid}
					filter={customFilter}
					{bindableValues}
					onChange={(filter) => (customFilter = filter)}
				/>
			</div>
		{/if}

		{#if error}
			<p class="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive" role="alert">
				{error}
			</p>
		{/if}

		<Dialog.Footer>
			<Button variant="outline" onclick={() => (open = false)} disabled={loading}>Annuler</Button>
			<Button onclick={exportCsv} disabled={loading || (mode === 'current' && !hasCurrentFilter)}>
				{#if loading}<LoaderCircle class="size-4 animate-spin" />{:else}<Download class="size-4" />{/if}
				Exporter en CSV
			</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>
