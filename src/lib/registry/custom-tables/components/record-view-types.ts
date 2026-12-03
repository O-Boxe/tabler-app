import type { CustomTableField } from '../../custom-table-fields/custom-table-field-type';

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

export function getSelectFieldOptions(field: CustomTableField): SelectFieldOption[] {
	const options = field.props?.options;
	if (!Array.isArray(options)) return [];

	return options.map((option) => {
		if (!isObject(option)) {
			return { value: option, label: typeof option === 'string' ? option : String(option) };
		}

		const value = 'value' in option ? option.value : option;
		const label =
			typeof option.label === 'string'
				? option.label
				: typeof value === 'string'
					? value
					: JSON.stringify(value);

		return { value, label };
	});
}

export function isViewLayoutComponent(value: unknown): value is ViewLayoutComponent {
	if (!isObject(value) || typeof value.type !== 'string') return false;

	if (value.type === 'field_value') return typeof value.field_uuid === 'string';
	if (value.type === 'select_steps') {
		return typeof value.field_uuid === 'string' && Array.isArray(value.order);
	}
	if (value.type === 'block_2' || value.type === 'block_3') {
		const expectedCount = value.type === 'block_2' ? 2 : 3;
		return (
			Array.isArray(value.children) &&
			value.children.length === expectedCount &&
			value.children.every(isViewLayoutComponent)
		);
	}

	return false;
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
