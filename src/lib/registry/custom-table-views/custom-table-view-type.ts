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

export interface CustomTableView extends RegistryItem {
	table_uuid: string;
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
	description?: string;
	Component: Component<any>;
}
