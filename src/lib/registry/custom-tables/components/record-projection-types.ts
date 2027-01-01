import type { CustomTableField } from '../../custom-table-fields/custom-table-field-type';
import { customTableFieldTypes } from '../../custom-table-fields/custom-table-field-types-registry';

export type ProjectionMode = 'uuid' | 'normalized_name';

export interface ProjectionNode {
	id: string;
	fieldUuid: string;
	outputName: string;
	forceArray: boolean;
	transformation?: string;
	children: ProjectionNode[];
}

let nextId = 0;
export function createProjectionId() {
	nextId += 1;
	return `projection-${nextId}`;
}

export function getProjectionField(fields: CustomTableField[], uuid: string) {
	return fields.find((field) => field.uuid === uuid);
}

export function getProjectionChildFields(field: CustomTableField) {
	const type = customTableFieldTypes.get(field.field_type);
	if (!type?.getChildFields) return [];
	return type.getChildFields(field.props ?? type.defaultConfig());
}

export function isProjectionRelation(field: CustomTableField) {
	return field.field_type === 'relation' || field.field_type === 'relation_multiple';
}

function isObject(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function firstRelationName(value: unknown): string | null {
	if (typeof value === 'string') return value.split('.')[0] && value.includes('.') ? value.split('.')[0] : null;
	if (Array.isArray(value)) return value.length === 1 ? firstRelationName(value[0]) : null;
	if (isObject(value)) {
		for (const child of Object.values(value)) {
			const found = firstRelationName(child);
			if (found) return found;
		}
	}
	return null;
}

function removeRelationPrefix(value: unknown, prefix: string): unknown {
	if (typeof value === 'string') {
		const expected = `${prefix}.`;
		return value.startsWith(expected) ? value.slice(expected.length) : value;
	}
	if (Array.isArray(value)) return value.map((item) => removeRelationPrefix(item, prefix));
	if (isObject(value)) {
		return Object.fromEntries(
			Object.entries(value).map(([key, child]) => [key, removeRelationPrefix(child, prefix)])
		);
	}
	return value;
}

export function parseProjection(
	configuration: unknown,
	fields: CustomTableField[],
	mode: ProjectionMode = 'normalized_name',
	depth = 0
): ProjectionNode[] {
	if (!isObject(configuration) || depth > 16) return [];

	const result: ProjectionNode[] = [];
	for (const [outputName, selector] of Object.entries(configuration)) {
		if (typeof selector === 'string') {
			const [fieldPath, transformation] = selector.split('>', 2);
			const field = fields.find((item) => (mode === 'uuid' ? item.uuid : item.normalized_name) === fieldPath);
			if (!field) continue;
			result.push({
				id: createProjectionId(),
				fieldUuid: field.uuid,
				outputName,
				forceArray: false,
				transformation,
				children: []
			});
			continue;
		}

		const relationName = firstRelationName(selector);
		const relationField = relationName
			? fields.find((field) => (mode === 'uuid' ? field.uuid : field.normalized_name) === relationName && isProjectionRelation(field))
			: undefined;
		if (!relationField) continue;

		const childFields = getProjectionChildFields(relationField);
		const wrapped = Array.isArray(selector);
		const nested = wrapped ? selector[0] : selector;
		const stripped = removeRelationPrefix(nested, relationName);

		result.push({
			id: createProjectionId(),
			fieldUuid: relationField.uuid,
			outputName,
			forceArray: wrapped,
			children: parseProjection(stripped, childFields, mode, depth + 1)
		});
	}
	return result;
}

export function serializeProjection(
	nodes: ProjectionNode[],
	fields: CustomTableField[],
	mode: ProjectionMode = 'normalized_name',
	pathPrefix = '',
	depth = 0
): Record<string, unknown> {
	if (depth > 16) return {};

	const output: Record<string, unknown> = {};
	for (const node of nodes) {
		const field = getProjectionField(fields, node.fieldUuid);
		if (!field) continue;

		if (isProjectionRelation(field)) {
			const childFields = getProjectionChildFields(field);
			const nested = serializeProjection(
				node.children,
				childFields,
				mode,
				`${pathPrefix}${mode === 'uuid' ? field.uuid : field.normalized_name}.`,
				depth + 1
			);
			if (Object.keys(nested).length === 0) continue;
			output[node.outputName || field.normalized_name] = node.forceArray ? [nested] : nested;
		} else {
			output[node.outputName || field.normalized_name] = `${pathPrefix}${mode === 'uuid' ? field.uuid : field.normalized_name}${node.transformation ? `>${node.transformation}` : ''}`;
		}
	}
	return output;
}
