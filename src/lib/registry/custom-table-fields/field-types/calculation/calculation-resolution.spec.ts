import { describe, expect, it } from 'vitest';
import type { CustomTableField } from '../../custom-table-field-type';
import { resolveCalculationValues } from './calculation-resolution';

const fields: CustomTableField[] = [
	{
		uuid: 'total',
		name: 'Total',
		normalized_name: 'total',
		field_type: 'calculation',
		props: { left_field: 'subtotal', right_field: 'tax', operation: 'add' }
	},
	{
		uuid: 'subtotal',
		name: 'Sous-total',
		normalized_name: 'subtotal',
		field_type: 'calculation',
		props: { left_field: 'price', right_field: 'quantity', operation: 'multiply' }
	},
	{ uuid: 'price', name: 'Prix', normalized_name: 'price', field_type: 'number' },
	{ uuid: 'quantity', name: 'Quantité', normalized_name: 'quantity', field_type: 'number' },
	{ uuid: 'tax', name: 'Taxe', normalized_name: 'tax', field_type: 'number' }
];

describe('resolveCalculationValues', () => {
	it('resolves chained calculations independently of column order and refreshes on input change', () => {
		const first = resolveCalculationValues(fields, { price: 5, quantity: 3, tax: 2 });
		expect(first.values).toMatchObject({ subtotal: 15, total: 17 });
		expect(first.errors).toEqual({});

		const updated = resolveCalculationValues(fields, { price: 10, quantity: 3, tax: 2 });
		expect(updated.values).toMatchObject({ subtotal: 30, total: 32 });
	});

	it('treats empty operands as zero without changing the input values', () => {
		const result = resolveCalculationValues(fields, { price: null, tax: '' });

		expect(result.values).toMatchObject({ subtotal: 0, total: 0 });
		expect(result.values.price).toBeNull();
		expect(result.values.tax).toBe('');
		expect(result.errors).toEqual({});
	});

	it('reports circular dependencies instead of returning stale values', () => {
		const cyclicFields: CustomTableField[] = [
			{
				uuid: 'a',
				name: 'A',
				normalized_name: 'a',
				field_type: 'calculation',
				props: { left_field: 'b', right_field: 'amount', operation: 'add' }
			},
			{
				uuid: 'b',
				name: 'B',
				normalized_name: 'b',
				field_type: 'calculation',
				props: { left_field: 'a', right_field: 'amount', operation: 'add' }
			},
			{ uuid: 'amount', name: 'Montant', normalized_name: 'amount', field_type: 'number' }
		];

		const result = resolveCalculationValues(cyclicFields, { amount: 4, a: 12, b: 8 });
		expect(result.values).toMatchObject({ a: null, b: null });
		expect(result.errors.a).toContain('circulaire');
		expect(result.errors.b).toContain('circulaire');
	});

	it('reports division by zero and follows percentage field scaling', () => {
		const ratioFields: CustomTableField[] = [
			{
				uuid: 'ratio',
				name: 'Ratio',
				normalized_name: 'ratio',
				field_type: 'calculation',
				props: { left_field: 'amount', right_field: 'fraction', operation: 'percentage' }
			},
			{ uuid: 'amount', name: 'Montant', normalized_name: 'amount', field_type: 'number' },
			{
				uuid: 'fraction',
				name: 'Fraction',
				normalized_name: 'fraction',
				field_type: 'number',
				props: { max: 1 }
			}
		];
		const percentage = resolveCalculationValues(ratioFields, { amount: 200, fraction: 0.25 });
		expect(percentage.values.ratio).toBe(50);

		const percentFields = ratioFields.map((field) =>
			field.normalized_name === 'fraction' ? { ...field, props: { max: 100 } } : field
		);
		const percent = resolveCalculationValues(percentFields, { amount: 200, fraction: 25 });
		expect(percent.values.ratio).toBe(50);

		const division = resolveCalculationValues(
			[
				{
					uuid: 'quotient',
					name: 'Quotient',
					normalized_name: 'quotient',
					field_type: 'calculation',
					props: { left_field: 'amount', right_field: 'divisor', operation: 'divide' }
				},
				{ uuid: 'amount', name: 'Montant', normalized_name: 'amount', field_type: 'number' },
				{ uuid: 'divisor', name: 'Diviseur', normalized_name: 'divisor', field_type: 'number' }
			],
			{ amount: 10, divisor: 0 }
		);
		expect(division.errors.quotient).toContain('zéro');
	});
});
