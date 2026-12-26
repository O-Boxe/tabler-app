import type { CustomFieldType } from '../../custom-table-field-type';
import DateInput from './components/DateInput.svelte';
import DateDisplay from './components/DateDisplay.svelte';
import type { DateFieldConfig, DateFieldValue } from './types';
import { DATE_INSERTS } from '../shared/date-insertions';

const dateFieldType: CustomFieldType<DateFieldConfig, DateFieldValue> = {
	type: 'date',
	label: 'Date',
	description: 'Une date au format AAAA-MM-JJ',
	filterOperators: ['eq', 'ne', 'gt', 'gte', 'lt', 'lte'],
	filterOperatorsToFieldType: null,
	bindableTypes: null,
	inserts: DATE_INSERTS,
	defaultConfig: () => ({}),
	ConfigComponent: null,
	InputComponent: DateInput,
	DisplayComponent: DateDisplay
};

export type { DateFieldConfig, DateFieldValue };
export default dateFieldType;
