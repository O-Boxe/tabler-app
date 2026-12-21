import type { CustomFieldType } from '../../custom-table-field-type';

import UUIDDisplay from './components/UUIDDisplay.svelte';

import type { UUIDFieldConfig, UUIDFieldValue } from './types';

export const textFieldType: CustomFieldType<UUIDFieldConfig, UUIDFieldValue> = {
	type: 'id',
	label: 'ID',
	description: 'Un id unique',
	filterOperators: [
		'eq',
		'ne',
		'gt',
		'gte',
		'lt',
		'lte',
		'in',
		'contains',
		'starts_with',
		'ends_with'
	],
    filterOperatorsToFieldType:{
        "in" : "relation_multiple"
    },
    bindableTypes:null,

	defaultConfig: () => ({}),

	ConfigComponent: null,
	InputComponent: null,
	DisplayComponent: UUIDDisplay
};

export type { UUIDFieldConfig, UUIDFieldValue };
export default textFieldType;
