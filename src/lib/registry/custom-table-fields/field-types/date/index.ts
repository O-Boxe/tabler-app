import type { CustomFieldType } from '../../custom-table-field-type';
import DateInput from './components/DateInput.svelte';
import DateDisplay from './components/DateDisplay.svelte';
import type { DateFieldConfig, DateFieldValue } from './types';

const dateFieldType: CustomFieldType<DateFieldConfig, DateFieldValue> = {
	type: 'date',
	label: 'Date',
	description: 'Une date au format AAAA-MM-JJ',
	filterOperators: ['eq', 'ne', 'gt', 'gte', 'lt', 'lte'],
	filterOperatorsToFieldType: null,
	bindableTypes: null,
	inserts: [{ label: 'Date du jour au moment de la requête', value: 'date' }],
	defaultConfig: () => ({}),
	ConfigComponent: null,
	InputComponent: DateInput,
	DisplayComponent: DateDisplay
};

export type { DateFieldConfig, DateFieldValue };
export default dateFieldType;
