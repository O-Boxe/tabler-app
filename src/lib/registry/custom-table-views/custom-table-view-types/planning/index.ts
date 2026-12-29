import type { CustomTableViewTypeDefinition } from '../../custom-table-view-type';
import PlanningView from './planning-view.svelte';

export const planningViewType: CustomTableViewTypeDefinition = {
	type: 'planning',
	label: 'Planning',
	description: 'Planifier les enregistrements sur une journée à partir de deux champs Date et heure (début et fin).',
	Component: PlanningView
};
