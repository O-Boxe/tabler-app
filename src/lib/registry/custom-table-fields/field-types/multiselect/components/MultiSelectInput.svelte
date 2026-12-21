<script lang="ts">
	import { ChevronDown } from '@lucide/svelte';
	import Button from '#lib/components/ui/button/button.svelte';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import type { MultiSelectFieldConfig, MultiSelectFieldValue } from '../types';
	import { optionLabel, optionValue } from '../types';

	let {
		value,
		config,
		onChange,
		required = false
	}: {
		value: MultiSelectFieldValue | null;
		config: MultiSelectFieldConfig;
		onChange: (value: MultiSelectFieldValue|null) => void;
		required?: boolean;
	} = $props();

    // si la valeur n est ni un array ni null il faut mettre a jour value
    if (value !== null && !Array.isArray(value)) {
        value = null
        onChange(value)
    }

	const selectedLabels = $derived(
		(value ?? [])
			.map((selected) => {
				const option = config.options.find((candidate) => optionValue(candidate) === selected);
				return option ? optionLabel(option) : String(selected);
			})
			.join(', ')
	);

	function isSelected(option: unknown) {
		return (value ?? []).some((selected) => selected === option);
	}

	function toggleOption(option: unknown, checked: boolean) {
		const current = value ?? [];
		const next = checked ? [...current, option] : current.filter((selected) => selected !== option);

		if (required && next.length === 0) return;

		onChange(next);
	}
</script>
<div class="flex min-w-0 items-center gap-1 p-1">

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
					<span class="min-w-0 truncate">{selectedLabels || 'Sélectionner...'}</span>
					<ChevronDown class="size-3 shrink-0" />
				</Button>
			{/snippet}
		</DropdownMenu.Trigger>
		<DropdownMenu.Content align="start">
			{#each config.options as option}
				{@const value = optionValue(option)}
				<DropdownMenu.CheckboxItem
					checked={isSelected(value)}
					onCheckedChange={(checked) => toggleOption(value, checked)}
					closeOnSelect={false}
				>
					{optionLabel(option)}
				</DropdownMenu.CheckboxItem>
			{/each}
		</DropdownMenu.Content>
	</DropdownMenu.Root>
</div>
