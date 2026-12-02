import type { RelationRecordId } from '../types';

export type RelationRecord = {
	id: RelationRecordId;
	table_uuid: string;
	values: Record<string, unknown>;
};

export type RelationPickerRequest = {
	tableUuid: string;
	multiple?: boolean;
	required?: boolean;
	selectedRecordIds?: RelationRecordId[];
	onSelect: (record: RelationRecord) => void;
};

export type RelationPickerContext = {
	openPicker: (request: RelationPickerRequest) => void;
};

export const RELATION_PICKER_CONTEXT = Symbol('relation-picker');
