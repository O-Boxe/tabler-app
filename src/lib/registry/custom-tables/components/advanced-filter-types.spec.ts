import { beforeEach, describe, expect, it } from 'vitest';
import { customTableFieldTypes } from '../../custom-table-fields/custom-table-field-types-registry';
import type {
	CustomFieldType,
	CustomTableField
} from '../../custom-table-fields/custom-table-field-type';
import { createFilterGroup, parseApiFilter, serializeApiFilter } from './advanced-filter-types';

const personFields: CustomTableField[] = [
	{
		uuid: 'person-name',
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
	getChildFields: (config) => (config.table_uuid === 'people' ? personFields : []),
	ConfigComponent: null,
	InputComponent: null,
	DisplayComponent: null
};

describe('advanced filter serialization', () => {
	beforeEach(() => {
		customTableFieldTypes.clear();
		customTableFieldTypes.register(textFieldType);
		customTableFieldTypes.register(relationFieldType);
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
			$or: [
				{ title: { contains: 'vip' } },
				{ person: { $and: [{ name: { starts_with: 'Ada' } }] } }
			]
		});
	});

	it('round-trips an API filter with nested relation groups', () => {
		const filter = {
			$or: [{ title: { eq: 'Hello' } }, { person: { $and: [{ name: { contains: 'Ada' } }] } }]
		};

		expect(serializeApiFilter(parseApiFilter(filter, fields), fields)).toEqual(filter);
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
