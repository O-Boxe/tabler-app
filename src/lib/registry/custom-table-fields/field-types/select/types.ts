export type SelectOption = string | { value: unknown; label?: string };

export interface SelectFieldConfig {
	options: SelectOption[];
}

export type SelectFieldValue = unknown;

export function optionValue(option: SelectOption) {
	return typeof option === 'string' ? option : option.value;
}

export function optionLabel(option: SelectOption) {
	const value = optionValue(option);
	return typeof option === 'string'
		? option
		: (option.label ?? (typeof value === 'string' ? value : JSON.stringify(value)));
}
