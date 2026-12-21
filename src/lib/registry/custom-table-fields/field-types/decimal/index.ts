import type { CustomFieldType } from '../../custom-table-field-type';
import DecimalConfig from './components/DecimalConfig.svelte';
import DecimalInput from './components/DecimalInput.svelte';
import DecimalDisplay from './components/DecimalDisplay.svelte';
import type { DecimalFieldConfig, DecimalFieldValue } from './types';

const decimalFieldType: CustomFieldType<DecimalFieldConfig, DecimalFieldValue> = {
	type: 'decimal',
	label: 'Décimal',
	description: 'Un nombre décimal à précision définie',
	filterOperators: [],
    filterOperatorsToFieldType:null,
    bindableTypes:null,
	defaultConfig: () => ({ min: undefined, max: undefined, precision: 18, scale: 2 }),
	ConfigComponent: DecimalConfig,
	InputComponent: DecimalInput,
	DisplayComponent: DecimalDisplay
};

export type { DecimalFieldConfig, DecimalFieldValue };
export default decimalFieldType;
