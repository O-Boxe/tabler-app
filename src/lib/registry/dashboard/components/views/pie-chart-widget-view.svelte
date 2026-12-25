<script lang="ts">
  import { PieChart } from 'layerchart';
  import * as Chart from '#lib/components/ui/chart/index.js';
  import type { DashboardWidget, DashboardWidgetTestResult } from '../../dashboard-types';

  let { widget, result }: {
    widget: DashboardWidget;
    result: DashboardWidgetTestResult | null;
  } = $props();

  const colors = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-4)', 'var(--chart-5)'];

  const segments = $derived((result?.calculations ?? [])
    .map((calculation) => ({
      key: calculation.calculation_uuid,
      label: calculation.name,
      value: calculation.values.find((item) => item.period === 'global')?.value ?? null
    }))
    .filter((item) => item.value !== null && Number.isFinite(item.value) && item.value > 0));

  const chartData = $derived(segments.map((segment, index) => ({
    ...segment,
    value: segment.value as number,
    color: colors[index % colors.length]
  })));

  const config = $derived(Object.fromEntries(chartData.map((item) => [
    item.key,
    { label: item.label, color: item.color }
  ])) as Chart.ChartConfig);

  const total = $derived(chartData.reduce((sum, item) => sum + item.value, 0));
  const format = (value: number) => new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 }).format(value);
</script>

<article class="flex h-full min-w-0 flex-col overflow-hidden rounded-xl border bg-card">
  <header class="flex items-center justify-between gap-2 px-3 py-2">
    <h2 class="truncate text-xs font-semibold">{widget.name}</h2>
    <span class="shrink-0 text-[10px] text-muted-foreground">Répartition</span>
  </header>

  <div class="flex flex-1 flex-col items-center justify-center gap-3 p-3 sm:flex-row">
    {#if !result}
      <div class="flex min-h-32 flex-1 items-center justify-center text-sm text-muted-foreground">Aucun résultat disponible.</div>
    {:else if chartData.length === 0}
      <div class="flex min-h-32 flex-1 items-center justify-center text-sm text-muted-foreground">Aucune valeur positive à répartir.</div>
    {:else}
      <Chart.Container {config} class="h-40 w-full max-w-44 shrink-0 aspect-auto">
        <PieChart
          data={chartData}
          key="key"
          label="label"
          value="value"
          c="key"
          cDomain={chartData.map((item) => item.key)}
          cRange={chartData.map((item) => item.color)}
          labels={false}
        >
          {#snippet tooltip()}
            <Chart.Tooltip />
          {/snippet}
        </PieChart>
      </Chart.Container>

      <div class="flex w-full min-w-0 flex-col gap-2">
        <div class="text-center sm:text-left">
          <p class="text-[10px] text-muted-foreground">Total</p>
          <p class="text-lg font-semibold tabular-nums">{format(total)}</p>
        </div>
        <ul class="flex min-w-0 flex-col gap-1.5">
          {#each chartData as segment (segment.key)}
            <li class="flex min-w-0 items-center gap-2 text-xs">
              <span class="size-2.5 shrink-0 rounded-sm" style:background-color={segment.color}></span>
              <span class="min-w-0 flex-1 truncate">{segment.label}</span>
              <span class="shrink-0 tabular-nums text-muted-foreground">{format((segment.value / total) * 100)} %</span>
            </li>
          {/each}
        </ul>
      </div>
    {/if}
  </div>
</article>
