import type { CustomFieldType } from '../../custom-table-field-type';
import DateTimeDisplay from '../datetime/components/DateTimeDisplay.svelte';
import DateTimeInput from '../datetime/components/DateTimeInput.svelte';
import type { UpdatedAtFieldConfig, UpdatedAtFieldValue } from './types';

const updatedAtFieldType: CustomFieldType<UpdatedAtFieldConfig, UpdatedAtFieldValue> = {
	type: 'updated_at',
	label: 'Date de modification',
	description: 'Date et heure automatiques de dernière modification de l’enregistrement',
	filterOperators: ['eq', 'ne', 'gt', 'gte', 'lt', 'lte'],
    filterOperatorsToFieldType:null,
    bindableTypes:null,
	defaultConfig: () => ({}),
	ConfigComponent: null,
	FilterInputComponent: DateTimeInput,
	InputComponent: null,
	DisplayComponent: DateTimeDisplay
};

export type { UpdatedAtFieldConfig, UpdatedAtFieldValue };
export default updatedAtFieldType;
