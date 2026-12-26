import { beforeEach, describe, expect, it } from 'vitest';
import { customTableFieldTypes } from '../../custom-table-fields/custom-table-field-types-registry';
import type {
	CustomFieldType,
	CustomTableField
} from '../../custom-table-fields/custom-table-field-type';
import dateFieldType from '../../custom-table-fields/field-types/date';
import dateTimeFieldType from '../../custom-table-fields/field-types/datetime';
import {
	createFilterGroup,
	createFilterNodeFromPath,
	createFilterRule,
	parseApiFilter,
	serializeApiFilter
} from './advanced-filter-types';

const personFields: CustomTableField[] = [
	{
		uuid: 'person-name',
		name: 'Nom',
		normalized_name: 'name',
		field_type: 'text'
	},
	{
		uuid: 'person-department',
		name: 'Département',
		normalized_name: 'department',
		field_type: 'relation',
		props: { table_uuid: 'departments' }
	}
];

const departmentFields: CustomTableField[] = [
	{
		uuid: 'department-name',
		name: 'Nom',
		normalized_name: 'name',
		field_type: 'text'
	}
];

const fields: CustomTableField[] = [
	{
		uuid: 'title',
		name: 'Titre',
		normalized_name: 'title',
		field_type: 'text'
	},
	{
		uuid: 'person',
		name: 'Personne',
		normalized_name: 'person',
		field_type: 'relation',
		props: { table_uuid: 'people' }
	}
];

const textFieldType: CustomFieldType<Record<string, never>, string> = {
	type: 'text',
	label: 'Texte',
	filterOperators: ['eq', 'ne', 'contains', 'starts_with', 'ends_with'],
	defaultConfig: () => ({}),
	ConfigComponent: null,
	InputComponent: null,
	DisplayComponent: null
};

const relationFieldType: CustomFieldType<{ table_uuid: string }, string | number | null> = {
	type: 'relation',
	label: 'Relation',
	filterOperators: ['eq', 'ne', 'in'],
	defaultConfig: () => ({ table_uuid: '' }),
	getChildFields: (config) =>
		config.table_uuid === 'people'
			? personFields
			: config.table_uuid === 'departments'
				? departmentFields
				: [],
	ConfigComponent: null,
	InputComponent: null,
	DisplayComponent: null
};

const relationMultipleFieldType: CustomFieldType<Record<string, never>, number[]> = {
	type: 'relation_multiple',
	label: 'Relations multiples',
	filterOperators: ['contains', 'in'],
	defaultConfig: () => ({}),
	ConfigComponent: null,
	InputComponent: null,
	DisplayComponent: null
};

describe('advanced filter serialization', () => {
	beforeEach(() => {
		customTableFieldTypes.clear();
		customTableFieldTypes.register(textFieldType);
		customTableFieldTypes.register(relationFieldType);
		customTableFieldTypes.register(relationMultipleFieldType);
		customTableFieldTypes.register(dateFieldType);
		customTableFieldTypes.register(dateTimeFieldType);
	});

	it('serializes nested boolean groups and relation fields using API syntax', () => {
		const group = createFilterGroup('or');
		group.children = [
			{
				kind: 'rule',
				id: 'title-filter',
				fieldUuid: 'title',
				operator: 'contains',
				value: 'vip'
			},
			{
				kind: 'relation',
				id: 'person-filter',
				fieldUuid: 'person',
				group: {
					...createFilterGroup('and'),
					children: [
						{
							kind: 'rule',
							id: 'name-filter',
							fieldUuid: 'person-name',
							operator: 'starts_with',
							value: 'Ada'
						}
					]
				}
			}
		];

		expect(serializeApiFilter(group, fields)).toEqual({
			$or: [{ title: { contains: 'vip' } }, { person: { name: { starts_with: 'Ada' } } }]
		});
	});

	it('serializes simple table filters as an AND group', () => {
		const titleRule = {
			...createFilterRule(fields[0]),
			operator: 'contains',
			value: 'vip'
		};
		const personRule = {
			...createFilterRule(fields[1]),
			operator: 'eq',
			value: 42
		};
		const group = { ...createFilterGroup('and'), children: [titleRule, personRule] };

		expect(serializeApiFilter(group, fields)).toEqual({
			$and: [{ title: { contains: 'vip' } }, { person: { eq: 42 } }]
		});
	});

	it('round-trips an API filter with nested relation groups', () => {
		const filter = {
			$or: [{ title: { eq: 'Hello' } }, { person: { name: { contains: 'Ada' } } }]
		};

		expect(serializeApiFilter(parseApiFilter(filter, fields), fields)).toEqual(filter);
	});

	it('creates nested relation filters from a hierarchical field path', () => {
		const departmentName = departmentFields[0];
		const rule = { ...createFilterRule(departmentName), operator: 'contains', value: 'Design' };
		const node = createFilterNodeFromPath([fields[1], personFields[1], departmentName], rule);
		const group = { ...createFilterGroup(), children: [node] };

		expect(serializeApiFilter(group, fields)).toEqual({
			$and: [
				{
					person: {
						department: {
							name: { contains: 'Design' }
						}
					}
				}
			]
		});
	});

	it('serializes multiple relation selections using the configured operators', () => {
		const field: CustomTableField = {
			uuid: 'people',
			name: 'Personnes',
			normalized_name: 'people',
			field_type: 'relation_multiple'
		};
		const rule = { ...createFilterRule(field), operator: 'contains', value: [12, 24] };
		const group = { ...createFilterGroup(), children: [rule] };

		expect(serializeApiFilter(group, [field])).toEqual({
			$and: [
				{
					$and: [{ people: { contains: 12 } }, { people: { contains: 24 } }]
				}
			]
		});
	});


	it('round-trips date and date-time insert expressions', () => {
		const dateField: CustomTableField = {
			uuid: 'invoice-date',
			name: 'Date facture',
			normalized_name: 'date_facture',
			field_type: 'date'
		};
		const dateTimeField: CustomTableField = {
			uuid: 'created-at',
			name: 'Créé le',
			normalized_name: 'created_at',
			field_type: 'date_time'
		};
		const group = {
			...createFilterGroup('and'),
			children: [
				{ ...createFilterRule(dateField), operator: 'eq', insertValue: 'date' },
				{ ...createFilterRule(dateTimeField), operator: 'gte', insertValue: 'date-time' }
			]
		};

		const filter = {
			$and: [
				{ 'insert:date_facture': { eq: 'date' } },
				{ 'insert:created_at': { gte: 'date-time' } }
			]
		};

		expect(serializeApiFilter(group, [dateField, dateTimeField])).toEqual(filter);
		expect(
			serializeApiFilter(parseApiFilter(filter, [dateField, dateTimeField]), [dateField, dateTimeField])
		).toEqual(filter);
	});

	it('omits empty conditions instead of sending incomplete filters', () => {
		const group = createFilterGroup('and');
		group.children = [
			{
				kind: 'rule',
				id: 'empty-title',
				fieldUuid: 'title',
				operator: 'contains',
				value: ''
			}
		];

		expect(serializeApiFilter(group, fields)).toBeNull();
	});
});
