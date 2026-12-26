import type { CustomFieldType } from '../../custom-table-field-type';
import DateTimeInput from './components/DateTimeInput.svelte';
import DateTimeDisplay from './components/DateTimeDisplay.svelte';
import type { DateTimeFieldConfig, DateTimeFieldValue } from './types';

const dateTimeFieldType: CustomFieldType<DateTimeFieldConfig, DateTimeFieldValue> = {
	type: 'date_time',
	label: 'Date et heure',
	description: 'Une date et une heure au format RFC3339',
	filterOperators: ['eq', 'ne', 'gt', 'gte', 'lt', 'lte'],
	filterOperatorsToFieldType: null,
	bindableTypes: null,
	inserts: [{ label: 'Date et heure au moment de la requête', value: 'date-time' }],
	defaultConfig: () => ({}),
	ConfigComponent: null,
	InputComponent: DateTimeInput,
	DisplayComponent: DateTimeDisplay
};

export type { DateTimeFieldConfig, DateTimeFieldValue };
export default dateTimeFieldType;
