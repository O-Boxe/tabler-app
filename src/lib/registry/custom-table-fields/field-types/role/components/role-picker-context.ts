import type { RoleRecordId } from '../types';

export type RoleRecord = {
	id: RoleRecordId;
	table_uuid: string;
	values: Record<string, unknown>;
};

export type RolePickerRequest = {
	tableUuid: string;
	multiple?: boolean;
	required?: boolean;
	selectedRecordIds?: RoleRecordId[];
	onSelect: (record: RoleRecord) => void;
};

export type RolePickerContext = {
	openPicker: (request: RolePickerRequest) => void;
};

export const RELATION_PICKER_CONTEXT = Symbol('role-picker');
