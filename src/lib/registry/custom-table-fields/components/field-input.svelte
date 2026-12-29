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
	const resolvedValue = $derived(
		value === null || value === undefined
			? resolveFieldDefaultValue(field, $allConstants ?? [])
			: value
	);
</script>

{#if fieldType?.InputComponent}
	<svelte:component
		this={fieldType.InputComponent}
		config={field.props ?? fieldType.defaultConfig()}
		value={resolvedValue}
		required={field.is_required}
		table_uuid={tableUuid}
		onChange={onChange}
	/>
{/if}
