<script lang="ts">
	import { LineChart, BarChart, AreaChart } from 'layerchart';
	import * as Chart from '#lib/components/ui/chart/index.js';
	import type { DashboardWidget, DashboardWidgetTestResult } from '../dashboard-types';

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
			calculations.map((calculation, index) => [
				calculation.calculation_uuid,
				{ label: calculation.name, color: colors[index % colors.length] }
			])
		) as Chart.ChartConfig
	);
	const periods = $derived(
		[
			...new Set(
				calculations.flatMap((calculation) => calculation.values.map((value) => value.period))
			)
		]
			.filter((period) => period !== 'global')
			.sort()
	);
	const chartData = $derived(
		periods.map((period) => {
			const point: Record<string, string | number | null> = { period };
			for (const calculation of calculations) {
				point[calculation.calculation_uuid] =
					calculation.values.find((value) => value.period === period)?.value ?? null;
			}
			return point;
		})
	);
	const series = $derived(
		calculations.map((calculation, index) => ({
			key: calculation.calculation_uuid,
			label: calculation.name,
			color: colors[index % colors.length]
		}))
	);
	function latestValue(values: Array<{ period: string; value: number | null }>) {
		const available = values.filter((item) => item.value !== null);
		return available.length ? available[available.length - 1].value : null;
	}
	function format(value: number | null | undefined) {
		return value === null || value === undefined
			? '—'
			: new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 }).format(value);
	}
</script>

<article class="min-w-0 rounded-xl border bg-card p-4">
	<header class="mb-3">
		<h2 class="font-semibold">{widget.name}</h2>
		<p class="text-xs text-muted-foreground">
			{widget.frequency === 'day'
				? 'Par jour'
				: widget.frequency === 'month'
					? 'Par mois'
					: 'Par année'}
		</p>
	</header>
	{#if !result}
		<div class="flex min-h-32 items-center justify-center text-sm text-muted-foreground">
			Aucun résultat disponible.
		</div>
	{:else if calculations.length === 0}
		<div class="flex min-h-32 items-center justify-center text-sm text-muted-foreground">
			Aucun calcul configuré.
		</div>
	{:else if widget.widget_type === 'kpi'}
		<div class="grid gap-3 sm:grid-cols-2">
			{#each calculations as calculation (calculation.calculation_uuid)}
				<div class="min-w-0 min-h-full rounded-lg bg-muted/40 p-3">
					<p class="truncate text-xs text-muted-foreground">{calculation.name}</p>
					<p class="mt-1 text-2xl font-semibold tabular-nums">
						{format(latestValue(calculation.values))}
					</p>
				</div>
			{/each}
		</div>
	{:else if chartData.length === 0}
		<div class="flex min-h-40 items-center justify-center text-sm text-muted-foreground">
			Aucune donnée pour les périodes sélectionnées.
		</div>
	{:else}
		<Chart.Container {config} class="h-[120px] w-full">
			{#if widget.widget_type === 'chart'}
				<LineChart data={chartData} x="period" axis="x" {series} props={{ xAxis: { tickCount: 6 } }}>
					{#snippet tooltip()}<Chart.Tooltip />{/snippet}
				</LineChart>
			{:else if widget.widget_type === 'bar_chart'}
				<BarChart data={chartData} x="period" axis="x" seriesLayout="group" {series} props={{ bars: { radius: 0, stroke: "none", strokeWidth: 0 }, xAxis: { tickCount: 6 } }}>
					{#snippet tooltip()}<Chart.Tooltip />{/snippet}
				</BarChart>
			{:else}
				<AreaChart data={chartData} x="period" axis="x" {series} props={{ xAxis: { tickCount: 6 } }}>
					{#snippet tooltip()}<Chart.Tooltip />{/snippet}
				</AreaChart>
			{/if}
		</Chart.Container>
	{/if}
</article>
