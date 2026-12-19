export interface RoleFilterField {
	uuid: string;
	field_type: string;
	normalized_name: string;
}

export function resolveRoleFilterFields<T extends RoleFilterField>(
	fields: T[],
	configuredFieldUuids?: readonly string[] | null
) {
	const filterableFields = fields.filter(
		(field) => field.field_type !== 'role' && field.field_type !== 'role_multiple'
	);

	if (configuredFieldUuids == null) {
		return filterableFields.filter(
			(field) => field.field_type === 'id' || field.normalized_name === 'id'
		);
	}

	return filterableFields.filter((field) => configuredFieldUuids.includes(field.uuid));
}
