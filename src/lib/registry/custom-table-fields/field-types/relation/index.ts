import type { CustomFieldType } from '../../custom-table-field-type';
import RelationConfig from './components/RelationConfig.svelte';
import RelationInput from './components/RelationInput.svelte';
import RelationDisplay from './components/RelationDisplay.svelte';
import { customTables } from '../../../custom-tables/custom-tables-registry';
import type { RelationFieldConfig, RelationFieldValue } from './types';

const relationFieldType: CustomFieldType<RelationFieldConfig, RelationFieldValue> = {
	type: 'relation',
	label: 'Relation',
	description: 'Référence vers un enregistrement d’une autre table',
	filterOperators: ['eq', 'ne', 'in'],
    filterOperatorsToFieldType:{
        "in":"multiple_relation"
    },
    bindableTypes:null,
	defaultConfig: () => ({ table_uuid: '' }),
	getChildFields: (config) => customTables.get(config.table_uuid)?.custom_fields ?? [],
	ConfigComponent: RelationConfig,
	InputComponent: RelationInput,
	DisplayComponent: RelationDisplay
};

export type { RelationFieldConfig, RelationFieldValue };
export default relationFieldType;
