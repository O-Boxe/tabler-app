<script lang="ts">
	import { ChevronDown } from '@lucide/svelte';
	import Button from '#lib/components/ui/button/button.svelte';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import type { SelectFieldConfig, SelectFieldValue } from '../types';
	import { optionLabel, optionValue } from '../types';
	import { getColor } from '../../shared';

	let {
		value,
		config,
		onChange,
		required = false
	}: {
		value: SelectFieldValue;
		config: SelectFieldConfig;
		onChange: (value: SelectFieldValue) => void;
		required?: boolean;
	} = $props();

    // si la valeur n est ni un array ni null il faut mettre a jour value
    if (Array.isArray(value)) {
        value = null
        onChange(value)
    }

	const selectedIndex = $derived(
		config.options.findIndex((option) => optionValue(option) === value)
	);
	const selectedLabel = $derived(
		value == null
			? ''
			: selectedIndex >= 0
				? optionLabel(config.options[selectedIndex])
				: String(value)
	);

	let colorClass = $derived(selectedLabel ? getColor(String(selectedLabel)) : "");

</script>

<div class="flex min-w-0 min-h-full gap-1 p-1 {colorClass}">
	<DropdownMenu.Root>
		<DropdownMenu.Trigger>
			{#snippet child({ props })}
				<Button
					{...props}
					variant="outline"
					size="xs"
					class="w-full min-w-0 justify-between"
					aria-required={required}
				>
					<span class="min-w-0 truncate">{selectedLabel || 'Sélectionner...'}</span>
					<ChevronDown class="size-3 shrink-0" />
				</Button>
			{/snippet}
		</DropdownMenu.Trigger>
		<DropdownMenu.Content align="start">
			{#if !required}
				<DropdownMenu.Item onclick={() => onChange(null)}>Aucune sélection</DropdownMenu.Item>
				<DropdownMenu.Separator />
			{/if}
			<DropdownMenu.RadioGroup
				value={String(selectedIndex)}
				onValueChange={(index) => onChange(optionValue(config.options[Number(index)]))}
			>
				{#each config.options as option, index}
					<DropdownMenu.RadioItem value={String(index)} closeOnSelect>
						{optionLabel(option)}
					</DropdownMenu.RadioItem>
				{/each}
			</DropdownMenu.RadioGroup>
		</DropdownMenu.Content>
	</DropdownMenu.Root>
</div>
