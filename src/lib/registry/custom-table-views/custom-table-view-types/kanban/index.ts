import type { CustomTableViewTypeDefinition } from '../../custom-table-view-type';
import KanbanView from './kanban-view.svelte';

export const kanbanViewType: CustomTableViewTypeDefinition = {
	type: 'kanban',
	label: 'Kanban',
	description: 'Organiser les enregistrements en colonnes à partir d’un champ de type Sélection.',
	Component: KanbanView
};
