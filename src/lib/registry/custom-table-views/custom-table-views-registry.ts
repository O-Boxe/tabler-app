import { createRegistry, createTypeRegistry } from '../registry';
import type {
    CustomTableView,
    CustomTableViewTypeDefinition
} from './custom-table-view-type';

/**
 * Configured list views, indexed by their own UUID.
 *
 * A table can have multiple views, and several tables can use the same view type.
 */
export const customTableViews = createRegistry<CustomTableView>();

/**
 * Available list-view implementations, indexed by their type.
 *
 * Register implementations here (for example: table, kanban, calendar).
 */
export const customTableViewTypes =
    createTypeRegistry<CustomTableViewTypeDefinition>();

export function getCustomTableViewsByTable(tableUuid: string): CustomTableView[] {
    return customTableViews.getAll().filter((view) => view.table_uuid === tableUuid);
}

export function getCustomTableViewTypes(): CustomTableViewTypeDefinition[] {
    return customTableViewTypes.getAll();
}
