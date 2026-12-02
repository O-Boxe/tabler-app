export interface RelationFieldConfig {
	table_uuid: string;
}

export type RelationRecordId = string | number;

export type RelationFieldValue = RelationRecordId | null;

export function toggleRelationRecordId(
	selectedIds: RelationRecordId[],
	recordId: RelationRecordId,
	required: boolean
): RelationRecordId[] | null {
	const isSelected = selectedIds.some((id) => String(id) === String(recordId));

	if (!isSelected) return [...selectedIds, recordId];

	const next = selectedIds.filter((id) => String(id) !== String(recordId));
	return required && next.length === 0 ? null : next;
}
