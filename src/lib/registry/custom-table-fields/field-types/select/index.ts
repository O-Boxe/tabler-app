import type { CustomFieldType } from '../../custom-table-field-type';
import SelectConfig from './components/SelectConfig.svelte';
import SelectInput from './components/SelectInput.svelte';
import SelectDisplay from './components/SelectDisplay.svelte';
import type { SelectFieldConfig, SelectFieldValue } from './types';

const selectFieldType: CustomFieldType<SelectFieldConfig, SelectFieldValue> = {
	type: 'select',
	label: 'Sélection',
	description: 'Choisir une valeur parmi une liste',
	filterOperators: ['eq', 'ne', 'in', 'contains'],
    filterOperatorsToFieldType:{
        "in":"multi_select"
    },
    bindableTypes:null,
	defaultConfig: () => ({ options: [] }),
	ConfigComponent: SelectConfig,
	InputComponent: SelectInput,
	DisplayComponent: SelectDisplay
};

export type { SelectFieldConfig, SelectFieldValue, SelectOption } from './types';
export default selectFieldType;
