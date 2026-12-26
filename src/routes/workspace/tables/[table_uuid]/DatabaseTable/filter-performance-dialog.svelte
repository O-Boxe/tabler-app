<script lang="ts">
	import { Activity, AlertCircle, Clock3, Database, Filter, Gauge, LoaderCircle, RefreshCw, Rows3, Timer, TrendingUp } from '@lucide/svelte';
	import Button from '#lib/components/ui/button/button.svelte';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import { get } from '#lib/api.js';
	import { customTableFields } from '#lib/registry/custom-table-fields/custom-table-fields-registry';
	import { customTables } from '#lib/registry/custom-tables/custom-tables-registry';

	type FilterStatistic = {
		table_uuid: string;
		field_uuid: string;
		field_name: string | null;
		field_type: string;
		filter_type: string;
		depth: number;
		execution_count: number;
		total_duration_us: number;
		average_duration_us: number;
		max_duration_us: number;
		total_rows: number;
		last_executed_at: string;
	};

	let {
		open = $bindable(false),
		table_uuid,
		table_name = 'Table'
	}: { open?: boolean; table_uuid: string; table_name?: string } = $props();

	let statistics = $state<FilterStatistic[]>([]);
	let loading = $state(false);
	let loaded = $state(false);
	let error = $state('');

	const totalExecutions = $derived(statistics.reduce((sum, item) => sum + item.execution_count, 0));
	const totalRows = $derived(statistics.reduce((sum, item) => sum + item.total_rows, 0));
	const totalDuration = $derived(statistics.reduce((sum, item) => sum + item.total_duration_us, 0));
	const uniqueFields = $derived(new Set(statistics.map((item) => item.field_uuid)).size);
	const averageDuration = $derived(totalExecutions > 0 ? totalDuration / totalExecutions : 0);

	const groupedStatistics = $derived.by(() => {
		const groups = new Map<string, { table_uuid: string; table_name: string; field_uuid: string; field_name: string; field_type: string; items: FilterStatistic[] }>();
		for (const item of statistics) {
			let group = groups.get(item.field_uuid);
			if (!group) {
					group = {
						table_uuid: item.table_uuid,
						table_name: $customTables.get(item.table_uuid)?.plural_name ?? 'Table inconnue',
						field_uuid: item.field_uuid,
						field_name:
							$customTableFields.get(item.field_uuid)?.name ??
							item.field_name ??
							'Champ introuvable dans le registre',
						field_type: item.field_type,
						items: []
					};
				groups.set(item.field_uuid, group);
			}
			group.items.push(item);
		}
		return [...groups.values()].sort((a, b) =>
			b.items.reduce((sum, item) => sum + item.execution_count, 0) -
			a.items.reduce((sum, item) => sum + item.execution_count, 0)
		);
	});

	function formatDuration(us: number) {
		if (!Number.isFinite(us)) return '—';
		if (us < 1000) return us.toFixed(0) + ' µs';
		if (us < 1_000_000) return (us / 1000).toFixed(2) + ' ms';
		return (us / 1_000_000).toFixed(2) + ' s';
	}
	function formatNumber(value: number) {
		return new Intl.NumberFormat('fr-FR').format(value);
	}
	function formatDate(value: string) {
		const date = new Date(value);
		if (Number.isNaN(date.getTime())) return value || '—';
		return new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short' }).format(date);
	}
	function humanize(value: string) {
		return value.replace(/^\$/, '').replaceAll('_', ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
	}
	async function loadStatistics() {
		if (loading) return;
		loading = true;
		error = '';
		try {
			statistics = await get('/custom-tables/' + encodeURIComponent(table_uuid) + '/filter-statistics');
			loaded = true;
		} catch (requestError) {
			error = requestError instanceof Error ? requestError.message : 'Impossible de récupérer les statistiques des filtres.';
		} finally {
			loading = false;
		}
	}
	$effect(() => {
		if (open && !loaded) loadStatistics();
	});
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="flex max-h-[88vh] flex-col overflow-hidden sm:max-w-6xl">
		<Dialog.Header class="shrink-0">
			<div class="flex items-start justify-between gap-4 pr-8">
				<div class="space-y-1">
					<Dialog.Title class="flex items-center gap-2"><Gauge class="size-5" />Performance des filtres</Dialog.Title>
					<Dialog.Description>Statistiques d'utilisation et temps d'exécution des filtres de « {table_name} ».</Dialog.Description>
				</div>
				<Button variant="outline" size="icon-xs" onclick={loadStatistics} disabled={loading} aria-label="Actualiser les statistiques">
					{#if loading}<LoaderCircle class="size-4 animate-spin" />{:else}<RefreshCw class="size-4" />{/if}
				</Button>
			</div>
		</Dialog.Header>

		<div class="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain pr-1">
			{#if error}
				<div class="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive" role="alert">
					<AlertCircle class="mt-0.5 size-4 shrink-0" />
					<div class="min-w-0 flex-1">{error}</div>
					<Button variant="outline" size="xs" onclick={loadStatistics}>Réessayer</Button>
				</div>
			{/if}

			{#if loading && !loaded}
				<div class="flex min-h-48 items-center justify-center gap-3 text-sm text-muted-foreground"><LoaderCircle class="size-5 animate-spin" />Chargement des statistiques...</div>
			{:else if loaded && statistics.length === 0 && !error}
				<div class="flex min-h-52 flex-col items-center justify-center gap-3 rounded-xl border border-dashed p-8 text-center">
					<div class="rounded-full bg-muted p-3"><Activity class="size-6 text-muted-foreground" /></div>
					<div class="space-y-1">
						<p class="font-medium">Aucune statistique disponible</p>
						<p class="max-w-md text-sm text-muted-foreground">Les filtres utilisés sur cette table apparaîtront ici après leurs premières exécutions.</p>
					</div>
				</div>
			{:else if statistics.length > 0}
				<div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
					<div class="rounded-xl border bg-card p-4">
						<div class="flex items-center gap-2 text-sm text-muted-foreground"><Activity class="size-4" />Exécutions cumulées</div>
						<p class="mt-2 text-2xl font-semibold tabular-nums">{formatNumber(totalExecutions)}</p>
						<p class="mt-1 text-xs text-muted-foreground">Toutes conditions confondues</p>
					</div>
					<div class="rounded-xl border bg-card p-4">
						<div class="flex items-center gap-2 text-sm text-muted-foreground"><Clock3 class="size-4" />Durée moyenne pondérée</div>
						<p class="mt-2 text-2xl font-semibold tabular-nums">{formatDuration(averageDuration)}</p>
						<p class="mt-1 text-xs text-muted-foreground">Sur {formatNumber(totalExecutions)} exécutions</p>
					</div>
					<div class="rounded-xl border bg-card p-4">
						<div class="flex items-center gap-2 text-sm text-muted-foreground"><Rows3 class="size-4" />Lignes cumulées par filtre</div>
						<p class="mt-2 text-2xl font-semibold tabular-nums">{formatNumber(totalRows)}</p>
						<p class="mt-1 text-xs text-muted-foreground">Somme des compteurs par champ et opérateur</p>
					</div>
					<div class="rounded-xl border bg-card p-4">
						<div class="flex items-center gap-2 text-sm text-muted-foreground"><Database class="size-4" />Champs filtrés</div>
						<p class="mt-2 text-2xl font-semibold tabular-nums">{formatNumber(uniqueFields)}</p>
						<p class="mt-1 text-xs text-muted-foreground">{formatNumber(statistics.length)} types de filtres suivis</p>
					</div>
				</div>

				<div class="flex items-center justify-between gap-3">
					<div><h3 class="font-semibold">Détail par champ</h3><p class="text-xs text-muted-foreground">Chaque opérateur dispose de ses propres métriques cumulées.</p></div>
					<span class="text-xs text-muted-foreground">{groupedStatistics.length} champs</span>
				</div>

				<div class="space-y-3">
					{#each groupedStatistics as group (group.field_uuid)}
						<section class="overflow-hidden rounded-xl border">
							<div class="flex flex-wrap items-center justify-between gap-3 border-b bg-muted/30 px-4 py-3">
								<div class="min-w-0">
									<div class="flex min-w-0 flex-wrap items-center gap-2">
										<h4 class="truncate font-medium">{group.field_name}</h4>
										<span class="rounded-md border bg-background px-2 py-0.5 text-xs text-muted-foreground">{group.table_name}</span>
									</div>
									<div class="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
										<span class="rounded-md bg-muted px-2 py-0.5">{humanize(group.field_type)}</span>
										<span class="font-mono">{group.field_uuid}</span>
									</div>
								</div>
								<div class="text-right text-xs text-muted-foreground">
									<div>{formatNumber(group.items.reduce((sum, item) => sum + item.execution_count, 0))} exécutions</div>
									<div>{group.items.length} opérateur(s)</div>
								</div>
							</div>
							<div class="divide-y">
								{#each group.items as item (group.field_uuid + '-' + item.filter_type + '-' + item.depth)}
									<div class="space-y-3 p-4">
										<div class="flex flex-wrap items-center justify-between gap-2">
											<div class="flex flex-wrap items-center gap-2"><Filter class="size-4 text-muted-foreground" /><span class="font-medium">{humanize(item.filter_type)}</span><span class="rounded-md border px-2 py-0.5 text-xs text-muted-foreground">Profondeur {item.depth}</span></div>
											<span class="text-xs text-muted-foreground">Dernière utilisation : {formatDate(item.last_executed_at)}</span>
										</div>
										<div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
											<div class="rounded-lg bg-muted/40 p-3"><div class="text-xs text-muted-foreground">Nombre d'exécutions</div><div class="mt-1 font-semibold tabular-nums">{formatNumber(item.execution_count)}</div></div>
											<div class="rounded-lg bg-muted/40 p-3"><div class="flex items-center gap-1 text-xs text-muted-foreground"><Timer class="size-3.5" />Durée moyenne</div><div class="mt-1 font-semibold tabular-nums">{formatDuration(item.average_duration_us)}</div></div>
											<div class="rounded-lg bg-muted/40 p-3"><div class="flex items-center gap-1 text-xs text-muted-foreground"><TrendingUp class="size-3.5" />Durée maximale</div><div class="mt-1 font-semibold tabular-nums">{formatDuration(item.max_duration_us)}</div></div>
											<div class="rounded-lg bg-muted/40 p-3"><div class="text-xs text-muted-foreground">Durée cumulée</div><div class="mt-1 font-semibold tabular-nums">{formatDuration(item.total_duration_us)}</div></div>
											<div class="rounded-lg bg-muted/40 p-3"><div class="text-xs text-muted-foreground">Lignes retournées cumulées</div><div class="mt-1 font-semibold tabular-nums">{formatNumber(item.total_rows)}</div></div>
											<div class="rounded-lg bg-muted/40 p-3"><div class="text-xs text-muted-foreground">Moyenne de lignes / exécution</div><div class="mt-1 font-semibold tabular-nums">{formatNumber(item.execution_count > 0 ? Math.round(item.total_rows / item.execution_count) : 0)}</div></div>
											<div class="rounded-lg bg-muted/40 p-3 sm:col-span-2"><div class="text-xs text-muted-foreground">Identifiant du champ</div><div class="mt-1 break-all font-mono text-xs">{item.field_uuid}</div></div>
										</div>
									</div>
								{/each}
							</div>
						</section>
					{/each}
				</div>
				<p class="text-xs text-muted-foreground">Les durées sont exprimées à partir des mesures agrégées du backend. La moyenne globale est pondérée par le nombre d'exécutions.</p>
			{/if}
		</div>
	</Dialog.Content>
</Dialog.Root>
