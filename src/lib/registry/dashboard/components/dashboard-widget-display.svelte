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

{const isKpi = widget.widget_type === 'kpi'}
{const singleKpi = isKpi && calculations.length === 1}
<article class={isKpi
	? 'flex h-full min-w-0 flex-col'
	: 'group flex h-full min-w-0 flex-col overflow-hidden rounded-xl border bg-card shadow-sm transition-shadow hover:shadow-md'}>
	{#if !isKpi}
		<header class="flex items-center justify-between gap-2 px-3 py-2">
			<div class="flex min-w-0 items-center gap-2">
				<h2 class="truncate text-xs font-semibold">{widget.name}</h2>
				<span class="shrink-0 text-[10px] text-muted-foreground">
					{widget.frequency === 'day' ? 'Jour' : widget.frequency === 'month' ? 'Mois' : 'Année'}
				</span>
			</div>
			{#if widget.widget_type === 'kpi'}
				<span class="shrink-0 text-[10px] text-muted-foreground">{format(totalEntries)} entrées parcourues</span>
			{:else}
				<span class="shrink-0 rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
					{widget.widget_type === 'chart' ? 'Ligne' : widget.widget_type === 'bar_chart' ? 'Barres' : 'Aire'}
				</span>
			{/if}
		</header>
	{/if}
	<div class={isKpi ? 'flex flex-1 flex-col' : 'flex flex-1 flex-col p-3'}>
		{#if !result}
			<div class="flex min-h-32 flex-1 items-center justify-center text-sm text-muted-foreground">Aucun résultat disponible.</div>
		{:else if calculations.length === 0}
			<div class="flex min-h-32 flex-1 items-center justify-center text-sm text-muted-foreground">Aucun calcul à afficher.</div>
		{:else if widget.widget_type === 'kpi'}
			<div class={singleKpi ? 'flex flex-1 flex-col' : 'grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2'}>
				{#each calculations as calculation, index (calculation.calculation_uuid)}
					{@const current = latest(calculation.values)}
					<div class="flex min-w-0 min-h-full flex-col rounded-xl border bg-card p-4 shadow-sm transition-shadow hover:shadow-md">
						{#if singleKpi}
							<div class="mb-1 flex min-w-0 items-center justify-between gap-3">
								<p class="truncate text-sm font-semibold">{calculation.name}</p>
								<span class="shrink-0 text-[10px] text-muted-foreground">
									{widget.frequency === 'day' ? 'Par jour' : widget.frequency === 'month' ? 'Par mois' : 'Par année'}
								</span>
							</div>
						{:else}
							<p class="truncate text-[10px] font-medium text-muted-foreground">{calculation.name}</p>
						{/if}
						<p class={singleKpi ? 'text-3xl font-semibold tracking-tight tabular-nums' : 'mt-0.5 text-2xl font-semibold tracking-tight tabular-nums'}>
							{format(current?.value)}
						</p>
						<div class="mt-0.5 flex flex-wrap items-center gap-x-2 text-[10px] leading-tight text-muted-foreground">
							{#if current}<span>{current.period}</span>{/if}
							<span>{format(current?.count ?? 0)} entrée{(current?.count ?? 0) > 1 ? 's' : ''}</span>
						</div>
					</div>
				{/each}
			</div>
			
		{:else if chartData.length === 0}
			<div class="flex min-h-40 items-center justify-center text-sm text-muted-foreground">Aucune donnée pour les périodes sélectionnées.</div>
		{:else}
			<Chart.Container {config} class="h-[120px] w-full">
				{#if widget.widget_type === 'chart'}
					<LineChart data={chartData} x="period" axis="x" {series} props={{ xAxis: { tickSpacing: 80 } }}>
						{#snippet tooltip()}<Chart.Tooltip />{/snippet}
					</LineChart>
				{:else if widget.widget_type === 'bar_chart'}
					<BarChart data={chartData} x="period" axis="x" seriesLayout="group" {series} props={{ bars: { radius: 0, stroke: 'none', strokeWidth: 0 }, xAxis: { tickSpacing: 80 } }}>
						{#snippet tooltip()}<Chart.Tooltip />{/snippet}
					</BarChart>
				{:else}
					<AreaChart data={chartData} x="period" axis="x" {series} props={{ xAxis: { tickSpacing: 80 } }}>
						{#snippet tooltip()}<Chart.Tooltip />{/snippet}
					</AreaChart>
				{/if}
			</Chart.Container>
		{/if}
	</div>
</article>
