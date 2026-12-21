import type { CustomFieldType } from '../../custom-table-field-type';
import MultiSelectConfig from './components/MultiSelectConfig.svelte';
import MultiSelectInput from './components/MultiSelectInput.svelte';
import MultiSelectDisplay from './components/MultiSelectDisplay.svelte';
import type { MultiSelectFieldConfig, MultiSelectFieldValue } from './types';

const multiSelectFieldType: CustomFieldType<MultiSelectFieldConfig, MultiSelectFieldValue> = {
	type: 'multi_select',
	label: 'Sélection multiple',
	description: 'Choisir plusieurs valeurs parmi une liste',
	filterOperators: ['eq', 'ne', 'contains', 'in'],
    filterOperatorsToFieldType:{
        contains:"select"
    },
    bindableTypes:null,
	defaultConfig: () => ({ options: [] }),
	ConfigComponent: MultiSelectConfig,
	InputComponent: MultiSelectInput,
	DisplayComponent: MultiSelectDisplay
};

export type { MultiSelectFieldConfig, MultiSelectFieldValue, MultiSelectOption } from './types';
export default multiSelectFieldType;
