import type { CustomTableViewTypeDefinition } from '../../custom-table-view-type';
import CalendarView from './calendar-view.svelte';
import CalendarViewConfig from './calendar-view-config.svelte';
import { CalendarDays } from '@lucide/svelte';

export const calendarViewType: CustomTableViewTypeDefinition = {
	type: 'calendar',
	label: 'Calendrier',
	icon: CalendarDays,
	description: 'Afficher les enregistrements dans un calendrier par semaine ou par mois à partir d’un champ Date ou Date et heure.',
	ConfigComponent: CalendarViewConfig,
	Component: CalendarView
};
