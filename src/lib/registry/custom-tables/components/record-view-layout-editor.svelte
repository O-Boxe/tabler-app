<script lang="ts">
	import { ArrowDown, ArrowUp, ChevronDown, Plus, X } from '@lucide/svelte';
	import Button from '#lib/components/ui/button/button.svelte';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import type { CustomTableField } from '../../custom-table-fields/custom-table-field-type';
	import {
		getCompatibleFields,
		recordViewComponentDefinitions,
		recordViewComponentTypes
	} from './record-view-components';
	import type { RecordViewComponentDefinition } from './record-view-components/types';
	import type { ViewLayoutComponent } from './record-view-types';

	let {
		fields,
		layout,
		onChange,
		fixedItems = false
	}: {
		fields: CustomTableField[];
		layout: ViewLayoutComponent[];
		onChange: (layout: ViewLayoutComponent[]) => void;
		fixedItems?: boolean;
	} = $props();

	const availableDefinitions = $derived(
		recordViewComponentDefinitions.filter((definition) => definition.canCreate(fields))
	);

	function addComponent(definition: RecordViewComponentDefinition, field?: CustomTableField) {
		const component = definition.create(fields, field);
		if (component) onChange([...layout, component]);
	}

	function updateComponent(index: number, component: ViewLayoutComponent) {
		onChange(layout.map((current, currentIndex) => (currentIndex === index ? component : current)));
	}

	function replaceComponent(index: number, definition: RecordViewComponentDefinition) {
		const field = getCompatibleFields(definition, fields)[0];
		const component = definition.create(fields, field);
		if (component) updateComponent(index, component);
	}

	function getReplacementDefinitions(component: ViewLayoutComponent) {
		return availableDefinitions.filter((definition) => definition.type !== component.type);
	}

	function moveComponent(index: number, direction: -1 | 1) {
		const targetIndex = index + direction;
		if (fixedItems || targetIndex < 0 || targetIndex >= layout.length) return;
		const next = [...layout];
		[next[index], next[targetIndex]] = [next[targetIndex], next[index]];
		onChange(next);
	}

	function removeComponent(index: number) {
		if (fixedItems) return;
		onChange(layout.filter((_, currentIndex) => currentIndex !== index));
	}
</script>

{#snippet componentActions(index: number, label: string)}
	{#if !fixedItems}
		<Button
			variant="ghost"
			size="icon-xs"
			disabled={index === 0}
			aria-label={`Déplacer ${label} vers le haut`}
			onclick={() => moveComponent(index, -1)}
		>
			<ArrowUp class="size-3" />
		</Button>
		<Button
			variant="ghost"
			size="icon-xs"
			disabled={index === layout.length - 1}
			aria-label={`Déplacer ${label} vers le bas`}
			onclick={() => moveComponent(index, 1)}
		>
			<ArrowDown class="size-3" />
		</Button>
		<Button
			variant="ghost"
			size="icon-xs"
			class="text-muted-foreground"
			aria-label={`Retirer ${label}`}
			onclick={() => removeComponent(index)}
		>
			<X class="size-3" />
		</Button>
	{/if}
{/snippet}

{#if !fixedItems}
	<div class="flex items-center justify-between gap-2">
		<p class="text-xs text-muted-foreground">Champs et composants affichés dans cette vue.</p>
		<DropdownMenu.Root>
			<DropdownMenu.Trigger>
				{#snippet child({ props })}
					<Button {...props} variant="outline" size="xs" class="gap-1">
						<Plus class="size-3" />
						Ajouter
					</Button>
				{/snippet}
			</DropdownMenu.Trigger>
			<DropdownMenu.Content align="end" class="max-h-64 overflow-y-auto">
				{#if availableDefinitions.length === 0}
					<DropdownMenu.Item disabled>Aucun composant disponible</DropdownMenu.Item>
				{:else}
					{#each availableDefinitions as definition (definition.type)}
						{@const compatibleFields = getCompatibleFields(definition, fields)}
						{#if definition.fieldTypes === null}
							<DropdownMenu.Item onclick={() => addComponent(definition)}>
								{definition.label}
							</DropdownMenu.Item>
						{:else}
							<DropdownMenu.Sub>
								<DropdownMenu.SubTrigger>{definition.label}</DropdownMenu.SubTrigger>
								<DropdownMenu.SubContent class="max-h-64 overflow-y-auto">
									{#each compatibleFields as field (field.uuid)}
										<DropdownMenu.Item onclick={() => addComponent(definition, field)}>
											{field.name}
										</DropdownMenu.Item>
									{/each}
								</DropdownMenu.SubContent>
							</DropdownMenu.Sub>
						{/if}
					{/each}
				{/if}
			</DropdownMenu.Content>
		</DropdownMenu.Root>
	</div>
{/if}

{#if layout.length === 0}
	<p class="rounded-md border border-dashed p-4 text-center text-xs text-muted-foreground">
		Aucun composant dans cette vue.
	</p>
{:else}
	<div
		class:space-y-2={!fixedItems}
		class="grid gap-2 {fixedItems
			? layout.length === 2
				? 'sm:grid-cols-2'
				: layout.length === 3
					? 'sm:grid-cols-3'
					: ''
			: ''}"
	>
		{#each layout as component, index (`${component.type}-${index}`)}
			{@const definition = recordViewComponentTypes[component.type]}
			{@const EditorComponent = definition.EditorComponent}
			{@const compatibleFields = getCompatibleFields(definition, fields)}
			<div class="min-w-0 space-y-2 rounded-md border bg-background p-2">
				<div class="flex items-center gap-1">
					{#if fixedItems}
						<DropdownMenu.Root>
							<DropdownMenu.Trigger>
								{#snippet child({ props })}
									<Button {...props} variant="outline" size="xs" class="shrink-0">
										{definition.label}
										<ChevronDown class="size-3" />
									</Button>
								{/snippet}
							</DropdownMenu.Trigger>
							<DropdownMenu.Content align="start">
								{#each getReplacementDefinitions(component) as replacement (replacement.type)}
									<DropdownMenu.Item onclick={() => replaceComponent(index, replacement)}>
										{replacement.label}
									</DropdownMenu.Item>
								{/each}
							</DropdownMenu.Content>
						</DropdownMenu.Root>
					{:else}
						<span class="min-w-0 flex-1 truncate text-sm font-medium">
							{definition.getLabel(component, fields)}
						</span>
					{/if}
					{@render componentActions(index, definition.getLabel(component, fields))}
				</div>
				<EditorComponent
					{component}
					{fields}
					{compatibleFields}
					onChange={(updated) => updateComponent(index, updated)}
				/>
			</div>
		{/each}
	</div>
{/if}
