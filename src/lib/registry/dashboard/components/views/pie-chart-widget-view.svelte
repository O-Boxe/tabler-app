<script lang="ts">
  import type { DashboardWidget, DashboardWidgetTestResult } from '../../dashboard-types';

  let { widget, result }: {
    widget: DashboardWidget;
    result: DashboardWidgetTestResult | null;
  } = $props();

  const colors = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-4)', 'var(--chart-5)'];

  function sectorPath(start: number, end: number): string {
    const radius = 88;
    const center = 100;
    const point = (angle: number) => ({
      x: center + radius * Math.cos(angle),
      y: center + radius * Math.sin(angle)
    });
    const from = point(start);
    const to = point(end);
    const largeArc = end - start > Math.PI ? 1 : 0;
    return `M ${center} ${center} L ${from.x} ${from.y} A ${radius} ${radius} 0 ${largeArc} 1 ${to.x} ${to.y} Z`;
  }

  const segments = $derived.by(() => {
    const items = (result?.calculations ?? [])
      .map((calculation, index) => ({
        id: calculation.calculation_uuid,
        name: calculation.name,
        value: calculation.values.find((item) => item.period === 'global')?.value ?? null,
        color: colors[index % colors.length]
      }))
      .filter((item) => item.value !== null && Number.isFinite(item.value) && item.value > 0);
    const total = items.reduce((sum, item) => sum + (item.value ?? 0), 0);
    let angle = -Math.PI / 2;
    return items.map((item) => {
      const fraction = (item.value ?? 0) / total;
      const next = angle + fraction * Math.PI * 2;
      const segment = {
        ...item,
        percentage: fraction * 100,
        path: sectorPath(angle, next)
      };
      angle = next;
      return segment;
    });
  });
  const total = $derived(segments.reduce((sum, item) => sum + (item.value ?? 0), 0));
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
    {:else if segments.length === 0}
      <div class="flex min-h-32 flex-1 items-center justify-center text-sm text-muted-foreground">Aucune valeur positive à répartir.</div>
    {:else}
      <svg viewBox="0 0 200 200" role="img" aria-label="Répartition des calculs, total {format(total)}" class="h-36 w-36 shrink-0">
        {#if segments.length === 1}
          <circle cx="100" cy="100" r="88" fill={segments[0].color}>
            <title>{segments[0].name}: {format(segments[0].value ?? 0)} (100 %)</title>
          </circle>
        {:else}
          {#each segments as segment (segment.id)}
            <path d={segment.path} fill={segment.color} stroke="var(--card)" stroke-width="1.5">
              <title>{segment.name}: {format(segment.value ?? 0)} ({format(segment.percentage)} %)</title>
            </path>
          {/each}
        {/if}
      </svg>
      <div class="flex w-full min-w-0 flex-col gap-2">
        <div class="text-center sm:text-left">
          <p class="text-[10px] text-muted-foreground">Total</p>
          <p class="text-lg font-semibold tabular-nums">{format(total)}</p>
        </div>
        <ul class="flex min-w-0 flex-col gap-1.5">
          {#each segments as segment (segment.id)}
            <li class="flex min-w-0 items-center gap-2 text-xs">
              <span class="size-2.5 shrink-0 rounded-sm" style:background-color={segment.color}></span>
              <span class="min-w-0 flex-1 truncate">{segment.name}</span>
              <span class="shrink-0 tabular-nums text-muted-foreground">{format(segment.percentage)} %</span>
            </li>
          {/each}
        </ul>
      </div>
    {/if}
  </div>
</article>
