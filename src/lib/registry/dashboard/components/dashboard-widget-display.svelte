<script lang="ts">
  import { getDashboardWidgetType } from '../widget-type-registry';
  import type { DashboardWidget, DashboardWidgetTestResult } from '../dashboard-types';

  let { widget, result }: {
    widget: DashboardWidget;
    result: DashboardWidgetTestResult | null;
  } = $props();

  const definition = $derived(getDashboardWidgetType(widget.widget_type));
  const ViewComponent = $derived(definition?.component_view);
</script>

{#if ViewComponent}
  <ViewComponent {widget} {result} />
{:else}
  <article class="flex h-full min-w-0 items-center justify-center rounded-xl border border-dashed p-4 text-sm text-muted-foreground">
    Type de widget non enregistré : {widget.widget_type}
  </article>
{/if}
