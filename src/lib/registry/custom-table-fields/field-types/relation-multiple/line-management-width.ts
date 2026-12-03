import type { CustomTableField } from '../../custom-table-field-type';

function isObject(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function getLineManagementMinimumWidth(field: CustomTableField) {
	if (field.field_type !== 'relation_multiple' || !isObject(field.props)) return 0;

	const lineManagement = field.props.line_management;
	if (!isObject(lineManagement) || lineManagement.enabled !== true) return 0;
	if (!Array.isArray(lineManagement.columns) || lineManagement.columns.length === 0) return 0;

	return lineManagement.columns.length * 150 + 60;
}
