import type { CustomFieldType } from '../../custom-table-field-type';

import UUIDDisplay from './components/UUIDDisplay.svelte';

import type { UUIDFieldConfig, UUIDFieldValue } from './types';

export const textFieldType: CustomFieldType<UUIDFieldConfig, UUIDFieldValue> = {
	type: 'uuid',
	label: 'UUID',
	description: 'Un id unique',
	filterOperators: ['eq', 'ne', 'in', 'contains', 'starts_with', 'ends_with'],
    filterOperatorsToFieldType:null,
    bindableTypes:null,

	defaultConfig: () => ({}),

	ConfigComponent: null,
	InputComponent: null,
	DisplayComponent: UUIDDisplay
};

export type { UUIDFieldConfig, UUIDFieldValue };
export default textFieldType;
