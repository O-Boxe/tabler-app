export interface RelationFilterField {
	uuid: string;
	field_type: string;
	normalized_name: string;
}

export function resolveRelationFilterFields<T extends RelationFilterField>(
	fields: T[],
	configuredFieldUuids?: readonly string[] | null
) {
	const filterableFields = fields.filter(
		(field) => field.field_type !== 'relation' && field.field_type !== 'relation_multiple'
	);

	if (configuredFieldUuids == null) {
		return filterableFields.filter(
			(field) => field.field_type === 'id' || field.normalized_name === 'id'
		);
	}

	return filterableFields.filter((field) => configuredFieldUuids.includes(field.uuid));
}
