export type MultiSelectOption = string | { value: unknown; label?: string };

export interface MultiSelectFieldConfig {
	options: MultiSelectOption[];
}

export type MultiSelectFieldValue = unknown[];

export function optionValue(option: MultiSelectOption) {
	return typeof option === 'string' ? option : option.value;
}

export function optionLabel(option: MultiSelectOption) {
	const value = optionValue(option);
	return typeof option === 'string'
		? option
		: (option.label ?? (typeof value === 'string' ? value : JSON.stringify(value)));
}
