import { writable } from 'svelte/store';
import { createRegistry, createTypeRegistry } from '../registry';
import type {
	CustomTableView,
	CustomTableViewTypeDefinition
} from './custom-table-view-type';
import { databaseTableViewType } from './custom-table-view-types/database-table';
import { kanbanViewType } from './custom-table-view-types/kanban';
import { calendarViewType } from './custom-table-view-types/calendar';
import { planningViewType } from './custom-table-view-types/planning';

/**
 * Configured list views, indexed by their own UUID.
 *
 * A table can have multiple views, and several tables can use the same view type.
 */
export const customTableViews = createRegistry<CustomTableView>();

/** UUID of the view currently selected for the active table page. */
export const selectedCustomTableViewUuid = writable<string | null>(null);

/**
 * Available list-view implementations, indexed by their type.
 */
export const customTableViewTypes =
	createTypeRegistry<CustomTableViewTypeDefinition>();

/**
 * Register every available list-view implementation.
 *
 * This only registers view types; it does not load or register saved view
 * configurations from the API.
 */
export function registerCustomTableViewTypes() {
	customTableViewTypes.clear();
	customTableViewTypes.register(databaseTableViewType);
	customTableViewTypes.register(kanbanViewType);
	customTableViewTypes.register(calendarViewType);
	customTableViewTypes.register(planningViewType);
}

export function getCustomTableViewsByTable(tableUuid: string): CustomTableView[] {
	return customTableViews.getAll().filter((view) => view.table_uuid === tableUuid);
}

export function getCustomTableViewTypes(): CustomTableViewTypeDefinition[] {
	return customTableViewTypes.getAll();
}
