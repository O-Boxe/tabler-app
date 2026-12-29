import type { CustomTableViewTypeDefinition } from '../../custom-table-view-type';
import DatabaseTable from './database-table.svelte';
import DatabaseTableViewConfig from './database-table-view-config.svelte';
import { Table2 } from '@lucide/svelte';

export const databaseTableViewType: CustomTableViewTypeDefinition = {
	type: 'database-table',
	label: 'Tableau',
	icon: Table2,
	description: 'Afficher les enregistrements sous forme de tableau avec filtres, colonnes et pagination.',
	ConfigComponent: DatabaseTableViewConfig,
	Component: DatabaseTable
};
