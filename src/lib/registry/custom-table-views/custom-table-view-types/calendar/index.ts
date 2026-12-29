import type { CustomTableViewTypeDefinition } from '../../custom-table-view-type';
import CalendarView from './calendar-view.svelte';

export const calendarViewType: CustomTableViewTypeDefinition = {
	type: 'calendar',
	label: 'Calendrier',
	description: 'Afficher les enregistrements dans un calendrier par semaine ou par mois à partir d’un champ Date ou Date et heure.',
	Component: CalendarView
};
