import type { CustomTableViewTypeDefinition } from '../../custom-table-view-type';
import KanbanView from './kanban-view.svelte';
import { Columns3 } from '@lucide/svelte';

export const kanbanViewType: CustomTableViewTypeDefinition = {
	type: 'kanban',
	label: 'Kanban',
	icon: Columns3,
	description: 'Organiser les enregistrements en colonnes à partir d’un champ de type Sélection.',
	Component: KanbanView
};
