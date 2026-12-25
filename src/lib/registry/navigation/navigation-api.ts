import { del, get, post, put } from '#lib/api.js';
import type {
  MoveNavigationItemPayload,
  NavigationGroup,
  NavigationGroupCustomTable,
  NavigationGroupDashboardSheet
} from './navigation-types';

export const navigationApi = {
  groups: () => get('/navigation/groups') as Promise<NavigationGroup[]>,
  createGroup: (name: string, position = 0) =>
    post('/navigation/groups', { name, position }) as Promise<NavigationGroup>,
  updateGroup: (uuid: string, data: Partial<Pick<NavigationGroup, 'name' | 'position'>>) =>
    put(`/navigation/groups/${uuid}`, data) as Promise<NavigationGroup>,
  deleteGroup: (uuid: string) => del(`/navigation/groups/${uuid}`),

  hiddenTables: () => get('/navigation/hidden-tables') as Promise<string[]>,
  hideTable: (tableUuid: string) => post(`/navigation/tables/${tableUuid}/hide`, {}),
  showTable: (tableUuid: string) => del(`/navigation/tables/${tableUuid}/show`),

  groupTables: (groupUuid: string) =>
    get(`/navigation/groups/${groupUuid}/tables`) as Promise<NavigationGroupCustomTable[]>,
  moveTable: (tableUuid: string, payload: MoveNavigationItemPayload) =>
    put(`/navigation/tables/${tableUuid}/move`, payload) as Promise<NavigationGroupCustomTable>,
  unlinkTable: (groupUuid: string, tableUuid: string) =>
    del(`/navigation/groups/${groupUuid}/tables/${tableUuid}`),

  groupSheets: (groupUuid: string) =>
    get(`/navigation/groups/${groupUuid}/sheets`) as Promise<NavigationGroupDashboardSheet[]>,
  moveSheet: (sheetUuid: string, payload: MoveNavigationItemPayload) =>
    put(`/navigation/sheets/${sheetUuid}/move`, payload) as Promise<NavigationGroupDashboardSheet>,
  unlinkSheet: (groupUuid: string, sheetUuid: string) =>
    del(`/navigation/groups/${groupUuid}/sheets/${sheetUuid}`)
};
