import type { CustomTableField } from './custom-table-field-type';
import type { Constant } from '../constants/constant-type';

export function supportsFieldDefaultValue(fieldType: string): boolean {
	return [
		'text',
		'number',
		'decimal',
		'boolean',
		'date',
		'date_time',
		'select',
		'multi_select',
		'json',
		'relation',
		'relation_multiple',
		'uuid',
		'role'
	].includes(fieldType);
}

export function resolveFieldDefaultValue(
	field: Pick<CustomTableField, 'field_type' | 'props'>,
	availableConstants: Constant[]
): unknown {
	const props = field.props ?? {};
	const constantUuid = props.constant_default_value;

	if (typeof constantUuid === 'string') {
		return availableConstants.find(
			(constant) => constant.uuid === constantUuid && constant.field_type === field.field_type
		)?.value ?? null;
	}

	return props.default_value ?? null;
}
