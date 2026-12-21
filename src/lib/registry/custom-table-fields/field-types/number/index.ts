import type { CustomFieldType } from '../../custom-table-field-type';
import NumberConfig from './components/NumberConfig.svelte';
import NumberInput from './components/NumberInput.svelte';
import NumberDisplay from './components/NumberDisplay.svelte';
import type { NumberFieldConfig, NumberFieldValue } from './types';

const numberFieldType: CustomFieldType<NumberFieldConfig, NumberFieldValue> = {
	type: 'number',
	label: 'Nombre',
	description: 'Un nombre entier ou décimal',
	filterOperators: ['eq', 'ne', 'gt', 'gte', 'lt', 'lte'],
    filterOperatorsToFieldType:null,
    bindableTypes:null,
	defaultConfig: () => ({ min: undefined, max: undefined }),
	ConfigComponent: NumberConfig,
	InputComponent: NumberInput,
	DisplayComponent: NumberDisplay
};

export type { NumberFieldConfig, NumberFieldValue };
export default numberFieldType;
