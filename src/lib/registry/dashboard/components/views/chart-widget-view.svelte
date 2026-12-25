<script lang="ts">
  import { LineChart, BarChart, AreaChart } from 'layerchart';
  import * as Chart from '#lib/components/ui/chart/index.js';
  import type { DashboardWidget, DashboardWidgetTestResult } from '../../dashboard-types';
  let { widget, result, variant }: {
    widget: DashboardWidget;
    result: DashboardWidgetTestResult | null;
    variant: 'line' | 'bar' | 'area';
  } = $props();

  const colors = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-4)', 'var(--chart-5)'];
  const calculations = $derived(result?.calculations ?? []);
  const config = $derived(Object.fromEntries(calculations.map((c, i) => [
    c.calculation_uuid, { label: c.name, color: colors[i % colors.length] }
  ])) as Chart.ChartConfig);
  const periods = $derived([...new Set(calculations.flatMap((c) => c.values.map((v) => v.period)))]
    .filter((period) => period !== 'global').sort());
  const chartData = $derived(periods.map((period) => {
    const point: Record<string, string | number | null> = { period };
    for (const calculation of calculations) {
      point[calculation.calculation_uuid] = calculation.values.find((value) => value.period === period)?.value ?? null;
    }
    return point;
  }));
  const series = $derived(calculations.map((calculation, index) => ({
    key: calculation.calculation_uuid,
    label: calculation.name,
    color: colors[index % colors.length]
  })));
</script>

<article class="group flex h-full min-w-0 flex-col overflow-hidden rounded-xl border bg-card">
  <header class="flex items-center justify-between gap-2 px-3 py-2">
    <div class="flex min-w-0 items-center gap-2">
      <h2 class="truncate text-xs font-semibold">{widget.name}</h2>
      <span class="shrink-0 text-[10px] text-muted-foreground">
        {widget.frequency === 'day' ? 'Jour' : widget.frequency === 'month' ? 'Mois' : 'Année'}
      </span>
    </div>
    <span class="shrink-0 rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
      {variant === 'line' ? 'Ligne' : variant === 'bar' ? 'Barres' : 'Aire'}
    </span>
  </header>
  <div class="flex flex-1 flex-col p-3">
    {#if !result}
      <div class="flex min-h-32 flex-1 items-center justify-center text-sm text-muted-foreground">Aucun résultat disponible.</div>
    {:else if calculations.length === 0}
      <div class="flex min-h-32 flex-1 items-center justify-center text-sm text-muted-foreground">Aucun calcul à afficher.</div>
    {:else if chartData.length === 0}
      <div class="flex min-h-40 items-center justify-center text-sm text-muted-foreground">Aucune donnée pour les périodes sélectionnées.</div>
    {:else}
      <Chart.Container {config} class="h-[120px] w-full">
        {#if variant === 'line'}
          <LineChart data={chartData} x="period" axis="x" {series} props={{ xAxis: { tickSpacing: 80 } }}>
            {#snippet tooltip()}<Chart.Tooltip />{/snippet}
          </LineChart>
        {:else if variant === 'bar'}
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
