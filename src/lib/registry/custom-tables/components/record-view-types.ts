import type { CustomTableField } from '../../custom-table-fields/custom-table-field-type';
import { cloneRecordViewLayout, isRecordViewLayoutComponent } from './record-view-components';

export { getSelectFieldOptions } from './record-view-components/select_steps/options';

export type CustomTableRecord = {
	id: string | number;
	table_uuid: string;
	values: Record<string, unknown>;
};

export type FieldValueViewComponent = {
	type: 'field_value';
	field_uuid: string;
};

export type ViewBlockComponent = {
	type: 'block_2' | 'block_3';
	children: ViewLayoutComponent[];
};

export type SelectStepsViewComponent = {
	type: 'select_steps';
	field_uuid: string;
	order: unknown[];
};

export type SelectFieldOption = {
	value: unknown;
	label: string;
};

export type ViewLayoutComponent =
	FieldValueViewComponent | ViewBlockComponent | SelectStepsViewComponent;

export type CustomTableView = {
	uuid: string;
	table_uuid: string;
	name: string;
	layout: ViewLayoutComponent[];
	created_at: string;
	updated_at: string;
};

export function createDefaultViewLayout(fields: CustomTableField[]): FieldValueViewComponent[] {
	return fields.map((field) => ({ type: 'field_value', field_uuid: field.uuid }));
}

export function isViewLayoutComponent(value: unknown): value is ViewLayoutComponent {
	return isRecordViewLayoutComponent(value);
}

export function cloneViewLayout(layout: ViewLayoutComponent[]): ViewLayoutComponent[] {
	return cloneRecordViewLayout(layout);
}

export function isCustomTableView(value: unknown): value is CustomTableView {
	return (
		isObject(value) &&
		typeof value.uuid === 'string' &&
		typeof value.table_uuid === 'string' &&
		typeof value.name === 'string' &&
		Array.isArray(value.layout) &&
		value.layout.every(isViewLayoutComponent) &&
		typeof value.created_at === 'string' &&
		typeof value.updated_at === 'string'
	);
}

export function isCustomTableRecord(value: unknown): value is CustomTableRecord {
	return (
		isObject(value) &&
		(typeof value.id === 'string' || typeof value.id === 'number') &&
		typeof value.table_uuid === 'string' &&
		isObject(value.values)
	);
}

export function isFieldValueLayout(
	layout: ViewLayoutComponent[]
): layout is FieldValueViewComponent[] {
	return layout.every((component) => component.type === 'field_value');
}

function isObject(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}
