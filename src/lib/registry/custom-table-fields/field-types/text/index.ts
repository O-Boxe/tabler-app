import type { CustomFieldType } from '../../custom-table-field-type';

import TextConfig from './components/TextConfig.svelte';
import TextInput from './components/TextInput.svelte';
import TextDisplay from './components/TextDisplay.svelte';

import type { TextFieldConfig, TextFieldValue } from './types';

export const textFieldType: CustomFieldType<TextFieldConfig, TextFieldValue> = {
	type: 'text',
	label: 'Text',
	description: 'A simple text field',
	filterOperators: ['eq', 'ne', 'contains', 'starts_with', 'ends_with'],
    filterOperatorsToFieldType:null,
    bindableTypes:null,

	defaultConfig: () => ({
		placeholder: 'mon texte...',
		min_length: undefined,
		max_length: undefined,
		multiline: false
	}),

	ConfigComponent: TextConfig,
	InputComponent: TextInput,
	DisplayComponent: TextDisplay
};

export type { TextFieldConfig, TextFieldValue };
export default textFieldType;
