<script lang="ts">
	import { ArrowDown, ArrowUp, ChevronDown, X } from '@lucide/svelte';
	import Button from '#lib/components/ui/button/button.svelte';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import { getSelectFieldOptions } from './options';
	import type { RecordViewComponentEditorProps } from '../types';

	let { component, compatibleFields, onChange }: RecordViewComponentEditorProps = $props();
	let field = $derived(
		component.type === 'select_steps'
			? compatibleFields.find((candidate) => candidate.uuid === component.field_uuid)
			: undefined
	);

	function updateOrder(order: unknown[]) {
		if (component.type === 'select_steps') onChange({ ...component, order });
	}

	function moveStep(stepIndex: number, direction: -1 | 1) {
		if (component.type !== 'select_steps') return;
		const targetIndex = stepIndex + direction;
		if (targetIndex < 0 || targetIndex >= component.order.length) return;
		const order = [...component.order];
		[order[stepIndex], order[targetIndex]] = [order[targetIndex], order[stepIndex]];
		updateOrder(order);
	}

	function removeStep(stepIndex: number) {
		if (component.type !== 'select_steps') return;
		updateOrder(component.order.filter((_, currentIndex) => currentIndex !== stepIndex));
	}

	function restoreMissingSteps() {
		if (component.type !== 'select_steps' || !field) return;
		const missing = getSelectFieldOptions(field)
			.map((option) => option.value)
			.filter(
				(value) =>
					!component.order.some((current) => JSON.stringify(current) === JSON.stringify(value))
			);
		updateOrder([...component.order, ...missing]);
	}
</script>

{#if component.type === 'select_steps'}
	<div class="space-y-2">
		{#if field}
			<DropdownMenu.Root>
				<DropdownMenu.Trigger>
					{#snippet child({ props })}
						<Button {...props} variant="outline" size="xs" class="w-full min-w-0 justify-between">
							<span class="min-w-0 truncate">{field.name}</span>
							<ChevronDown class="size-3 shrink-0" />
						</Button>
					{/snippet}
				</DropdownMenu.Trigger>
				<DropdownMenu.Content align="start" class="max-h-64 overflow-y-auto">
					{#each compatibleFields as option (option.uuid)}
						<DropdownMenu.Item
							onclick={() =>
								onChange({
									type: 'select_steps',
									field_uuid: option.uuid,
									order: getSelectFieldOptions(option).map((item) => item.value)
								})}
						>
							{option.name}
						</DropdownMenu.Item>
					{/each}
				</DropdownMenu.Content>
			</DropdownMenu.Root>
			{#each component.order as value, stepIndex (`${JSON.stringify(value)}-${stepIndex}`)}
				<div class="flex items-center gap-1 rounded border px-2 py-1">
					<span class="min-w-0 flex-1 truncate text-xs">
						{getSelectFieldOptions(field).find(
							(option) => JSON.stringify(option.value) === JSON.stringify(value)
						)?.label ?? String(value)}
					</span>
					<Button
						variant="ghost"
						size="icon-xs"
						disabled={stepIndex === 0}
						aria-label="Déplacer l'étape vers le haut"
						onclick={() => moveStep(stepIndex, -1)}
					>
						<ArrowUp class="size-3" />
					</Button>
					<Button
						variant="ghost"
						size="icon-xs"
						disabled={stepIndex === component.order.length - 1}
						aria-label="Déplacer l'étape vers le bas"
						onclick={() => moveStep(stepIndex, 1)}
					>
						<ArrowDown class="size-3" />
					</Button>
					<Button
						variant="ghost"
						size="icon-xs"
						aria-label="Retirer cette étape"
						onclick={() => removeStep(stepIndex)}
					>
						<X class="size-3" />
					</Button>
				</div>
			{/each}
			<Button
				variant="outline"
				size="xs"
				disabled={component.order.length >= getSelectFieldOptions(field).length}
				onclick={restoreMissingSteps}
			>
				Ajouter les étapes manquantes
			</Button>
		{:else}
			<p class="text-xs text-destructive">Ce composant doit être lié à un champ select.</p>
		{/if}
	</div>
{/if}
