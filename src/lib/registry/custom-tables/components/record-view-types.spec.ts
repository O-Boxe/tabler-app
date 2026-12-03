import { describe, expect, it } from 'vitest';
import type { CustomTableField } from '../../custom-table-fields/custom-table-field-type';
import {
	createDefaultViewLayout,
	getSelectFieldOptions,
	isFieldValueLayout
} from './record-view-types';

const fields: CustomTableField[] = [
	{ uuid: 'first', name: 'Premier', normalized_name: 'first', field_type: 'text' },
	{ uuid: 'second', name: 'Deuxième', normalized_name: 'second', field_type: 'number' }
];

describe('record view layout helpers', () => {
	it('creates the default layout in field order', () => {
		expect(createDefaultViewLayout(fields)).toEqual([
			{ type: 'field_value', field_uuid: 'first' },
			{ type: 'field_value', field_uuid: 'second' }
		]);
	});

	it('identifies simple field-value layouts without treating block layouts as editable lists', () => {
		expect(isFieldValueLayout(createDefaultViewLayout(fields))).toBe(true);
		expect(
			isFieldValueLayout([
				{
					type: 'block_2',
					children: [
						{ type: 'field_value', field_uuid: 'first' },
						{ type: 'field_value', field_uuid: 'second' }
					]
				}
			])
		).toBe(false);
	});

	it('extracts select step values from string and labeled options', () => {
		expect(
			getSelectFieldOptions({
				uuid: 'status',
				name: 'Statut',
				normalized_name: 'status',
				field_type: 'select',
				props: {
					options: ['todo', { value: 'done', label: 'Terminé' }]
				}
			})
		).toEqual([
			{ value: 'todo', label: 'todo' },
			{ value: 'done', label: 'Terminé' }
		]);
	});
});
