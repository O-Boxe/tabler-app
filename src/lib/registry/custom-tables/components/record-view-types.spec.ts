import { describe, expect, it } from 'vitest';
import type { CustomTableField } from '../../custom-table-fields/custom-table-field-type';
import {
	cloneViewLayout,
	createDefaultViewLayout,
	getSelectFieldOptions,
	isFieldValueLayout,
	isViewLayoutComponent
} from './record-view-types';
import { getCompatibleFields, recordViewComponentTypes } from './record-view-components';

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

	it('restricts each view component to compatible field types', () => {
		const selectField: CustomTableField = {
			uuid: 'status',
			name: 'Statut',
			normalized_name: 'status',
			field_type: 'select'
		};
		const availableFields = [...fields, selectField];
		const selectSteps = recordViewComponentTypes.select_steps;
		const fieldValue = recordViewComponentTypes.field_value;

		expect(getCompatibleFields(selectSteps, availableFields)).toEqual([selectField]);
		expect(selectSteps.canCreate(fields)).toBe(false);
		expect(getCompatibleFields(fieldValue, availableFields)).toEqual(availableFields);
	});

	it('validates and clones layouts through their registered component types', () => {
		const layout = [
			{
				type: 'block_2' as const,
				children: [
					{ type: 'field_value' as const, field_uuid: 'first' },
					{ type: 'select_steps' as const, field_uuid: 'status', order: ['todo'] }
				]
			}
		];

		expect(isViewLayoutComponent(layout[0])).toBe(true);
		expect(
			isViewLayoutComponent({
				type: 'block_2',
				children: [{ type: 'field_value', field_uuid: 'x' }]
			})
		).toBe(false);

		const cloned = cloneViewLayout(layout);
		expect(cloned).toEqual(layout);
		if (cloned[0]?.type === 'block_2') {
			const steps = cloned[0].children[1];
			if (steps?.type === 'select_steps') steps.order.push('done');
		}
		expect(layout[0]?.children[1]).toEqual({
			type: 'select_steps',
			field_uuid: 'status',
			order: ['todo']
		});
	});
});
