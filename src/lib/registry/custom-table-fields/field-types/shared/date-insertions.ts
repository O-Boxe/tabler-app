import type { FieldInsertOption } from '../../custom-table-field-type';

/**
 * Insertions de dates relatives disponibles dans les filtres.
 * Les valeurs sont des identifiants stables interprétés par l'API
 * au moment de l'exécution de la requête.
 */
const DATE_PERIOD_INSERTS: FieldInsertOption[] = [
	{ label: "Aujourd'hui", value: 'today' },
	{ label: 'Demain', value: 'tomorrow' },
	{ label: 'Hier', value: 'yesterday' },
	{ label: 'Après-demain', value: 'day_after_tomorrow' },
	{ label: 'Dans 7 jours', value: 'in_7_days' },
	{ label: 'Dans 30 jours', value: 'in_30_days' },
	{ label: 'Il y a 7 jours', value: '7_days_ago' },
	{ label: 'Il y a 30 jours', value: '30_days_ago' },

	{ label: 'Début de semaine', value: 'start_of_week' },
	{ label: 'Fin de semaine', value: 'end_of_week' },
	{ label: 'Début de la semaine prochaine', value: 'start_of_next_week' },
	{ label: 'Fin de la semaine prochaine', value: 'end_of_next_week' },

	{ label: 'Début du mois', value: 'start_of_month' },
	{ label: 'Fin du mois', value: 'end_of_month' },
	{ label: 'Début du mois prochain', value: 'start_of_next_month' },
	{ label: 'Fin du mois prochain', value: 'end_of_next_month' },
	{ label: 'Début du mois dernier', value: 'start_of_previous_month' },
	{ label: 'Fin du mois dernier', value: 'end_of_previous_month' },

	{ label: 'Début du trimestre', value: 'start_of_quarter' },
	{ label: 'Fin du trimestre', value: 'end_of_quarter' },
	{ label: 'Début du trimestre prochain', value: 'start_of_next_quarter' },
	{ label: 'Fin du trimestre prochain', value: 'end_of_next_quarter' },
	{ label: 'Début du semestre', value: 'start_of_semester' },
	{ label: 'Fin du semestre', value: 'end_of_semester' },
	{ label: 'Début du semestre prochain', value: 'start_of_next_semester' },
	{ label: 'Fin du semestre prochain', value: 'end_of_next_semester' },

	{ label: "Début de l'année", value: 'start_of_year' },
	{ label: "Fin de l'année", value: 'end_of_year' },
	{ label: "Début de l'année prochaine", value: 'start_of_next_year' },
	{ label: "Fin de l'année prochaine", value: 'end_of_next_year' },
	{ label: "Début de l'année dernière", value: 'start_of_previous_year' },
	{ label: "Fin de l'année dernière", value: 'end_of_previous_year' }
];

export const DATE_INSERTS: FieldInsertOption[] = DATE_PERIOD_INSERTS;

export const DATETIME_INSERTS: FieldInsertOption[] = [
	{ label: 'Maintenant', value: 'date-time' },
	...DATE_PERIOD_INSERTS
];
