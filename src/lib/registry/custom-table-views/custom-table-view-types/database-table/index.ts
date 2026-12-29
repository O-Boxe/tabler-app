import type { CustomTableViewTypeDefinition } from '../../custom-table-view-type';
import DatabaseTable from './database-table.svelte';

export const databaseTableViewType: CustomTableViewTypeDefinition = {
	type: 'database-table',
	label: 'Tableau',
	description: 'Afficher les enregistrements sous forme de tableau avec filtres, colonnes et pagination.',
	Component: DatabaseTable
};
