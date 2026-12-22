export interface DashboardSheet { uuid: string; name: string; created_at: string; updated_at: string }
export interface DashboardRow { uuid: string; sheet_uuid: string; position: number; columns_count: number }
export interface DashboardWidget { uuid: string; row_uuid: string; position: number; name: string; widget_type: 'kpi'|'chart'|'bar_chart'|'area_chart'; frequency: 'day'|'month'|'year'; calculation_scope?: 'period'|'global'; created_at: string; updated_at: string }
export interface DashboardSearch { uuid: string; widget_uuid: string; name: string; table_uuid: string; filter: unknown; date_field_uuid: string; position: number }
export interface DashboardCalculation { uuid: string; widget_uuid: string; search_uuid: string|null; field_uuid: string|null; name: string; operation: string; left_calculation_uuid: string|null; right_calculation_uuid: string|null }
export interface DashboardWidgetPayload {
  widget: Pick<DashboardWidget, 'position'|'name'|'widget_type'|'frequency'> & { calculation_scope: 'period'|'global' };
  searches: Array<Pick<DashboardSearch, 'uuid'|'name'|'table_uuid'|'filter'|'date_field_uuid'|'position'>>;
  calculations: Array<Pick<DashboardCalculation, 'uuid'|'search_uuid'|'field_uuid'|'name'|'operation'|'left_calculation_uuid'|'right_calculation_uuid'>>;
}
export interface DashboardWidgetDetails {
  widget: DashboardWidget;
  searches: DashboardSearch[];
  calculations: DashboardCalculation[];
}
export interface DashboardTestValue { period: string; value: number|null; count: number }
export interface DashboardCalculationTestResult { calculation_uuid: string; name: string; operation: string; values: DashboardTestValue[] }
export interface DashboardSearchTestResult { search_uuid: string; name: string; processed_records: number; buckets: Array<{ period: string; record_count: number }> }
export interface DashboardWidgetTestResult { widget_uuid: string; searches: DashboardSearchTestResult[]; calculations: DashboardCalculationTestResult[] }
