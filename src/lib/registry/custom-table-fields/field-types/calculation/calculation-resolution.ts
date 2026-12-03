import type { CustomTableField } from '../../custom-table-field-type';
import type { CalculationFieldConfig, CalculationOperation } from './types';

export interface CalculationResolution {
	values: Record<string, unknown>;
	errors: Record<string, string>;
}

export function resolveCalculationValues(
	fields: CustomTableField[],
	inputValues: Record<string, unknown>
): CalculationResolution {
	const values = { ...inputValues };
	const errors: Record<string, string> = {};
	const fieldsByName = new Map(fields.map((field) => [field.normalized_name, field]));
	const pending = new Map(
		fields
			.filter((field) => field.field_type === 'calculation')
			.map((field) => [field.normalized_name, field])
	);

	for (const name of pending.keys()) values[name] = null;

	while (pending.size > 0) {
		let resolvedAny = false;

		for (const [name, field] of pending) {
			const config = getCalculationConfig(field);
			if (typeof config === 'string') {
				errors[name] = config;
				pending.delete(name);
				resolvedAny = true;
				continue;
			}

			const leftField = fieldsByName.get(config.left_field);
			const rightField = fieldsByName.get(config.right_field);
			if (!leftField || !rightField) {
				errors[name] = 'Un des champs utilisés par ce calcul est introuvable.';
				pending.delete(name);
				resolvedAny = true;
				continue;
			}

			if (pending.has(config.left_field) || pending.has(config.right_field)) continue;

			const dependencyWithError = [config.left_field, config.right_field].find(
				(dependency) => errors[dependency]
			);
			if (dependencyWithError) {
				errors[name] = `Le calcul dépend du champ « ${dependencyWithError} », qui est invalide.`;
				pending.delete(name);
				resolvedAny = true;
				continue;
			}

			const result = calculate(config, values, rightField);
			if (typeof result === 'string') {
				errors[name] = result;
				values[name] = null;
			} else {
				values[name] = result;
			}
			pending.delete(name);
			resolvedAny = true;
		}

		if (!resolvedAny) {
			for (const name of pending.keys()) {
				values[name] = null;
				errors[name] = 'Dépendance circulaire détectée dans ce calcul.';
			}
			break;
		}
	}

	return { values, errors };
}

function getCalculationConfig(field: CustomTableField): CalculationFieldConfig | string {
	const leftField = field.props?.left_field;
	const rightField = field.props?.right_field;
	const operation = field.props?.operation;

	if (
		typeof leftField !== 'string' ||
		!leftField ||
		typeof rightField !== 'string' ||
		!rightField
	) {
		return 'Les deux champs du calcul doivent être configurés.';
	}
	if (!isCalculationOperation(operation)) {
		return 'L’opération de ce calcul est invalide.';
	}

	return {
		left_field: leftField,
		right_field: rightField,
		operation
	};
}

function isCalculationOperation(value: unknown): value is CalculationOperation {
	return (
		value === 'add' ||
		value === 'subtract' ||
		value === 'multiply' ||
		value === 'divide' ||
		value === 'ratio' ||
		value === 'percentage'
	);
}

function calculate(
	config: CalculationFieldConfig,
	values: Record<string, unknown>,
	rightField: CustomTableField
): number | null | string {
	const left = toCalculationOperand(values[config.left_field]);
	const right = toCalculationOperand(values[config.right_field]);
	if (typeof left !== 'number' || !Number.isFinite(left)) {
		return `Le champ « ${config.left_field} » doit contenir un nombre fini.`;
	}
	if (typeof right !== 'number' || !Number.isFinite(right)) {
		return `Le champ « ${config.right_field} » doit contenir un nombre fini.`;
	}

	let result: number;
	switch (config.operation) {
		case 'add':
			result = left + right;
			break;
		case 'subtract':
			result = left - right;
			break;
		case 'multiply':
		case 'ratio':
			result = left * right;
			break;
		case 'percentage':
			result =
				typeof rightField.props?.max === 'number' && rightField.props.max <= 1
					? left * right
					: (left * right) / 100;
			break;
		case 'divide':
			if (right === 0) return 'Division par zéro impossible.';
			result = left / right;
			break;
	}

	return Number.isFinite(result) ? result : 'Le résultat du calcul n’est pas fini.';
}

function toCalculationOperand(value: unknown): unknown {
	return value == null || (typeof value === 'string' && value.trim() === '') ? 0 : value;
}
