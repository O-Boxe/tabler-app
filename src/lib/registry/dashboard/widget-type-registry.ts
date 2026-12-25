import type { Component } from 'svelte';
import KpiWidgetConfiguration from './components/configuration/kpi-widget-configuration.svelte';
import ChartWidgetConfiguration from './components/configuration/chart-widget-configuration.svelte';
import KpiWidgetView from './components/views/kpi-widget-view.svelte';
import PieChartWidgetView from './components/views/pie-chart-widget-view.svelte';
import LineChartWidgetView from './components/views/line-chart-widget-view.svelte';
import BarChartWidgetView from './components/views/bar-chart-widget-view.svelte';
import AreaChartWidgetView from './components/views/area-chart-widget-view.svelte';

export type DashboardWidgetType = 'kpi' | 'pie_chart' | 'chart' | 'bar_chart' | 'area_chart';

export interface WidgetConfigurationProps {
  frequency: 'day' | 'month' | 'year';
  onFrequencyChange: (value: 'day' | 'month' | 'year') => void;
  disabled?: boolean;
}

export interface WidgetViewProps {
  widget: import('./dashboard-types').DashboardWidget;
  result: import('./dashboard-types').DashboardWidgetTestResult | null;
}

export interface DashboardWidgetTypeDefinition {
  type: DashboardWidgetType;
  name: string;
  description: string;
  component_configuration: Component<WidgetConfigurationProps>;
  component_view: Component<WidgetViewProps>;
  calculation_scope: 'global' | 'period';
}

export const dashboardWidgetRegistry: Record<DashboardWidgetType, DashboardWidgetTypeDefinition> = {
  kpi: {
    type: 'kpi',
    name: 'Indicateur (KPI)',
    description: 'Affiche des indicateurs calculés sur l’ensemble des données.',
    component_configuration: KpiWidgetConfiguration,
    component_view: KpiWidgetView,
    calculation_scope: 'global'
  },
  pie_chart: {
    type: 'pie_chart',
    name: 'Graphique circulaire',
    description: 'Répartit les valeurs globales des calculs en parts d’un total.',
    component_configuration: KpiWidgetConfiguration,
    component_view: PieChartWidgetView,
    calculation_scope: 'global'
  },
  chart: {
    type: 'chart',
    name: 'Graphique en ligne',
    description: 'Affiche les évolutions des indicateurs au fil du temps.',
    component_configuration: ChartWidgetConfiguration,
    component_view: LineChartWidgetView,
    calculation_scope: 'period'
  },
  bar_chart: {
    type: 'bar_chart',
    name: 'Graphique en barres',
    description: 'Compare les indicateurs par période.',
    component_configuration: ChartWidgetConfiguration,
    component_view: BarChartWidgetView,
    calculation_scope: 'period'
  },
  area_chart: {
    type: 'area_chart',
    name: 'Graphique en aire',
    description: 'Visualise les évolutions avec une surface remplie.',
    component_configuration: ChartWidgetConfiguration,
    component_view: AreaChartWidgetView,
    calculation_scope: 'period'
  }
};

export const dashboardWidgetTypes = Object.values(dashboardWidgetRegistry);

export function getDashboardWidgetType(type: string): DashboardWidgetTypeDefinition | undefined {
  return dashboardWidgetRegistry[type as DashboardWidgetType];
}
