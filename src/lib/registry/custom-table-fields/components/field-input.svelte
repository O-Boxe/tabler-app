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
	<div class="field-input-compact flex h-7 min-h-7 min-w-0 items-center overflow-hidden text-xs">
		<InputComponent
			{config}
			value={resolvedValue}
			required={field.is_required}
			table_uuid={tableUuid}
			{onChange}
		/>
	</div>
{:else if DisplayComponent}
	<DisplayComponent {config} value={resolvedValue} />
{/if}

<style>
	/* Keep every field type aligned to a single compact table-cell height. */
	:global(.field-input-compact > *) {
		width: 100%;
		min-width: 0;
		min-height: 0;
		max-height: 100%;
	}

	:global(.field-input-compact input),
	:global(.field-input-compact textarea) {
		box-sizing: border-box;
		min-height: 0;
		max-height: 100%;
		font-size: 0.75rem;
		line-height: 1rem;
		padding: 0 0.375rem;
	}

	:global(.field-input-compact button) {
		box-sizing: border-box;
		min-height: 1.5rem;
		max-height: 1.5rem;
		font-size: 0.75rem;
		line-height: 1rem;
		padding: 0 0.375rem;
	}

	:global(.field-input-compact > div) {
		min-height: 0;
		padding-top: 0;
		padding-bottom: 0;
	}

	:global(.field-input-compact [data-slot='checkbox']) {
		width: 0.875rem;
		height: 0.875rem;
	}
</style>
