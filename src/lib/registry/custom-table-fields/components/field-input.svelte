<script lang="ts">
	import { constants } from '#lib/registry/constants/constant-registry.ts';
	import { customTableFieldTypes } from '../custom-table-field-types-registry';
	import { resolveFieldDefaultValue } from '../field-default-value';
	import type { CustomTableField } from '../custom-table-field-type';

	let {
		field,
		value,
		onChange,
		tableUuid
	}: {
		field: CustomTableField;
		value: unknown;
		onChange: (value: unknown) => void;
		tableUuid?: string;
	} = $props();

	const allConstants = constants.selectAll();
	const fieldType = $derived(customTableFieldTypes.get(field.field_type));
	const config = $derived({
		...(fieldType?.defaultConfig?.() ?? {}),
		...(field.props ?? {})
	});
	const resolvedValue = $derived(
		value === null || value === undefined
			? resolveFieldDefaultValue(field, $allConstants ?? [])
			: value
	);
	const InputComponent = $derived(fieldType?.InputComponent);
	const DisplayComponent = $derived(fieldType?.DisplayComponent);
</script>

{#if InputComponent}
	<InputComponent
		{config}
		value={resolvedValue}
		required={field.is_required}
		table_uuid={tableUuid}
		{onChange}
	/>
{:else if DisplayComponent}
	<DisplayComponent {config} value={resolvedValue} />
{/if}
