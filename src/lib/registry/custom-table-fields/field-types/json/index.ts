import type { CustomFieldType } from '../../custom-table-field-type';
import JsonInput from './components/JsonInput.svelte';
import JsonDisplay from './components/JsonDisplay.svelte';
import type { JsonFieldConfig, JsonFieldValue } from './types';

const jsonFieldType: CustomFieldType<JsonFieldConfig, JsonFieldValue> = {
	type: 'json',
	label: 'JSON',
	description: 'Une valeur JSON structurée',
	filterOperators: [],
    filterOperatorsToFieldType:null,
    bindableTypes:null,
	defaultConfig: () => ({}),
	ConfigComponent: null,
	InputComponent: JsonInput,
	DisplayComponent: JsonDisplay
};

export type { JsonFieldConfig, JsonFieldValue };
export default jsonFieldType;
