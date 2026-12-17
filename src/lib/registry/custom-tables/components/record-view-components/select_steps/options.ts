import type { CustomTableField } from '../../../../custom-table-fields/custom-table-field-type';
import type { SelectFieldOption } from '../../record-view-types';

export function getSelectFieldOptions(field: CustomTableField): SelectFieldOption[] {
	const options = field.props?.options;
	if (!Array.isArray(options)) return [];

	return options.map((option) => {
		if (!isObject(option)) {
			return { value: option, label: typeof option === 'string' ? option : String(option) };
		}

		const value = 'value' in option ? option.value : option;
		const label =
			typeof option.label === 'string'
				? option.label
				: typeof value === 'string'
					? value
					: JSON.stringify(value);

		return { value, label };
	});
}

function isObject(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}
