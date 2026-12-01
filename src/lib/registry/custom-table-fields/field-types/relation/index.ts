import type { CustomFieldType } from '../../custom-table-field-type';
import RelationConfig from './components/RelationConfig.svelte';
import RelationInput from './components/RelationInput.svelte';
import RelationDisplay from './components/RelationDisplay.svelte';
import type { RelationFieldConfig, RelationFieldValue } from './types';

const relationFieldType: CustomFieldType<RelationFieldConfig, RelationFieldValue> = {
	type: 'relation',
	label: 'Relation',
	description: 'Référence vers un enregistrement d’une autre table',
	defaultConfig: () => ({ table_uuid: '' }),
	ConfigComponent: RelationConfig,
	InputComponent: RelationInput,
	DisplayComponent: RelationDisplay
};

export type { RelationFieldConfig, RelationFieldValue };
export default relationFieldType;
