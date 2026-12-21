import type { CustomFieldType } from '../../custom-table-field-type';
import CalculationConfig from './components/CalculationConfig.svelte';
import CalculationDisplay from './components/CalculationDisplay.svelte';
import CalculationFilterInput from './components/CalculationFilterInput.svelte';
import type { CalculationFieldConfig, CalculationFieldValue } from './types';

const calculationFieldType: CustomFieldType<CalculationFieldConfig, CalculationFieldValue> = {
	type: 'calculation',
	label: 'Calcul',
	description: 'Un résultat numérique calculé à partir de deux champs de la table',
	filterOperators: ['eq', 'ne', 'gt', 'gte', 'lt', 'lte'],
    filterOperatorsToFieldType:null,
    bindableTypes:null,
	defaultConfig: () => ({ left_field: '', right_field: '', operation: 'add' }),
	ConfigComponent: CalculationConfig,
	FilterInputComponent: CalculationFilterInput,
	InputComponent: null,
	DisplayComponent: CalculationDisplay
};

export type { CalculationFieldConfig, CalculationFieldValue, CalculationOperation } from './types';
export default calculationFieldType;
