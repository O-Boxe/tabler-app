import type { Component } from 'svelte';
import type { RegistryItem } from '../registry';

/**
 * A saved view used to display a collection of records belonging to a custom table.
 *
 * The view type selects the list presentation (table, kanban, calendar, ...),
 * while props contains the type-specific configuration.
 */
export type CustomTableViewType = string;

export type CustomTableViewProps = Record<string, unknown>;

/** Reserved identifier used by the selector and renderer for the built-in view. */
export const DEFAULT_CUSTOM_TABLE_VIEW_UUID_PREFIX = 'default:';

export function getDefaultCustomTableViewUuid(tableUuid: string): string {
	return `${DEFAULT_CUSTOM_TABLE_VIEW_UUID_PREFIX}${tableUuid}`;
}

export function createDefaultCustomTableView(tableUuid: string): CustomTableView {
	return {
		uuid: getDefaultCustomTableViewUuid(tableUuid),
		table_uuid: tableUuid,
		type: 'database-table',
		props: {}
	};
}

export interface CustomTableView extends RegistryItem {
	table_uuid: string;
	name?: string;
	type: CustomTableViewType;
	props: CustomTableViewProps;
}

/**
 * Runtime definition registered by each supported list-view implementation.
 * Kept separate from CustomTableView, which represents a configured view
 * associated with a concrete custom table.
 */
export interface CustomTableViewTypeDefinition {
	type: CustomTableViewType;
	label: string;
	icon: Component<any>;
	description?: string;
	ConfigComponent: Component<any>;
	Component: Component<any>;
}
