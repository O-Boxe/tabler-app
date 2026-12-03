import type { RelationFieldConfig, RelationRecordId } from '../relation/types';

export interface RelationMultipleLineValue {
	id?: RelationRecordId;
	[fieldName: string]: unknown;
}

export type RelationMultipleFieldEntry = RelationRecordId | RelationMultipleLineValue;
export type RelationMultipleFieldValue = RelationMultipleFieldEntry[];

export interface LineManagementField {
	field_uuid: string;
	hidden?: boolean;
}

export interface LineManagementColumn {
	label: string;
	fields: LineManagementField[];
}

export interface LineManagementConfig {
	enabled: boolean;
	hide_column_labels: boolean;
	hide_field_labels: boolean;
	show_row_numbers?: boolean;
	columns: LineManagementColumn[];
	header_field_uuid?: string;
	footer_field_uuid?: string;
}

export interface RelationMultipleFieldConfig extends RelationFieldConfig {
	line_management?: LineManagementConfig;
}

export type { RelationFieldConfig };
