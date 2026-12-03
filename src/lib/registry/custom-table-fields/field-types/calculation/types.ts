export type CalculationOperation =
	'add' | 'subtract' | 'multiply' | 'divide' | 'ratio' | 'percentage';

export interface CalculationFieldConfig {
	left_field: string;
	right_field: string;
	operation: CalculationOperation;
}

export type CalculationFieldValue = number | null;
