import type { CustomFieldType } from '../../custom-table-field-type';
import RoleConfig from './components/RoleConfig.svelte';
import RoleInput from './components/RoleInput.svelte';
import RoleDisplay from './components/RoleDisplay.svelte';
import type { RoleFieldConfig, RoleFieldValue } from './types';

const roleFieldType: CustomFieldType<RoleFieldConfig, RoleFieldValue> = {
	type: 'role',
	label: 'Role',
	description: 'Assigné un role',
	filterOperators: ['eq', 'ne'],
    filterOperatorsToFieldType:null,
    bindableTypes:null,
	defaultConfig: () => ({ role_uuid: '' }),
	ConfigComponent: RoleConfig,
	InputComponent: RoleInput,
	DisplayComponent: RoleDisplay
};

export type { RoleFieldConfig, RoleFieldValue };
export default roleFieldType;
