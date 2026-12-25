<script lang="ts">
  import type { DashboardWidget, DashboardWidgetTestResult } from '../../dashboard-types';
  import ChartWidgetView from './chart-widget-view.svelte';
  let { widget, result }: { widget: DashboardWidget; result: DashboardWidgetTestResult | null } = $props();
</script>
<ChartWidgetView {widget} {result} variant="area" />
