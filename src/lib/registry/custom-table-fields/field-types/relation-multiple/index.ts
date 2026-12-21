import type { CustomFieldType } from '../../custom-table-field-type';
import RelationMultipleConfig from './components/RelationMultipleConfig.svelte';
import RelationMultipleDisplay from './components/RelationMultipleDisplay.svelte';
import RelationMultipleInput from './components/RelationMultipleInput.svelte';
import RelationMultipleLineFieldInput from './components/RelationMultipleLineFieldInput.svelte';
import type { RelationMultipleFieldConfig, RelationMultipleFieldValue } from './types';
import { customTables } from '../../../custom-tables/custom-tables-registry';

export type {
	LineManagementColumn,
	LineManagementConfig,
	LineManagementField,
	RelationMultipleFieldEntry,
	RelationMultipleFieldConfig,
	RelationMultipleLineValue,
	RelationMultipleFieldValue
} from './types';
export type { RelationFieldConfig } from '../relation/types';

const relationMultipleFieldType: CustomFieldType<
	RelationMultipleFieldConfig,
	RelationMultipleFieldValue
> = {
	type: 'relation_multiple',
	label: 'Relations multiples',
	description: 'Références vers plusieurs enregistrements d’une autre table',
	filterOperators: ['contains', 'in'],
    filterOperatorsToFieldType:{
        "contains":"relation"
    },
    bindableTypes:null,
	defaultConfig: () => ({
		table_uuid: '',
		line_management: {
			enabled: false,
			hide_column_labels: false,
			hide_field_labels: false,
			show_row_numbers: false,
			columns: []
		}
	}),
	getChildFields: (config) => customTables.get(config.table_uuid)?.custom_fields ?? [],
	ConfigComponent: RelationMultipleConfig,
	InputComponent: RelationMultipleInput,
	LineInputComponent: RelationMultipleLineFieldInput,
	DisplayComponent: RelationMultipleDisplay
};

export default relationMultipleFieldType;
