<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { localizeHref } from '#lib/path.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { dashboardApi } from '../dashboard-api';
	import type {
		DashboardRow,
		DashboardSheet,
		DashboardWidget,
		DashboardWidgetTestResult
	} from '../dashboard-types';
	import DashboardWidgetDisplay from './dashboard-widget-display.svelte';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import Pencil from '@lucide/svelte/icons/pencil';
	import RefreshCw from '@lucide/svelte/icons/refresh-cw';
	import AppLoader from '#lib/components/app-loader.svelte';

	let { sheetId }: { sheetId: string } = $props();
	let sheet = $state<DashboardSheet | null>(null);
	let rows = $state<DashboardRow[]>([]);
	let widgetsByRow = $state<Record<string, DashboardWidget[]>>({});
	let results = $state<Record<string, DashboardWidgetTestResult | null>>({});
	let loading = $state(true);
	let error = $state('');
	let refreshing = $state(false);

	async function load() {
		loading = true;
		error = '';
		try {
			const [currentSheet, nextRows] = await Promise.all([
				dashboardApi.sheet(sheetId),
				dashboardApi.rows(sheetId)
			]);
			sheet = currentSheet;
			rows = nextRows.sort((a, b) => a.position - b.position);
			const widgetEntries = await Promise.all(
				rows.map(async (row) => [row.uuid, await dashboardApi.widgets(row.uuid)] as const)
			);
			widgetsByRow = Object.fromEntries(widgetEntries);
			await refreshResults();
		} catch {
			error = 'Impossible de charger les données de cette feuille.';
		} finally {
			loading = false;
		}
	}

	async function refreshResults() {
		refreshing = true;
		error = '';
		try {
			const widgets = rows.flatMap((row) => widgetsByRow[row.uuid] ?? []);
			const entries = await Promise.all(
				widgets.map(async (widget) => {
					try {
						return [widget.uuid, await dashboardApi.testWidget(widget.uuid)] as const;
					} catch {
						return [widget.uuid, null] as const;
					}
				})
			);
			results = Object.fromEntries(entries);
			if (entries.some(([, result]) => result === null))
				error = 'Certains widgets n’ont pas pu être calculés. Vérifiez leur configuration.';
		} finally {
			refreshing = false;
		}
	}

	onMount(() => {
		void load();
	});
	function editSheet() {
		void goto(localizeHref(`/workspace/dashboards/${sheetId}/edit`));
	}
</script>

<div class="mx-auto w-full max-w-7xl space-y-6 p-6">
	{#if loading}
		<div class="flex items-center justify-center w-full h-full py-60">
            <AppLoader></AppLoader>
        </div>
	{:else if sheet}
		<header class="flex flex-wrap items-start justify-between gap-4">
			<div>
				<p class="text-sm text-muted-foreground">Tableau de bord · Consultation</p>
				<h1 class="text-2xl font-semibold tracking-tight">{sheet.name}</h1>
				<p class="mt-1 text-sm text-muted-foreground">
					Vue calculée des indicateurs et de leurs évolutions.
				</p>
			</div>
			<div class="flex gap-2">
				<Button variant="outline" onclick={refreshResults} disabled={refreshing}
					><RefreshCw class="mr-2 size-4 {refreshing ? 'aniamte-spin' : ''}" />Actualiser</Button
				>
				<Button variant="outline" onclick={editSheet}
					><Pencil class="mr-2 size-4" />Modifier la feuille</Button
				>
			</div>
		</header>
		{#if error}<p class="text-sm text-destructive" role="alert">{error}</p>{/if}
		{#each rows as row (row.uuid)}
			<section class="space-y-3">
				<div
					class="grid gap-4"
					style={`grid-template-columns: repeat(${row.columns_count}, minmax(0, 1fr))`}
				>
					{#each (widgetsByRow[row.uuid] ?? [])
						.slice()
						.sort((a, b) => a.position - b.position) as widget (widget.uuid)}
						<DashboardWidgetDisplay {widget} result={results[widget.uuid] ?? null} />
					{/each}
				</div>
			</section>
		{/each}
		{#if rows.length === 0}<div
				class="rounded-xl border border-dashed p-12 text-center text-sm text-muted-foreground"
			>
				Cette feuille ne contient encore aucun widget.
			</div>{/if}
		<Button variant="ghost" onclick={editSheet}
			><ArrowLeft class="mr-2 size-4" />Modifier la feuille</Button
		>
	{:else}
		<div class="py-16 text-center text-sm text-muted-foreground">
			{error || 'Feuille introuvable.'}
		</div>
	{/if}
</div>
