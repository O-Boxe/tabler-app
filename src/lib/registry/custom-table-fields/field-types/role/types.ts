export interface RoleFieldConfig {
	role_uuid: string;
}

export type RoleRecordId = string | number;

export type RoleFieldValue = RoleRecordId | null;

export function toggleRoleRecordId(
	selectedIds: RoleRecordId[],
	recordId: RoleRecordId,
	required: boolean
): RoleRecordId[] | null {
	const isSelected = selectedIds.some((id) => String(id) === String(recordId));

	if (!isSelected) return [...selectedIds, recordId];

	const next = selectedIds.filter((id) => String(id) !== String(recordId));
	return required && next.length === 0 ? null : next;
}
