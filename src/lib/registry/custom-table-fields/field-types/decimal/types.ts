export interface DecimalFieldConfig {
	min?: number;
	max?: number;
	precision: number;
	scale: number;
}

export type DecimalFieldValue = number | null;
