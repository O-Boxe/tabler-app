import { del, get, post, put } from '#lib/api.js';
import type { DashboardCalculation, DashboardRow, DashboardSearch, DashboardSheet, DashboardWidget } from './dashboard-types';

export const dashboardApi = {
  sheets: () => get('/dashboard/sheets') as Promise<DashboardSheet[]>,
  sheet: (id: string) => get(`/dashboard/sheets/${id}`) as Promise<DashboardSheet>,
  createSheet: (name: string) => post('/dashboard/sheets', { name }) as Promise<DashboardSheet>,
  updateSheet: (id: string, name: string) => put(`/dashboard/sheets/${id}`, { name }) as Promise<DashboardSheet>,
  deleteSheet: (id: string) => del(`/dashboard/sheets/${id}`),
  rows: (sheetId: string) => get(`/dashboard/sheets/${sheetId}/rows`) as Promise<DashboardRow[]>,
  createRow: (sheetId: string, position: number, columns_count: number) => post(`/dashboard/sheets/${sheetId}/rows`, { position, columns_count }) as Promise<DashboardRow>,
  updateRow: (id: string, data: Partial<Pick<DashboardRow, 'position'|'columns_count'>>) => put(`/dashboard/rows/${id}`, data) as Promise<DashboardRow>,
  deleteRow: (id: string) => del(`/dashboard/rows/${id}`),
  widgets: (rowId: string) => get(`/dashboard/rows/${rowId}/widgets`) as Promise<DashboardWidget[]>,
  createWidget: (rowId: string, data: Pick<DashboardWidget, 'position'|'name'|'widget_type'|'frequency'|'calculation_scope'>) => post(`/dashboard/rows/${rowId}/widgets`, data) as Promise<DashboardWidget>,
  updateWidget: (id: string, data: Partial<Pick<DashboardWidget, 'position'|'name'|'widget_type'|'frequency'|'calculation_scope'>>) => put(`/dashboard/widgets/${id}`, data) as Promise<DashboardWidget>,
  deleteWidget: (id: string) => del(`/dashboard/widgets/${id}`),
  searches: (widgetId: string) => get(`/dashboard/widgets/${widgetId}/searches`) as Promise<DashboardSearch[]>,
  createSearch: (widgetId: string, data: Omit<DashboardSearch, 'uuid'|'widget_uuid'>) => post(`/dashboard/widgets/${widgetId}/searches`, data) as Promise<DashboardSearch>,
  updateSearch: (widgetId: string, id: string, data: Partial<Omit<DashboardSearch, 'uuid'|'widget_uuid'>>) => put(`/dashboard/widgets/${widgetId}/searches/${id}`, data) as Promise<DashboardSearch>,
  deleteSearch: (widgetId: string, id: string) => del(`/dashboard/widgets/${widgetId}/searches/${id}`),
  calculations: (widgetId: string) => get(`/dashboard/widgets/${widgetId}/calculations`) as Promise<DashboardCalculation[]>,
  createCalculation: (widgetId: string, data: Omit<DashboardCalculation, 'uuid'|'widget_uuid'>) => post(`/dashboard/widgets/${widgetId}/calculations`, data) as Promise<DashboardCalculation>,
  updateCalculation: (widgetId: string, id: string, data: Partial<Omit<DashboardCalculation, 'uuid'|'widget_uuid'>>) => put(`/dashboard/widgets/${widgetId}/calculations/${id}`, data) as Promise<DashboardCalculation>,
  deleteCalculation: (widgetId: string, id: string) => del(`/dashboard/widgets/${widgetId}/calculations/${id}`)
};
