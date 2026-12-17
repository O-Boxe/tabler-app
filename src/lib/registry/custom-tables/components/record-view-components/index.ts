import type { CustomTableField } from '../../../custom-table-fields/custom-table-field-type';
import { block2Definition } from './block_2';
import { block3Definition } from './block_3';
import { fieldValueDefinition } from './field_value';
import { selectStepsDefinition } from './select_steps';
import type { RecordViewComponentDefinition } from './types';
import type { ViewLayoutComponent } from '../record-view-types';

export const recordViewComponentTypes: Record<
	ViewLayoutComponent['type'],
	RecordViewComponentDefinition
> = {
	field_value: fieldValueDefinition,
	block_2: block2Definition,
	block_3: block3Definition,
	select_steps: selectStepsDefinition
};

export const recordViewComponentDefinitions = Object.values(recordViewComponentTypes);

export function isRecordViewLayoutComponent(value: unknown): value is ViewLayoutComponent {
	if (!isRecord(value) || typeof value.type !== 'string') return false;
	const definition = recordViewComponentDefinitions.find(
		(candidate) => candidate.type === value.type
	);
	return definition?.isValid(value, isRecordViewLayoutComponent) ?? false;
}

export function cloneRecordViewLayout(layout: ViewLayoutComponent[]): ViewLayoutComponent[] {
	return layout.map((component) =>
		recordViewComponentTypes[component.type].clone(component, cloneRecordViewLayout)
	);
}

export function getCompatibleFields(
	definition: RecordViewComponentDefinition,
	fields: CustomTableField[]
): CustomTableField[] {
	const compatibleTypes = definition.fieldTypes;
	if (compatibleTypes === null) return [];
	if (compatibleTypes === '*') return fields;
	return fields.filter((field) => compatibleTypes.includes(field.field_type));
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}
