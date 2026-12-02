import type { CustomFieldType } from '../../custom-table-field-type';
import RelationConfig from '../relation/components/RelationConfig.svelte';
import RelationMultipleDisplay from './components/RelationMultipleDisplay.svelte';
import RelationMultipleInput from './components/RelationMultipleInput.svelte';
import type { RelationFieldConfig } from '../relation/types';
import type { RelationMultipleFieldValue } from './types';
import { customTables } from '../../../custom-tables/custom-tables-registry';

const relationMultipleFieldType: CustomFieldType<RelationFieldConfig, RelationMultipleFieldValue> =
	{
		type: 'relation_multiple',
		label: 'Relations multiples',
		description: 'Références vers plusieurs enregistrements d’une autre table',
		filterOperators: ['contains', 'in'],
		defaultConfig: () => ({ table_uuid: '' }),
		getChildFields: (config) => customTables.get(config.table_uuid)?.custom_fields ?? [],
		ConfigComponent: RelationConfig,
		InputComponent: RelationMultipleInput,
		DisplayComponent: RelationMultipleDisplay
	};

export type { RelationFieldConfig, RelationMultipleFieldValue };
export default relationMultipleFieldType;
