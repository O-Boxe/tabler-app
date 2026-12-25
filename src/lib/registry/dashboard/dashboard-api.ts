import { del, get, post, put } from '#lib/api.js';
import type { DashboardCalculation, DashboardRow, DashboardSearch, DashboardSheet, DashboardWidget, DashboardWidgetDetails, DashboardWidgetPayload, DashboardWidgetTestResult } from './dashboard-types';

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
  widget: (id: string) => get(`/dashboard/widgets/${id}`) as Promise<DashboardWidgetDetails>,
  createWidget: (rowId: string, payload: DashboardWidgetPayload) => post(`/dashboard/rows/${rowId}/widgets`, payload) as Promise<DashboardWidgetDetails>,
  updateWidget: (id: string, payload: DashboardWidgetPayload) => put(`/dashboard/widgets/${id}`, payload) as Promise<DashboardWidgetDetails>,
  moveWidget: (id: string, row_uuid: string, position: number, swap_widget_uuid?: string) => post(`/dashboard/widgets/${id}/move`, { row_uuid, position, swap_widget_uuid }),
  testWidget: (id: string) => post(`/dashboard/widgets/${id}/test`, {}) as Promise<DashboardWidgetTestResult>,
  deleteWidget: (id: string) => del(`/dashboard/widgets/${id}`)
};


// Notifie les composants de navigation montés lorsqu'une feuille change.
type DashboardSheetsListener = () => void;
const dashboardSheetsListeners = new Set<DashboardSheetsListener>();

export function subscribeDashboardSheets(listener: DashboardSheetsListener) {
  dashboardSheetsListeners.add(listener);
  return () => dashboardSheetsListeners.delete(listener);
}

export function notifyDashboardSheetsChanged() {
  for (const listener of dashboardSheetsListeners) listener();
}
