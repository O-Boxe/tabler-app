<script lang="ts">
  import type { DashboardWidget, DashboardWidgetTestResult } from '../../dashboard-types';
  let { widget, result }: { widget: DashboardWidget; result: DashboardWidgetTestResult | null } = $props();
  const calculations = $derived(result?.calculations ?? []);
  const singleKpi = $derived(calculations.length === 1);
  const totalEntries = $derived(result?.searches.reduce((sum, search) => sum + search.processed_records, 0) ?? 0);
  function latest(values: Array<{ period: string; value: number | null; count: number }>) {
    return [...values].filter((value) => value.value !== null).sort((a, b) => a.period.localeCompare(b.period)).at(-1) ?? null;
  }
  function format(value: number | null | undefined) {
    return value == null ? '—' : new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 2 }).format(value);
  }
</script>

<article class="flex h-full min-w-0 flex-col">
  <header class="mb-2 flex items-center justify-between gap-2">
    <h2 class="truncate text-xs font-semibold">{widget.name}</h2>
    <span class="shrink-0 text-[10px] text-muted-foreground">{format(totalEntries)} entrées parcourues</span>
  </header>
  {#if !result}
    <div class="flex min-h-32 flex-1 items-center justify-center text-sm text-muted-foreground">Aucun résultat disponible.</div>
  {:else if calculations.length === 0}
    <div class="flex min-h-32 flex-1 items-center justify-center text-sm text-muted-foreground">Aucun calcul à afficher.</div>
  {:else}
    <div class={singleKpi ? 'flex flex-1 flex-col' : 'grid flex-1 grid-cols-1 gap-3 sm:grid-cols-2'}>
      {#each calculations as calculation (calculation.calculation_uuid)}
        {@const current = latest(calculation.values)}
        <div class="flex min-w-0 min-h-full flex-col rounded-xl border bg-card p-4">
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
          <div class="mt-0.5 flex h-full flex-wrap items-end gap-x-2 text-[10px] leading-tight text-muted-foreground">
            {#if current}<span>{current.period}</span>{/if}
            <span>{format(current?.count ?? 0)} entrée{(current?.count ?? 0) > 1 ? 's' : ''}</span>
          </div>
        </div>
      {/each}
    </div>
  {/if}
</article>
