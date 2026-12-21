import type { CustomFieldType } from '../../custom-table-field-type';
import DateTimeDisplay from '../datetime/components/DateTimeDisplay.svelte';
import DateTimeInput from '../datetime/components/DateTimeInput.svelte';
import type { CreatedAtFieldConfig, CreatedAtFieldValue } from './types';

const createdAtFieldType: CustomFieldType<CreatedAtFieldConfig, CreatedAtFieldValue> = {
	type: 'created_at',
	label: 'Date de création',
	description: 'Date et heure automatiques de création de l’enregistrement',
	filterOperators: ['eq', 'ne', 'gt', 'gte', 'lt', 'lte'],
    filterOperatorsToFieldType:null,
    bindableTypes:null,
	defaultConfig: () => ({}),
	ConfigComponent: null,
	FilterInputComponent: DateTimeInput,
	InputComponent: null,
	DisplayComponent: DateTimeDisplay
};

export type { CreatedAtFieldConfig, CreatedAtFieldValue };
export default createdAtFieldType;
