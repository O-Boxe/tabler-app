<script lang="ts">
	import { Activity, AlertCircle, Clock3, Database, LoaderCircle, RefreshCw, Rows3, Timer, TrendingUp } from '@lucide/svelte';
	import Button from '#lib/components/ui/button/button.svelte';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import { get } from '#lib/api.js';
	import { customTableFields } from '#lib/registry/custom-table-fields/custom-table-fields-registry';
	import { customTables } from '#lib/registry/custom-tables/custom-tables-registry';

	type WriteStatistic = {
		table_uuid: string;
		field_uuid: string;
		field_name: string | null;
		operation: 'insert' | 'update' | 'delete';
		usage_type: 'written' | 'predicate';
		execution_count: number;
		total_duration_us: number;
		average_duration_us: number;
		max_duration_us: number;
		total_rows: number;
		last_executed_at: string;
	};

	let { open = $bindable(false), table_uuid, table_name = 'Table' }: {
		open?: boolean; table_uuid: string; table_name?: string;
	} = $props();

	let statistics = $state<WriteStatistic[]>([]);
	let loading = $state(false);
	let loaded = $state(false);
	let error = $state('');

	const totalExecutions = $derived(statistics.reduce((sum, item) => sum + item.execution_count, 0));
	const totalRows = $derived(statistics.reduce((sum, item) => sum + item.total_rows, 0));
	const totalDuration = $derived(statistics.reduce((sum, item) => sum + item.total_duration_us, 0));
	const averageDuration = $derived(totalExecutions ? totalDuration / totalExecutions : 0);
	const uniqueFields = $derived(new Set(statistics.map(item => item.field_uuid)).size);
	const groupedStatistics = $derived.by(() => {
		const groups = new Map<string, { field_uuid: string; field_name: string; field_type: string; items: WriteStatistic[] }>();
		for (const item of statistics) {
			let group = groups.get(item.field_uuid);
			if (!group) {
				group = {
					field_uuid: item.field_uuid,
					field_name: $customTableFields.get(item.field_uuid)?.name ?? item.field_name ?? 'Champ inconnu',
					field_type: $customTableFields.get(item.field_uuid)?.field_type ?? '',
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
	function formatNumber(value: number) { return new Intl.NumberFormat('fr-FR').format(value); }
	function formatDate(value: string) {
		const date = new Date(value);
		return Number.isNaN(date.getTime()) ? value || '—' :
			new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short' }).format(date);
	}
	function operationLabel(value: string) {
		return ({ insert: 'Insertion', update: 'Modification', delete: 'Suppression' } as Record<string, string>)[value] ?? value;
	}
	function usageLabel(value: string) {
		return value === 'predicate' ? 'Champ de ciblage' : 'Champ impacté';
	}
	async function loadStatistics() {
		if (loading) return;
		loading = true;
		error = '';
		try {
			statistics = await get('/custom-tables/' + encodeURIComponent(table_uuid) + '/write-statistics');
			loaded = true;
		} catch (requestError) {
			error = requestError instanceof Error ? requestError.message : 'Impossible de récupérer les statistiques des écritures.';
		} finally { loading = false; }
	}
	$effect(() => { if (open && !loaded) loadStatistics(); });
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="flex max-h-[88vh] flex-col overflow-hidden sm:max-w-6xl">
		<Dialog.Header class="shrink-0">
			<div class="flex items-start justify-between gap-4 pr-8">
				<div class="space-y-1">
					<Dialog.Title class="flex items-center gap-2"><Database class="size-5" />Performance des écritures</Dialog.Title>
					<Dialog.Description>Statistiques des insertions, modifications et suppressions sur « {table_name} ».</Dialog.Description>
				</div>
				<Button variant="outline" size="icon-xs" onclick={loadStatistics} disabled={loading} aria-label="Actualiser les statistiques">
					{#if loading}<LoaderCircle class="size-4 animate-spin" />{:else}<RefreshCw class="size-4" />{/if}
				</Button>
			</div>
		</Dialog.Header>

		<div class="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain pr-1">
			{#if error}
				<div class="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive" role="alert">
					<AlertCircle class="mt-0.5 size-4 shrink-0" /><div class="min-w-0 flex-1">{error}</div>
					<Button variant="outline" size="xs" onclick={loadStatistics}>Réessayer</Button>
				</div>
			{/if}
			{#if loading && !loaded}
				<div class="flex min-h-48 items-center justify-center gap-3 text-sm text-muted-foreground"><LoaderCircle class="size-5 animate-spin" />Chargement des statistiques...</div>
			{:else if loaded && statistics.length === 0 && !error}
				<div class="flex min-h-52 flex-col items-center justify-center gap-3 rounded-xl border border-dashed p-8 text-center">
					<div class="rounded-full bg-muted p-3"><Activity class="size-6 text-muted-foreground" /></div>
					<div class="space-y-1"><p class="font-medium">Aucune statistique disponible</p><p class="max-w-md text-sm text-muted-foreground">Les champs concernés par les insertions, modifications et suppressions apparaîtront ici après leurs premières opérations.</p></div>
				</div>
			{:else if statistics.length > 0}
				<div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
					<div class="rounded-xl border bg-card p-4"><div class="flex items-center gap-2 text-sm text-muted-foreground"><Activity class="size-4" />Opérations cumulées</div><p class="mt-2 text-2xl font-semibold tabular-nums">{formatNumber(totalExecutions)}</p><p class="mt-1 text-xs text-muted-foreground">Par champ et type d'opération</p></div>
					<div class="rounded-xl border bg-card p-4"><div class="flex items-center gap-2 text-sm text-muted-foreground"><Clock3 class="size-4" />Durée moyenne</div><p class="mt-2 text-2xl font-semibold tabular-nums">{formatDuration(averageDuration)}</p><p class="mt-1 text-xs text-muted-foreground">Moyenne pondérée</p></div>
					<div class="rounded-xl border bg-card p-4"><div class="flex items-center gap-2 text-sm text-muted-foreground"><Rows3 class="size-4" />Lignes impactées cumulées</div><p class="mt-2 text-2xl font-semibold tabular-nums">{formatNumber(totalRows)}</p><p class="mt-1 text-xs text-muted-foreground">Somme des compteurs par champ</p></div>
					<div class="rounded-xl border bg-card p-4"><div class="flex items-center gap-2 text-sm text-muted-foreground"><Database class="size-4" />Champs suivis</div><p class="mt-2 text-2xl font-semibold tabular-nums">{formatNumber(uniqueFields)}</p><p class="mt-1 text-xs text-muted-foreground">{formatNumber(statistics.length)} combinaisons suivies</p></div>
				</div>
				<div class="flex items-center justify-between gap-3"><div><h3 class="font-semibold">Détail par champ</h3><p class="text-xs text-muted-foreground">Distinction entre champs écrits et champs utilisés pour cibler les lignes.</p></div><span class="text-xs text-muted-foreground">{groupedStatistics.length} champs</span></div>
				<div class="space-y-3">
					{#each groupedStatistics as group (group.field_uuid)}
						<section class="overflow-hidden rounded-xl border">
							<div class="flex flex-wrap items-center justify-between gap-3 border-b bg-muted/30 px-4 py-3">
								<div class="min-w-0"><div class="flex flex-wrap items-center gap-2"><h4 class="font-medium">{group.field_name}</h4><span class="rounded-md border bg-background px-2 py-0.5 text-xs text-muted-foreground">{group.field_type}</span></div><div class="mt-1 break-all font-mono text-xs text-muted-foreground">{group.field_uuid}</div></div>
								<div class="text-right text-xs text-muted-foreground">{formatNumber(group.items.reduce((sum, item) => sum + item.execution_count, 0))} opérations</div>
							</div>
							<div class="divide-y">
								{#each group.items as item (item.operation + '-' + item.usage_type)}
									<div class="space-y-3 p-4">
										<div class="flex flex-wrap items-center justify-between gap-2"><div class="flex flex-wrap items-center gap-2"><span class="font-medium">{operationLabel(item.operation)}</span><span class="rounded-md border px-2 py-0.5 text-xs text-muted-foreground">{usageLabel(item.usage_type)}</span></div><span class="text-xs text-muted-foreground">Dernière opération : {formatDate(item.last_executed_at)}</span></div>
										<div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
											<div class="rounded-lg bg-muted/40 p-3"><div class="text-xs text-muted-foreground">Nombre d'opérations</div><div class="mt-1 font-semibold tabular-nums">{formatNumber(item.execution_count)}</div></div>
											<div class="rounded-lg bg-muted/40 p-3"><div class="flex items-center gap-1 text-xs text-muted-foreground"><Timer class="size-3.5" />Durée moyenne</div><div class="mt-1 font-semibold tabular-nums">{formatDuration(item.average_duration_us)}</div></div>
											<div class="rounded-lg bg-muted/40 p-3"><div class="flex items-center gap-1 text-xs text-muted-foreground"><TrendingUp class="size-3.5" />Durée maximale</div><div class="mt-1 font-semibold tabular-nums">{formatDuration(item.max_duration_us)}</div></div>
											<div class="rounded-lg bg-muted/40 p-3"><div class="text-xs text-muted-foreground">Durée cumulée</div><div class="mt-1 font-semibold tabular-nums">{formatDuration(item.total_duration_us)}</div></div>
											<div class="rounded-lg bg-muted/40 p-3"><div class="text-xs text-muted-foreground">Lignes concernées</div><div class="mt-1 font-semibold tabular-nums">{formatNumber(item.total_rows)}</div></div>
										</div>
									</div>
								{/each}
							</div>
						</section>
					{/each}
				</div>
				<p class="text-xs text-muted-foreground">Les durées correspondent aux mesures agrégées du backend. Une même opération peut apparaître sur plusieurs champs.</p>
			{/if}
		</div>
	</Dialog.Content>
</Dialog.Root>
