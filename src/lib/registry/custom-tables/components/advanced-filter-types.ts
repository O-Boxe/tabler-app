import { customTableFieldTypes } from '../../custom-table-fields/custom-table-field-types-registry';
import type {
	CustomTableField,
	FilterOperator
} from '../../custom-table-fields/custom-table-field-type';

export type FilterMode = 'and' | 'or';

export interface FilterGroup {
	kind: 'group';
	id: string;
	mode: FilterMode;
	children: FilterNode[];
}

export interface BindableValue {
	field_type: string;
	bind_type: string;
	name: string;
	uuid: string;
}

export interface FilterRule {
	kind: 'rule';
	id: string;
	fieldUuid: string;
	operator: string;
	value: unknown;
	bindableValue?: BindableValue | null;
	insertValue?: string | null;
}

export interface FilterRelationGroup {
	kind: 'relation';
	id: string;
	fieldUuid: string;
	group: FilterGroup;
}

export type FilterNode = FilterGroup | FilterRule | FilterRelationGroup;
export type ApiFilter = Record<string, unknown> | null;

let nextFilterNodeId = 0;

export function createFilterId() {
	nextFilterNodeId += 1;
	return `filter-${nextFilterNodeId}`;
}

export function createFilterGroup(mode: FilterMode = 'and'): FilterGroup {
	return { kind: 'group', id: createFilterId(), mode, children: [] };
}

export function getFieldType(field: CustomTableField) {
	return customTableFieldTypes.get(field.field_type);
}

export function getChildFields(field: CustomTableField) {
	const fieldType = getFieldType(field);
	if (!fieldType?.getChildFields) return [];

	return fieldType.getChildFields(field.props ?? fieldType.defaultConfig());
}

export function getFilterableFields(fields: CustomTableField[]) {
	return fields.filter((field) => (getFieldType(field)?.filterOperators.length ?? 0) > 0);
}

export function createFilterRule(field: CustomTableField): FilterRule {
	const fieldType = getFieldType(field);
	const operator = fieldType?.filterOperators[0] ?? 'eq';
	let value: unknown = null;

	switch (field.field_type) {
		case 'text':
		case 'uuid':
			value = '';
			break;
		case 'id':
			value = '';
			break;
		case 'multi_select':
		case 'relation_multiple':
			value = [];
			break;
		case 'boolean':
			value = false;
			break;
	}

	return {
		kind: 'rule',
		id: createFilterId(),
		fieldUuid: field.uuid,
		operator,
		value
	};
}

export function createFilterNodeFromPath(path: CustomTableField[], rule: FilterRule): FilterNode {
	let node: FilterNode = rule;

	for (let index = path.length - 2; index >= 0; index -= 1) {
		const relationField = path[index];
		node = {
			kind: 'relation',
			id: createFilterId(),
			fieldUuid: relationField.uuid,
			group: { ...createFilterGroup(), children: [node] }
		};
	}

	return node;
}

function isObject(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isBindableAllowed(field: CustomTableField, bindable: BindableValue) {
	const allowed = field.props?.bindableTypes;
	return allowed == null ? bindable.field_type === field.field_type : Array.isArray(allowed) && allowed.includes(bindable.field_type);
}

function parseFilterItems(value: unknown, fields: CustomTableField[], bindableValues: BindableValue[]): FilterNode[] {
	if (!isObject(value)) return [];

	const parsed: FilterNode[] = [];

	for (const [fieldName, condition] of Object.entries(value)) {
		if ((fieldName === '$and' || fieldName === '$or') && Array.isArray(condition)) {
			const mode: FilterMode = fieldName === '$and' ? 'and' : 'or';
			parsed.push({
				...createFilterGroup(mode),
				children: condition.flatMap((item) => parseFilterItems(item, fields, bindableValues))
			});
			continue;
		}
		if (fieldName.startsWith('$')) continue;
		const isBind = fieldName.startsWith('bind:');
		const isInsert = fieldName.startsWith('insert:');
		const normalizedFieldName = isBind
			? fieldName.slice(5)
			: isInsert
				? fieldName.slice(7)
				: fieldName;
		const field = fields.find((candidate) => candidate.normalized_name === normalizedFieldName);
		if (!field || !isObject(condition)) continue;

		const fieldType = getFieldType(field);
		const operator = Object.keys(condition).find((key) =>
			fieldType?.filterOperators.includes(key as FilterOperator)
		);

		if (operator) {
			const rawValue = condition[operator];
			const separator = typeof rawValue === 'string' ? rawValue.indexOf(':') : -1;
			const bindType = separator >= 0 ? rawValue.slice(0, separator) : '';
			const bindUuid = separator >= 0 ? rawValue.slice(separator + 1) : '';
			const bindableValue = isBind ? bindableValues.find((item) => item.bind_type === bindType && item.uuid === bindUuid && isBindableAllowed(field, item)) : undefined;
			const insertValue = isInsert && typeof rawValue === 'string' ? rawValue : null;
			if (isBind && !bindableValue) continue;
			if (isInsert && !getFieldType(field)?.inserts?.some((item) => item.value === insertValue)) continue;
			parsed.push({
				kind: 'rule',
				id: createFilterId(),
				fieldUuid: field.uuid,
				operator,
				value: isBind || isInsert ? null : rawValue,
				bindableValue: bindableValue ?? null,
				insertValue
			});
			continue;
		}

		const childFields = getChildFields(field);
		if (childFields.length > 0) {
			parsed.push({
				kind: 'relation',
				id: createFilterId(),
				fieldUuid: field.uuid,
				group: parseFilterGroup(condition, childFields, bindableValues)
			});
		}
	}

	return parsed;
}

function parseFilterGroup(value: unknown, fields: CustomTableField[], bindableValues: BindableValue[]): FilterGroup {
	const parsed = parseFilterItems(value, fields, bindableValues);
	if (parsed.length === 1 && parsed[0].kind === 'group') return parsed[0];
	return { ...createFilterGroup(), children: parsed };
}

export function parseApiFilter(value: unknown, fields: CustomTableField[], bindableValues: BindableValue[] = []): FilterGroup {
	return parseFilterGroup(value, fields, bindableValues);
}

function hasValue(value: unknown) {
	if (value == null || value === '') return false;
	if (Array.isArray(value)) return value.length > 0;
	return true;
}

function serializeRule(rule: FilterRule, fields: CustomTableField[], bindableValues: BindableValue[]): ApiFilter {
	const field = fields.find((candidate) => candidate.uuid === rule.fieldUuid);
	const fieldType = field ? getFieldType(field) : undefined;
	if (!field || !fieldType?.filterOperators.includes(rule.operator as FilterOperator)) {
		return null;
	}

	if (rule.insertValue) {
			const insert = fieldType.inserts?.find((item) => item.value === rule.insertValue);
			if (!insert) return null;
			return { ['insert:' + field.normalized_name]: { [rule.operator]: insert.value } };
		}

	if (rule.bindableValue) {
		const bindable = bindableValues.find((item) => item.uuid === rule.bindableValue?.uuid && item.bind_type === rule.bindableValue?.bind_type);
		if (!bindable || !isBindableAllowed(field, bindable)) return null;
		return { ['bind:' + field.normalized_name]: { [rule.operator]: bindable.bind_type + ':' + bindable.uuid } };
	}
	if (!hasValue(rule.value)) return null;

	if (rule.operator === 'in') {
		const values = Array.isArray(rule.value) ? rule.value.filter(hasValue) : [rule.value];
		return values.length > 0 ? { [field.normalized_name]: { in: values } } : null;
	}

	if (
		rule.operator === 'contains' &&
		(field.field_type === 'multi_select' ||
			field.field_type === 'relation_multiple') &&
		Array.isArray(rule.value)
	) {
		const clauses = rule.value.filter(hasValue).map((value) => ({
			[field.normalized_name]: { contains: value }
		}));
		if (clauses.length === 0) return null;
		return clauses.length === 1 ? clauses[0] : { $and: clauses };
	}

	return { [field.normalized_name]: { [rule.operator]: rule.value } };
}

function serializeGroup(group: FilterGroup, fields: CustomTableField[], bindableValues: BindableValue[]): ApiFilter {
	const children = group.children.flatMap((node) => {
		const filter = serializeNode(node, fields, bindableValues);
		return filter ? [filter] : [];
	});

	return children.length > 0 ? { [`$${group.mode}`]: children } : null;
}

function serializeRelationGroup(group: FilterGroup, fields: CustomTableField[], bindableValues: BindableValue[]): ApiFilter {
	const children = group.children.flatMap((node) => {
		const filter =
			node.kind === 'group' && node.mode === 'and'
				? serializeRelationGroup(node, fields, bindableValues)
				: serializeNode(node, fields, bindableValues);
		return filter ? [filter] : [];
	});

	if (children.length === 0) return null;
	if (group.mode === 'or') return { $or: children };

	const combined: Record<string, unknown> = {};
	for (const child of children) {
		for (const [key, value] of Object.entries(child)) {
			if (Object.prototype.hasOwnProperty.call(combined, key)) {
				return { $and: children };
			}
			combined[key] = value;
		}
	}

	return combined;
}

function serializeNode(node: FilterNode, fields: CustomTableField[], bindableValues: BindableValue[]): ApiFilter {
	if (node.kind === 'group') return serializeGroup(node, fields, bindableValues);
	if (node.kind === 'rule') return serializeRule(node, fields, bindableValues);

	const field = fields.find((candidate) => candidate.uuid === node.fieldUuid);
	if (!field) return null;
	const nested = serializeRelationGroup(node.group, getChildFields(field), bindableValues);
	return nested ? { [field.normalized_name]: nested } : null;
}

export function serializeApiFilter(group: FilterGroup, fields: CustomTableField[], bindableValues: BindableValue[] = []): ApiFilter {
	return serializeGroup(group, fields, bindableValues);
}
