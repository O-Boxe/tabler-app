<script lang="ts">
	import { LineChart, BarChart, AreaChart } from 'layerchart';
	import * as Chart from '#lib/components/ui/chart/index.js';
	import type { DashboardWidget, DashboardWidgetTestResult } from '../dashboard-types';
	import TrendingUp from '@lucide/svelte/icons/trending-up';
	import Database from '@lucide/svelte/icons/database';
	let { widget, result }: { widget: DashboardWidget; result: DashboardWidgetTestResult | null } =
		$props();
	const colors = [
		'var(--chart-1)',
		'var(--chart-2)',
		'var(--chart-3)',
		'var(--chart-4)',
		'var(--chart-5)'
	];
	const calculations = $derived(result?.calculations ?? []);
	const config = $derived(
		Object.fromEntries(
			calculations.map((c, i) => [
				c.calculation_uuid,
				{ label: c.name, color: colors[i % colors.length] }
			])
		) as Chart.ChartConfig
	);
	const periods = $derived(
		[...new Set(calculations.flatMap((c) => c.values.map((v) => v.period)))]
			.filter((p) => p !== 'global')
			.sort()
	);
	const chartData = $derived(
		periods.map((period) => {
			const point: Record<string, string | number | null> = { period };
			for (const c of calculations)
				point[c.calculation_uuid] = c.values.find((v) => v.period === period)?.value ?? null;
			return point;
		})
	);
	const series = $derived(
		calculations.map((c, i) => ({
			key: c.calculation_uuid,
			label: c.name,
			color: colors[i % colors.length]
		}))
	);
	function latest(values: Array<{ period: string; value: number | null; count: number }>) {
		return (
			[...values]
				.filter((v) => v.value !== null)
				.sort((a, b) => a.period.localeCompare(b.period))
				.at(-1) ?? null
		);
	}
	function format(value: number | null | undefined) {
		return value == null
			? '—'
			: new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 }).format(value);
	}
	const totalEntries = $derived(
		result?.searches.reduce((sum, s) => sum + s.processed_records, 0) ?? 0
	);
</script>

<article
	class="group flex h-full min-w-0 flex-col overflow-hidden rounded-xl border bg-card shadow-sm transition-shadow hover:shadow-md"
>
	<header class="flex items-start justify-between gap-3 border-b px-4 py-3">
		<div class="min-w-0">
			<h2 class="truncate text-sm font-semibold">{widget.name}</h2>
			<p class="mt-1 text-xs text-muted-foreground">
				{widget.frequency === 'day'
					? 'Par jour'
					: widget.frequency === 'month'
						? 'Par mois'
						: 'Par année'}
			</p>
		</div>
		<span
			class="shrink-0 rounded-md bg-muted px-2 py-1 text-[10px] font-medium tracking-wide text-muted-foreground uppercase"
			>{widget.widget_type === 'kpi'
				? 'KPI'
				: widget.widget_type === 'chart'
					? 'Ligne'
					: widget.widget_type === 'bar_chart'
						? 'Barres'
						: 'Aire'}</span
		>
	</header>
	<div class="flex flex-1 flex-col p-4">
		{#if !result}<div
				class="flex min-h-32 flex-1 items-center justify-center text-sm text-muted-foreground"
			>
				Aucun résultat disponible.
			</div>
		{:else if calculations.length === 0}<div
				class="flex min-h-32 flex-1 items-center justify-center text-sm text-muted-foreground"
			>
				Aucun calcul configuré.
			</div>
		{:else if widget.widget_type === 'kpi'}
			<div class="grid flex-1 gap-3 sm:grid-cols-2">
				{#each calculations as calculation, index (calculation.calculation_uuid)}
					{@const current = latest(calculation.values)}
					<div class="relative min-w-0 overflow-hidden rounded-lg border bg-muted/20 p-3">
						<div class="absolute top-3 right-3 rounded-md bg-muted p-1.5">
							<TrendingUp class="size-4" style="color:{colors[index % colors.length]};" />
						</div>
						<p class="max-w-[75%] truncate text-xs font-medium text-muted-foreground">
							{calculation.name}
						</p>
						<p class="mt-3 text-3xl font-semibold tracking-tight tabular-nums">
							{format(current?.value)}
						</p>
						<p class="mt-1 text-[11px] text-muted-foreground">
							{current ? 'Période : ' + current.period : 'Aucune valeur sur la période'}
						</p>
						<div class="mt-3 flex items-center gap-1.5 border-t pt-2 text-xs text-muted-foreground">
							<Database class="size-3.5" /><span class="font-medium tabular-nums"
								>{format(current?.count ?? 0)}</span
							><span
								>entrée{(current?.count ?? 0) > 1 ? 's' : ''} analysée{(current?.count ?? 0) > 1
									? 's'
									: ''}</span
							>
						</div>
					</div>
				{/each}
			</div>
			<p class="mt-3 text-right text-[11px] text-muted-foreground">
				{format(totalEntries)} entrées parcourues (cumul des recherches)
			</p>
		{:else if chartData.length === 0}<div
				class="flex min-h-40 items-center justify-center text-sm text-muted-foreground"
			>
				Aucune donnée pour les périodes sélectionnées.
			</div>
		{:else}
			<Chart.Container {config} class="h-[180px] w-full">
				{#if widget.widget_type === 'chart'}<LineChart
						data={chartData}
						x="period"
						axis="x"
						{series}
						props={{ xAxis: { tickCount: 6 } }}
						>{#snippet tooltip()}<Chart.Tooltip />{/snippet}</LineChart
					>
				{:else if widget.widget_type === 'bar_chart'}<BarChart
						data={chartData}
						x="period"
						axis="x"
						seriesLayout="group"
						{series}
						props={{ bars: { radius: 0, stroke: 'none', strokeWidth: 0 }, xAxis: { tickCount: 6 } }}
						>{#snippet tooltip()}<Chart.Tooltip />{/snippet}</BarChart
					>
				{:else}<AreaChart
						data={chartData}
						x="period"
						axis="x"
						{series}
						props={{ xAxis: { tickCount: 6 } }}
						>{#snippet tooltip()}<Chart.Tooltip />{/snippet}</AreaChart
					>{/if}
			</Chart.Container>{/if}
	</div>
</article>
