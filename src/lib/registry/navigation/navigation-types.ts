export interface NavigationGroup {
  uuid: string;
  name: string;
  position: number;
  created_at: string;
  updated_at: string;
}

export interface NavigationGroupCustomTable {
  uuid: string;
  group_uuid: string;
  table_uuid: string;
  position: number;
}

export interface NavigationGroupDashboardSheet {
  uuid: string;
  group_uuid: string;
  dashboard_sheet_uuid: string;
  position: number;
}

export interface NavigationGroupContent {
  uuid: string;
  group_uuid: string;
  tables: NavigationGroupCustomTable[];
  sheets: NavigationGroupDashboardSheet[];
}

export interface HiddenCustomTable {
  uuid: string;
}

export interface MoveNavigationItemPayload {
  group_uuid: string;
  position: number;
}
