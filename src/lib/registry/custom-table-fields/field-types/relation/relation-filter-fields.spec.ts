import { describe, expect, it } from 'vitest';
import { resolveRelationFilterFields, type RelationFilterField } from './relation-filter-fields';

const fields: RelationFilterField[] = [
	{ uuid: 'id-uuid', field_type: 'id', normalized_name: 'id' },
	{ uuid: 'name-uuid', field_type: 'text', normalized_name: 'name' },
	{ uuid: 'relation-uuid', field_type: 'relation', normalized_name: 'company' },
	{ uuid: 'relations-uuid', field_type: 'relation_multiple', normalized_name: 'companies' }
];

describe('resolveRelationFilterFields', () => {
	it('defaults to the ID field only when configuration is null', () => {
		expect(resolveRelationFilterFields(fields, null).map((field) => field.uuid)).toEqual([
			'id-uuid'
		]);
	});

	it('honors explicitly configured fields, including an explicit all-fields selection', () => {
		expect(
			resolveRelationFilterFields(fields, ['id-uuid', 'name-uuid']).map((field) => field.uuid)
		).toEqual(['id-uuid', 'name-uuid']);
		expect(resolveRelationFilterFields(fields, ['name-uuid']).map((field) => field.uuid)).toEqual([
			'name-uuid'
		]);
	});

	it('does not use relation fields as direct search fields', () => {
		expect(resolveRelationFilterFields(fields, ['relation-uuid', 'relations-uuid'])).toEqual([]);
	});
});
