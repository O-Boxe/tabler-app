import type { CustomFieldType } from '../../custom-table-field-type';
import BooleanInput from './components/BooleanInput.svelte';
import BooleanDisplay from './components/BooleanDisplay.svelte';
import type { BooleanFieldConfig, BooleanFieldValue } from './types';

const booleanFieldType: CustomFieldType<BooleanFieldConfig, BooleanFieldValue> = {
	type: 'boolean',
	label: 'Booléen',
	description: 'Une valeur vraie ou fausse',
	defaultConfig: () => ({}),
	ConfigComponent: null,
	InputComponent: BooleanInput,
	DisplayComponent: BooleanDisplay
};

export type { BooleanFieldConfig, BooleanFieldValue };
export default booleanFieldType;
