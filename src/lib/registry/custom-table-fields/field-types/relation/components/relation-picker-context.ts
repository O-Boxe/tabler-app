export type RelationRecord = {
	id: string | number;
	table_uuid: string;
	values: Record<string, unknown>;
};

export type RelationPickerRequest = {
	tableUuid: string;
	onSelect: (record: RelationRecord) => void;
};

export type RelationPickerContext = {
	openPicker: (request: RelationPickerRequest) => void;
};

export const RELATION_PICKER_CONTEXT = Symbol('relation-picker');
